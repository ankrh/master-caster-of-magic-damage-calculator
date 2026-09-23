"""Instrument: the F347 Method B coordinator reads this to reproduce the continuation evidence."""

from __future__ import annotations

import hashlib
import re
import struct
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extract_packet import ROOT, Img, fmt  # noqa: E402

EXTENTS = [
    (0x5C2F24, 0x5C2FA1, "@Spells@SpellIDToUnitEnchantment, complete routine (TD32 length $7D)"),
    (0x62D4A7, 0x62D530, "INI loader block storing spell-table byte `+$5D` (the gap between F-5B and F-5C)"),
    (0x645824, 0x64583C, "@Castercore@SetAutoMode, complete routine (TD32 length $18)"),
    (0x64583C, 0x645854, "@Castercore@GetAutoMode, complete routine (TD32 length $18)"),
]
CAS = ROOT / "Reference docs" / "Script source" / "CAS reference"


def census(img: Img, disp: int) -> Counter:
    c: Counter = Counter()
    for m in re.finditer(re.escape(struct.pack('<I', disp)), img.d):
        va = img.f2v(m.start())
        if va is None or not 0x401000 <= va < 0x680000:
            continue
        p = img.enclosing(va)
        c[p[2] if p else '?'] += 1
    return c


def main() -> None:
    img = Img()
    d = img.d
    L: list[str] = []
    w = L.append
    w("# F347 continuation evidence (answers to both agents' evidence requests)")
    w("")
    w("Same frozen `Caster.exe` as `packet.md`. Reproduce with "
      "`python .reviews/F347/extract_continuation.py`. Supplied identically to both derivation agents.")
    w("")
    w("Not supplied (remain opaque boundaries): the IniFile virtual reader behind `call [ebx+4]`, "
      "the body of `$409DE8`, and the cached `Spells.dat` path. `$409DE8` is TD32 `"
      + img.by_va.get(0x409DE8, '?') + "`; `$421D14` is TD32 `" + img.by_va.get(0x421D14, '?') + "`.")
    w("")
    w("## Global names")
    w("")
    v = img.dword(0x70969C)
    w(f"- `[$70969C]` -> `${v:08X}` `{img.data_names.get(v, '(no TD32 data symbol)')}` "
      "(the operand holds the address of the variable; `Immunitycheck` reads `[that address + $4594]`).")
    g = img.dword(0x709188)
    w(f"- `[$709188]` -> `${g:08X}` `{img.data_names.get(g, '(no TD32 data symbol)')}`; "
      "`Immunitycheck` reads the byte at that address `+ $AFB8417`.")
    w("")
    w("### Census of other code using the same displacements (reconnaissance)")
    w("")
    w("Byte scan of `$401000..$680000` for each 4-byte displacement, grouped by enclosing TD32 "
      "procedure. A hit is a byte match, not a decoded operand; the base register is not checked.")
    w("")
    w(f"- `$00004594`: {dict(census(img, 0x4594))}")
    for k, lbl in ((8, 'the `Immunitycheck` byte'), (0, None), (1, None), (7, None), (9, None),
                   (101, None), (105, None)):
        c = census(img, 0xAFB840F + k)
        w(f"- `${0xAFB840F + k:X}` (= `$AFB840F + {k}`){' — ' + lbl if lbl else ''}: {dict(c)}")
    w("")
    total = 0
    for lo, hi, title in EXTENTS:
        p = img.enclosing(lo)
        locs = img.c.locals.get(p[2], {}) if p else {}
        ins = img.insns(lo, hi)
        if ins[-1].address + ins[-1].size != hi:
            raise SystemExit(f'{lo:#x}..{hi:#x} not on an instruction boundary')
        total += len(ins)
        raw = d[img.v2f(lo):img.v2f(hi)]
        w(f"## {title}: `[${lo:06X},${hi:06X})` — {len(ins)} instructions; SHA256 "
          f"`{hashlib.sha256(raw).hexdigest()}`")
        w("")
        w(f"Enclosing TD32 procedure: `{p[2] if p else '?'}`; locals: "
          + (', '.join(f'[ebp{k:+#x}] {v}' for k, v in sorted(locs.items())) or 'none'))
        w("")
        w("```text")
        L.extend(fmt(img, i, locs) for i in ins)
        w("```")
        w("")
    w(f"- `$62E5EC` UnicodeString `{img.utf16(0x62E5EC)!r}` (key literal of the `+$5D` block)")
    w("")
    ev = (ROOT / "Reference docs" / "Caster binary" / "F250.2.loader.evidence.md").read_text(
        encoding='utf-8').splitlines()
    w("Reviewed boundary (existing project evidence, not re-derived here), quoted verbatim:")
    w("")
    w("```text")
    for n in (39, 40, 41, 42):
        w(f"F250.2.loader.evidence.md:{n}: {ev[n - 1]}")
    w("```")
    w("")
    td = (CAS / "Typedec.pas").read_text(encoding='latin1').splitlines()
    sc = (CAS / "SharedConstants.pas").read_text(encoding='latin1').splitlines()

    def quote(lines, a, b, name):
        w("```text")
        for n in range(a, b + 1):
            w(f"{name} {n}: {lines[n - 1]}")
        w("```")
        w("")

    w("## Source headers (declarations, not reconstructions; the headers are a minor version "
      "behind the binary, so check any computed offset against an executable anchor)")
    w("")
    w("`SharedConstants.pas` constants:")
    w("")
    quote(sc, 1, 60, "SharedConstants.pas")
    w("`Typedec.pas` `EnchFlagT` and the whole `unitT` declaration:")
    w("")
    quote(td, 147, 147, "Typedec.pas")
    s = next(n for n, ln in enumerate(td, 1) if ln.startswith('type unitT'))
    e = next(n for n in range(s, len(td)) if td[n - 1].strip().lower() == 'end;')
    quote(td, s, e, "Typedec.pas")
    w("`Typedec.pas` records used by `GameDataType` after its `Units` field, `GameDataType` itself, "
      "and `CombatdataT`:")
    w("")
    for start in ('type EventT', 'Type LairT', 'Type CityT', 'Type GameDataType', 'type CombatdataT'):
        s = next(n for n, ln in enumerate(td, 1) if ln.strip().startswith(start))
        e = next(n for n in range(s, len(td)) if td[n - 1].strip().lower() == 'end;')
        quote(td, s, e, "Typedec.pas")
    w("Executable anchors for the `GameDataType` tail: the packet's operand displacements put "
      "`BaseUnits[u]` at `GD + $1AC1798 + u*$784` and `Units[u]` at `GD + $6426898 + u*$784`.")
    w("")
    man = (ROOT / "Reference docs" / "CoM2manual.html").read_text(encoding='latin1').splitlines()
    w("## Prose context (manual; prose does not outrank bytes and is not evidence of any offset)")
    w("")
    w("Tag-stripped lines from `Reference docs/CoM2manual.html`, quoted because they name a "
      "setting; use them only as a naming lead, labelled as such:")
    w("")
    w("```text")
    for n in list(range(7641, 7651)) + list(range(8469, 8472)) + list(range(11368, 11373)):
        t = re.sub(r'<[^>]*>', '', man[n - 1]).strip()
        if t:
            w(f"CoM2manual.html {n}: {t}")
    w("```")
    w("")
    w(f"Supplied instructions in this continuation: **{total}** (packet 946; total "
      f"{946 + total}, limit 1,800).")
    out = ROOT / ".reviews" / "F347" / "continuation.md"
    out.write_text("\n".join(x.rstrip() for x in L) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
