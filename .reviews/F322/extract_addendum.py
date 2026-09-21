"""Instrument: the F322 coordinator reads this to reproduce requested addendum evidence."""

from __future__ import annotations

import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
shared_path = ROOT / ".reviews" / "F322" / "extract_packet.py"
spec = importlib.util.spec_from_file_location("f322_extract", shared_path)
shared = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(shared)

EXTENTS = (
    (0x81DBE, 0x81DCC, "0378:0048 resolver entry: spell argument to DI, target argument to SI"),
    (0x85C52, 0x85C70, "target-screen class dispatch continuation and target-type store"),
    (0x8626B, 0x862F9, "class-13 realm/immunity continuation requested by GPT"),
    (0x8EAF2, 0x8EAFB, "Load_Battle_Unit Combat_Effects clear"),
)


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F322 additional binary evidence",
        "",
        "This fulfills the derivation and reciprocal-review evidence requests and corrects the initial jump-table base calculation. It is supplied unchanged to both derivation agents. Reproduce with `python .reviews/F322/extract_addendum.py`.",
        "",
        "## Byte-backed overlay mappings",
        "",
        "`python tools/resolve_dos_overlays.py <mom131 WIZARDS.EXE> 0x378 0x48` → `overlay seg 111 slot 8 (body 80330+1A8E) -> 81DBE`.",
        "",
        "`python tools/resolve_dos_overlays.py <mom131 WIZARDS.EXE> 0x388 0x2a` → `overlay seg 113 slot 2 (body 858B0+0347) -> 85BF7`.",
        "",
        "The target-screen class table is inside the same overlay-113 body. Class-13's supplied word at file `0x86973` is `0x039C`; therefore its target is `0x858B0 + 0x039C = 0x85C4C`, the supplied target-type-10 store and jump. It does **not** target `0x86128`. The later class filter at `0x86128` is reached after target setup/input through excluded internal flow. Re-derive the arithmetic from the packet's word and these body coordinates.",
        "",
    ]
    total = 0
    for build, (exe_path, _) in shared.BUILDS.items():
        exe = exe_path.read_bytes()
        lines += [f"## {build}", ""]
        for start, end, title in EXTENTS:
            raw = exe[start:end]
            decoded = shared.disassemble(md, exe, start, end)
            total += len(decoded)
            lines += [
                f"### {title}: `[0x{start:06X},0x{end:06X})` — {len(decoded)} instructions; SHA256 `{shared.sha(raw)}`",
                "",
                "```text",
                *decoded,
                "```",
                "",
            ]
    lines += [
        "## Reviewed lifetime boundary",
        "",
        "`Reference docs/DOS reconstructed/D41.evidence.md:24-30` states that `Load_Battle_Unit` copies `0x24` bytes into a battle record and that `0x8EAF5: 26 C7 47 22 00 00` immediately clears the over-copy landing in `bu->Combat_Effects`. The raw clear is supplied above. This establishes initialization/reset of a newly loaded battle record, not an in-combat dispel or cast-duration timer; do not broaden it.",
        "",
        f"Additional supplied instructions across all builds: **{total}**. Combined with the initial 1,061: **{1061 + total}**, under the 1,800 extension ceiling.",
        "",
    ]
    if 1061 + total > 1800:
        raise SystemExit("extension ceiling exceeded")
    out = ROOT / ".reviews" / "F322" / "addendum.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} additional instructions")


if __name__ == "__main__":
    main()
