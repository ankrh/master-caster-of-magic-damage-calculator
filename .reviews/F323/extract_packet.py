"""Instrument: the F323 coordinator reads this to reproduce the Method B evidence packet."""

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


def main() -> None:
    md = Cs(CS_ARCH_X86, CS_MODE_16)
    lines = [
        "# F323 Method B raw evidence packet",
        "",
        "Question: independently reconstruct how DOS Black Sleep record 165 is loaded and kept as the selected player class-13 spell, then derive the successful generic Combat_Effects store's immediate continuation and relevant post-store call sequence/version differences. Separate immediate writes/calls from later recalculation and from AI selection/resistance. Do not rederive Black Sleep's later consumer arithmetic.",
        "",
        "All addresses are executable file offsets and all code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F323/extract_packet.py`. The packet contains no existing reconstruction of Black Sleep's named binding or its immediate continuation. A32's generic writer and existing constructor/battlefield routines are external reviewed boundaries, quoted below only to identify joins.",
        "",
        "## Frozen inputs and extraction",
        "",
        "Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; this instrument uses Capstone 16-bit mode and the project's 0x98/0x99 mnemonic correction.",
        "",
    ]
    total = 0
    for build, (exe_path, lbx_path) in shared.BUILDS.items():
        exe = exe_path.read_bytes()
        lbx = lbx_path.read_bytes()
        lines += [
            f"## {build}",
            "",
            f"Binary `{exe_path.as_posix()}`; size {len(exe)}; SHA256 `{shared.sha(exe)}`.",
            f"Data `{lbx_path.as_posix()}`; size {len(lbx)}; SHA256 `{shared.sha(lbx)}`.",
            "",
        ]
        record_start = 0x224 + 165 * 0x24
        record = lbx[record_start:record_start + 0x24]
        lines += [
            f"SPELLDAT header `[0x220,0x224)`: `{lbx[0x220:0x224].hex(' ')}`.",
            f"Record 165 `[0x{record_start:04X},0x{record_start + 0x24:04X})`; SHA256 `{shared.sha(record)}`:",
            f"`{record.hex(' ')}`",
            "",
        ]
        for start, end, title in shared.EXTENTS + shared.POST_STORE_EXTENTS[build]:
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
        for start, end, title in shared.DATA_SLICES:
            raw = exe[start:end]
            lines += [
                f"Data — {title}: `[0x{start:06X},0x{end:06X})`; SHA256 `{shared.sha(raw)}`; bytes `{raw.hex(' ')}`.",
                "",
            ]

    lines += [
        "## Reviewed boundaries to reuse, not rederive",
        "",
        "`Reference docs/DOS reconstructed/F250.3.reconciliation.md:11-14`: \"[A32](A32.evidence.md) and [combat.c](combat.c) own the existing class-13/16 prefix/store, `[0x81F4C,0x81F6F)` and `[0x82256,0x822E9)`, in every build. On a successful resistance check it ORs the runtime spell mask into **BATTLE_UNIT.Combat_Effects**, not `_UNITS.enchantments`.\"",
        "",
        "`Reference docs/DOS reconstructed/F250.3.reconciliation.md:22`: Black Sleep's \"Binding remains open; additional immediate post-store effects lie beyond A32 and are not merged. The known readers do not establish those effects.\"",
        "",
        "`Reference docs/DOS reconstructed/P1.holy-weapon-cast-boundary.md:49-50` identifies far `03A0:003E` as `BU_Construct` at file `0x8EDFD`, and `03A0:0052` as `BU_Apply_Battlefield_Effects` at file `0x8FF09`. Reuse those reviewed bodies; do not derive them again.",
        "",
        "`Reference docs/DOS reconstructed/F250.4.dos.evidence.md:15-18` owns the target-screen already-set and realm-specific immunity predicate. Join the named record to it; do not rederive excluded predicate bytes.",
        "",
        "## Required output",
        "",
        "Return a complete source-shaped C derivation with mandatory `131 / 160 / com1` address annotations, per-build no-gap coverage ledgers for every supplied code extent, record-field decoding, explicit call/branch/write inventories, instruction totals, and uncertainties. State exactly which Black Sleep writes occur immediately after the generic store in each build, which calls follow, whether constructor/battlefield recalculation occurs locally, and what movement value is saved/restored. Identify player targeting/casting versus AI selection and resistance. Treat unreviewed callees as opaque and do not infer preservation across them. Expand symbolic values back to raw operands. Do not claim code outside supplied extents is absent.",
        "",
        f"Total supplied instructions across all builds: **{total}** (limit 1,200).",
        "",
    ]
    if total > 1200:
        raise SystemExit(f"instruction limit exceeded: {total}")
    out = ROOT / ".reviews" / "F323" / "packet.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out} with {total} instructions")


if __name__ == "__main__":
    main()
