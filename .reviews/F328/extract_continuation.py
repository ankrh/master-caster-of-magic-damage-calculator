"""Instrument: F328 derivation authors read this shared requested-evidence continuation."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
EXTENTS = (
    (0x85D0E, 0x85D63, "selector class dispatch continuation and local setup"),
    (0x85D68, 0x85E82, "target acquisition and selected-cell join"),
    (0x8675C, 0x8689A, "ordinary selector join through validity routing"),
)

_spec = importlib.util.spec_from_file_location(
    "f328_packet_instrument", ROOT / ".reviews" / "F328" / "extract_packet.py")
_base = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_base)


def main() -> None:
    exe = EXE_PATH.read_bytes()
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F328 shared evidence continuation",
        "",
        "Both independent authors receive these exact bytes in response to their matching requests for the selector setup, target-acquisition join and ordinary validity route.",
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
    cumulative = 919 + count
    if cumulative > 1800:
        raise SystemExit(f"extended instruction limit exceeded: {cumulative}")
    lines += [
        f"Additional instructions: **{count}**. Cumulative packet: **{cumulative}** (extended ceiling 1,800).",
        "",
        "Return a complete replacement derivation integrating this evidence, not merely a delta. Preserve all prior packet-ledger entries and add these extents. Opaque callee bodies remain outside scope.",
        "",
    ]
    out = ROOT / ".reviews" / "F328" / "continuation.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {count} additional instructions; cumulative {cumulative}")


if __name__ == "__main__":
    main()
