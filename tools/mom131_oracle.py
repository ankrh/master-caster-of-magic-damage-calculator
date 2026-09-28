# INSTRUMENT: MoM 1.31 battle-unit stats computed by WIZARDS.EXE itself under CPU emulation. Read by whoever checks a MoM 1.31 fixture's derived stats against the game.
"""Run MoM 1.31's own battle-unit stat routines over a stated engine state.

This executes the game's code, not a reconstruction of it. The load module of
`WIZARDS.EXE` (path and md5 are read from `Reference docs/MoM binary analysis.md`,
*The binaries*, and the md5 is checked) is loaded into a 16-bit real-mode CPU emulator (unicorn) with its MZ
relocations applied. Overlays are loaded on first use: each VROOMM stub's
`INT 3Fh` is intercepted, the overlay body is copied into a pool, its fixup
list (`segment index * 8` words, see `resolve_dos_overlays.py`) is resolved to
the resident segment table, and execution continues in the body. Nothing else
of the game runs: no startup code, no file I/O, no screen. Any other interrupt
halts the run.

Record layouts (offsets, widths, signedness, strides, far-pointer words) are the
F398 collation, read from their single code home `Calculator/dos_records.js`
(`tools/dos_record_layouts.py`).

The engine state is crafted, so a result is only as good as the state stated:

* The unit-type table is the EXE's own initialised data (unit_types base, stride
  0x24). A custom unit overwrites one row (`row` overrides on a base `type`),
  keyed by the unit_types field names.
* `_UNITS`, battle units, combat enchantments, battlefield, hero table, items
  and the three side-maxima arrays are zeroed far allocations whose pointers
  are written into DGROUP. The optional "battlefield" block states the city-wall
  words (F398 names; `walls` is the 16 words of the 4x4, row by row), which the
  battlefield builder would otherwise write; the builder itself is not run. Player global-enchantment bytes are the player
  record's `Globals[]`. The combat node word is -1 unless stated; 0 would mean
  a Sorcery node.
* Heroes and items are not supported (Hero_Slot is always -1).

Protocol. The calls the MoM 1.31 combat-start schedule makes on the stat path
before the first action (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`):
  1. the unit loader's `Load_Battle_Unit(i, &bu[i])` (0x8EAB9) for every unit;
     it calls `BU_Construct` itself;
  2. the stated battle-time state is OR-ed in (bu enchantments, Combat_Effects)
     and the combat enchantments are written. This step is the oracle's own
     convention for stating requests: the combat-start path writes no combat
     enchantment but CE[1..3] before the first action (F399, *Census*);
  3. `Calc_Battlefield_Bonuses(structure)` (0x9A8AB), the call at 0x6B25A;
  4. the preparation pass, `passes` times (default 2: F399's case A, where the
     attacker is the player in `g_BD8C` and its first action follows two passes):
     `Calc_Battlefield_Bonuses(structure)` (0x6C65C), then for every unit
     `BU_Construct` (0x8EDFD, called at 0x6C6A7) and `BU_Apply_Battlefield_Effects`
     (0x8FF09, called at 0x6C6C0). The pass's other calls are gated on combat
     enchantments that are zero there (F399, *Census*) or write movement and
     action state the stat routines do not read.
Combat-time rules outside these routines (to-hit assembly, the defender To
Block penalty, damage) are not run; `to_hit_*` below are only the stored
fields.

Usage:
    python tools/mom131_oracle.py spec.json|- [--exe WIZARDS.EXE] [--raw]

A JSON list of specs runs as a batch and prints a list of results.

Spec (JSON; integers may be given as "0x.." strings):
    {"combat": {"attacker": 0, "defender": 1, "structure": 0, "node_type": -1,
                "combat_enchantments": {"0x0E": 1}, "passes": 2},
     "players": [{"globals": {"10": 1}}, {}],
     "battlefield": {"walled": 1, "walls": [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1],
                     "wall_of_fire": 0, "wall_of_darkness": 0},
     "units": [{"type": 39, "row": {"Melee": 7, "race": 0, "To_Hit": 7},
                "owner": 0, "level": 0, "weapon": 0, "mutations": 0,
                "enchantments": 0, "damage": 0,
                "battle": {"enchantments": 0, "combat_effects": 0}}]}

Requires: pip install unicorn (measured with unicorn 2.1.4). Two quirks of that
version shape the code: without a per-instruction hook, the CS:IP written by
the INT 3Fh hook is not honoured; and a UC_HOOK_MEM_READ whose range covers the
stack segment makes `retf` return to a wrong address, so a read tracer must
exclude STACK_SEG.
"""
import argparse
import hashlib
import json
import os
import struct
import sys

