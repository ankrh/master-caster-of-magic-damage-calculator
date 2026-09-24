"""Instrument: the F313 coordinator reads this to reproduce the DOS Method B packet (F313.D)."""

from __future__ import annotations

import hashlib
from pathlib import Path

from capstone import CS_ARCH_X86, CS_MODE_16, Cs


ROOT = Path(__file__).resolve().parents[2]
STEAM = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic")
BUILDS = {
    "mom131": STEAM / "Master of Magic Official Release",
    "mom160": STEAM / "Master of Magic Community Patch",
    "com1": STEAM / "Master of Magic Caster of Magic DLC",
}
RECORD = {"mom131": 70, "mom160": 70, "com1": 77}

# Extents are half-open file offsets. When a build's bytes equal an earlier build's for the
# same extent, the packet prints the hash and says so instead of repeating the listing; the
# instruction total counts each distinct listing once.
EXTENTS = (
    (0x862F9, 0x863F0, "selector: type-0x14 target gate, DI=1, special-ID probes, class-1/15 filter"),
    (0x863F0, 0x86468, "selector: spell-ID test at 0x863F0 and its body"),
    (0x8675C, 0x8675F, "selector: common route"),
    (0x868C9, 0x86959, "selector: live-validity tests, intervening calls and return"),
    (0xAAE11, 0xAAF27, "resolver prefix 0418:0043 (resolved), entry through the ID/class gates and helper paths"),
    (0xAB03A, 0xAB040, "resolver prefix register restore and return"),
)
RESOLVER = {
    "mom131": ((0x8262D, 0x8277B, "resolver class-1 body, store and local continuation"),
               (0x82F61, 0x82F71, "resolver common exit")),
    "mom160": ((0x8262D, 0x8277B, "resolver class-1 body, store and local continuation"),
               (0x82F61, 0x82F71, "resolver common exit")),
    "com1": ((0x8262D, 0x826CC, "resolver class-1 body, store and local continuation"),
             (0x82F61, 0x82F6E, "resolver common exit bridge"),
             (0x82A9C, 0x82AAC, "resolver recalculation call and epilogue")),
}
TABLE_WORDS = ((0x8695B, "selector class-1 table word CS:10AB"),
               (0x82F73, "resolver class-1 table word"))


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
    exes = {b: (d / "WIZARDS.EXE").read_bytes() for b, d in BUILDS.items()}
    lines = [
        "# F313.D Method B raw evidence packet — DOS Haste named player cast",
        "",
        "All addresses are raw `WIZARDS.EXE` file offsets; code is x86-16 (Borland C++ 1991, VROOMM overlays). "
        "Reproduce with `python .reviews/F313/extract_packet.py`. Listings use Capstone 16-bit mode with the "
        "project's 0x98/0x99 mnemonic correction (`cbw`/`cwd` when no 0x66 prefix). Cross-check any range with "
        "`python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; far calls resolve with "
        "`python tools/resolve_dos_overlays.py <WIZARDS.EXE> <seg> <off>`.",
        "",
        "## Frozen inputs",
        "",
    ]
    for build, d in BUILDS.items():
        exe = exes[build]
        lbx = (d / "SPELLDAT.LBX").read_bytes()
        idx = RECORD[build]
        start = 0x224 + idx * 0x24
        rec = lbx[start:start + 0x24]
        lines += [
            f"### {build}",
            "",
            f"- Binary `{(d / 'WIZARDS.EXE').as_posix()}`; size {len(exe)}; SHA256 `{sha(exe)}`.",
            f"- Data `{(d / 'SPELLDAT.LBX').as_posix()}`; size {len(lbx)}; SHA256 `{sha(lbx)}`.",
            f"- SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}` (record count, record size; little-endian words).",
            f"- Record {idx} (0x{idx:02X}) `[0x{start:04X},0x{start + 0x24:04X})`; SHA256 `{sha(rec)}`: `{rec.hex(' ')}`",
        ]
        for off, title in TABLE_WORDS:
            lines.append(f"- {title} at `0x{off:05X}`: bytes `{exe[off:off + 2].hex(' ')}`.")
        lines.append("")

    lines += ["## Far-call resolution (tool output, all three builds identical)", "", "```text"]
    lines += [
        "0418:0043 -> overlay seg 131 slot 7 (body A90F0+1D21) -> AAE11",
        "03A0:003E -> overlay seg 116 slot 6 (body 8DBD0+122D) -> 8EDFD",
        "03A0:0052 -> overlay seg 116 slot 10 (body 8DBD0+2339) -> 8FF09",
        "03E0:003E -> overlay seg 124 slot 6 (body 9E4E0+0C4D) -> 9F12D",
        "03D0:004D -> overlay seg 122 slot 9 (body 98F60+194B) -> 9A8AB",
        "00E0:001A -> resident seg 28 -> 1278A",
        "0318:0020 -> overlay seg 99 slot 0 (body 767A0+0000) -> 767A0",
        "0008:0503 -> resident seg 1 -> 06DC3",
        "0048:00E1 -> resident seg 9 -> 08211",
        "04A8:002A -> overlay seg 149 slot 2 (body CF300+0322) -> CF622",
        "```",
        "",
        "Names of resolved callees from reviewed project evidence (names only; bodies are not supplied and stay opaque): "
        "`0x8EDFD` is the battle-unit constructor (`R6.1b.evidence.md`:1-4, \"battle-unit constructor ... `0x8EDFD..0x8F310` in all three builds\"); "
        "`0x8FF09` is `BU_Apply_Battlefield_Effects` (`R6.1c.evidence.md`:4-5); "
        "`0x9F12D` is `Battle_Unit_Moves2` (`R6.1g.evidence.md`:14, \"| `Battle_Unit_Moves2` | — | — | `[0x9F12D, 0x9F2D4)` |\"); "
        "`0x9A8AB` is `Calc_Battlefield_Bonuses` (`R6.5d.evidence.md`:3-4). Others are unnamed.",
        "",
        "## Raw extents",
        "",
    ]
    total = 0
    for lo, hi, title in EXTENTS:
        seen: dict[str, str] = {}
        for build in BUILDS:
            raw = exes[build][lo:hi]
            h = sha(raw)
            if h in seen:
                lines += [f"### {build} — {title}: `[0x{lo:06X},0x{hi:06X})`; SHA256 `{h}`",
                          "", f"Bytes identical to {seen[h]} for this extent; listing not repeated.", ""]
                continue
            seen[h] = build
            decoded = disassemble(md, exes[build], lo, hi)
            total += len(decoded)
            lines += [f"### {build} — {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{h}`",
                      "", "```text", *decoded, "```", ""]
    for build in BUILDS:
        for lo, hi, title in RESOLVER[build]:
            raw = exes[build][lo:hi]
            decoded = disassemble(md, exes[build], lo, hi)
            total += len(decoded)
            lines += [f"### {build} — {title}: `[0x{lo:06X},0x{hi:06X})` — {len(decoded)} instructions; SHA256 `{sha(raw)}`",
                      "", "```text", *decoded, "```", ""]

    lines += [
        "## Reviewed composition boundaries (reuse; do not rederive)",
        "",
        "These are quoted verbatim from reviewed project evidence for code that precedes or follows the supplied extents. "
        "They are sibling-spell results; verify each join against the supplied bytes and state any claim they do not establish for this spell.",
        "",
        "Selector class-1 target-type producer, `Reference docs/DOS reconstructed/F272.3-source.evidence.md`:18-26:",
        "",
        "> The existing A32 human dispatcher at 0x85C29..0x85C4C selects class 1's word at",
        "> CS:10AB, file 0x8695B, with CS file base 0x858B0. [...]",
        "> | MoM 1.31 | 0x03B7 | 0x85C67 | Word DS:C8A6=0x0014; jump 0x85D0E at 0x85C6D |",
        "> | CP 1.60 | 0x03B0 | 0x85C60 | AL=0x14; jump 0x85C66 at 0x85C62 |",
        "> | CoM 6.08 | 0x03B0 | 0x85C60 | AL=0x14; jump 0x85C66 at 0x85C62 |",
        "",
        "Selector entry, controller split and the route to `0x862F9`, `Reference docs/DOS reconstructed/P1.3.evidence.md`:17-21 (Holy Weapon, class 15) and `F272.3-source.evidence.md`:39-40:",
        "",
        "> For a nonnegative selected index, the controller comparison reads the **current battle",
        "> record** at DS:922A, stride `0x6E`, byte `+0x35`. Controller zero reaches the local friendly",
        "> target gate. Other controllers retain DI=0 for this spell: CP's signed AL comparison at",
        "> `0x85F26` goes directly to the common join; MoM/CoM reach it through the existing class filter.",
        "",
        "> - [P1.3](P1.3.evidence.md)'s L85E82 constructs the current permanent/item/battle",
        ">   enchantment union. Its controller split at L85F0F routes controller 0 to L862F9.",
        "",
        "Resolver entry and class dispatch, `Reference docs/DOS reconstructed/F326.evidence.md`:97-103 (CoM 1; the same table word is supplied above for every build):",
        "",
        "> The resolver entry loads spell argument 0 into `DI` at `0x81DC6`, takes the CoM detour, and loads",
        "> target argument 1 into `SI` at `0x82039`. A negative target exits before dispatch. No instruction",
        "> on the supplied path to `0x81F4C` changes `SI` or `DI`; the opaque `0380:0020` call is treated under",
        "> the generated code's callee-save convention.",
        ">",
        "> The class-1 resolver table word at `0x82F73` is `0x22FD`; with code base `0x80330`, it selects",
        "> `0x8262D`.",
        "",
        "Interactive versus automatic selection, `Reference docs/DOS reconstructed/F326.evidence.md`:92-93: "
        "\"The separate automatic/AI selector `0378:0020` remains opaque and no player predicate is attributed to it.\"",
        "",
        "The spell-table far pointer is `DS:912C` (segment word `DS:912E`), stride `0x24`; the battle-unit far pointer is `DS:922A` (segment `DS:922C`), stride `0x6E`. "
        "Existing layout names (ReMoM `MOM_DAT.h` vocabulary) for battle-unit offsets used by the reviewed sources: `+0x07` unnamed movement byte in this project's sources, `+0x22` `Combat_Effects`, `+0x35` `controller_idx`, `+0x3A/+0x3C` battle `enchantments` low/high words. "
        "Check each name against its offset; the bytes own the meaning.",
        "",
        "## Question",
        "",
        "Independently reconstruct, for MoM 1.31, CP 1.60 and CoM 1, the complete named **player** cast path of the Haste spell record above "
        "(record 70 in MoM/CP, record 77 in CoM 1): record binding (name, class byte `+0x15`, realm `+0x17`, effect words `+0x20/+0x22`), "
        "the player target admission from `0x862F9` through the return at `0x86959`, the resolver path from `0x8262D` through the prefix call and its return, "
        "the cast's own write to its unit-enchantment record (exact store address, destination field and layer, mask per build), and the post-store continuation "
        "to the resolver's return, including every call in order and any read/write of battle-unit byte `+0x07`.",
        "",
        "Answer explicitly, each with addresses and per build:",
        "",
        "1. Which live spell index reaches the `0x863F0` and `0x82645` comparisons for Haste, and whether any earlier special-ID probe in the supplied selector extent or the prefix diverts it.",
        "2. The complete player admission predicate for Haste: which record layer(s) and bit(s) are tested, on which battle unit (identify the index source, e.g. `[bp-0xC]`), what DI holds on each path when control reaches `0x8675C`, and whether Haste reaches the generic three-carrier mask collision at `0x86468`.",
        "3. Whether the record's own effect mask (`+0x20/+0x22`) is read anywhere on the Haste path in either the selector or the resolver.",
        "4. The exact store: per build, the instruction(s), field, layer (`Combat_Effects` versus battle `enchantments` versus permanent `_UNITS[].enchantments`), and mask; and any other write the Haste branch makes (e.g. to byte `+0x07`).",
        "5. The immediate continuation after the store to the resolver's far return, per build, with every call in order, the handling of byte `+0x07` around the constructor and battlefield-effects calls, and whether CoM 1 reaches `Calc_Battlefield_Bonuses`.",
        "6. Whether the resolver prefix `0418:0043` preserves SI and DI on the Haste path (stack balance), and whether any of its gates is Haste-specific.",
        "7. Every version difference on this path.",
        "",
        "## Required output",
        "",
        "Source-shaped C, per `Reference docs/DOS reconstructed/README.md` conventions: ReMoM field vocabulary, symbolic constants defined from the raw values, "
        "mandatory `131 / 160 / com1` address annotations on every statement (`0x` + hex, `=` for same-as-1.31, `—` for not executed), one body with explicit `#if BUILD ==` branches only where the executed bytes diverge. "
        "Per-build no-gap coverage ledgers (`| N | build | Start | End | Within | Disposition | Title |`) over every supplied extent, with call/branch/write inventories. "
        "Treat unnamed callees as opaque; do not claim excluded code absent. Mark uncertainties. "
        "If essential evidence is missing, list exact ranges under a final heading `Evidence requests`.",
        "",
        f"Total supplied instructions (each distinct listing counted once): **{total}** (initial-packet limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F313" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
