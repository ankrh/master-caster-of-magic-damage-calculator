"""Instrument: the F347 Method B coordinator reads this to reproduce the evidence packet."""

from __future__ import annotations

import bisect
import hashlib
import re
import struct
import sys
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_32, Cs

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from scan_caster_binary import SST_ALIGNSYM, Caster  # noqa: E402
from annotate_caster_disasm import name_disp  # noqa: E402

EXE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic"
           r"\Master of Magic Caster Windows\Caster.exe")
SCRIPT_SRC = ROOT / "Reference docs" / "Script source"
BUILDS = ("CoM2 1.05.11 base", "Warlord 1.5.12.9")

KEEP_SP = {0x35, 0x43, 0x59, 0xA2}   # Vertigo 53, Mind Storm 67, Warp Creature 89, Weakness 162
SPELL_IDS = ("[53]", "[67]", "[89]", "[162]")

# (lo, hi, title, mode): mode "full" or "vust" (constant-excluded sibling bodies elided)
EXTENTS = [
    (0x53DB78, 0x53E9BA, "A. @Spelltargeting@ValidUnitSpellTarget, complete routine (TD32 bounds); "
     "bodies of sibling arms gated by a constant `sp` compare against a value outside "
     "{$35, $43, $59, $A2} are elided", "vust"),
    (0x53C714, 0x53C752, "B. @Spelltargeting@Immunitycheck, complete routine (TD32 bounds)", "full"),
    (0x40495C, 0x404976, "C. @System@Random, complete routine (TD32 bounds)", "full"),
    (0x404934, 0x404959, "D. @System@Randomize, complete routine (TD32 bounds)", "full"),
    (0x5C8E34, 0x5C8EFB, "E. @Spells@WarpCreatureEffect, complete routine (TD32 bounds)", "full"),
]
# INI loader blocks, one per spell-table byte flag read by extent A's tail (store offsets).
LOADER_FLAGS = [0x50, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A, 0x5B, 0x5C]
LOADER_SCAN = (0x62CC00, 0x62D5C0)

POINTER_GLOBALS = [0x709188, 0x708164, 0x6F0008]

class Img:
    def __init__(self) -> None:
        self.c = Caster(str(EXE))
        self.d = self.c.d
        procs = sorted((v[0], v[2], k) for k, v in self.c.procs.items())
        self.procs = procs
        self.starts = [p[0] for p in procs]
        self.by_va = {p[0]: p[2] for p in procs}
        self.data_names = self._data_symbols()

    def v2f(self, va: int) -> int:
        best = None
        for _n, sva, raw in self.c.sections:
            if sva + self.c.imagebase <= va:
                best = raw + va - self.c.imagebase - sva
        return best

    def f2v(self, fo: int) -> int:
        best = None
        for _n, sva, raw in self.c.sections:
            if raw <= fo:
                best = fo - raw + sva + self.c.imagebase
        return best

    def enclosing(self, va: int):
        i = bisect.bisect_right(self.starts, va) - 1
        if i >= 0 and self.procs[i][0] <= va < self.procs[i][0] + self.procs[i][1]:
            return self.procs[i]
        return None

    def _data_symbols(self) -> dict[int, str]:
        c, d, out = self.c, self.c.d, {}
        for st, _imod, lfo, cb in c.dirs:
            if st != SST_ALIGNSYM:
                continue
            o, end = c.base + lfo + 4, c.base + lfo + cb
            while o < end - 3:
                ln, ty = struct.unpack_from('<HH', d, o)
                if ln < 2:
                    break
                if ty in (0x0201, 0x0202):
                    off = struct.unpack_from('<I', d, o + 4)[0]
                    seg = struct.unpack_from('<H', d, o + 8)[0]
                    va, _ = c._addr(seg, off)
                    ni = struct.unpack_from('<I', d, o + 16)[0]
                    if 0 < ni < len(c.names):
                        out[va] = c.names[ni]
                o += 2 + ln
        return out

    def dword(self, va: int) -> int:
        return struct.unpack_from('<I', self.d, self.v2f(va))[0]

    def utf16(self, va: int) -> str:
        fo = self.v2f(va)
        n = struct.unpack_from('<I', self.d, fo - 4)[0]
        return self.d[fo:fo + 2 * n].decode('utf-16le')

    def shortstr(self, va: int) -> str:
        fo = self.v2f(va)
        n = self.d[fo]
        return self.d[fo + 1:fo + 1 + n].decode('latin1')

    def insns(self, lo: int, hi: int):
        fo = self.v2f(lo)
        return list(Cs(CS_ARCH_X86, CS_MODE_32).disasm(self.d[fo:fo + (hi - lo)], lo))


