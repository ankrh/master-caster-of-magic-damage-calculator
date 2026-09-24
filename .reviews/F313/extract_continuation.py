"""Instrument: the F313 coordinator reads this to reproduce the shared F313.D evidence continuation."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs

from extract_packet import BUILDS, disassemble, sha

ROOT = Path(__file__).resolve().parents[2]
EXTENTS = {
    "mom131": ((0x81DBE, 0x81F6F, "resolver prologue, argument loads, body and class-table dispatch"),
               (0x85C67, 0x85C70, "selector class-1 producer entry and shared tail")),
    "mom160": ((0x81DBE, 0x81F6F, "resolver prologue, argument loads, body and class-table dispatch"),
               (0x85C60, 0x85C70, "selector class-1 producer entry and shared tail")),
    "com1": ((0x85C60, 0x85C70, "selector class-1 producer entry and shared tail"),),
}


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F313.D shared evidence continuation",
        "",
        "Supplied identically to both derivation authors in answer to the initial evidence requests. Same frozen binaries and "
        "conventions as `packet.md`; reproduce with `python .reviews/F313/extract_continuation.py`.",
        "",
        "Supplied: the MoM 1.31 and CP 1.60 resolver entry through its class-table jump (CoM 1's counterpart is the quoted F326 "
        "boundary), and the selector class-1 target-type producer in all builds. The resolver class dispatch `jmp cs:[bx+0x2C41]` "
        "with `bx = class*2` reads CS offset `0x2C43` for class 1, which is file `0x82F73` under the quoted CS base `0x80330`; the "
        "table word there is in `packet.md`.",
        "",
        "Not supplied: the selector path `0x85C70..0x862F9` (about 640-700 instructions per build, beyond the 1,800-instruction "
        "ceiling together with the packet); the callers of the resolver (the provenance of resolver argument `[bp+0x12]`); the "
        "DGROUP strings at `DS:5B21..5B5F`; the bodies of `0x85B59` and `0010:002C`. Those remain unresolved/opaque; the P1.3 "
        "boundary quotes stand for the selector path.",
        "",
    ]
    total = 0
    for build, extents in EXTENTS.items():
        exe = (BUILDS[build] / "WIZARDS.EXE").read_bytes()
        for lo, hi, title in extents:
            decoded = disassemble(md, exe, lo, hi)
            total += len(decoded)
            lines += [f"## {build} — {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(exe[lo:hi])}`",
                      "", "```text", *decoded, "```", ""]
    lines += [f"Continuation instructions: **{total}**; with the packet's 1,059 the total is **{1059 + total}** (limit 1,800).", ""]
    if 1059 + total > 1800:
        raise SystemExit("over 1800")
    (ROOT / ".reviews" / "F313" / "continuation.md").write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(total)


if __name__ == "__main__":
    main()
