"""Instrument: the F368 Method B coordinator reads this to reproduce the evidence packet."""

from __future__ import annotations

import hashlib
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / ".reviews" / "F347"))
sys.path.insert(0, str(ROOT / "tools"))
from extract_packet import EXE, Img, fmt, target  # noqa: E402  (F347's reader, reused)
from annotate_caster_disasm import name_disp  # noqa: E402

SCRIPT_SRC = ROOT / "Reference docs" / "Script source"
BUILDS = ("CoM2 1.05.11 base", "Warlord 1.5.12.9")
SLOTS = (2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 93, 99, 125, 130, 131, 164, 168, 172, 173, 229)

EXTENTS = [
    (0x53DB78, 0x53E5FF, "A. @Spelltargeting@ValidUnitSpellTarget, from the routine's TD32 start "
     "to the `Immunitycheck` call site (every instruction; nothing elided)"),
    (0x5B9C54, 0x5B9C6A, "B. @Combat@Iscombat, complete routine (TD32 bounds)"),
    (0x5ECB4C, 0x5ECBC4, "C. @Game@CanHealNaturally, complete routine (TD32 bounds)"),
    (0x633A20, 0x633AB4, "D. fragment of @Init@GameInitialize: the loop storing `@Vars@ExpToLevel`"),
]
POINTER_GLOBALS = [0x709188, 0x708164, 0x708200, 0x708324, 0x708968, 0x708A14, 0x708518]
STRINGS = [0x63AA84, 0x639CEC]