def target(i) -> int | None:
    m = re.fullmatch(r'0x([0-9a-f]+)', i.op_str)
    return int(m.group(1), 16) if m and (i.mnemonic.startswith('j') or i.mnemonic == 'call') else None


def fmt(img: Img, i, locs: dict[int, str]) -> str:
    op = i.op_str

    def sub(m):
        v = int(m.group(2), 0) * (-1 if m.group(1) == '-' else 1)
        return m.group(0) + (f'{{{locs[v]}}}' if v in locs else '')
    op = re.sub(r'ebp ([-+]) (0x[0-9a-f]+|\d+)', sub, op)
    note = ''
    t = target(i)
    if i.mnemonic == 'call' and t is not None:
        note = f'  ; {img.by_va.get(t, "?")}'
    return f'{i.address:06X}  {i.bytes.hex():<22} {i.mnemonic:<7} {op}{note}'


def loader_blocks(img: Img):
    lo, hi = LOADER_SCAN
    fo = img.v2f(lo)
    raw = img.d[fo:fo + (hi - lo)]
    k = raw.index(bytes.fromhex('6890e06200'))  # first `push $62E090`: a known instruction boundary
    ins = img.insns(lo + k, hi)
    blocks = []
    for off in LOADER_FLAGS:
        one = [i for i in ins if i.mnemonic == 'mov' and i.op_str == f'byte ptr [edx + eax*8 + {off:#x}], 1']
        zero = [i for i in ins if i.mnemonic == 'mov' and i.op_str == f'byte ptr [edx + eax*8 + {off:#x}], 0']
        if len(one) != 1 or len(zero) != 1:
            raise SystemExit(f'flag {off:#x}: stores {len(one)}/{len(zero)}')
        pushes = [i for i in ins if i.mnemonic == 'push' and i.op_str == '0x62e090'
                  and i.address < one[0].address]
        blocks.append((off, pushes[-1].address, zero[0].address + zero[0].size))
    return blocks


