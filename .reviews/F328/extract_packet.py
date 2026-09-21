"""Instrument: the F328 coordinator reads this to reproduce the Method B packet."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
LBX_PATH = BASE / "SPELLDAT.LBX"
SPELL_INDEX = 94
EXTENTS = (
    (0x85BF7, 0x85C70, "interactive selector entry and class-1 target producer"),
    (0x85D63, 0x85D68, "selector validity initialization"),
    (0x85E82, 0x85F55, "selected-unit preparation, carrier union and controller split"),
    (0x85FC5, 0x85FCA, "unrelated special-ID gate"),
    (0x8603A, 0x8604B, "CoM detour and unrelated special-ID gates"),
    (0x86094, 0x86099, "unrelated spell-5 gate"),
    (0x860DA, 0x860DF, "last pre-class unrelated-ID gate"),
    (0x86128, 0x864E9, "class filters, friendly admission and collision refusal"),
    (0x86529, 0x8652F, "special-ID gate A4"),
    (0x8656F, 0x86575, "special-ID gate 83"),
    (0x865B6, 0x865BB, "special-ID gate 45"),
    (0x865FC, 0x86602, "special-ID gate 8A"),
    (0x86643, 0x86648, "special-ID gate 3E"),
    (0x86689, 0x8668F, "special-ID gate A8"),
    (0x866D0, 0x866D5, "special-ID gate 3F"),
    (0x86716, 0x8671B, "special-ID gate 1F and ordinary join"),
    (0x8689A, 0x86959, "CoM detour closure, live-validity retry and return"),
    (0x81DBE, 0x81DCC, "resolver entry and CoM target detour"),
    (0x82039, 0x82046, "target-index load and negative guard"),
    (0x81DCC, 0x81F4C, "resolver prelude to class dispatch"),
    (0x81F4C, 0x81F6F, "resolver class dispatch"),
    (0x8262D, 0x826CC, "class-1 prefix, Mystic special call, writer and local continuation"),
    (0x80DE3, 0x80E32, "Mystic Surge near helper and random battle-enchantment grants"),
    (0x82F61, 0x82F6E, "common cast-exit bridge"),
    (0x82A9C, 0x82AAC, "CoM recalculation call and epilogue"),
)

_spec = importlib.util.spec_from_file_location(
    "f327_packet_instrument", ROOT / ".reviews" / "F327" / "extract_packet.py")
_base = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_base)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> None:
    exe = EXE_PATH.read_bytes()
    lbx = LBX_PATH.read_bytes()
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    rec_start = 0x224 + SPELL_INDEX * 0x24
    record = lbx[rec_start:rec_start + 0x24]
    selector_table = 0x86959 + record[0x15] * 2
    lines = [
        "# F328 Method B raw evidence packet",
        "",
        "Question: independently reconstruct CoM 1 Mystic Surge's named interactive player cast path. Bind its shipped spell record to the live player selector and resolver; derive the complete selected-target admission/refusal predicate; identify every Mystic-specific and generic successful write, their exact addresses and record layers; and follow the immediate continuation through evidenced recalculation calls. Distinguish player, automatic/AI, generic overland, later consumer and post-combat paths.",
        "",
        "All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F328/extract_packet.py`. Derive from these bytes; reviewed joins below are composition boundaries, not a Mystic Surge derivation.",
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
        f"Selector class-table word `[0x{selector_table:06X},0x{selector_table + 2:06X})`: `{exe[selector_table:selector_table + 2].hex(' ')}`.",
        "Resolver class-1 table word `[0x082F73,0x082F75)`: `fd 22`; reviewed resolver code base is file `0x080330`.",
        "",
    ]
    total = 0
    for lo, hi, title in EXTENTS:
        raw = exe[lo:hi]
        decoded = _base.disassemble(md, exe, lo, hi)
        total += len(decoded)
        lines += [
            f"## {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(raw)}`",
            "", "```text", *decoded, "```", "",
        ]
    lines += [
        "## Reviewed composition boundaries",
        "",
        "The common loader at `[0x395EF,0x3961C)` installs all 215 records of stride `0x24` at `DS:912E:912C`. The selected-spell caller `[0x83C53,0x83CF2)` keeps the live record index in `SI`, calls interactive selector `0388:002A`, filters its cancel result, and later calls resolver `0378:0048`; automatic selector `0378:0020` is distinct and opaque. These joins are reviewed in `F322.evidence.md`.",
        "",
        "The class-1 prefix `0418:0043`, reconstructed and reviewed in `F327.evidence.md`, explicitly saves and restores caller `SI`/`DI` on its supplied ordinary route; nested callees and the earlier resolver call `0380:0020` remain opaque. Use this only as a register/route boundary, not as Mystic-specific behavior.",
        "",
        "The CoM exit's `03D0:004D` call is reviewed `Calc_Battlefield_Bonuses` at `0x9A8AB`; its reviewed tail reaches the all-slot loop at `0x99874`, constructor call `0x9988B`, then battlefield-effects call `0x99892` (`P1.1.evidence.md`). State order and machine-state caveats, not full-pass equivalence.",
        "",
        "Known `UE_MYSTIC_SURGE = 0x00200000` consumers are outside this target: `unitcalc.c:1067-1124` and `:1886`, and `combat.c:975`, `:1094`, `:1114-1118`. The generic permanent writer is also outside the target. They may cross-check the allocation but do not establish this named route.",
        "",
        "## Required output",
        "",
        "Return source-shaped C with mandatory CoM address annotations and a no-gap ledger for every supplied extent. Decode the record and every raw operand. Inventory every branch, call and direct non-stack write on Mystic Surge's path; retain unrelated supplied branches as excluded. State the exact selected-unit predicate and collision carriers. Reconstruct the `DI == 0x5E` near helper, including its repeated random grants and their battle-record destinations, then the generic effect-mask store. Explain termination only to the extent proved by bytes and keep RNG/callees opaque. Follow the common continuation. Separate byte proof, reviewed joins and inference; request exact additional evidence rather than guessing.",
        "",
        f"Total supplied instructions: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F328" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
