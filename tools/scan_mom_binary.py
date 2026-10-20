"""Locate and disassemble MoM 1.31 code by BATTLE_UNIT field access.

WIZARDS.EXE is Borland C++ 1991 with VROOMM overlays and no symbol table. For code
whose call operand is not yet known, the way in is that struct field offsets are
stable and rare: find instructions that touch a known displacement, cluster
co-occurrences, then disassemble. `resolve_dos_overlays.py` handles known far-call
operands. Field offsets and record anchors come from the F398 layouts in
`Calculator/dos_records.js`, read through `dos_record_layouts.py`.

Usage:
    scan_mom_binary.py find  WIZARDS.EXE 0x04 0x24 0x25   # co-occurrence clusters
    scan_mom_binary.py dis   WIZARDS.EXE 0x99A63 0xD0     # disassemble a range
    scan_mom_binary.py census WIZARDS.EXE [BU|UNITS|UT|PL|BF|CITY] [--sites]
                                  # every access to a record's fields, with widths; the build
                                  # (1.31, CP 1.60, CoM 1) is told by the file's md5
    scan_mom_binary.py writes WIZARDS.EXE 0x9E979 [...] [--stop 0x8EDFD,...]
                                  # combat-state writes in each root's call closure

Requires: pip install capstone
"""
import bisect
import re
import struct
import sys

sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import dos_record_layouts  # noqa: E402

# Record layouts (F398), from their single code home `Calculator/dos_records.js`.
LAYOUTS = dos_record_layouts.load()


def _field_names(family):
    """{byte offset: name} for every byte a family's stated fields cover."""
    out = {}
    for name, (off, width, _sign, count) in LAYOUTS[family]['fields'].items():
        for k in range(count):
            for byte in range(width):
                label = name if count == 1 else f'{name}[{k}]'
                out[off + k * width + byte] = label if byte == 0 else f'{label} byte {byte}'
    return out


# The `dis` annotation for a `[reg+disp]` displacement: the BATTLE_UNIT field at that offset,
# and the _UNITS field where one shares it (both records are addressed the same way).
_BU_NAMES, _UNIT_NAMES = _field_names('BATTLE_UNIT'), _field_names('_UNITS')
FIELDS = {disp: ' / '.join(n for n in (_BU_NAMES.get(disp),
                                       _UNIT_NAMES.get(disp) and f's_UNIT.{_UNIT_NAMES[disp]}')
                           if n)
          for disp in sorted(set(_BU_NAMES) | set(_UNIT_NAMES))}

# Byte-operand opcodes with an r/m operand. mod=01 (disp8) with rm>=4 covers the
# [si]/[di]/[bp]/[bx] bases Borland uses for struct pointers.
OPS = {0x8A, 0x88, 0x02, 0x00, 0x3A, 0x38, 0x2A, 0x28, 0xFE}


def accesses(data, disp):
    """Offsets of instructions touching a struct field at `disp`."""
    return [i for i in range(len(data) - 2)
            if data[i] in OPS
            and (data[i + 1] & 0xC0) == 0x40
            and (data[i + 1] & 0x07) >= 4
            and data[i + 2] == disp]


