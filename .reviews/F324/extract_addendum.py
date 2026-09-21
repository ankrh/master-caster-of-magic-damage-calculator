"""Instrument: the F324 coordinator reads this to reproduce shared additional evidence."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs

from extract_packet import BUILDS, corrected_mnemonic


ROOT = Path(__file__).resolve().parents[2]
EXTENTS = {
    "mom131": ((0x85E82, 0x85F01, "validity initialization and target-record preparation"),
               (0x862F9, 0x86337, "controller-zero target-kind continuation"),
               (0x990A9, 0x990B9, "Magic Immunity resistance adjustment")),
    "mom160": ((0x85E82, 0x85F01, "validity initialization and target-record preparation"),
               (0x862F9, 0x86337, "controller-zero target-kind continuation"),
               (0x990A9, 0x990B9, "Magic Immunity resistance adjustment")),
    "com1": ((0x85E82, 0x85F01, "validity initialization and target-record preparation"),
             (0x862F9, 0x8634C, "controller-zero target-kind continuation"),
             (0x990A9, 0x990B9, "Magic Immunity resistance adjustment")),
}


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F324 shared additional binary evidence",
        "",
        "Both initial derivations requested the live DI setup/controller-zero path needed to make player admission complete. This addendum supplies those bytes to both authors. It also supplies the already-reviewed Magic Immunity resistance adjustment so the revision can distinguish it from target-screen admission.",
        "",
    ]
    total = 0
    for build, (exe_path, _) in BUILDS.items():
        exe = exe_path.read_bytes()
        lines += [f"## {build}", ""]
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
        "## Reviewed joins",
        "",
        "`P1.3.evidence.md` owns the wider target-screen context and establishes that the selected map byte and battle record are live inputs. Re-derive the requested class-13 behavior from the supplied bytes rather than importing its Holy Weapon conclusion.",
        "",
        "`combat.c`/A32 own `Combat_Resistance_Check` and the generic class-13 store. The new resistance fragment is supplied only to determine where Magic Immunity acts for a Sorcery spell; do not rederive the whole resistance algorithm.",
        "",
        f"Additional supplied instructions: **{total}**. Combined with the initial packet: **{931 + total}**.",
        "",
    ]
    if 931 + total > 1200:
        raise SystemExit(f"combined initial/addendum limit exceeded: {931 + total}")
    out = ROOT / ".reviews" / "F324" / "addendum.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions ({931 + total} combined)")


if __name__ == "__main__":
    main()
