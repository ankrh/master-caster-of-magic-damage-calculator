"""Instrument: the F346 Method B coordinator reads this to reproduce the continuation evidence."""

from __future__ import annotations

import hashlib
import re
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extract_packet import ROOT, Img, fmt  # noqa: E402

EXTENTS = [
    (0x5C2F24, 0x5C2FA1, "@Spells@SpellIDToUnitEnchantment, complete routine (TD32 length $7D)"),
    (0x62D4A7, 0x62D530, "@Init@LoadSpellsINI: the spell-table +$5D store"),
    (0x5A8BD8, 0x5A8C6B, "@Units@RecalculateUnit, complete routine (TD32 length $93)"),
    (0x53C714, 0x53C752, "@Spelltargeting@Immunitycheck, complete routine (TD32 length $3E)"),
    (0x62BD19, 0x62BD60, "@Init@LoadSpellsINI: the spell-table +$2C store"),
]
STRINGS = [0x62E5EC, 0x62E090, 0x62E0CC, 0x62DD04]


def main() -> None:
    img = Img()
    d = img.d
    L: list[str] = []
    w = L.append
    w("# F346 continuation evidence (answers to both agents' evidence requests)")
    w("")
    w("Same frozen `Caster.exe` as `packet.md`. Reproduce with "
      "`python .reviews/F346/extract_continuation.py`. Supplied identically to both derivation agents.")
    w("")
    w("## Strings")
    w("")
    for s in STRINGS:
        w(f"- `${s:06X}` UnicodeString `{img.utf16(s)!r}`")
    w("")
    w("`$409DE8` is TD32 `" + img.by_va.get(0x409DE8, '?') + "`; `$421D14` is TD32 `"
      + img.by_va.get(0x421D14, '?') + "`.")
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
    # immediate references to the OverlandSpellEffectScript pointer global
    refs = []
    for m in re.finditer(re.escape(struct.pack('<I', 0x709068)), d):
        va = img.f2v(m.start())
        p = img.enclosing(va)
        refs.append(f"`${va:06X}` (in `{p[2] if p else '?'}`)")
    w("## Writers of `@Vars@OverlandSpellEffectScript`")
    w("")
    w("Byte scan of the whole file for the 4-byte immediate `$00709068` (the pointer global that "
      "holds the variable's address). Hits, with the enclosing TD32 procedure: "
      + ', '.join(refs) + ". Code that reaches the variable other than through this pointer "
      "global is not covered by the scan.")
    w("")
    w("## `unitT` declaration order (source header, not a reconstruction)")
    w("")
    td = (ROOT / "Reference docs/Script source/CAS reference/Typedec.pas").read_text(
        encoding='latin1').splitlines()
    w("```text")
    for n in range(234, 238):
        w(f"Typedec.pas:{n}: {td[n - 1]}")
    w("```")
    w("")
    w("## Reviewed composition boundary (existing project reconstruction, not re-derived here)")
    w("")
    w("`Reference docs/Caster binary/Units.RecalculateUnits.pas` records, for "
      "`@Units@RecalculateUnits` `$599920`, the per-unit filter and base-to-current copy of its first pass and an aggregate "
      "rebuild tagged exact at both of its sites, quoted verbatim:")
    w("")
    pas = (ROOT / "Reference docs/Caster binary/Units.RecalculateUnits.pas").read_text(
        encoding='utf-8').splitlines()
    w("```text")
    for n in list(range(697, 719)) + list(range(719, 724)) + [None] + list(range(741, 747)) + [None] + list(range(1377, 1383)) + [None] + list(range(776, 782)):
        w("..." if n is None else f"Units.RecalculateUnits.pas:{n}: {pas[n - 1]}")
    w("```")
    w("")
    w("Treat these as a boundary: you may state what follows *if* they hold, but name the "
      "dependency. Not supplied: the rest of `@Spells@SpellEffect` after `$5C8571` (outside the "
      "questions; the eight exports and the hook call are already in `packet.md`), the SEH "
      "handler, and the `ini` object's methods.")
    w("")
    w(f"Supplied instructions in this continuation: **{total}** (packet 1,057; total "
      f"{1057 + total}, limit 1,800).")
    out = ROOT / ".reviews" / "F346" / "continuation.md"
    out.write_text("\n".join(x.rstrip() for x in L) + "\n", encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
