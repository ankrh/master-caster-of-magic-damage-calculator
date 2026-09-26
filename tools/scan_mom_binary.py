"""Locate and disassemble MoM 1.31 code by BATTLE_UNIT field access.

WIZARDS.EXE is Borland C++ 1991 with VROOMM overlays and no symbol table. For code
whose call operand is not yet known, the way in is that struct field offsets are
stable and rare: find instructions that touch a known displacement, cluster
co-occurrences, then disassemble. `resolve_dos_overlays.py` handles known far-call
operands. Field offsets come from ReMoM's `MoX/src/MOM_DAT.h` (see
`Reference docs/MoM binary analysis.md`).

Usage:
    scan_mom_binary.py find  WIZARDS.EXE 0x04 0x24 0x25   # co-occurrence clusters
    scan_mom_binary.py dis   WIZARDS.EXE 0x99A63 0xD0     # disassemble a range
    scan_mom_binary.py census WIZARDS.EXE [BU|UNITS|UT|PL|BF] [--sites]
                                  # every access to a record's fields, with widths

Requires: pip install capstone
"""
import bisect
import sys

# BATTLE_UNIT is 0x6E bytes; the array base pointer lives at [0x922a] in WIZARDS.EXE.
FIELDS = {
    0x00: 'melee', 0x01: 'ranged', 0x02: 'ranged_type / s_UNIT.wp',
    0x03: 'ammo', 0x04: 'tohit', 0x05: 'defense', 0x06: 'resist',
    0x07: 'movement_points', 0x0B: 'race / s_UNIT.Status',
    0x0C: 's_UNIT.Level', 0x0D: 'Cur_Figures', 0x10: 'hits',
    0x15: 'Spec_Att_Attrib', 0x16: 'Move_Flags',
    0x17: 'Move_Flags high byte / s_UNIT.mutations',
    0x18: 'Attribs_1', 0x19: 'Attribs_1 high byte', 0x1A: 'Attribs_2',
    0x1C: 'Abilities', 0x1E: 'attack_attributes', 0x22: 'Combat_Effects',
    0x24: 'melee_tohit', 0x25: 'ranged_tohit', 0x26: 'toblock',
    0x27: 'Weapon_Plus1', 0x28: 'melee_atk_attrs', 0x2A: 'ranged_atk_attrs',
    0x2C: 'item_enchantments byte 0', 0x2D: 'item_enchantments byte 1',
    0x2E: 'item_enchantments byte 2', 0x2F: 'item_enchantments byte 3',
    0x30: 'unit_idx', 0x34: 'status', 0x35: 'controller_idx',
    0x36: 'damage[0]', 0x37: 'damage[1]', 0x38: 'damage[2]',
    0x39: 'front_figure_damage', 0x3A: 'enchantments',
    0x3C: 'enchantments byte 2', 0x3D: 'enchantments byte 3',
    0x3E: 'Suppression', 0x3F: 'mana_max', 0x40: 'mana',
    0x42: 'Poison_Strength',
    0x64: 'Gold_Melee', 0x65: 'Gold_Ranged', 0x66: 'Gold_Defense',
    0x67: 'Gold_Resist', 0x68: 'Gold_Hits', 0x69: 'Grey_Melee',
    0x6A: 'Grey_Ranged', 0x6B: 'Grey_Defense', 0x6C: 'Grey_Resist',
    0x6D: 'Grey_Hits',
}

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
CENSUS_FAR = {0x922A: 'BU', 0x9EC2: 'UNITS', 0x9274: 'BF'}
CENSUS_DS = {'UT': (0x19C, 0x24, '0x24'), 'PL': (0x9ECA, 0x4C8, '0x4c8')}
# Routines taking a far BATTLE_UNIT* argument: (start, end, [bp+n] of the pointer).
CENSUS_BU_ARG = [
    (0x8DBD0, 0x8E039, 8), (0x8E039, 0x8E4C4, 8), (0x8E850, 0x8EAB9, 6), (0x8EAB9, 0x8EDFD, 8),
    (0x8EDFD, 0x8F310, 6), (0x8F310, 0x8F881, 6), (0x8F881, 0x8FF09, 8), (0x8FF09, 0x90B8E, 6),
]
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
    from capstone.x86 import (X86_OP_MEM, X86_OP_REG, X86_REG_BP, X86_REG_BX, X86_REG_DS,
                              X86_REG_ES, X86_REG_INVALID)
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    md.detail = True
    hits = {}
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
                                                  for lo, hi, n in CENSUS_BU_ARG):
                    cur = 'BU'
                else:
                    cur = None
            elif (ops and ops[0].type == X86_OP_REG and ops[0].reg == X86_REG_BX
                  and insn.mnemonic not in ('add', 'cmp', 'test', 'push')):
                cur = None
            elif insn.mnemonic in ('call', 'lcall', 'ret', 'retf', 'jmp', 'ljmp'):
                cur = None
    return hits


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


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    mode, path = sys.argv[1], sys.argv[2]
    data = open(path, 'rb').read()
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
