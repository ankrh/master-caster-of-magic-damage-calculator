"""Instrument: the F325 coordinator reads this to reproduce the Method B packet."""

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

EXTENTS = {
    "mom131": (
        (0x85C29, 0x85C70, "spell-class dispatch through class-14 target-type body"),
        (0x85E82, 0x85F50, "target record preparation and controller/type path"),
        (0x86128, 0x8616C, "class filter through excluded spell-5 body"),
        (0x861DE, 0x862F9, "existing-effect and sequential realm-immunity predicates"),
        (0x862F9, 0x86337, "controller-zero target-kind continuation"),
        (0x8675C, 0x8675F, "route to refusal continuation"),
        (0x868C9, 0x86959, "live-validity tests, intervening calls and return"),
        (0x81E4D, 0x81E57, "resolver resistance-modifier preparation"),
    ),
    "mom160": (
        (0x85C29, 0x85C70, "spell-class dispatch through class-14 target-type body"),
        (0x85E82, 0x85F50, "target record preparation and controller/type path"),
        (0x86128, 0x8616C, "class filter through excluded spell-5 body"),
        (0x861DE, 0x862F9, "existing-effect and sequential realm-immunity predicates"),
        (0x862F9, 0x86337, "controller-zero target-kind continuation"),
        (0x8675C, 0x8675F, "route to refusal continuation"),
        (0x868C9, 0x86959, "live-validity tests, intervening calls and return"),
        (0x81E4D, 0x81E57, "resolver resistance-modifier preparation"),
    ),
    "com1": (
        (0x85C29, 0x85C70, "spell-class dispatch through class-14 target-type body"),
        (0x85E82, 0x85F50, "target record preparation and controller/type path"),
        (0x86128, 0x8616C, "class filter through excluded spell-5 body"),
        (0x861DE, 0x862F9, "existing-effect and sequential realm-immunity predicates"),
        (0x862F9, 0x8634C, "controller-zero target-kind continuation"),
        (0x8675C, 0x8675F, "route to refusal continuation"),
        (0x868C9, 0x86959, "live-validity tests, intervening calls and return"),
        (0x81E4D, 0x81E57, "resolver resistance-modifier preparation"),
    ),
}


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
        "# F325 Method B raw evidence packet",
        "",
        "Question: independently reconstruct the complete named player-cast path for DOS Mind Storm record 67 in MoM 1.31, CP 1.60 and CoM 1. Compose the reviewed loader/player-dispatch/class-14-resolver boundaries below with the raw record and raw missing target-screen slices. Establish the class-14 target type, player admission and refusal, including existing-effect and target-screen Illusion Immunity checks; distinguish them from the resolver-local Magic/Illusion Immunity guards, the opaque automatic/AI selector and any resistance roll or modifier; and state the immediate continuation after the successful Combat_Effects store, including version differences. Compare the engine continuation with the calculator's continueDosCombatCast sequence. Do not rederive Mind Storm stat penalties.",
        "",
        "All addresses are executable file offsets; code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F325/extract_packet.py`. Existing reviewed reconstructions are quoted only as composition boundaries; independently reason from the supplied record/bytes and identify any claim they do not establish.",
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
        start = 0x224 + 67 * 0x24
        record = lbx[start:start + 0x24]
        table_offset = 0x86955 + 14 * 2
        lines += [
            f"## {build}",
            "",
            f"Binary `{exe_path.as_posix()}`; size {len(exe)}; SHA256 `{sha(exe)}`.",
            f"Data `{lbx_path.as_posix()}`; size {len(lbx)}; SHA256 `{sha(lbx)}`.",
            f"SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}`.",
            f"Record 67 `[0x{start:04X},0x{start + 0x24:04X})`; SHA256 `{sha(record)}`:",
            f"`{record.hex(' ')}`",
            f"Class-14 target-dispatch table word `[0x{table_offset:06X},0x{table_offset + 2:06X})`: `{exe[table_offset:table_offset + 2].hex(' ')}`.",
            "",
        ]
        for lo, hi, title in EXTENTS[build]:
            raw = exe[lo:hi]
            decoded = disassemble(md, exe, lo, hi)
            total += len(decoded)
            lines += [
                f"### {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(raw)}`",
                "", "```text", *decoded, "```", "",
            ]

    lines += [
        "## Reviewed composition boundaries (reuse; do not rederive)",
        "",
        "`F322.evidence.md` supplies the byte-reviewed common live loader `[0x395EF,0x3961C)`, selected-spell caller `[0x83C53,0x83CF2)`, resolver prologue/dispatch and player/alternate selector split. Its raw packet confirms all live spell-table accesses use index times stride `0x24`; the interactive selector is `0388:002A`, while the alternate/automatic selector is opaque `0378:0020`; both converge on resolver `0378:0048` with the selected spell index.",
        "",
        "`F250.3.mind-truesight.evidence.md` supplies the reviewed class-14 resolver island `[0x82451,0x8262D)` for all builds: local Magic/realm/Illusion guards, the opaque `0418:0043` call, Combat_Effects store, common calls, old-build constructor/battlefield tail and CoM exit. Reuse its byte-reviewed address facts, but bind record 67 to them from this packet and identify which branches record 67 actually takes.",
        "",
        "`F250.4.dos.evidence.md` owns the broader target-screen splice and identifies DI as the live local validity register. `P1.3.evidence.md` owns the target-record preparation/controller joins. Use their source vocabulary, but verify the requested class-14 route and target type against the raw bytes and table word above.",
        "",
        "`R6.1d.evidence.md`/`unitcalc.c` own Mind Storm's stat consumer. Do not reconstruct the penalties.",
        "",
        "The calculator comparison target is `continueDosCombatCast` and its invoked aggregation/constructor/battlefield sequence; inspect calculator source only for the final comparison, not as evidence of binary behavior.",
        "",
        "## Required output",
        "",
        "Return complete source-shaped C for the requested named composition, with mandatory `131 / 160 / com1` address annotations, per-build no-gap ledgers for every supplied raw extent, explicit call/branch/write inventories, instruction totals and uncertainties. Expand symbols to raw operands. Treat unnamed calls as opaque. State exactly how target-screen refusal is handled after calls and whether final return uses cached state or live DI. Separate the target-screen predicate, class-14 resolver guards, automatic/AI selection and resistance behavior; do not invent a resistance roll where the supplied or reviewed class-14 path does not establish one. State every version difference. Do not claim excluded code is absent.",
        "",
        f"Total supplied instructions across all builds: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F325" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
