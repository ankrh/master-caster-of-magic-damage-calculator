"""Instrument: the F324 coordinator reads this to reproduce the Method B packet."""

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

ADMISSION_EXTENTS = (
    (0x86128, 0x8616C, "class filter through excluded spell-5 body"),
    (0x861DE, 0x862F9, "recast and sequential realm-immunity predicates"),
    (0x8675C, 0x8675F, "route to refusal continuation"),
    (0x868C9, 0x86959, "live-validity tests, intervening calls and return"),
)
POST_STORE_EXTENTS = {
    "mom131": ((0x822E9, 0x82451, "successful-store continuation and sibling exclusions"),),
    "mom160": ((0x822E9, 0x82451, "successful-store continuation and sibling exclusions"),),
    "com1": (
        (0x822E9, 0x82396, "successful-store continuation and live CoM tail"),
        (0x8244E, 0x82451, "common resolver exit jump"),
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
        "# F324 Method B raw evidence packet",
        "",
        "Question: independently reconstruct the complete named player-cast path for DOS Vertigo record 53 in MoM 1.31, CP 1.60 and CoM 1. Compose the reviewed loader/player-dispatch/resolver boundaries below with the raw record and raw missing slices. Establish recast and immunity admission, explain how refusal survives or is re-read across intervening calls, distinguish player selection from AI selection and the later resistance roll, and reconstruct the immediate continuation after the successful generic Combat_Effects store. Compare the continuation's recalculation calls with the calculator's continueDosCombatCast sequence. Do not rederive Vertigo stat penalties.",
        "",
        "All addresses are executable file offsets; code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F324/extract_packet.py`. Existing reviewed reconstructions are quoted only as composition boundaries; independently reason from the supplied record/bytes and identify any claim they do not establish.",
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
        start = 0x224 + 53 * 0x24
        record = lbx[start:start + 0x24]
        lines += [
            f"## {build}",
            "",
            f"Binary `{exe_path.as_posix()}`; size {len(exe)}; SHA256 `{sha(exe)}`.",
            f"Data `{lbx_path.as_posix()}`; size {len(lbx)}; SHA256 `{sha(lbx)}`.",
            f"SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}`.",
            f"Record 53 `[0x{start:04X},0x{start + 0x24:04X})`; SHA256 `{sha(record)}`:",
            f"`{record.hex(' ')}`",
            "",
        ]
        for lo, hi, title in ADMISSION_EXTENTS + POST_STORE_EXTENTS[build]:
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
        "`F322.evidence.md` supplies the byte-reviewed common live loader `[0x395EF,0x3961C)`, selected-spell caller `[0x83C53,0x83CF2)`, player class-13 target-type dispatch, controller/type-10 admission, resolver prologue/dispatch, and generic successful-tail entry. Its raw packet confirms all live spell-table accesses use index times stride `0x24`, and that the interactive selector is the `0388:002A` call while the alternate/automatic selector is opaque `0378:0020`; both converge on resolver `0378:0048` with the selected spell index.",
        "",
        "`A32.evidence.md` supplies the reviewed generic class-13/16 resolver: after `Combat_Resistance_Check`, success ORs the runtime record mask at `+0x20` into `BATTLE_UNIT.Combat_Effects` at `0x822E5`. The resistance failure edge remains distinct from target-screen refusal.",
        "",
        "`F250.4.dos.evidence.md` owns the broader target-screen splice and identifies the live local-validity register as DI; use its source vocabulary but verify the requested Vertigo route against the raw bytes above.",
        "",
        "`R6.1d.evidence.md`/`unitcalc.c` own Vertigo's stat consumer. Do not reconstruct the penalties.",
        "",
        "The calculator comparison target is `continueDosCombatCast` and its invoked constructor/battlefield sequence; inspect calculator source only for the final comparison, not as evidence of binary behavior.",
        "",
        "## Required output",
        "",
        "Return complete source-shaped C for the requested named composition, with mandatory `131 / 160 / com1` address annotations, per-build no-gap ledgers for every supplied raw extent, explicit call/branch/write inventories, instruction totals and uncertainties. Expand symbols to raw operands. Treat unnamed calls as opaque. State exactly how a local refusal is handled after the calls and whether the final return is based on a cached Boolean or live DI. State every version difference. Do not claim excluded code is absent.",
        "",
        f"Total supplied instructions across all builds: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F324" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
