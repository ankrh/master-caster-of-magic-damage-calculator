"""Instrument: the F368 Method B coordinator reads this to reproduce the continuation evidence."""

from __future__ import annotations

import hashlib
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / ".reviews" / "F347"))
from extract_packet import Img, fmt, loader_blocks  # noqa: E402  (F347's reader, reused)

SCRIPT_SRC = ROOT / "Reference docs" / "Script source"
BUILDS = ("CoM2 1.05.11 base", "Warlord 1.5.12.9")
SLOTS = (2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 89, 93, 99, 125, 130, 131, 164, 168, 172, 173, 229)


def main() -> None:
    img = Img()
    L: list[str] = []
    w = L.append
    w("# F368 continuation evidence (answers to both agents' evidence requests)")
    w("")
    w("Same frozen `Caster.exe` as `packet.md`. Reproduce with "
      "`python .reviews/F368/extract_continuation.py`. Supplied identically to both derivation agents.")
    w("")
    w("Still not supplied (remain opaque boundaries, state results that depend on them as "
      "conditions): the IniFile object's virtual readers (`call [ebx+4]` for strings, "
      "`call [ebx+$C]` for integers) and which file the object reads; the cached `Spells.dat` "
      "path; `$421D14` (" + (img.by_va.get(0x421D14) or "no TD32 procedure symbol at that address") +
      "). The writers of `@Vars@Maxlevel`/`@Vars@MaxNormalLevel` are not supplied.")
    w("")
    w("## spells.ini sections for every spell id gated in `$0053DD31..$0053E5FF` and for [89] "
      "(verbatim, `file:line`; a section ends where the next `[n]` begins)")
    w("")
    for b in BUILDS:
        sp = (SCRIPT_SRC / b / "spells.ini").read_text(encoding='latin1').splitlines()
        w(f"{b}:")
        w("```text")
        on = False
        for n, ln in enumerate(sp, 1):
            m = re.match(r'\[(\d+)\]', ln)
            if m:
                on = int(m.group(1)) in SLOTS
            if on:
                w(f"spells.ini {n}: {ln}")
        w("```")
        w("")
    td = (SCRIPT_SRC / "CAS reference" / "Typedec.pas").read_text(encoding='latin1').splitlines()
    w("## Declarations (verbatim `Typedec.pas`)")
    w("")
    w("```text")
    for s in (36, 149):
        for n in range(s - 1, len(td)):
            w(f"Typedec.pas {n + 1}: {td[n]}")
            if td[n].strip() == 'end;':
                break
    s = next(n for n, ln in enumerate(td) if ln.startswith('Type SpellTableT'))
    for n in range(s, len(td)):
        w(f"Typedec.pas {n + 1}: {td[n]}")
        if td[n].strip() == 'end;':
            break
    w("```")
    w("")
    w("Spell table: `[$708164]` -> `@Vars@SpellTable`, stride `$17*8 = $B8`, index bound `0..$190`.")
    w("")
    w("## `@Vars@ExpToLevel` reference census (reconnaissance)")
    w("")
    w("Every instruction in `$401000..$680000` whose operand is the pointer variable `[$708200]` "
      "(which holds `@Vars@ExpToLevel`'s address), with the next instruction that uses the loaded "
      "register as a memory operand, classified as a store if that operand is the destination "
      "(coordinator byte scan and Capstone decode; not a derivation):")
    w("")
    d = img.d
    for m in re.finditer(re.escape(struct.pack('<I', 0x708200)), d):
        va = img.f2v(m.start())
        if va is None or not 0x401000 <= va < 0x680000:
            continue
        for back in (2, 1):
            ins = img.insns(va - back, va - back + 48)
            if ins and ins[0].address == va - back and '0x708200' in ins[0].op_str:
                break
        else:
            continue
        reg = ins[0].op_str.split(',')[0].strip()
        use = next((i for i in ins[1:] if re.search(r'\[' + reg + r'\b', i.op_str)), None)
        kind = '?'
        if use is not None:
            kind = 'store' if re.match(r'(dword|word|byte) ptr \[' + reg, use.op_str) and use.mnemonic in ('mov', 'add', 'sub', 'inc', 'dec') else 'read'
        p = img.enclosing(ins[0].address)
        w(f"- `${ins[0].address:06X}` in `{p[2] if p else '?'}`: {kind}"
          + (f" (`${use.address:06X}` `{use.mnemonic} {use.op_str}`)" if use is not None else ""))
    w("")
    extents = [
        (0x5FCFA8, 0x5FCFD1, "@Game@Max, complete routine (TD32 bounds)"),
        (0x62BD19, 0x62BD60, "INI loader block storing spell-table dword `+$2C`"),
        (0x62C49B, 0x62C4E5, "INI loader block storing spell-table dword `+$90`"),
    ]
    for off, lo, hi in loader_blocks(img):
        extents.append((lo, hi, f"INI loader block storing spell-table byte `+${off:02X}`"))
    extents.append((0x62D4A7, 0x62D530, "INI loader block storing spell-table byte `+$5D`"))
    strs: set[int] = set()
    total = 0
    body: list[str] = []
    for lo, hi, title in extents:
        p = img.enclosing(lo)
        locs = img.c.locals.get(p[2], {}) if p and p[2] == '@Game@Max' else {}
        ins = img.insns(lo, hi)
        if ins[-1].address + ins[-1].size != hi:
            raise SystemExit(f'extent {lo:#x}..{hi:#x} does not end on an instruction boundary')
        for i in ins:
            for mm in re.finditer(r'\b0x(62[0-9a-f]{4})\b', i.op_str):
                if i.mnemonic in ('mov', 'push'):
                    strs.add(int(mm.group(1), 16))
        total += len(ins)
        raw = d[img.v2f(lo):img.v2f(hi)]
        encl = f" (inside `{p[2]}`)" if p else ""
        body.extend([f"### {title}{encl}: `[${lo:06X},${hi:06X})` — {len(ins)} instructions; "
                     f"SHA256 `{hashlib.sha256(raw).hexdigest()}`", "", "```text",
                     *[fmt(img, i, locs) for i in ins], "```", ""])
    w("## UnicodeString literals referenced by the loader blocks")
    w("")
    for s in sorted(strs):
        try:
            w(f"- `${s:06X}` `{img.utf16(s)!r}`")
        except Exception as e:  # noqa: BLE001
            w(f"- `${s:06X}` (not decodable as UnicodeString: {e})")
    w("")
    w("In the loader blocks `[ebp-4]` is the loop's spell index and `$421D14` converts it to the "
      "section-name string passed in `edx` (opaque; the section headers above are `[n]`).")
    w("")
    w("## Disassembly")
    w("")
    L += body
    w(f"Total continuation instructions: **{total}** (packet 778; combined limit 1,800).")
    if total + 778 > 1800:
        raise SystemExit(f"combined limit exceeded: {total + 778}")
    out = ROOT / ".reviews" / "F368" / "continuation.md"
    out.write_text("\n".join(x.rstrip() for x in L) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
