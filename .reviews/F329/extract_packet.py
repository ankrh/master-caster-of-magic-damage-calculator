"""Instrument: the F329 coordinator reads this to reproduce the Method B packet."""

from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
BASE = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster of Magic DLC")
EXE_PATH = BASE / "WIZARDS.EXE"
LBX_PATH = BASE / "SPELLDAT.LBX"
SPELL_INDEX = 179
EXTENTS = (
    (0x85BF7, 0x85C70, "interactive selector entry and class-1 target producer"),
    (0x85D0E, 0x85D68, "selector setup, opaque controls and validity initialization"),
    (0x85D68, 0x85F55, "target acquisition, carrier union and raw-controller split"),
    (0x86128, 0x86167, "nonzero-controller class filter exit"),
    (0x862F6, 0x86356, "zero-controller target-type admission"),
    (0x863C5, 0x863F5, "class-1 gate"),
    (0x86468, 0x864E9, "effect collision refusal and continuation"),
    (0x8675C, 0x86959, "ordinary validity routing, retry and return"),
    (0x81DBE, 0x81DCC, "resolver entry and CoM target detour"),
    (0x82039, 0x82046, "target-index load and negative guard"),
    (0x81DCC, 0x81F6F, "resolver prelude and class dispatch"),
    (0x8262D, 0x826CC, "class-1 prefix, ordinary writer and local continuation"),
    (0x82F61, 0x82F6E, "common cast-exit bridge"),
    (0x82A9C, 0x82AAC, "CoM battlefield-recalculation call and epilogue"),
    (0x9ACD9, 0x9AD01, "reviewed battlefield aggregation tail into rebuild loop"),
    (0x99874, 0x998A6, "all-slot constructor-before-battlefield-effects loop"),
    (0x8F0D6, 0x8F0EE, "constructor call into BU_Apply_Specials"),
    (0x8F491, 0x8F4D0, "Blood Lust consumer, persistent mutation and immediate Undead package"),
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
    conventional_compares = {
        "cmp di,0x00B3": exe.count(bytes.fromhex("81 ff b3 00")),
        "cmp si,0x00B3": exe.count(bytes.fromhex("81 fe b3 00")),
        "cmp ax,0x00B3": exe.count(bytes.fromhex("3d b3 00")),
    }
    lines = [
        "# F329 Method B raw evidence packet",
        "",
        "Question: independently reconstruct CoM 1 Blood Lust's named interactive player cast path and immediate mutation path. Bind its shipped spell record to the live selector/resolver; derive the selected-target admission/refusal predicate; identify the exact flag store and layer; follow the successful route into recalculation, the persistent UM_UNDEAD grant and immediate Undead package; and inventory every evidenced grant or clear. State explicitly whether any supplied instruction clears the Blood Lust backing flag itself rather than inventing such a clear.",
        "",
        "All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F329/extract_packet.py`. Derive from these bytes; reviewed joins below are composition boundaries, not a Blood Lust derivation.",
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
        "Conventional immediate-compare byte scans are reconnaissance, not an exhaustive absence proof: " + ", ".join(f"{k}={v}" for k, v in conventional_compares.items()) + ".",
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
        "The common loader at `[0x395EF,0x3961C)` installs all 215 records of stride `0x24` at `DS:912E:912C`. The selected-spell caller `[0x83C53,0x83CF2)` keeps the live record index in `SI`, calls interactive selector `0388:002A`, filters its result, and later calls resolver `0378:0048`; automatic selector `0378:0020` is distinct and opaque. These joins are reviewed in `F322.evidence.md`.",
        "",
        "The class-1 prefix `0418:0043` saves and restores caller `SI`/`DI` on its supplied ordinary route; nested callees remain opaque. This boundary was reviewed for F327/F328 and is not Blood-Lust-specific.",
        "",
        "The `03D0:004D` call is reviewed `Calc_Battlefield_Bonuses`. Its tail reaches the all-slot loop supplied here. Constructor `03A0:003E` reaches the supplied `BU_Apply_Specials` call at `0x8F0E8`; the existing `F277.1.execution-census.md` identifies the CoM constructor's enchantment and mutation arguments. Re-derive all Blood Lust consumer writes from the supplied `0x8F491..0x8F4D0` bytes.",
        "",
        "Known later source projection `unitcalc.c:1012-1028` is outside the proof target and may be used only as a vocabulary cross-check. Generic overland writing, automatic/AI selection, dispels and post-combat teardown are separate paths unless supplied bytes join them.",
        "",
        "## Required output",
        "",
        "Return source-shaped C with mandatory `131 / 160 / com1` annotations and a no-gap ledger for every supplied extent. Decode every record field used and both dispatch words. Inventory every branch, call and direct non-stack write on Blood Lust's route; retain alternate supplied branches as excluded or conditional. State the exact ordinary selected-unit predicate and collision carriers, the battle-record store order, the immediate call order, and every persistent/battle/local mutation or ability write in the consumer. Distinguish a Blood Lust flag clear from the proved Create Outpost ability clear. If the packet does not prove a Blood Lust flag clear, say so and request an exact range only if one is essential to the named cast-to-mutation result. Keep opaque callees and automatic/AI behavior opaque.",
        "",
        f"Total supplied instructions: **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F329" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
