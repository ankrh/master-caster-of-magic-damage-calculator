"""Instrument: the F346 Method B coordinator reads this to reproduce the evidence packet."""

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

# (lo, hi, title, mode): mode "full" or "vust" (constant-excluded sibling bodies elided)
EXTENTS = [
    (0x5C4070, 0x5C4326, "A. @Spells@ChaosChannelsEffect, complete routine (TD32 bounds)", "full"),
    (0x53DB78, 0x53E9BA, "B. @Spelltargeting@ValidUnitSpellTarget, complete routine (TD32 bounds); "
     "bodies of sibling arms gated by a constant `sp` compare other than $5D are elided", "vust"),
    (0x5C47E4, 0x5C4AE0, "C1. @Spells@SpellEffect entry, Power Link pass and first type gate", "full"),
    (0x5C4C75, 0x5C4D2A, "C2. @Spells@SpellEffect: `sp=$2B` arm and the second type gate", "full"),
    (0x5C503C, 0x5C5085, "C3. @Spells@SpellEffect: `sp=$5D` arm and its `$AD` sibling", "full"),
    (0x5C84B5, 0x5C8578, "C4. @Spells@SpellEffect common tail through the script hook call", "full"),
    (0x58BABF, 0x58BAD4, "D. @Scripts@Run: the script-command caller of $5C4070", "full"),
    (0x6341BB, 0x6341D7, "E1. INI loader: the CCRangedFBAllowed store", "full"),
    (0x635460, 0x6354A6, "E2. INI loader: the OverlandSpellEffect script store", "full"),
]

POINTER_GLOBALS = [0x709188, 0x708164, 0x70802C, 0x708F6C, 0x709068, 0x709B54, 0x707F58,
                   0x7085B8, 0x7082F8, 0x709E54, 0x7096E4, 0x708668, 0x707F3C, 0x708ED8,
                   0x70A1D0]
STRINGS_UTF16 = [0x63B1EC, 0x63B3FC, 0x63CAF0, 0x63D310, 0x63D2F4]
STRINGS_SCRIPTVAR = [0x5C8D78, 0x5C8D7C, 0x5C8D80, 0x5C8D90, 0x5C8DA4, 0x5C8DB4, 0x5C8DC4,
                     0x5C8DD4]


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


