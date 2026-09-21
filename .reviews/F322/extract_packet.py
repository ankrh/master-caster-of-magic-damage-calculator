"""Instrument: the F322 coordinator reads this to reproduce the Method B evidence packet."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
STEAM = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic")
BUILDS = {
    "mom131": (
        STEAM / "Master of Magic Official Release" / "WIZARDS.EXE",
        STEAM / "Master of Magic Official Release" / "SPELLDAT.LBX",
    ),
    "mom160": (
        STEAM / "Master of Magic Community Patch" / "WIZARDS.EXE",
        STEAM / "Master of Magic Community Patch" / "SPELLDAT.LBX",
    ),
    "com1": (
        STEAM / "Master of Magic Caster of Magic DLC" / "WIZARDS.EXE",
        STEAM / "Master of Magic Caster of Magic DLC" / "SPELLDAT.LBX",
    ),
}

EXTENTS = (
    (0x395EF, 0x3961C, "SPELLDAT loader"),
    (0x83C53, 0x83CF2, "caller keeps SI spell index through target screen and resolver calls"),
    (0x85BF7, 0x85C55, "target-screen parameter and class dispatch"),
    (0x85F01, 0x85F50, "selected-target controller/type-10 admission"),
    (0x86128, 0x86210, "class-13 filter and already-set refusal"),
    (0x81F4C, 0x81F6F, "resolver class dispatch"),
)

POST_STORE_EXTENTS = {
    "mom131": ((0x822E9, 0x82451, "Weakness post-store tests and recomputation tail"),),
    "mom160": ((0x822E9, 0x82451, "Weakness post-store tests and recomputation tail"),),
    "com1": (
        (0x822E9, 0x82396, "Weakness post-store tests and live CoM tail"),
        (0x8244E, 0x82451, "CoM tail exit jump target"),
    ),
}

DATA_SLICES = (
    (0x86973, 0x86975, "target-screen class-13 jump-table word"),
    (0x82F8B, 0x82F8D, "resolver class-13 jump-table word"),
)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def corrected_mnemonic(insn) -> str:
    raw = bytes(insn.bytes)
    if insn.mnemonic == "cwde" and raw and raw[-1] == 0x98:
        return "cwde" if 0x66 in raw[:-1] else "cbw"
    if insn.mnemonic == "cdq" and raw and raw[-1] == 0x99:
        return "cdq" if 0x66 in raw[:-1] else "cwd"
    return insn.mnemonic


def disassemble(md: Cs, data: bytes, start: int, end: int) -> list[str]:
    return [
        (f"{insn.address:06X} {bytes(insn.bytes).hex(' '):<29} "
         f"{corrected_mnemonic(insn):<8} {insn.op_str}").rstrip()
        for insn in md.disasm(data[start:end], start)
    ]


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F322 Method B raw evidence packet",
        "",
        "Question: independently reconstruct how DOS Weakness record 162 is loaded into the live spell table, remains the selected spell through the player's class-13 target/cast path, joins the already-reviewed generic class-13/16 Combat_Effects writer, and reaches its immediate enclosing post-store calls. Establish player admission and already-set refusal; keep AI selection and the resistance roll distinct. Do not rederive Weakness stat arithmetic or the generic writer.",
        "",
        "All addresses are executable file offsets and all code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F322/extract_packet.py`. The packet contains no existing reconstruction of the missing binding. A32's generic writer and the existing consumer are external reviewed boundaries, quoted below only to identify joins.",
        "",
        "## Frozen inputs and extraction",
        "",
        "Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; this instrument uses Capstone 16-bit mode and the project's 0x98/0x99 mnemonic correction.",
        "",
    ]
    total = 0
    for build, (exe_path, lbx_path) in BUILDS.items():
        exe = exe_path.read_bytes()
        lbx = lbx_path.read_bytes()
        lines += [
            f"## {build}",
            "",
            f"Binary `{exe_path.as_posix()}`; size {len(exe)}; SHA256 `{sha(exe)}`.",
            f"Data `{lbx_path.as_posix()}`; size {len(lbx)}; SHA256 `{sha(lbx)}`.",
            "",
        ]
        record_start = 0x224 + 162 * 0x24
        record = lbx[record_start:record_start + 0x24]
        lines += [
            f"SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}`.",
            f"Record 162 `[0x{record_start:04X},0x{record_start + 0x24:04X})`; SHA256 `{sha(record)}`:",
            f"`{record.hex(' ')}`",
            "",
        ]
        for start, end, title in EXTENTS + POST_STORE_EXTENTS[build]:
            raw = exe[start:end]
            decoded = disassemble(md, exe, start, end)
            count = len(decoded)
            total += count
            lines += [
                f"### {title}: `[0x{start:06X},0x{end:06X})` — {count} instructions; SHA256 `{sha(raw)}`",
                "",
                "```text",
                *decoded,
                "```",
                "",
            ]
        for start, end, title in DATA_SLICES:
            raw = exe[start:end]
            lines += [
                f"Data — {title}: `[0x{start:06X},0x{end:06X})`; SHA256 `{sha(raw)}`; bytes `{raw.hex(' ')}`.",
                "",
            ]

    lines += [
        "## Reviewed boundaries to reuse, not rederive",
        "",
        "`Reference docs/DOS reconstructed/F250.3.reconciliation.md:11-14`: \"[A32](A32.evidence.md) and [combat.c](combat.c) own the existing class-13/16 prefix/store, `[0x81F4C,0x81F6F)` and `[0x82256,0x822E9)`, in every build. On a successful resistance check it ORs the runtime spell mask into **BATTLE_UNIT.Combat_Effects**, not `_UNITS.enchantments`.\"",
        "",
        "`Reference docs/DOS reconstructed/F250.3.reconciliation.md:21`: \"Class-13 record/mask matches A32's generic writer; exact named runtime binding remains an evidence gap. Known battle destination contradicts treating that writer as a permanent write.\"",
        "",
        "`Reference docs/DOS reconstructed/A32.evidence.md:51-52`: \"The generic class-13/16 resolver calls the resistance check and, on success, ORs record `+0x20` into `BATTLE_UNIT.Combat_Effects` at `0x822E5`.\"",
        "",
        "`Reference docs/DOS reconstructed/F250.4.dos.evidence.md:15-18`: for supplied class-13/14 records, the target-screen predicate first refuses an already-present `Combat_Effects` bit and otherwise applies realm-specific immunity checks. Reuse that reviewed predicate for the supplied record-162 realm byte; do not rederive its excluded extent.",
        "",
        "`Reference docs/DOS reconstructed/R6.1d.evidence.md` owns the Weakness consumer; do not derive its arithmetic again.",
        "",
        "## Required output",
        "",
        "Return a complete source-shaped C derivation with mandatory `131 / 160 / com1` address annotations, per-build no-gap coverage ledgers for every supplied code extent, record-field decoding, explicit call/branch inventories, instruction totals, and uncertainties. Identify which path is player targeting/casting and why; distinguish the separate AI-selection path and the resistance check. Treat opaque calls as opaque. Expand symbolic values back to raw operands. Do not claim code outside the supplied extents is absent.",
        "",
        f"Total supplied instructions across all builds: **{total}** (limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F322" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