def main() -> None:
    img = Img()
    exe = img.d
    lines: list[str] = []
    w = lines.append
    w("# F347 Method B raw evidence packet")
    w("")
    w("Reproduce with `python .reviews/F347/extract_packet.py` (Capstone x86-32). All addresses are "
      "virtual addresses in the frozen `Caster.exe` below (image base `0x400000`). Disassembly is "
      "raw; the only annotations are TD32 local names in `{}` and TD32 procedure names of direct "
      "call targets. Derive every semantic claim from these bytes.")
    w("")
    w("## Frozen inputs")
    w("")
    w(f"- Binary `{EXE}`: size {len(exe)}; MD5 `{hashlib.md5(exe).hexdigest()}`; "
      f"SHA256 `{hashlib.sha256(exe).hexdigest()}`. CoM2 1.05.11; Warlord 1.5.12.9 ships the "
      "same file.")
    for b in BUILDS:
        p = SCRIPT_SRC / b / "spells.ini"
        w(f"- `{p.relative_to(ROOT).as_posix()}`: SHA256 `{hashlib.sha256(p.read_bytes()).hexdigest()}`")
    w("")
    w("### spells.ini sections (verbatim, `file:line`; each section ends where the next `[n]` begins)")
    w("")
    for b in BUILDS:
        sp = (SCRIPT_SRC / b / "spells.ini").read_text(encoding='latin1').splitlines()
        w(f"{b}:")
        w("```text")
        on = False
        for n, ln in enumerate(sp, 1):
            if ln.startswith('['):
                on = ln.strip() in SPELL_IDS
            if on:
                w(f"spells.ini {n}: {ln}")
        w("```")
    w("")
    w("## TD32 symbols")
    w("")
    for name in ("@Spelltargeting@ValidUnitSpellTarget", "@Spelltargeting@Immunitycheck",
                 "@System@Random", "@System@Randomize", "@Spells@WarpCreatureEffect"):
        va, _fo, ln, mod = img.c.procs[name]
        locs = ', '.join(f'[ebp{k:+#x}] {v}' for k, v in sorted(img.c.locals.get(name, {}).items()))
        w(f"- `{name}` `${va:06X}..${va + ln:06X}` (TD32 length `${ln:X}`, module {mod}); locals: {locs or 'none'}")
    w("")
    w("Globals. For `$709188` and `$708164` the instruction operand holds the address of a "
      "variable: value = the dword stored at the operand; name = the TD32 global data symbol at "
      "that value. `$6F0008` is addressed directly by extents C and D; its own TD32 name is given.")
    w("")
    for g in POINTER_GLOBALS:
        if g == 0x6F0008:
            w(f"- `${g:06X}` TD32 data symbol: `{img.data_names.get(g, '(no TD32 data symbol)')}`")
            continue
        v = img.dword(g)
        w(f"- `[${g:06X}]` -> `${v:08X}` `{img.data_names.get(v, '(no TD32 data symbol)')}`")
    w("")
    w("TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):")
    w("")
    consts = sorted({(n, v) for n, v in img.c.consts if n.startswith('@Sharedconstants@SPT')},
                    key=lambda x: -struct.unpack('<i', struct.pack('<I', x[1]))[0])
    w(', '.join(f"`{n.split('@')[-1]}={struct.unpack('<i', struct.pack('<I', v))[0]}`" for n, v in consts))
    w("")

    for tgt in (0x40495C, 0x5C8E34, 0x53C714):
        callers = []
        for m in re.finditer(b'\xe8', exe):
            fo = m.start()
            va = img.f2v(fo)
            if va is None or not 0x401000 <= va < 0x680000 or fo + 5 > len(exe):
                continue
            rel = struct.unpack_from('<i', exe, fo + 1)[0]
            if va + 5 + rel == tgt:
                p = img.enclosing(va)
                callers.append((va, p[2] if p else '?'))
        if tgt == 0x40495C:
            w(f"Direct callers of `${tgt:06X}`: a byte scan of `E8 rel32` in `$401000..$680000` finds "
              f"{len(callers)} sites (reconnaissance; not listed). Those inside "
              "`@Spells@WarpCreatureEffect`: " +
              ', '.join(f"`${va:06X}`" for va, n in callers if n == '@Spells@WarpCreatureEffect') + ".")
        else:
            w(f"Direct callers of `${tgt:06X}` (byte scan of `E8 rel32` in `$401000..$680000`; "
              "reconnaissance, indirect calls not covered): " +
              ', '.join(f"`${va:06X}` in `{n}`" for va, n in callers) + ".")
        w("")

    va0, _fo, ln0, _m = img.c.procs["@Spelltargeting@ValidUnitSpellTarget"]
    allins = img.insns(va0, va0 + ln0)
    spw = [i for i in allins if re.match(r'(byte|word|dword) ptr \[ebp - 0xc\],', i.op_str)
           and i.mnemonic not in ('cmp', 'test')]
    w("`sp` (`[ebp-$C]`) writes in the whole of `@Spelltargeting@ValidUnitSpellTarget` "
      "(coordinator scan of every instruction whose first operand is `[ebp-$C]`, excluding "
      "`cmp`/`test`): " +
      ', '.join(f"`${i.address:06X}` `{i.mnemonic} {i.op_str}`" for i in spw) +
      ". The elisions in extent A rely on this.")
    w("")

    disps: dict[int, str] = {}
    total = 0
    body: list[str] = []

    def emit(lo, hi, title, mode):
        nonlocal total
        p = img.enclosing(lo)
        locs = img.c.locals.get(p[2], {}) if p else {}
        ins = img.insns(lo, hi)
        if ins[-1].address + ins[-1].size != hi:
            raise SystemExit(f'extent {lo:#x}..{hi:#x} does not end on an instruction boundary')
        out: list[str] = []
        n = 0
        targets: dict[int, list[int]] = {}
        for i in ins:
            t = target(i)
            if t is not None and i.mnemonic != 'call':
                targets.setdefault(t, []).append(i.address)
        k = 0
        while k < len(ins):
            i = ins[k]
            if mode == 'vust':
                m = re.fullmatch(r'dword ptr \[ebp - 0xc\], (0x[0-9a-f]+|\d+)', i.op_str)
                nxt = ins[k + 1] if k + 1 < len(ins) else None
                if (i.mnemonic == 'cmp' and m and int(m.group(1), 0) not in KEEP_SP
                        and nxt is not None and nxt.mnemonic == 'jne' and target(nxt)
                        and target(nxt) > nxt.address):
                    end = target(nxt)
                    inner = [x for x in ins if nxt.address + nxt.size <= x.address < end]
                    outside = [s for x in inner for s in targets.get(x.address, [])
                               if not i.address <= s < end]
                    if inner and not outside:
                        out.append(fmt(img, i, locs))
                        out.append(fmt(img, nxt, locs))
                        n += 2
                        out.append(f"        ... elided `[${nxt.address + nxt.size:06X},${end:06X})`: "
                                   f"{len(inner)} instructions, reachable only through the "
                                   f"`jne` fall-through above (no branch from outside lands inside)")
                        k = ins.index(inner[-1]) + 1
                        continue
            out.append(fmt(img, i, locs))
            n += 1
            for mm in re.finditer(r'0x([0-9a-f]{6,8})\]', i.op_str):
                v = int(mm.group(1), 16)
                nm = name_disp(v)
                if nm and v >= 0x1AC1798:
                    disps[v] = nm
            k += 1
        total += n
        raw = exe[img.v2f(lo):img.v2f(hi)]
        body.extend([f"### {title}: `[${lo:06X},${hi:06X})` — {n} supplied instructions; "
                     f"SHA256 of the full range `{hashlib.sha256(raw).hexdigest()}`", "",
                     "```text", *out, "```", ""])

    for lo, hi, title, mode in EXTENTS:
        emit(lo, hi, title, mode)
    strs = set()
    for off, lo, hi in loader_blocks(img):
        emit(lo, hi, f"F-{off:02X}. INI loader block storing spell-table byte `+${off:02X}`", "full")
        for i in img.insns(lo, hi):
            if i.mnemonic in ('mov', 'push'):
                for mm in re.finditer(r'\b0x(62[0-9a-f]{4})\b', i.op_str):
                    strs.add(int(mm.group(1), 16))

    w("## Record displacements used")
    w("")
    w("Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form "
      "`[GD + idx*4 + disp]` after `idx := unit*$1E1` (the `dec`/`cmp $9C3F`/`inc` sequence is the "
      "checked `1..40000` bound) (stride `$1E1*4 = $784 = 1924` bytes). Names below come from "
      "`tools/caster_record_layout.py`, which lays out `unitT` from "
      "`Reference docs/Script source/CAS reference/Typedec.pas` under Delphi alignment "
      "(1,924 bytes). Two unit arrays exist: `U.` = calculated `Units` (disp base `$6426898`), "
      "`BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a "
      "reconstruction; check it against the offsets; a name derived from a displacement is wrong "
      "where the operand also carries a scaled sub-index. The tool indexes 1-based arrays.")
    w("")
    for v, nm in sorted(disps.items()):
        base = 0x6426898 if v >= 0x6426898 else 0x1AC1798
        w(f"- `${v:X}` = base + `${v - base:X}` -> `{nm}`")
    w("")
    td = (SCRIPT_SRC / "CAS reference" / "Typedec.pas").read_text(encoding='latin1').splitlines()
    w("`unitT` declaration lines holding the byte fields named above, verbatim from `Typedec.pas` "
      "(the layout tool places line 194's first field at `+$C1`; check the order against the "
      "offsets yourself):")
    w("")
    w("```text")
    for n in range(193, 200):
        w(f"Typedec.pas {n + 1}: {td[n]}")
    w("```")
    w("")
    w("Spell table: `[$708164]` points to the runtime spell table, stride `$17*8 = $B8`, bound "
      "`0..$190`. Its record declaration, verbatim from `Typedec.pas` (the offsets are not "
      "stated in the source; derive them under Delphi alignment and check them against the "
      "loader blocks F-xx, which store each byte):")
    w("")
    w("```text")
    s = next(n for n, ln in enumerate(td) if ln.startswith('Type SpellTableT'))
    for n in range(s, s + 30):
        w(f"Typedec.pas {n + 1}: {td[n]}")
        if td[n].strip() == 'end;':
            break
    w("```")
    w("")
    w("Reviewed boundary (not a derivation of the target): `Caster binary/F250.2.loader.evidence.md:41` "
      "records the INI loader storing `SpellTypeGroup` to dword `+$2C` of this table.")
    w("")
    w("UnicodeString literals referenced by the loader blocks:")
    w("")
    for s in sorted(strs):
        try:
            w(f"- `${s:06X}` `{img.utf16(s)!r}`")
        except Exception as e:  # noqa: BLE001
            w(f"- `${s:06X}` (not decodable as UnicodeString: {e})")
    w("")
    w("## Disassembly")
    w("")
    lines += body
    w("## Composition boundaries (not supplied, keep opaque)")
    w("")
    w("- Every callee not supplied above is opaque, including `$406EE0`/`$406EE8` (range and "
      "overflow error helpers), `$421D14`, `$409DE8`, the `ini` object's virtual `call [ebx+4]`, "
      "and every `@Castercore@*`, `@Combat@*` and `@Units@*` helper called from extent A.")
    w("- How the calculated `Units` record's immunity bytes are formed is owned by "
      "`@Units@RecalculateUnits` and is outside this packet: name it as a join, do not assume it.")
    w("- The loader blocks are fragments of a larger first loader; startup can select a "
      "cached `Spells.dat` instead (boundary: `Caster binary/F250.2.loader.evidence.md`). No other "
      "writer census of the spell-table flag bytes is supplied.")
    w("- The combat caller of `@Spells@WarpCreatureEffect`, and every caller of `@System@Random` "
      "other than extent E, are out of scope.")
    w("")
    w(f"Total supplied instructions: **{total}** (initial-packet limit 1,200).")
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F347" / "packet.md"
    out.write_text("\n".join(x.rstrip() for x in lines) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
