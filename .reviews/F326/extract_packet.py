"""Instrument: the F326 coordinator reads this to reproduce the Method B packet."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
LBX_PATH = BASE / "SPELLDAT.LBX"
SPELL_INDEX = 47

EXTENTS = (
    (0x85C29, 0x85C70, "spell-class dispatch and class-1 target-type producer"),
    (0x85D63, 0x85D68, "selector validity initialization and first live-validity test jump"),
    (0x85D68, 0x85E82, "interactive loop head through coordinate selection and pre-unit special target routes"),
    (0x85E82, 0x85F55, "selected-unit preparation, controller/type admission, and first unrelated-ID gate"),
    (0x85FC5, 0x85FCA, "second unrelated-ID gate"),
    (0x8603A, 0x8604B, "CoM detour and unrelated-ID gates"),
    (0x86094, 0x86099, "unrelated spell-5 gate"),
    (0x860DA, 0x860DF, "last pre-class unrelated-ID gate"),
    (0x86128, 0x864E9, "class filters, three-carrier construction, friendly target kinds, class-1 admission, collision test, and first special-ID gate"),
    (0x86529, 0x8652F, "special-ID gate A4"),
    (0x8656F, 0x86575, "special-ID gate 83"),
    (0x865B6, 0x865BB, "special-ID gate 45"),
    (0x865FC, 0x86602, "special-ID gate 8A"),
    (0x86643, 0x86648, "special-ID gate 3E"),
    (0x86689, 0x8668F, "CoM special-ID gate A8"),
    (0x866D0, 0x866D5, "special-ID gate 3F"),
    (0x86716, 0x8671B, "special-ID gate 1F and ordinary join"),
    (0x8675C, 0x8689A, "common refusal/alternate-target routing"),
    (0x8689A, 0x86959, "CoM detour closure, live-validity refusal calls, retest and return"),
    (0x81F4C, 0x81F6F, "resolver class dispatch"),
    (0x81DBE, 0x81DCC, "resolver entry and CoM target-index detour"),
    (0x82039, 0x82046, "CoM target-index load and return to resolver body"),
    (0x81DCC, 0x81F4C, "resolver body from target detour return through class dispatch"),
    (0x8262D, 0x826CC, "class-1/15 call, writer, and immediate local continuation"),
    (0x82F61, 0x82F6E, "common cast-exit bridge"),
    (0x82A9C, 0x82AAC, "CoM post-bridge recalculation call and epilogue"),
    (0xAAE11, 0xAAE75, "resolved 0418:0043 callee prologue and Focus-path class/ID gates"),
    (0xAAE7E, 0xAAED2, "resolved 0418:0043 Focus-path dispatch and return to common helper route"),
    (0xAAED3, 0xAAF27, "resolved 0418:0043 Focus-path helper calls"),
    (0xAB03A, 0xAB040, "resolved 0418:0043 register restore and return"),
)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def mnemonic(insn) -> str:
    raw = bytes(insn.bytes)
    if insn.mnemonic == "cwde" and raw and raw[-1] == 0x98:
        return "cwde" if 0x66 in raw[:-1] else "cbw"
    if insn.mnemonic == "cdq" and raw and raw[-1] == 0x99:
        return "cdq" if 0x66 in raw[:-1] else "cwd"
    return insn.mnemonic


def disassemble(md: Cs, data: bytes, start: int, end: int) -> list[str]:
    return [
        f"{i.address:06X} {bytes(i.bytes).hex(' '):<29} {mnemonic(i):<8} {i.op_str}".rstrip()
        for i in md.disasm(data[start:end], start)
    ]


def main() -> None:
    exe = EXE_PATH.read_bytes()
    lbx = LBX_PATH.read_bytes()
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    rec_start = 0x224 + SPELL_INDEX * 0x24
    record = lbx[rec_start:rec_start + 0x24]
    table = 0x86959 + record[0x15] * 2
    lines = [
        "# F326 Method B raw evidence packet",
        "",
        "Question: independently reconstruct CoM 1 Focus Magic's named interactive player cast path. Bind its shipped spell record to the live class dispatcher; derive the complete selected-target admission/refusal predicate; identify the exact successful flag-write address and destination record/layer; and follow the immediate post-store continuation through every evidenced recalculation call. Distinguish the interactive path from the automatic/AI selector. Do not rederive Focus Magic's stat consumers or substitute the generic overland permanent writer for this named combat binding.",
        "",
        "All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F326/extract_packet.py`. Derive from these bytes; the reviewed joins below are composition boundaries, not a Focus Magic derivation.",
        "",
        "## Frozen inputs and extraction",
        "",
        f"Binary `{EXE_PATH.as_posix()}`; size {len(exe)}; SHA256 `{sha(exe)}`.",
        f"Data `{LBX_PATH.as_posix()}`; size {len(lbx)}; SHA256 `{sha(lbx)}`.",
        "Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`. This instrument uses Capstone 16-bit mode with the project's 0x98/0x99 mnemonic correction.",
        f"SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}`.",
        f"Record {SPELL_INDEX} `[0x{rec_start:04X},0x{rec_start + 0x24:04X})`; SHA256 `{sha(record)}`:",
        f"`{record.hex(' ')}`",
        f"Class byte `+0x15 = 0x{record[0x15]:02X}`; realm byte `+0x17 = 0x{record[0x17]:02X}`; effect bytes `+0x20..+0x23 = {record[0x20:0x24].hex(' ')}`.",
        f"Class-dispatch word `[0x{table:06X},0x{table + 2:06X})`: `{exe[table:table + 2].hex(' ')}`.",
        f"Resolver class-1 table word `[0x082F73,0x082F75)`: `{exe[0x82F73:0x82F75].hex(' ')}`; reviewed resolver code base is file `0x080330`.",
        "Overlay resolution command `python tools/resolve_dos_overlays.py <WIZARDS.EXE> 0x418 0x43` returns `overlay seg 131 slot 7 (body A90F0+1D21) -> AAE11`.",
        "",
    ]
    total = 0
    for lo, hi, title in EXTENTS:
        raw = exe[lo:hi]
        decoded = disassemble(md, exe, lo, hi)
        total += len(decoded)
        lines += [
            f"## {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(raw)}`",
            "", "```text", *decoded, "```", "",
        ]
    lines += [
        "## Reviewed composition boundaries",
        "",
        "The common live loader at `[0x395EF,0x3961C)` loads 215 records of stride `0x24` and installs the far pointer at `DS:912E:912C`. The selected-spell caller at `[0x83C53,0x83CF2)` keeps the live record index in `SI`, calls interactive selector `0388:002A`, and later calls resolver `0378:0048`; the distinct automatic selector `0378:0020` is opaque. These address facts are reviewed in `F322.evidence.md`; do not infer the automatic selector's predicate.",
        "",
        "The CoM exit's `03D0:004D` call resolves to reviewed `Calc_Battlefield_Bonuses` at file `0x9A8AB`. Its existing tail jumps at `0x9ACFE` to the reviewed all-battle-slot loop at `0x99874`, which calls `03A0:003E` (constructor, file `0x8EDFD`) at `0x9988B` and `03A0:0052` (battlefield effects, file `0x8FF09`) at `0x99892`. These boundaries are reviewed in `P1.1.evidence.md`; state their ordering and any machine-state caveats rather than claiming full-pass equivalence.",
        "",
        "Known `UE_FOCUS_MAGIC = 0x0800` consumers are outside this target: `unitcalc.c:1134-1156`, `2053-2057`, and `2490-2491`. The generic permanent writer at `overland.c:222-243` is also outside the target and must not be presented as the named write found here.",
        "",
        "## Required output",
        "",
        "Return source-shaped C with mandatory CoM file-address annotations and a no-gap ledger for every supplied extent. Decode record fields and raw operands. Inventory every branch, direct non-stack write and call on Focus Magic's path; retain unrelated supplied branches as excluded. State the exact predicate over controller/target type, class and the three-carrier collision mask, including how refusal calls and the live validity register affect return. Identify which runtime index each writer-side test uses before and after the first opaque call, and do not assume that opaque calls preserve registers or memory. Follow the successful write through the common exit and reviewed recalculation/slot-loop joins. Separate directly byte-proved facts, reviewed composition joins and inferences. State uncertainties and do not claim excluded code is absent.",
        "",
        f"Total supplied instructions: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F326" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
