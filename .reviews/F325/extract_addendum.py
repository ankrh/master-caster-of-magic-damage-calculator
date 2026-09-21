"""Instrument: the F325 coordinator reads this to reproduce shared additional evidence."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs

from extract_packet import BUILDS, corrected_mnemonic


ROOT = Path(__file__).resolve().parents[2]
EXTENTS = {
    "mom131": ((0x85F50, 0x85F55, "spell-0x49 probe"),
               (0x85FC5, 0x85FCA, "spell-0x40 probe"),
               (0x8603A, 0x8603F, "spell-0x7A probe"),
               (0x86094, 0x86099, "spell-5 probe"),
               (0x860DA, 0x860DF, "spell-0x51 probe")),
    "mom160": ((0x85F50, 0x85F55, "spell-0x49 probe"),
               (0x85FC5, 0x85FCA, "spell-0x40 probe"),
               (0x8603A, 0x86045, "spell-0x7A/0x86 probes"),
               (0x86094, 0x86099, "spell-5 probe"),
               (0x860DA, 0x860DF, "spell-0x51 probe")),
    "com1": ((0x85F50, 0x85F55, "spell-0x49 probe"),
             (0x85FC5, 0x85FCA, "spell-0x40 probe"),
             (0x8603A, 0x86048, "detour and spell-0x7A/0x86 probes"),
             (0x8689A, 0x868A5, "CoM detour spell-0xAC/0x49 probes"),
             (0x868B8, 0x868BB, "CoM detour return"),
             (0x86094, 0x86099, "spell-5 probe"),
             (0x860DA, 0x860DF, "spell-0x51 probe")),
}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F325 shared additional binary evidence",
        "",
        "Claude correctly identified that the initial packet mislabeled the class-table word at `0x86971`. The actual 24-word table begins at file `0x86959`; F322's reviewed overlay mapping fixes the target-screen body file base at `0x858B0`. Class 14 therefore reads table entry `[0x86975,0x86977)`, not `[0x86971,0x86973)`. Both initial derivations also requested the intervening ID probes on record 67's live path; the same corrective evidence is supplied to both authors.",
        "",
    ]
    total = 0
    for build, (exe_path, _) in BUILDS.items():
        exe = exe_path.read_bytes()
        table = exe[0x86959:0x86989]
        word = exe[0x86975:0x86977]
        lines += [
            f"## {build}", "",
            f"Full class table `[0x086959,0x086989)`; SHA256 `{sha(table)}`:",
            f"`{table.hex(' ')}`",
            f"Class-14 entry `[0x086975,0x086977)`: `{word.hex(' ')}`. Interpret the little-endian word relative to reviewed overlay body file base `0x858B0`.",
            "",
        ]
        for lo, hi, title in EXTENTS[build]:
            raw = exe[lo:hi]
            decoded = []
            for insn in md.disasm(raw, lo):
                decoded.append(f"{insn.address:06X} {bytes(insn.bytes).hex(' '):<29} "
                               f"{corrected_mnemonic(insn):<8} {insn.op_str}".rstrip())
            total += len(decoded)
            lines += [
                f"### {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(raw)}`",
                "", "```text", *decoded, "```", "",
            ]
    lines += [
        "## Reviewed joins and response to other requests",
        "",
        "`F250.3.mind-truesight.evidence.md`'s reviewed class-14 island is an allowed composition boundary explicitly required by F325. Use that boundary for its exact address-backed local Magic/Illusion guards, store and immediate continuation; do not request or rederive its raw bytes.",
        "",
        "The supplied probe chain establishes record 67 reaches `0x86128` without taking a spell-specific body. Together with the initial controller/type slice and corrected target type, it closes the relevant player admission path without supplying the excluded bodies.",
        "",
        "The calculator comparison stated in the initial packet is a permitted final comparison target; its source is not binary evidence. The coordinator separately verifies the final comparison against the workspace.",
        "",
        f"Additional supplied instructions: **{total}**. Combined with the initial packet: **{1005 + total}**.",
        "",
    ]
    if 1005 + total > 1200:
        raise SystemExit(f"combined packet limit exceeded: {1005 + total}")
    out = ROOT / ".reviews" / "F325" / "addendum.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions ({1005 + total} combined)")


if __name__ == "__main__":
    main()