from unicorn import Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_INTR, UC_HOOK_CODE
from unicorn.x86_const import (UC_X86_REG_AX, UC_X86_REG_BP, UC_X86_REG_CS, UC_X86_REG_DS,
                               UC_X86_REG_ES, UC_X86_REG_IP, UC_X86_REG_SP, UC_X86_REG_SS)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from resolve_dos_overlays import Overlays  # noqa: E402
import dos_record_layouts  # noqa: E402

BINARIES_DOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Reference docs',
                            'MoM binary analysis.md')


def mom131_binary():
    """(path, md5) of MoM 1.31 WIZARDS.EXE, read from its single home, the binaries table."""
    for line in open(BINARIES_DOC, encoding='utf-8'):
        cells = [c.strip().strip('`') for c in line.split('|')]
        if len(cells) > 3 and cells[1] == 'MoM 1.31':
            return cells[2], cells[3]
    raise SystemExit(f'{BINARIES_DOC}: no `MoM 1.31` row in the binaries table')

LS = 0x1000          # load segment
DGROUP_REL = 0x26AA  # `mov dx, 0x26AA` at the entry point
OVL_BASE = 0x4800    # overlay pool
HEAP = 0x8000        # crafted far tables
STACK_SEG = 0x9000
SENT_SEG = 0xF000    # far-return sentinel

# Raw file offsets of the routines (131).
LOAD_BATTLE_UNIT = 0x8EAB9
BU_CONSTRUCT = 0x8EDFD
BU_APPLY_BATTLEFIELD_EFFECTS = 0x8FF09
CALC_BATTLEFIELD_BONUSES = 0x9A8AB

LAYOUTS = dos_record_layouts.load()
_BU, _UNITS_L, _UT = LAYOUTS['BATTLE_UNIT'], LAYOUTS['_UNITS'], LAYOUTS['unit_types']
_PL, _BF, _DG = LAYOUTS['players'], LAYOUTS['battlefield'], LAYOUTS['DGROUP']

# DGROUP offsets: the far-pointer words and scalar words the layouts state, and the two tables
# F398 does not collate (items, heroes).
DS_ITEMS, DS_HEROES = 0x9136, 0x9232
DS_BATTLE_UNITS, DS_COMBAT_ENCH = _BU['pointer'], LAYOUTS['combat_enchantments']['pointer']
DS_BATTLEFIELD, DS_UNITS = _BF['pointer'], _UNITS_L['pointer']
DS_PLAYER_GLOBALS = _PL['base'] + _PL['fields']['Globals'][0]
PLAYER_STRIDE = _PL['stride']
DS_NUM_PLAYERS = _DG['fields']['num_players'][0]
DS_DEFENDER = _DG['fields']['_combat_defender_player'][0]
DS_ATTACKER = _DG['fields']['_combat_attacker_player'][0]
DS_BU_COUNT = _DG['fields']['_combat_total_unit_count'][0]
DS_NODE_TYPE = _DG['fields']['_combat_node_type'][0]
DS_LEADERSHIP = LAYOUTS['leadership_bonus']['pointer']
DS_RESIST_PRAYER = LAYOUTS['resistance_to_all']['pointer']
DS_HOLY_BONUS = LAYOUTS['holy_bonus']['pointer']
DS_UNIT_TYPES, UNIT_TYPE_STRIDE, UNIT_TYPE_COUNT = _UT['base'], _UT['stride'], _UT['rows']
BU_STRIDE, UNIT_STRIDE = _BU['stride'], _UNITS_L['stride']
CITY_ENCHANTMENTS = _BF['fields']['city_enchantments'][0]
# The battlefield words a spec's "battlefield" block may state, by F398 name.
BF_WORDS = {name: _BF['fields'][name] for name in ('walled', 'walls', 'wall_of_fire',
                                                    'wall_of_darkness')}

