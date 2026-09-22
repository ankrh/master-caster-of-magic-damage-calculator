"""Instrument: second bounded F329 shared evidence continuation."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
EXTENTS = (
    (0x8EDFD, 0x8EE1F, "constructor entry and persistent mutation snapshot"),
    (0x8FF09, 0x8FF30, "battlefield-effects entry and battle-unit argument load"),
    (0x8F320, 0x8F491, "BU_Apply_Specials low-word and mutation preservation to Blood Lust test"),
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
        "# F329 second shared evidence continuation",
        "",
        "Both authors receive this bounded preservation evidence. Overlay resolution maps `03A0:0052` to `0x08FF09` and `03A0:003E` to `0x08EDFD`. The reviewed P1.1/F277.1 composition boundary owns the unsupplied interiors; use these bytes to verify entry state and that the second call's `DX` low word and zero `CL` reach the Blood Lust test, where Blood Lust itself sets local mutation `0x20`.",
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
    cumulative = 1508 + count
    if cumulative > 1800:
        raise SystemExit(f"extended instruction limit exceeded: {cumulative}")
    lines += [
        f"Additional instructions: **{count}**. Cumulative packet: **{cumulative}** (extended ceiling 1,800).",
        "",
        "Return a complete replacement derivation integrating both continuations, not a delta. Do not require the full reviewed function interiors to establish the supplied named cast-to-mutation path; state the composition premise explicitly. Keep constructor P|I and battlefield B&~P calls separate.",
        "",
    ]
    out = ROOT / ".reviews" / "F329" / "continuation2.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {count} additional instructions; cumulative {cumulative}")


if __name__ == "__main__":
    main()