def main() -> None:
    img = Img()
    exe = img.d
    lines: list[str] = []
    w = lines.append
    w("# F346 Method B raw evidence packet")
    w("")
    w("Reproduce with `python .reviews/F346/extract_packet.py` (Capstone x86-32). All addresses are "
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
        for fn in ("MODDING.INI", "spells.ini"):
            p = SCRIPT_SRC / b / fn
            w(f"- `{p.relative_to(ROOT).as_posix()}`: SHA256 `{hashlib.sha256(p.read_bytes()).hexdigest()}`")
    w("")
    w("### INI lines (verbatim, `file:line`)")
    w("")
    for b in BUILDS:
        mod = (SCRIPT_SRC / b / "MODDING.INI").read_text(encoding='latin1').splitlines()
        sp = (SCRIPT_SRC / b / "spells.ini").read_text(encoding='latin1').splitlines()
        w(f"{b}:")
        w("```text")
        sect = ''
        for n, ln in enumerate(mod, 1):
            if ln.startswith('['):
                sect = f'{n}: {ln}'
            if ln.strip().lower().startswith(('ccrangedfballowed=', 'overlandspelleffect=')):
                w(f"MODDING.INI {sect}")
                w(f"MODDING.INI {n}: {ln}")
        on = False
        for n, ln in enumerate(sp, 1):
            if ln.startswith('['):
                on = ln.strip() == '[93]'
            if on:
                w(f"spells.ini {n}: {ln}")
        w("```")
    w("")
    w("## TD32 symbols")
    w("")
    for name in ("@Spells@ChaosChannelsEffect", "@Spelltargeting@ValidUnitSpellTarget",
                 "@Spells@SpellEffect", "@Scripts@Run", "@Castercore@ValidUnitSpellTarget"):
        va, _fo, ln, mod = img.c.procs[name]
        locs = ', '.join(f'[ebp{k:+#x}] {v}' for k, v in sorted(img.c.locals.get(name, {}).items()))
        w(f"- `{name}` `${va:06X}..${va + ln:06X}` (TD32 length `${ln:X}`, module {mod}); locals: {locs or 'none'}")
    w("")
    w("Pointer globals (the instruction operand holds the address of a variable). Value = the "
      "dword stored at the operand; name = the TD32 global data symbol at that value:")
    w("")
    for g in POINTER_GLOBALS:
        v = img.dword(g)
        w(f"- `[${g:06X}]` -> `${v:08X}` `{img.data_names.get(v, '(no TD32 data symbol)')}`")
    w("")
    w("TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):")
    w("")
    consts = sorted({(n, v) for n, v in img.c.consts if n.startswith('@Sharedconstants@SPT')},
                    key=lambda x: -struct.unpack('<i', struct.pack('<I', x[1]))[0])
    w(', '.join(f"`{n.split('@')[-1]}={struct.unpack('<i', struct.pack('<I', v))[0]}`" for n, v in consts))
    w("")
    w("Strings referenced by supplied code:")
    w("")
    for s in STRINGS_UTF16:
        w(f"- `${s:06X}` UnicodeString `{img.utf16(s)!r}`")
    for s in STRINGS_SCRIPTVAR:
        fo = img.v2f(s)
        w(f"- `${s:06X}` raw `{img.d[fo:fo + 20].hex(' ')}` (as ShortString: `{img.shortstr(s)!r}`)")
    w("")

    # direct-call census
    text = img.c.sections[0]
    w("## Direct callers of `$5C4070`")
    w("")
    callers = []
    for m in re.finditer(b'\xe8', exe):
        fo = m.start()
        va = img.f2v(fo)
        if va is None or not 0x401000 <= va < 0x680000 or fo + 5 > len(exe):
            continue
        rel = struct.unpack_from('<i', exe, fo + 1)[0]
        if va + 5 + rel == 0x5C4070:
            p = img.enclosing(va)
            callers.append(f"`${va:06X}` in `{p[2] if p else '?'}`")
    w("Byte scan of `E8 rel32` in `$401000..$680000` resolving to `$5C4070` (reconnaissance; "
      "indirect calls are not covered): " + ', '.join(callers) + ".")
    w("")

    # displacement table
    disps: dict[int, str] = {}
    total = 0
    body: list[str] = []
    for lo, hi, title, mode in EXTENTS:
        p = img.enclosing(lo)
        locs = img.c.locals.get(p[2], {}) if p else {}
        ins = img.insns(lo, hi)
        if ins[-1].address + ins[-1].size != hi:
            raise SystemExit(f'extent {lo:#x}..{hi:#x} does not end on an instruction boundary')
        out: list[str] = []
        n = 0
        if mode == 'vust':
            # inbound targets from the whole routine
            targets: dict[int, list[int]] = {}
            for i in ins:
                t = target(i)
                if t is not None and i.mnemonic != 'call':
                    targets.setdefault(t, []).append(i.address)
            k = 0
            while k < len(ins):
                i = ins[k]
                m = re.fullmatch(r'dword ptr \[ebp - 0xc\], (0x[0-9a-f]+|\d+)', i.op_str)
                nxt = ins[k + 1] if k + 1 < len(ins) else None
                if (i.mnemonic == 'cmp' and m and int(m.group(1), 0) != 0x5D and nxt is not None
                        and nxt.mnemonic == 'jne' and target(nxt) and target(nxt) > nxt.address):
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
                    if nm:
                        disps[v] = nm
                k += 1
        else:
            for i in ins:
                out.append(fmt(img, i, locs))
                n += 1
                for mm in re.finditer(r'0x([0-9a-f]{6,8})\]', i.op_str):
                    v = int(mm.group(1), 16)
                    nm = name_disp(v)
                    if nm:
                        disps[v] = nm
        total += n
        raw = exe[img.v2f(lo):img.v2f(hi)]
        body += [f"### {title}: `[${lo:06X},${hi:06X})` — {n} supplied instructions; "
                 f"SHA256 of the full range `{hashlib.sha256(raw).hexdigest()}`", "",
                 "```text", *out, "```", ""]
    w("## Record displacements used")
    w("")
    w("Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form "
      "`[GD + idx*4 + disp]` after `idx := unit*$1E1` (the `dec`/`cmp $9C3F`/`inc` sequence is the checked `1..40000` bound) (stride `$1E1*4 = $784 = 1924` bytes). "
      "Names below come from `tools/caster_record_layout.py`, which lays out `unitT` from "
      "`Reference docs/Script source/CAS reference/Typedec.pas` under Delphi alignment "
      "(1,924 bytes). Two unit arrays exist: `U.` = calculated `Units` (disp base `$6426898`), "
      "`BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a "
      "reconstruction; check it against the offsets; a name derived from a displacement is wrong where the operand also carries a scaled sub-index. `EncCCBreath=33`, `EncCCFlight=34`, "
      "`EncCCArmor=35` are from `SharedConstants.pas:768-770`; the tool indexes 1-based arrays.")
    w("")
    for v, nm in sorted(disps.items()):
        base = 0x6426898 if v >= 0x6426898 else 0x1AC1798
        w(f"- `${v:X}` = base + `${v - base:X}` -> `{nm}`")
    w("")
    w("`sp` (`[ebp-$C]`) in `@Spelltargeting@ValidUnitSpellTarget` has exactly one write in the "
      "whole routine, at `$53DB7E` (a full-routine scan by the coordinator); the elisions in "
      "extent B rely on that.")
    w("")
    w("Spell table: `[$708164]` points to the runtime spell table, stride `$17*8 = $B8`, bound "
      "`0..$190`. Reviewed boundary (not a Chaos Channels derivation): "
      "`Caster binary/F250.2.loader.evidence.md:41` records the INI loader storing `SpellTypeGroup` "
      "to dword `+$2C` of this table.")
    w("")
    w("## Disassembly")
    w("")
    lines += body
    w("## Composition boundaries (not supplied, keep opaque)")
    w("")
    w("- `@Units@RecalculateUnit` (`$5A8BD8`), `@Units@RecalculateUnits` (`$599920`), "
      "`@Scripts@SetScriptNumVar` (`$590CF0`), `@Scripts@RunScript` (`$582C14`), "
      "`@System@Random` (`$40495C`, Delphi `Random(Range)`), `@Scripts@GetIntVal`, "
      "`@Spells@TimeStop`, `@Spells@OverlandBaseCost`, `@Spells@SpellIDToUnitEnchantment`, "
      "`@Spelltargeting@Immunitycheck`, `@Combat@Iscombat` and the `$406EE0`/`$406EE8` range and "
      "overflow error helpers are not supplied. How the calculated `Units` enchantment array is "
      "formed from `BaseUnits` layers is owned by `RecalculateUnits` and is outside this packet: "
      "name it as a join, do not assume it.")
    w("- The `ini` object's virtual calls (`call [ebx+4]`, `call [ebx+$C]`) are not decoded here; "
      "infer only what the arguments and the store show.")
    w("- The command-name dispatch into `$58BABF` (a case table inside `@Scripts@Run`) is not "
      "supplied. The base CoM2 creation script that uses the command is "
      "`Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS`; the line "
      "`IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}` is quoted from it.")
    w("- The combat caller `$5CB1A1` in `@Spells@CombatSpellEffect` is out of scope.")
    w("")
    w(f"Total supplied instructions: **{total}** (initial-packet limit 1,200).")
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F346" / "packet.md"
    out.write_text("\n".join(x.rstrip() for x in lines) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