def find(data, disps, window=500):
    """Report regions where every requested field is touched within `window` bytes."""
    hits = {d: accesses(data, d) for d in disps}
    for d in disps:
        print(f"+0x{d:02X} ({FIELDS.get(d, '?')}): {len(hits[d])} accesses")

    anchor, rest = disps[0], [sorted(hits[d]) for d in disps[1:]]
    print(f"\nregions with all of {[hex(d) for d in disps]} within {window} bytes:")
    seen = set()
    for a in hits[anchor]:
        near = []
        for lst in rest:
            lo = bisect.bisect_left(lst, a - window)
            hi = bisect.bisect_right(lst, a + window)
            if lo == hi:
                break
            near.append(lst[lo:hi])
        if len(near) != len(rest):
            continue
        if a // 1024 in seen:
            continue
        seen.add(a // 1024)
        flat = [a] + [x for grp in near for x in grp]
        detail = '  '.join(
            f"+0x{d:02X}={[hex(x) for x in grp]}" for d, grp in zip(disps[1:], near))
        print(f"  0x{min(flat):06X}-0x{max(flat):06X}  anchor@{hex(a)}  {detail}")


def mnemonic_16(insn):
    """Return the correct 16-bit mnemonic for Capstone's 0x98/0x99 misrendering.

    Capstone 5 reports both the default-size and operand-size-prefixed forms as
    ``cwde``/``cdq`` in 16-bit mode. Bare 98/99 are ``cbw``/``cwd``; a 66 prefix
    selects the 32-bit ``cwde``/``cdq`` forms.
    """
    # Only the one-byte opcodes 98/99 are affected. Guard on Capstone's own
    # mnemonic first: without it, any instruction whose *last* byte happens to
    # be 0x98/0x99 -- an immediate, a displacement -- gets renamed. CoM 1's
    # `26 F6 47 16 98` (`test byte ptr es:[bx+0x16], 0x98`) at 0x9EE33 is the
    # case that exposed this.
    if insn.mnemonic not in ('cwde', 'cdq'):
        return insn.mnemonic
    raw = bytes(insn.bytes)
    if raw and raw[-1] == 0x98:
        return 'cwde' if 0x66 in raw[:-1] else 'cbw'
    if raw and raw[-1] == 0x99:
        return 'cdq' if 0x66 in raw[:-1] else 'cwd'
    return insn.mnemonic


def dis(data, start, length):
    from capstone import CS_ARCH_X86, CS_MODE_16, Cs
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    for insn in md.disasm(data[start:start + length], start):
        note, op = '', insn.op_str
        if 'bp' not in op:  # bp displacements are stack locals, not struct fields
            for disp, name in FIELDS.items():
                if f'+ 0x{disp:x}]' in op or f'+ {disp}]' in op:
                    note = f'   ; .{name}'
        mnemonic = mnemonic_16(insn)
        print(f"{insn.address:06X}  {insn.bytes.hex():<14} {mnemonic:<7} {op}{note}")


# MoM 1.31 record contexts for `census`. A far-pointer record is addressed by `les bx,[ptr]`
# followed by `es:[bx+disp]`; the DS-resident tables by `[reg+base+disp]` after a multiply by
# their stride. The record bases are the anchors in `Reference docs/MoM binary analysis.md`.
COMBAT_FAR = {LAYOUTS['BATTLE_UNIT']['pointer']: 'BU', LAYOUTS['_UNITS']['pointer']: 'UNITS',
              LAYOUTS['battlefield']['pointer']: 'BF'}
CENSUS_FAR = {**COMBAT_FAR, LAYOUTS['_CITIES']['pointer']: 'CITY'}
CENSUS_DS = {'UT': (LAYOUTS['unit_types']['base'], LAYOUTS['unit_types']['stride'],
                    hex(LAYOUTS['unit_types']['stride'])),
             'PL': (LAYOUTS['players']['base'], LAYOUTS['players']['stride'],
                    hex(LAYOUTS['players']['stride']))}
# Routines taking a far BATTLE_UNIT* argument, per build: (start, end, [bp+n] of the pointer).
# All are in overlay 116, whose entries and export slots CoM 1 keeps. CoM 1's
# BU_Apply_Battlefield_Effects also runs a same-frame tail at 0x90B8E..0x90C00, where 1.31 has
# another routine (unitcalc.c, R6.1c/R6.1d header; F449.1). CP 1.60 uses 1.31's table.
_BU_ARG_131 = [
    (0x8DBD0, 0x8E039, 8), (0x8E039, 0x8E4C4, 8), (0x8E850, 0x8EAB9, 6), (0x8EAB9, 0x8EDFD, 8),
    (0x8EDFD, 0x8F310, 6), (0x8F310, 0x8F881, 6), (0x8F881, 0x8FF09, 8), (0x8FF09, 0x90B8E, 6),
]
CENSUS_BU_ARG = {'mom131': _BU_ARG_131, 'mom160': _BU_ARG_131,
                 'com1': _BU_ARG_131[:-1] + [(0x8FF09, 0x90C00, 6)]}


def census_build(data):
    """The build key of a WIZARDS.EXE, from the md5s in `MoM binary analysis.md`."""
    import hashlib
    from dos_diff_map import binaries
    keys = {'exe131': 'mom131', 'exe160': 'mom160', 'execom1': 'com1'}
    md5 = hashlib.md5(data).hexdigest()
    for build in ('cp160', 'com1'):
        for key, h in binaries(build)[1].items():
            if h == md5 and key in keys:
                return keys[key]
    sys.exit(f'census: md5 {md5} is no WIZARDS.EXE in MoM binary analysis.md, *The binaries*')
SIGNED_JCC = ('jl', 'jle', 'jg', 'jge')
UNSIGNED_JCC = ('jb', 'jbe', 'ja', 'jae')


def census_code_ranges(path):
    """Resident code segments and every overlay body, as (file start, size)."""
    sys.path.insert(0, __import__('os').path.dirname(__file__))
    from resolve_dos_overlays import Overlays
    ov = Overlays(path)
    out = []
    for k in range(ov.segnum):
        seg, maxoff, flags, _ = ov.table[k]
        if ov.is_overlaid(k):
            out.append(ov.body(k))
        elif flags == 1 and ov.hdr + seg * 16 < 0x294A0 and maxoff:
            out.append((ov.hdr + seg * 16, maxoff + 1))
    return out


def census(data, path):
    """{(record, disp): [(addr, mnemonic, operand text, width, next mnemonic, next text)]}."""
    from capstone import CS_ARCH_X86, CS_MODE_16, Cs
    from capstone.x86 import (X86_OP_IMM, X86_OP_MEM, X86_OP_REG, X86_REG_BP, X86_REG_BX,
                              X86_REG_DS, X86_REG_ES, X86_REG_INVALID)
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    md.detail = True
    bu_arg = CENSUS_BU_ARG[census_build(data)]
    hits, helpers = {}, {}
    for start, size in census_code_ranges(path):
        insns, pos, end = [], start, start + size
        while pos < end:
            for insn in md.disasm(data[pos:end], pos):
                insns.append(insn)
                pos = insn.address + insn.size
            pos += 1 if pos < end else 0
        cur = None
        for i, insn in enumerate(insns):
            nxt = insns[i + 1] if i + 1 < len(insns) else None
            row = (insn.address, mnemonic_16(insn), insn.op_str,
                   nxt and mnemonic_16(nxt), nxt and nxt.op_str)
            back = ' '.join(p.op_str for p in insns[max(0, i - 8):i])
            for op in insn.operands:
                if op.type != X86_OP_MEM:
                    continue
                m, disp = op.mem, op.mem.disp & 0xFFFF
                if m.segment == X86_REG_ES and m.base == X86_REG_BX and cur:
                    hits.setdefault((cur, disp), []).append(row[:3] + (op.size,) + row[3:])
                elif (m.segment in (X86_REG_INVALID, X86_REG_DS)
                      and m.base not in (X86_REG_BP, X86_REG_INVALID)):
                    for rec, (base, stride, imm) in CENSUS_DS.items():
                        if base <= disp < base + stride and imm in back:
                            hits.setdefault((rec, disp - base), []).append(
                                row[:3] + (op.size,) + row[3:])
            ops = insn.operands
            if insn.mnemonic == 'les' and ops[0].reg == X86_REG_BX:
                m = ops[1].mem
                if m.base == X86_REG_INVALID:
                    cur = CENSUS_FAR.get(m.disp & 0xFFFF)
                elif m.base == X86_REG_BP and any(lo <= insn.address < hi and m.disp == n
                                                  for lo, hi, n in bu_arg):
                    cur = 'BU'
                else:
                    cur = None
            elif (ops and ops[0].type == X86_OP_REG and ops[0].reg == X86_REG_BX
                  and insn.mnemonic not in ('add', 'cmp', 'test', 'push')):
                cur = None
            elif insn.mnemonic == 'call' and ops[0].type == X86_OP_IMM:
                if ops[0].imm not in helpers:
                    helpers[ops[0].imm] = pointer_helper(data, ops[0].imm, md)
                cur = helpers[ops[0].imm]
            elif insn.mnemonic in ('call', 'lcall', 'ret', 'retf', 'jmp', 'ljmp'):
                cur = None
    return hits


def pointer_helper(data, entry, md):
    """The census record a near helper leaves in es:bx, or None.

    CoM 1's patches call near helpers that index a far record and return, such as
    `imul 0x6E / les bx,[0x922A] / add bx,ax / ret` at com1:0x9F2D4 (F449.1). A helper counts when
    it reaches its `ret` within eight instructions, with no branch, its last `les bx` loading a
    census pointer and only `add bx,reg` after it. 1.31's compiled code has none; CP 1.60's
    patches have a few."""
    from capstone.x86 import X86_OP_REG, X86_REG_BX, X86_REG_INVALID
    rec = None
    for k, insn in enumerate(md.disasm(data[entry:entry + 48], entry)):
        ops = insn.operands
        if insn.mnemonic == 'ret' and not ops:
            return rec
        if k >= 7 or insn.mnemonic.startswith(('j', 'call', 'lcall', 'loop', 'ret', 'iret')):
            return None
        if insn.mnemonic == 'les' and ops[0].reg == X86_REG_BX:
            m = ops[1].mem
            rec = CENSUS_FAR.get(m.disp & 0xFFFF) if m.base == X86_REG_INVALID else None
        elif ops and ops[0].type == X86_OP_REG and ops[0].reg == X86_REG_BX and not (
                insn.mnemonic == 'add' and ops[1].type == X86_OP_REG):
            rec = None
    return None


def census_report(data, path, want, sites):
    for (rec, disp), rows in sorted(census(data, path).items()):
        if want and rec != want:
            continue
        widths = sorted({r[3] for r in rows})
        signed = sum(1 for r in rows if r[4] == 'cbw' or (r[1] == 'cmp' and r[4] in SIGNED_JCC))
        unsigned = sum(1 for r in rows if (r[4], r[5]) in (('mov', 'ah, 0'), ('xor', 'ah, ah'))
                       or (r[1] == 'cmp' and r[4] in UNSIGNED_JCC))
        print(f'{rec} +0x{disp:03X}  n={len(rows):3d}  width={widths}  '
              f'signed={signed}  unsigned={unsigned}  first=0x{rows[0][0]:05X}')
        if sites:
            for r in rows:
                print(f'    0x{r[0]:05X}  {r[1]} {r[2]}  ;  {r[4]} {r[5]}')


# `writes`: the call closure of a routine and the combat-state writes inside it. Far records are
# the `census` anchors other than the city table, plus combat_enchantments [0x922E] and the three
# per-side arrays [0xC896]/[0xC89A]/[0xC89E]; a write through `es:[reg+disp]` is attributed to the
# record the same register was last `les`-loaded from. Every other read of a record pointer word is
# listed for inspection, since a pointer copied to a local or passed as an argument is not followed.
WRITES_FAR = {**COMBAT_FAR, LAYOUTS['combat_enchantments']['pointer']: 'CE',
              LAYOUTS['leadership_bonus']['pointer']: 'C896',
              LAYOUTS['resistance_to_all']['pointer']: 'C89A',
              LAYOUTS['holy_bonus']['pointer']: 'C89E'}
WRITES_GLOBALS = {0xC582: 'g_C582', 0xC584: '_combat_defender_player',
                  0xC586: '_combat_attacker_player', 0xC588: '_combat_total_unit_count',
                  0xC434: 'g_C434', 0xC436: 'g_C436', 0xC7C2: '_combat_node_type',
                  0xBD9C: 'g_BD9C'}
WRITES_DS = {rec: (base, stride) for rec, (base, stride, _imm) in CENSUS_DS.items()}
WRITE_MNEMONICS = {'mov', 'add', 'sub', 'inc', 'dec', 'or', 'and', 'xor', 'neg', 'not', 'shl',
                   'shr', 'sar', 'sal', 'adc', 'sbb', 'pop', 'xchg', 'rol', 'ror', 'rcl', 'rcr'}


class Closure:
    """Recursive-descent routine extents and call edges over the load module and overlays."""

    def __init__(self, data, path):
        from capstone import CS_ARCH_X86, CS_MODE_16, Cs
        sys.path.insert(0, __import__('os').path.dirname(__file__))
        from resolve_dos_overlays import Overlays
        self.data, self.ov = data, Overlays(path)
        self.md = Cs(CS_ARCH_X86, CS_MODE_16)
        self.md.detail = True
        ov = self.ov
        self.bodies = [ov.body(k) for k in range(ov.segnum) if ov.is_overlaid(k)]
        self.resident = sorted({ov.hdr + ov.table[k][0] * 16 for k in range(ov.segnum)
                                if not ov.is_overlaid(k)})
        self.thunk = {}   # stub thunk file offset -> overlay routine
        for k in range(ov.segnum):
            if ov.is_overlaid(k):
                base = ov.body(k)[0]
                for off, target in ov.thunks(k):
                    self.thunk[ov.stub_file(k) + off] = base + target

    def segment(self, a):
        """(segment base, end) of the code containing file offset `a`."""
        for base, size in self.bodies:
            if base <= a < base + size:
                return base, base + size
        return max(s for s in self.resident if s <= a), self.ov.load_end

    def routine(self, entry):
        """(instructions by address, [(site, target or None, kind)], [notes])."""
        from capstone.x86 import X86_OP_IMM
        data = self.data
        base, end = self.segment(entry)
        insns, calls, notes, work = {}, [], [], [entry]
        while work:
            a = work.pop()
            while base <= a < end and a not in insns:
                i = next(self.md.disasm(data[a:min(a + 16, end)], a), None)
                if i is None:
                    notes.append(f'undecodable at 0x{a:05X}')
                    break
                insns[a], m, ops = i, i.mnemonic, i.operands
                if m in ('ret', 'retf', 'iret'):
                    break
                if m == 'call' and ops[0].type == X86_OP_IMM:
                    calls.append((a, ops[0].imm, 'near'))
                elif m == 'lcall' and len(ops) == 2 and ops[0].type == X86_OP_IMM:
                    t = self.ov.resolve_from(a, ops[0].imm, ops[1].imm).get('target')
                    calls.append((a, None if t is None else self.thunk.get(t, t), 'far'))
                elif m in ('call', 'lcall'):
                    calls.append((a, None, f'indirect {m} {i.op_str}'))
                elif m == 'jmp' and ops[0].type == X86_OP_IMM:
                    work.append(ops[0].imm)
                    break
                elif m in ('jmp', 'ljmp'):
                    notes.extend(self.switch(a, i, insns, work, base))
                    break
                elif (m.startswith('j') or m.startswith('loop')) and ops[0].type == X86_OP_IMM:
                    work.append(ops[0].imm)
                a += i.size
        return insns, calls, notes

    def switch(self, a, i, insns, work, base):
        """Follow a Borland `jmp word ptr cs:[bx+d]` switch: a `cmp reg,n` bound table, or a
        value-search loop over `cx` keys at `cs:bx` whose targets sit at `+d`."""
        m = re.fullmatch(r'word ptr cs:\[bx ([+-]) (0x[0-9a-f]+|[0-9]+)\]', i.op_str)
        if not m:
            return [f'unfollowed jump {i.mnemonic} {i.op_str} at 0x{a:05X}']
        d = (int(m.group(2), 0) * (1 if m.group(1) == '+' else -1)) & 0xFFFF
        prev = [insns[b] for b in sorted(insns) if a - 40 <= b < a]

        def imm(pattern, mnem):
            return next((int(p.op_str.split(', ')[1], 0) for p in reversed(prev)
                         if p.mnemonic == mnem and re.fullmatch(pattern, p.op_str)), None)
        cx, bx = imm(r'cx, (?:0x)?[0-9a-f]+', 'mov'), imm(r'bx, (?:0x)?[0-9a-f]+', 'mov')
        bound = imm(r'(?:[a-d]x|si|di), (?:0x)?[0-9a-f]+', 'cmp')
        if cx is not None and bx is not None and any(p.mnemonic == 'loop' for p in prev):
            table, n = base + bx + d, cx
        elif bound is not None:
            table, n = base + d, bound + 1
        else:
            return [f'switch with no bound at 0x{a:05X}']
        work.extend(base + struct.unpack_from('<H', self.data, table + 2 * k)[0] for k in range(n))
        return []

    def closure(self, root, stop):
        routines, work = {}, [root]
        while work:
            f = work.pop()
            if f in routines:
                continue
            routines[f] = None if f in stop else self.routine(f)
            if routines[f]:
                work.extend(t for _, t, _ in routines[f][1] if t is not None and t not in routines)
        return routines


def routine_writes(insns):
    """[(site, record, field or global, text)] for the writes in one routine."""
    from capstone.x86 import (X86_OP_MEM, X86_OP_REG, X86_REG_BP, X86_REG_BX, X86_REG_DI,
                              X86_REG_DS, X86_REG_ES, X86_REG_INVALID, X86_REG_SI)
    out, loaded = [], {}
    ptr_words = set(WRITES_FAR) | {p + 2 for p in WRITES_FAR}
    for a in sorted(insns):
        i = insns[a]
        m, ops, text = mnemonic_16(i), i.operands, f'{mnemonic_16(i)} {i.op_str}'
        dst = ops[0].mem if ops and ops[0].type == X86_OP_MEM and m in WRITE_MNEMONICS else None
        if m.startswith('rep') or m[:4] in ('stos', 'movs'):
            if 'es:' in i.op_str and loaded.get(X86_REG_DI):
                out.append((a, loaded[X86_REG_DI], 'block', text))
        elif dst is not None and dst.segment == X86_REG_ES and dst.base in loaded:
            out.append((a, loaded[dst.base], dst.disp & 0xFFFF, text))
        elif dst is not None and dst.segment in (X86_REG_INVALID, X86_REG_DS):
            disp = dst.disp & 0xFFFF
            if dst.base == X86_REG_INVALID and dst.index == X86_REG_INVALID:
                if disp in WRITES_GLOBALS:
                    out.append((a, 'global', WRITES_GLOBALS[disp], text))
                elif disp in ptr_words:
                    out.append((a, 'pointer', disp, text))
            elif dst.base != X86_REG_BP:
                for rec, (lo, stride) in WRITES_DS.items():
                    if lo <= disp < lo + stride:
                        out.append((a, rec, disp - lo, text))
        if m in ('les', 'lds') and ops[1].mem.base == X86_REG_INVALID:
            loaded[ops[0].reg] = WRITES_FAR.get(ops[1].mem.disp & 0xFFFF)
        elif m in ('les', 'lds'):
            loaded.pop(ops[0].reg, None)
        elif ops and ops[0].type == X86_OP_REG and m not in ('cmp', 'test', 'push', 'add', 'sub',
                                                             'inc', 'dec', 'shl'):
            loaded.pop(ops[0].reg, None)
        if m in ('call', 'lcall', 'ret', 'retf') or m.startswith('j'):
            loaded = {}
        loaded = {r: v for r, v in loaded.items() if v and r in (X86_REG_BX, X86_REG_SI, X86_REG_DI)}
        if m not in ('les', 'lds'):
            for o in ops:
                if (o.type == X86_OP_MEM and o.mem.base == X86_REG_INVALID
                        and o.mem.index == X86_REG_INVALID and (o.mem.disp & 0xFFFF) in ptr_words
                        and not (o is ops[0] and dst is not None)):
                    out.append((a, 'pointer read', o.mem.disp & 0xFFFF, text))
    return out


def writes_report(data, path, roots, stop):
    cl = Closure(data, path)
    for root in roots:
        routines = cl.closure(root, stop)
        live = {f: r for f, r in routines.items() if r}
        head = (f'root 0x{root:05X}: {len(live)} routines, '
                f'{sum(len(r[0]) for r in live.values())} instructions')
        stopped = sorted(f for f, r in routines.items() if r is None)
        print(head + (f'; stops reached: {", ".join(f"0x{f:05X}" for f in stopped)}'
                      if stopped else ''))
        for f in sorted(live):
            insns, calls, notes = live[f]
            for a, rec, field, text in routine_writes(insns):
                where = (field if isinstance(field, str) else f'[0x{field:04X}]'
                         if rec.startswith('pointer') else f'+0x{field:02X}')
                print(f'  {rec:<12} {where:<8} 0x{a:05X}  {text}  (in 0x{f:05X})')
            for a, t, kind in calls:
                if t is None:
                    print(f'  unresolved   call     0x{a:05X}  {kind}  (in 0x{f:05X})')
            for n in notes:
                print(f'  unresolved   jump     {n}  (in 0x{f:05X})')


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    mode, path = sys.argv[1], sys.argv[2]
    data = open(path, 'rb').read()
    if mode == 'writes':
        args = sys.argv[3:]
        stop = set()
        if '--stop' in args:
            k = args.index('--stop')
            stop = {int(x, 16) for x in args[k + 1].split(',')}
            args = args[:k] + args[k + 2:]
        writes_report(data, path, [int(x, 16) for x in args], stop)
        return
    if mode == 'census':
        args = sys.argv[3:]
        census_report(data, path, next((a for a in args if not a.startswith('--')), None),
                      '--sites' in args)
        return
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    if mode == 'find':
        find(data, [int(a, 0) for a in sys.argv[3:]])
    elif mode == 'dis':
        dis(data, int(sys.argv[3], 0), int(sys.argv[4], 0) if len(sys.argv) > 4 else 0x80)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
