"""Instrument: F327 derivation authors read this shared requested-evidence continuation."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
EXTENTS = (
    (0x85BEF, 0x85C29, "interactive-selector wrapper call, entry, saved spell index and setup"),
    (0x85C70, 0x85D63, "remaining target-type producers and selector UI-local setup"),
    (0x82F6E, 0x82F71, "resolver jump-table alignment gap"),
)

_spec = importlib.util.spec_from_file_location(
    "f327_packet_instrument", ROOT / ".reviews" / "F327" / "extract_packet.py")
_base = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_base)


def main() -> None:
    exe = EXE_PATH.read_bytes()
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F327 shared evidence continuation",
        "",
        "Both independent authors receive these exact bytes in response to the requested selector setup and resolver-table gap. Overlay resolution command: `python tools/resolve_dos_overlays.py <WIZARDS.EXE> 0x388 0x2a` returns `overlay seg 113 slot 2 (body 858B0+0347) -> 85BF7`.",
        "",
    ]
    count = 0
    for lo, hi, title in EXTENTS:
        raw = exe[lo:hi]
        decoded = _base.disassemble(md, exe, lo, hi)
        count += len(decoded)
        lines += [
            f"## {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{hashlib.sha256(raw).hexdigest()}`",
            "", "```text", *decoded, "```", "",
        ]
    lines += [
        f"Additional instructions: **{count}**. Cumulative packet: **{1196 + count}** (extended ceiling 1,800).",
        "",
        "Return a complete replacement derivation integrating this evidence, not merely a delta. Preserve all prior packet-ledger entries and add these extents.",
        "",
    ]
    out = ROOT / ".reviews" / "F327" / "continuation.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {count} additional instructions")


if __name__ == "__main__":
    main()