# unit_types[] record: name -> (offset, size), every field the layout states but the name pointer.
ROW_FIELDS = {name: (off, width) for name, (off, width, _sign, _count) in _UT['fields'].items()
              if name != 'name'}
# BATTLE_UNIT fields reported: name -> (offset, size, signed), per element for an array. A field
# whose signedness F398 leaves unresolved is read unsigned.
BU_FIELDS = {}
for _name, (_off, _width, _sign, _count) in _BU['fields'].items():
    for _k in range(_count):
        BU_FIELDS[_name if _count == 1 else f'{_name}[{_k}]'] = (
            _off + _k * _width, _width, _sign == 's')
UNIT_FIELD = {name: (off, width) for name, (off, width, _s, _c) in _UNITS_L['fields'].items()}


def num(v):
    return int(v, 0) if isinstance(v, str) else int(v)


class Machine:
    def __init__(self, path):
        raw = open(path, 'rb').read()
        digest, expected = hashlib.md5(raw).hexdigest(), mom131_binary()[1]
        if digest != expected:
            raise SystemExit(f'{path}: md5 {digest}, expected MoM 1.31 {expected}')
        ov = self.ov = Overlays(path)
        d = ov.data
        mu = self.mu = Uc(UC_ARCH_X86, UC_MODE_16)
        mu.mem_map(0, 0x110000)
        mu.mem_write(LS * 16, d[ov.hdr:ov.load_end])
        count, table = struct.unpack_from('<H', d, 6)[0], struct.unpack_from('<H', d, 0x18)[0]
        for k in range(count):
            off, seg = struct.unpack_from('<HH', d, table + 4 * k)
            a = LS * 16 + seg * 16 + off
            self.w16(a, self.r16(a) + LS)
        self.dgroup = LS + DGROUP_REL
        self.stub_by_seg = {(LS + ov.table[k][0]) & 0xFFFF: k
                            for k in range(ov.segnum) if ov.is_overlaid(k)}
        self.ovl_seg, self.ovl_next = {}, OVL_BASE
        mu.mem_write(SENT_SEG * 16, b'\xF4')
        mu.hook_add(UC_HOOK_INTR, self._intr)
        # The per-instruction hook also makes unicorn honour the CS:IP that _intr writes.
        self.step_hook = mu.hook_add(UC_HOOK_CODE, self._step)
        self.restart_at = None                      # (CS, IP) an interrupt hook asks run_from() to restart at
        self.paused = False                         # a hook stopped the run on purpose
        self.heap_next = HEAP * 16
        self.stack = (STACK_SEG, 0xFFF0)            # (SS, initial SP) for call()

    # -- memory -------------------------------------------------------------
    def r16(self, lin): return struct.unpack('<H', self.mu.mem_read(lin, 2))[0]
    def w8(self, lin, v): self.mu.mem_write(lin, struct.pack('<B', v & 0xFF))
    def w16(self, lin, v): self.mu.mem_write(lin, struct.pack('<H', v & 0xFFFF))
    def w32(self, lin, v): self.mu.mem_write(lin, struct.pack('<I', v & 0xFFFFFFFF))
    def ds(self, off): return self.dgroup * 16 + off

    def alloc(self, size, ds_ptr):
        lin = self.heap_next
        self.heap_next = (lin + size + 15) & ~15
        if self.heap_next > STACK_SEG * 16:
            raise RuntimeError('heap exhausted')
        self.mu.mem_write(lin, b'\0' * size)
        self.mu.mem_write(self.ds(ds_ptr), struct.pack('<HH', lin & 0xF, lin >> 4))
        return lin

    # -- overlays -----------------------------------------------------------
    def load_overlay(self, k):
        if k in self.ovl_seg:
            return self.ovl_seg[k]
        ov, d = self.ov, self.ov.data
        s = ov.stub_file(k)
        fileoff, codesize, fixsize = struct.unpack_from('<IHH', d, s + 4)
        body = ov.area + fileoff
        code = bytearray(d[body:body + codesize])
        for j in range(0, fixsize, 2):
            o = struct.unpack_from('<H', d, body + codesize + j)[0]
            v = struct.unpack_from('<H', code, o)[0]
            if v % 8 or v // 8 >= ov.segnum:
                raise RuntimeError(f'overlay {k}: fixup at {o:#x} holds {v:#x}, not a segment index')
            struct.pack_into('<H', code, o, (LS + ov.table[v // 8][0]) & 0xFFFF)
        seg = self.ovl_next
        self.ovl_next += (codesize + 15) // 16 + 1
        if self.ovl_next >= HEAP:
            raise RuntimeError('overlay pool exhausted')
        self.mu.mem_write(seg * 16, bytes(code))
        self.ovl_seg[k] = seg
        return seg

    def _intr(self, mu, intno, _):
        cs, ip = mu.reg_read(UC_X86_REG_CS), mu.reg_read(UC_X86_REG_IP)
        if intno == 0x3F and cs in self.stub_by_seg:
            # unicorn delivers INT to the hook with IP past `CD 3F` and no IRET frame pushed,
            # so the caller's far return address is still on top of the stack.
            target = self.r16(cs * 16 + ip)
            mu.reg_write(UC_X86_REG_CS, self.load_overlay(self.stub_by_seg[cs]))
            mu.reg_write(UC_X86_REG_IP, target)
            return
        raise RuntimeError(f'unexpected INT {intno:#x} at {cs:04X}:{ip:04X}')

    def _step(self, mu, addr, size, _):
        self.steps += 1
        if addr == SENT_SEG * 16:
            mu.emu_stop()

    def code_address(self, fa):
        if fa < self.ov.load_end:
            lin = LS * 16 + fa - self.ov.hdr
            return lin >> 4, lin & 0xF
        for k in self.stub_by_seg.values():
            base, size = self.ov.body(k)
            if base <= fa < base + size:
                return self.load_overlay(k), fa - base
        raise ValueError(f'{fa:#x} is in no code segment')

    def call(self, file_addr, *words, limit=5_000_000):
        return self.run_from(self.enter(file_addr, *words), limit, f'{file_addr:#x}')

    def enter(self, file_addr, *words):
        """Stack the arguments and a far return to the sentinel; returns the entry's linear address."""
        mu = self.mu
        seg, off = self.code_address(file_addr)
        ss, sp = self.stack
        for w in reversed(words):                   # cdecl: rightmost argument pushed first
            sp -= 2; self.w16(ss * 16 + sp, w)
        sp -= 2; self.w16(ss * 16 + sp, SENT_SEG)
        sp -= 2; self.w16(ss * 16 + sp, 0)
        for reg, v in ((UC_X86_REG_SS, ss), (UC_X86_REG_SP, sp),
                       (UC_X86_REG_DS, self.dgroup), (UC_X86_REG_ES, self.dgroup),
                       (UC_X86_REG_BP, 0), (UC_X86_REG_CS, seg)):
            mu.reg_write(reg, v)
        return seg * 16 + off

    def run_from(self, begin, limit=5_000_000, what='the run'):
        """Run until the sentinel and return AX, or return None if a hook paused the run."""
        mu = self.mu
        self.steps = 0
        self.paused = False
        while True:
            mu.emu_start(begin, SENT_SEG * 16, count=limit)
            if self.restart_at is None:
                break
            (cs, ip), self.restart_at = self.restart_at, None
            mu.reg_write(UC_X86_REG_CS, cs)
            begin = cs * 16 + ip
        if self.paused:
            return None
        if mu.reg_read(UC_X86_REG_CS) * 16 + mu.reg_read(UC_X86_REG_IP) != SENT_SEG * 16:
            raise RuntimeError(f'{what} did not return within {limit} instructions')
        return mu.reg_read(UC_X86_REG_AX)


def prepare(spec, exe, machine=Machine):
    """Build the stated engine state and run the stat protocol; returns (machine, bu_base, trace)."""
    m = machine(exe)
    units = spec['units']
    combat = spec.get('combat', {})
    players = spec.get('players', [{}, {}])
    far = lambda lin: (lin & 0xF, lin >> 4)  # noqa: E731  (offset, segment) push order

    bu_base = m.alloc(BU_STRIDE * max(len(units), 1), DS_BATTLE_UNITS)
    ce = m.alloc(0x40, DS_COMBAT_ENCH)
    m.alloc(0x100, DS_HEROES)
    bf = m.alloc(0x1600, DS_BATTLEFIELD)
    unit_base = m.alloc(UNIT_STRIDE * max(len(units), 1), DS_UNITS)
    m.alloc(0x32 * 4, DS_ITEMS)
    for p in (DS_LEADERSHIP, DS_RESIST_PRAYER, DS_HOLY_BONUS):
        m.alloc(0x20, p)

    m.w16(m.ds(DS_NUM_PLAYERS), len(players))
    m.w16(m.ds(DS_ATTACKER), num(combat.get('attacker', 0)))
    m.w16(m.ds(DS_DEFENDER), num(combat.get('defender', 1)))
    m.w16(m.ds(DS_BU_COUNT), len(units))
    m.w16(m.ds(DS_NODE_TYPE), num(combat.get('node_type', -1)))
    for p, player in enumerate(players):
        for idx, v in player.get('globals', {}).items():
            m.w8(m.ds(DS_PLAYER_GLOBALS + p * PLAYER_STRIDE + num(idx)), num(v))
    for idx, v in combat.get('city_enchantments', {}).items():
        m.w8(bf + CITY_ENCHANTMENTS + num(idx), num(v))
    for name, v in spec.get('battlefield', {}).items():
        if name not in BF_WORDS:
            raise SystemExit(f'battlefield word {name!r} not in {sorted(BF_WORDS)}')
        off, width, _sign, count = BF_WORDS[name]
        values = v if isinstance(v, list) else [v]
        if len(values) != count or width != 2:
            raise SystemExit(f'battlefield {name}: {count} word(s) expected, got {v!r}')
        for k, value in enumerate(values):
            m.w16(bf + off + 2 * k, num(value) & 0xFFFF)

    rows_written = {}
    for i, u in enumerate(units):
        t = num(u['type'])
        if not 0 <= t < UNIT_TYPE_COUNT:
            raise SystemExit(f'unit {i}: type {t} outside 0..{UNIT_TYPE_COUNT - 1}')
        if u.get('row'):
            if t in rows_written:
                raise SystemExit(f'unit {i}: row {t} already overwritten by unit {rows_written[t]}')
            rows_written[t] = i
            row = m.ds(DS_UNIT_TYPES + t * UNIT_TYPE_STRIDE)
            for name, v in u['row'].items():
                if name not in ROW_FIELDS:
                    raise SystemExit(f'unit {i}: row field {name!r} not in {sorted(ROW_FIELDS)}')
                off, size = ROW_FIELDS[name]
                (m.w8 if size == 1 else m.w16)(row + off, num(v))
        rec = unit_base + UNIT_STRIDE * i
        m.w8(rec + UNIT_FIELD['owner_idx'][0], num(u.get('owner', 0)))
        m.w8(rec + UNIT_FIELD['type'][0], t)
        m.w8(rec + UNIT_FIELD['Hero_Slot'][0], 0xFF)   # Hero_Slot -1
        m.w8(rec + UNIT_FIELD['Level'][0], num(u.get('level', 0)))
        m.w8(rec + UNIT_FIELD['Damage'][0], num(u.get('damage', 0)))
        m.w8(rec + UNIT_FIELD['mutations'][0], num(u.get('mutations', 0)) | num(u.get('weapon', 0)))
        m.w32(rec + UNIT_FIELD['enchantments'][0], num(u.get('enchantments', 0)))

    trace = []
    for i in range(len(units)):
        m.call(LOAD_BATTLE_UNIT, i, *far(bu_base + BU_STRIDE * i))
    trace.append('Load_Battle_Unit x%d' % len(units))
    ench_off = _BU['fields']['enchantments'][0]
    effects_off = _BU['fields']['Combat_Effects'][0]
    for i, u in enumerate(units):
        bu = bu_base + BU_STRIDE * i
        battle = u.get('battle', {})
        cur = struct.unpack('<I', m.mu.mem_read(bu + ench_off, 4))[0]
        m.w32(bu + ench_off, cur | num(battle.get('enchantments', 0)))
        cur = m.r16(bu + effects_off)
        m.w16(bu + effects_off, cur | num(battle.get('combat_effects', 0)))
    for idx, v in combat.get('combat_enchantments', {}).items():
        m.w8(ce + num(idx), num(v))
    structure = num(combat.get('structure', 0))
    m.call(CALC_BATTLEFIELD_BONUSES, structure)
    trace.append('Calc_Battlefield_Bonuses')
    for _ in range(num(combat.get('passes', 2))):
        m.call(CALC_BATTLEFIELD_BONUSES, structure)
        for i in range(len(units)):
            m.call(BU_CONSTRUCT, *far(bu_base + BU_STRIDE * i))
            m.call(BU_APPLY_BATTLEFIELD_EFFECTS, *far(bu_base + BU_STRIDE * i))
        trace.append('pass: Calc_Battlefield_Bonuses, then BU_Construct and '
                     'BU_Apply_Battlefield_Effects x%d' % len(units))
    return m, bu_base, trace


def read_battle_unit(m, bu):
    """The BU_FIELDS of the battle record at linear address `bu`, plus its raw bytes."""
    raw = bytes(m.mu.mem_read(bu, BU_STRIDE))
    rec = {}
    for name, (off, size, signed) in BU_FIELDS.items():
        fmt = {1: 'b', 2: 'h', 4: 'i'}[size]
        rec[name] = struct.unpack_from('<' + (fmt if signed else fmt.upper()), raw, off)[0]
    rec['_raw'] = raw.hex()
    return rec


def run(spec, exe):
    m, bu_base, trace = prepare(spec, exe)
    units = spec['units']
    out = []
    for i in range(len(units)):
        out.append(read_battle_unit(m, bu_base + BU_STRIDE * i))
    return {'protocol': trace, 'overlays_loaded': sorted(m.ovl_seg), 'units': out}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('--exe', help='default: the MoM 1.31 path in the binaries table')
    ap.add_argument('--raw', action='store_true', help='include the raw 0x6E-byte record')
    a = ap.parse_args()
    exe = a.exe or mom131_binary()[0]
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    # A list of specs is a batch: one fresh machine per spec, results in the same order.
    batch = spec if isinstance(spec, list) else [spec]
    results = []
    for one in batch:
        try:
            res = run(one, exe)
        except Exception as err:  # a halted run is reported, not hidden
            res = {'error': f'{type(err).__name__}: {err}'}
        for u in res.get('units', []):
            if not a.raw:
                u.pop('_raw')
        results.append(res)
    print(json.dumps(results if isinstance(spec, list) else results[0], indent=1))


if __name__ == '__main__':
    main()
