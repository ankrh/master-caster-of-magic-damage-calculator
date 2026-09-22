"""Instrument: F329 authors read this shared requested-evidence continuation."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
EXTENTS = (
    (0x85F55, 0x86128, "selector special gates through nonzero-controller class block"),
    (0x86356, 0x863C5, "zero-controller continuation into class gate"),
    (0x863F5, 0x86468, "class-gate continuation into collision test"),
    (0x864E9, 0x8675C, "no-collision special gates and validity join"),
    (0x8EFEF, 0x8F00E, "constructor persistent-or-item enchantment locals"),
    (0x906F4, 0x90749, "battlefield delta and second BU_Apply_Specials call"),
    (0x8F310, 0x8F320, "BU_Apply_Specials argument loads"),
)

_spec = importlib.util.spec_from_file_location(
    "f329_packet_instrument", ROOT / ".reviews" / "F329" / "extract_packet.py")
_base = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_base)


def main() -> None:
    exe = EXE_PATH.read_bytes()
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F329 shared evidence continuation",
        "",
        "Both independent authors receive the same requested selector joins. The continuation also supplies the exact constructor P-or-I carrier slice and the later battlefield `B & ~P` delta call, because the latter—not the constructor call—is the byte-backed route by which a newly written battle-only Blood Lust bit reaches `BU_Apply_Specials`. Re-adjudicate that distinction from the bytes.",
        "",
    ]
    count = 0
    for lo, hi, title in EXTENTS:
        raw = exe[lo:hi]
        decoded = _base._base.disassemble(md, exe, lo, hi)
        count += len(decoded)
        lines += [
            f"## {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{hashlib.sha256(raw).hexdigest()}`",
            "", "```text", *decoded, "```", "",
        ]
    cumulative = 933 + count
    if cumulative > 1800:
        raise SystemExit(f"extended instruction limit exceeded: {cumulative}")
    lines += [
        f"Additional instructions: **{count}**. Cumulative packet: **{cumulative}** (extended ceiling 1,800).",
        "",
        "Return a complete replacement derivation integrating this evidence, not a delta. Preserve the original ledger and add these extents. Distinguish constructor P|I from battlefield B&~P, and distinguish the proved Create Outpost clear from any unproved Blood Lust-flag clear.",
        "",
    ]
    out = ROOT / ".reviews" / "F329" / "continuation.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {count} additional instructions; cumulative {cumulative}")


if __name__ == "__main__":
    main()