def main() -> None:
    img = Img()
    exe = img.d
    lines: list[str] = []
    w = lines.append
    w("# F368 Method B raw evidence packet")
    w("")
    w("Reproduce with `python .reviews/F368/extract_packet.py` (Capstone x86-32). All addresses are "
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
        for f in ("spells.ini", "MODDING.INI"):
            p = SCRIPT_SRC / b / f
            w(f"- `{p.relative_to(ROOT).as_posix()}`: SHA256 `{hashlib.sha256(p.read_bytes()).hexdigest()}`")
    w("")
    w("### Spell names (verbatim `Name=` line of each `[n]` section, `file:line`)")
    w("")
    w("Names are supplied only for the spell ids that appear as an immediate `sp` compare between "
      "`$0053DD31` and `$0053E5FF`.")
    w("")
    w("```text")
    for b in BUILDS:
        sp = (SCRIPT_SRC / b / "spells.ini").read_text(encoding='latin1').splitlines()
        cur = None
        for n, ln in enumerate(sp, 1):
            m = re.match(r'\[(\d+)\]', ln)
            if m:
                cur = int(m.group(1))
            elif cur in SLOTS and ln.startswith('Name='):
                w(f"{b}/spells.ini {n}: [{cur}] {ln}")
    w("```")
    w("")
    w("### MODDING.INI `[Gameplay]` experience keys (verbatim, `file:line`)")
    w("")
    w("```text")
    for b in BUILDS:
        md = (SCRIPT_SRC / b / "MODDING.INI").read_text(encoding='latin1').splitlines()
        sec = None
        for n, ln in enumerate(md, 1):
            if ln.startswith('['):
                sec = ln.strip()
                if sec == '[Gameplay]':
                    w(f"{b}/MODDING.INI {n}: {ln}")
            elif sec == '[Gameplay]' and re.match(r'(ExpForLevel\d+|AbsoluteMaxLevel|MaxNormalLevel|MaxLevel)\s*=', ln, re.I):
                w(f"{b}/MODDING.INI {n}: {ln}")
    w("```")
    w("")
    w("## TD32 symbols")
    w("")
    for name in ("@Spelltargeting@ValidUnitSpellTarget", "@Combat@Iscombat", "@Game@CanHealNaturally",
                 "@Init@GameInitialize"):
        va, _fo, ln, mod = img.c.procs[name]
        locs = ', '.join(f'[ebp{k:+#x}] {v}' for k, v in sorted(img.c.locals.get(name, {}).items()))
        if name == "@Init@GameInitialize":
            locs = '(not listed; only extent D of this routine is supplied)'
        w(f"- `{name}` `${va:06X}..${va + ln:06X}` (TD32 length `${ln:X}`, module {mod}); locals: {locs or 'none'}")
    w("")
    w("Globals. Each operand below holds the address of a variable: value = the dword stored at "
      "the operand; name = the TD32 global data symbol at that value.")
    w("")
    for g in POINTER_GLOBALS:
        v = img.dword(g)
        w(f"- `[${g:06X}]` -> `${v:08X}` `{img.data_names.get(v, '(no TD32 data symbol)')}`")
    w("")
    c = img.dword(0x708968)
    w(f"`@Constants@ExpToLevelC` (`${c:06X}`, `.data`, initialised in the file): the 20 dwords from "
      "its address, in order: " + ", ".join(str(img.dword(c + 4 * k)) for k in range(20)) + ".")
    w("")
    w("UnicodeString literals used by extent D: " +
      "; ".join(f"`${s:06X}` `{img.utf16(s)!r}`" for s in STRINGS) + ". `$421D14` is not named by TD32; "
      "`@System@@UStrCat3` is `$409C50`. The IniFile object's virtual `call [ebx+$C]` is opaque.")
    w("")
    w("TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):")
    w("")
    consts = sorted({(n, v) for n, v in img.c.consts if n.startswith('@Sharedconstants@SPT')},
                    key=lambda x: -struct.unpack('<i', struct.pack('<I', x[1]))[0])
    w(', '.join(f"`{n.split('@')[-1]}={struct.unpack('<i', struct.pack('<I', v))[0]}`" for n, v in consts))
    w("")

    va0, _fo, ln0, _m = img.c.procs["@Spelltargeting@ValidUnitSpellTarget"]
    allins = img.insns(va0, va0 + ln0)
    spw = [i for i in allins if re.match(r'(byte|word|dword) ptr \[ebp - 0xc\],', i.op_str)
           and i.mnemonic not in ('cmp', 'test')]
    w("`sp` (`[ebp-$C]`) writes in the whole of `@Spelltargeting@ValidUnitSpellTarget` "
      "(coordinator scan of every instruction whose first operand is `[ebp-$C]`, excluding "
      "`cmp`/`test`): " + ', '.join(f"`${i.address:06X}` `{i.mnemonic} {i.op_str}`" for i in spw) + ".")
    w("")
    inb = []
    for i in allins:
        t = target(i)
        if (t is not None and i.mnemonic != 'call' and 0x53DD31 <= t < 0x53E5FF
                and not 0x53DD31 <= i.address < 0x53E5FF):
            inb.append(f"`${i.address:06X}` {i.mnemonic} -> `${t:06X}`")
    w("Inbound branches into `$0053DD31..$0053E5FF` from elsewhere in the routine (Capstone scan; "
      "`tools/annotate_caster_disasm.py <exe> 0x53DD31 0x8CE --inbound` agrees and finds no branch "
      "straddling the range): " + ', '.join(inb) + ".")
    w("")

    disps: dict[int, str] = {}
    total = 0
    body: list[str] = []
    for lo, hi, title in EXTENTS:
        p = img.enclosing(lo)
        locs = img.c.locals.get(p[2], {}) if p and p[2] != "@Init@GameInitialize" else {}
        ins = img.insns(lo, hi)
        if ins[-1].address + ins[-1].size != hi:
            raise SystemExit(f'extent {lo:#x}..{hi:#x} does not end on an instruction boundary')
        out = []
        for i in ins:
            out.append(fmt(img, i, locs))
            for mm in re.finditer(r'0x([0-9a-f]{6,8})\]', i.op_str):
                v = int(mm.group(1), 16)
                nm = name_disp(v)
                if nm and v >= 0x1AC1798:
                    disps[v] = nm
        total += len(ins)
        raw = exe[img.v2f(lo):img.v2f(hi)]
        body.extend([f"### {title}: `[${lo:06X},${hi:06X})` — {len(ins)} instructions; "
                     f"SHA256 `{hashlib.sha256(raw).hexdigest()}`", "", "```text", *out, "```", ""])

    w("## Record displacements used")
    w("")
    w("Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form "
      "`[GD + idx*4 + disp]` after `idx := unit*$1E1` (stride `$1E1*4 = $784 = 1924` bytes). Names "
      "below come from `tools/caster_record_layout.py`, which lays out `unitT` from `Typedec.pas` "
      "under Delphi alignment. Two unit arrays exist: `U.` = calculated `Units` (disp base "
      "`$6426898`), `BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a "
      "reconstruction: check it against the offsets and the declaration below. A name derived from "
      "a displacement is wrong where the operand also carries a register sub-index (it then names "
      "one array element too low). The tool indexes 1-based arrays.")
    w("")
    for v, nm in sorted(disps.items()):
        base = 0x6426898 if v >= 0x6426898 else 0x1AC1798
        w(f"- `${v:X}` = base + `${v - base:X}` -> `{nm}`")
    w("")
    td = (SCRIPT_SRC / "CAS reference" / "Typedec.pas").read_text(encoding='latin1').splitlines()
    sc = (SCRIPT_SRC / "CAS reference" / "SharedConstants.pas").read_text(encoding='latin1').splitlines()
    w("Declarations, verbatim (`SharedConstants.pas`:22, :29; `Typedec.pas`:147 and the whole "
      "`unitT` record). Offsets are not stated in the source: derive them under Delphi alignment "
      "and check them against the displacements.")
    w("")
    w("```text")
    for n in (22, 29):
        w(f"SharedConstants.pas {n}: {sc[n - 1]}")
    w(f"Typedec.pas 147: {td[146]}")
    s = next(n for n, ln in enumerate(td) if ln.startswith('type unitT'))
    for n in range(s, len(td)):
        w(f"Typedec.pas {n + 1}: {td[n]}")
        if td[n].strip() == 'end;':
            break
    w("```")
    w("")
    w("Header constants, verbatim (`SharedConstants.pas`:734-798 enchantment flags, :940-964 races). "
      "Header prose is a naming lead, not a derivation; the bytes decide which index is read.")
    w("")
    w("```text")
    for n in list(range(734, 799)) + list(range(940, 965)):
        if sc[n - 1].strip():
            w(f"SharedConstants.pas {n}: {sc[n - 1]}")
    w("```")
    w("")
    w("## Disassembly")
    w("")
    lines += body
    w("## Composition boundaries (not supplied, keep opaque)")
    w("")
    w("- `$0053E5FF..$0053E9BA` (the unit-target tail after the `Immunitycheck` call) and "
      "`@Spells@SpellIDToUnitEnchantment` are not supplied as disassembly; their merged "
      "reconstruction is in `context-F347.evidence.md` (context from an earlier reviewed package; "
      "it does not reconstruct any arm gated by a constant `sp` outside {53, 67, 89, 162}).")
    w("- Every callee not supplied is opaque: `$406EE0`/`$406EE8`, `$421D14`, `$409C50`, "
      "`@Game@Max` `$5FCFA8`, the IniFile virtual `call [ebx+$C]`.")
    w("- How the calculated `Units` record's bytes and the `BaseUnits` record's bytes are formed, "
      "and who writes `@Vars@CombatPlane`, `@Vars@Maxlevel` and `@Vars@MaxNormalLevel`, is outside "
      "this packet: name each as a join, do not assume it.")
    w("- Which INI file the IniFile object of extent D reads is not supplied; the key and section "
      "strings and the shipped `MODDING.INI` lines are.")
    w("- Callers of `ValidUnitSpellTarget` and what they do with a nonzero result are out of scope.")
    w("")
    w(f"Total supplied instructions: **{total}** (initial-packet limit 1,200).")
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F368" / "packet.md"
    out.write_text("\n".join(x.rstrip() for x in lines) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")

    # Coordinator census (stdout only, not in the packet): constant-sp arms in $53DD31..$53E5FF.
    ins = [i for i in allins if 0x53DD31 <= i.address < 0x53E5FF]
    arms = []
    for k, i in enumerate(ins[:-1]):
        m = re.fullmatch(r'dword ptr \[ebp - 0xc\], (0x[0-9a-f]+|\d+)', i.op_str)
        nx = ins[k + 1]
        if i.mnemonic == 'cmp' and m and nx.mnemonic == 'jne' and target(nx) > nx.address:
            b = [x for x in ins if nx.address + nx.size <= x.address < target(nx)]
            arms.append((int(m.group(1), 0), nx.address + nx.size, target(nx), len(b)))
    for sp, lo, hi, n in arms:
        print(f"arm sp={sp:3d} [{lo:06X},{hi:06X}) {n}")
    print(len(arms), "arms,", sum(a[3] for a in arms), "body instructions,",
          len({a[0] for a in arms}), "distinct sp")


if __name__ == "__main__":
    main()
