"""Instrument: the F327 coordinator reads this to reproduce the Method B packet."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
LBX_PATH = BASE / "SPELLDAT.LBX"
SPELL_INDEX = 54

# The complete class-1 player-selector/resolver envelope already isolated by the adjacent F326
# instrument. Reusing extraction ranges is not reuse of that task's reconstruction: this packet
# contains only the frozen bytes, raw record and reviewed pre-existing composition joins.
_spec = importlib.util.spec_from_file_location(
    "f326_packet_instrument", ROOT / ".reviews" / "F326" / "extract_packet.py")
_base = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_base)
EXTENTS = _base.EXTENTS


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
        "# F327 Method B raw evidence packet",
        "",
        "Question: independently reconstruct CoM 1 Spell Lock's named interactive player cast path. Bind its shipped spell record to the live class dispatcher; derive the complete selected-target admission/refusal predicate; identify the exact successful flag-write address and destination record/layer; and follow the immediate post-store continuation through every evidenced recalculation call. Distinguish the interactive path from the automatic/AI selector. Do not derive the missing join from Spell Lock's later Exorcise reader or from the generic overland permanent writer.",
        "",
        "All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F327/extract_packet.py`. Derive from these bytes; the reviewed joins below are composition boundaries, not a Spell Lock derivation.",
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
        "The reviewed permanent Spell Lock allocation is `UE_SPELL_LOCK = 0x00004000`; its Exorcise reader is `Reference docs/DOS reconstructed/combat.c:4587-4590`. The generic permanent writer at `overland.c:222-256` is a separate source context. These known endpoints are outside the target and must not be presented as the missing named player-cast binding.",
        "",
        "## Required output",
        "",
        "Return source-shaped C with mandatory CoM file-address annotations and a no-gap ledger for every supplied extent. Decode record fields and raw operands. Inventory every branch, direct non-stack write and call on Spell Lock's path; retain unrelated supplied branches as excluded. State the exact predicate over controller/target type, class and collision carriers, including how refusal calls and the live validity register affect return. Identify which runtime index each writer-side test uses before and after the first opaque call, and do not assume opaque calls preserve registers or memory. Follow the successful write through the common exit and reviewed recalculation/slot-loop joins. Separate directly byte-proved facts, reviewed composition joins and inferences. State uncertainties and do not claim excluded code is absent.",
        "",
        f"Total supplied instructions: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F327" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
