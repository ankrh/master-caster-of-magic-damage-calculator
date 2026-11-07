# INSTRUMENT: battle-unit stats of a DOS build (MoM 1.31, MoM CP 1.60, CoM 1) computed by its WIZARDS.EXE itself under CPU emulation. Read by whoever checks a DOS fixture's derived stats against the game.
"""Run a DOS build's own battle-unit stat routines over a stated engine state.

This executes the game's code, not a reconstruction of it. The build is named by --version
(`VERSIONS`). The load module of its `WIZARDS.EXE` (path and md5 are read from
`Reference docs/MoM binary analysis.md`, *The binaries*, and the md5 is checked) is loaded into a 16-bit real-mode CPU emulator (unicorn) with its MZ
relocations applied. Overlays are loaded on first use: each VROOMM stub's
`INT 3Fh` is intercepted, the overlay body is copied into a pool, its fixup
list (`segment index * 8` words, see `resolve_dos_overlays.py`) is resolved to
the resident segment table, and execution continues in the body. A CP 1.60 entry that
repeats an applied offset or names no segment index is one the patch retired
(`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`, *Retired fixups*): it is left
unapplied, and executing its word halts. Nothing else
of the game runs: no startup code, no file I/O, no screen; the screens a cast
request runs through are scripted and their draw, input and message calls
stubbed (*Cast requests*, below). Any other interrupt halts the run.

Record layouts (offsets, widths, signedness, strides, far-pointer words) are the
F398 collation, read from their single code home `Calculator/dos_records.js`
(`tools/dos_record_layouts.py`).

The engine state is crafted, so a result is only as good as the state stated:

* The unit-type table is the EXE's own initialised data (unit_types base, stride
  0x24). A custom unit replaces one row: `row` on a base `type` zeroes its 0x24
  bytes and writes the fields it states, keyed by the unit_types field names.
* `_UNITS`, battle units, combat enchantments, battlefield, hero table, items
  and the three side-maxima arrays are zeroed far allocations whose pointers
  are written into DGROUP. The optional "battlefield" block states the city-wall
  words (F398 names; `walls` is the 16 words of the 4x4, row by row), which the
  battlefield builder would otherwise write; the builder itself is not run. Player global-enchantment bytes are the player
  record's `Globals[]`, and a player's "warlord" its Warlord retort byte (+0x065).
  The combat node word is -1 unless stated; 0 would mean a Sorcery node.
* A unit stating "xp" has that XP, and its stored `Level` is then the return of
  the game's `Calc_Unit_Level` (0x9761F) over the stated records, stored as the
  game's recompute stores it (the low byte, 131:0xBF318): the project CLAUDE.md's
  Ruling on the stored level; it is stored again after the overland requests where their
  stores change the return. "level" is the Level the call starts from, which it
  returns unchanged for a type at or above Magic Spirit's row.
* Predefined heroes state native template talents plus extra talent steps. Equipment is empty.
* With "requests", SPELLDAT.LBX's records are the spell table (*Cast requests*).
* combat.received_bonuses states {owner, holy_bonus, resistance_to_all} for each original
  side, as integer card values -50..50, and on CoM 1 also guiding_beacon, soul_linker and
  divine_barrier, its hero-aura groups 1, 2 and 3 (DS 0x3AAC + 7 * group + side; F449.5b,
  *Hero auras*), integers 0..99. At 0x9A96E, after every native side-array clear,
  the inputs join those maxima before the native provider scan and Holy Bonus fold
  (CLAUDE.md, Rulings). They add no participants or other state.
* combat.city states a city on the combat square: `g_9284` is 1, as the strategic attacker's
  overland move into it leaves it, and 0 otherwise.
* A player's "tactician" and "guardian" are CoM 1's retort bytes (`players` +0x067, +0x06A, the
  layouts' CoM 1 divergences in `Calculator/dos_records.js`), and "events" states CoM 1's Bad
  Moon and Conjunction of Nature words (+0x50, +0x58 of the events record) active, 2.

Every code address below is MoM 1.31's. Another build uses one only where its bytes from
TRUST_WINDOW before the address to TRUST_WINDOW after it are 1.31's and, for an address in an
overlay, the overlay's body is where 1.31's is, of its size, and each of 1.31's stub slots
still enters it where 1.31's does (`Machine.established`). CP 1.60 is a same-size, in-place
patch of 1.31 that relinks some overlays (`Reference docs/MoM binary analysis.md`, *The
binaries*; `Reference docs/DOS reconstructed/F789.cp160-diff-map.md`, *Overlays CP 1.60
relinked*), so such an address is the same code in both, reached the same way. A build also uses
the addresses its row of ESTABLISHED lists, each with the evidence that it is that build's
counterpart. CoM 1 keeps 1.31's overlay bases and sizes but two
(`Reference docs/DOS reconstructed/F816.com1-diff-map.md`, *Layout*) and rewrites many routines
in place behind 1.31's entries, which its ESTABLISHED row lists. A run that would call, hook or
read any other address halts, naming it. The protocol is 1.31's, except where CoM 1's is stated.

Protocol. The calls the MoM 1.31 combat-start schedule makes on the stat path
before the first action (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`):
  0. the overland requests, each through the overland cast routine;
  1. the unit loader's `Load_Battle_Unit(i, &bu[i])` (0x8EAB9) for every unit;
     it calls `BU_Construct` itself;
     when combat.square is stated, the loader's per-side water-entry pass (0x9E979);
  2. the stated battle-time state is OR-ed in (bu enchantments, Combat_Effects)
     and the combat enchantments are written. This step is the oracle's own
     convention for stating state no request makes: the combat-start path writes
     no combat enchantment but CE[1..3] before the first action (F399, *Census*);
  3. `Calc_Battlefield_Bonuses(structure)` (0x9A8AB), the call at 0x6B25A;
  4. the preparation pass, `passes` times (default 2: F399's case A, where the
     attacker is the player in `g_BD8C` and its first action follows two passes):
     `Calc_Battlefield_Bonuses(structure)` (0x6C65C), then each active unit's
     `BU_Construct` (0x8EDFD, called at 0x6C6A7) and `BU_Apply_Battlefield_Effects`
     (0x8FF09, called at 0x6C6C0). Of the branches the pass gates on combat
     enchantments, which are zero there in the game (F399, *Census*), the drain
     0x87E1D (slots 0x1A/0x1B, called at 0x6C5EE) is run first, the game's own
     routine; a stated slot of the others (PASS_GATES) halts. The pass's other
     calls write movement and action state the stat routines do not read.
     CoM 1 (COM1_PASS; F399, *CoM 1*) runs one pass before the first action in every case,
     so `passes` is 1 and another count halts. After each active unit's two calls the pass
     runs `Battle_Unit_Moves2` (called at com1:0x6C6C8), clears `Move_Flags`' 0x0800 and
     0x1000 (0x6C6DD), stores the movement (0x6C6EA) and calls
     `Calc_Battlefield_Bonuses(structure)` (0x6CA8E), whose CoM 1 tail rebuilds every battle
     unit. The branches it gates on combat enchantments run in CoM 1's first pass: the drain,
     as in 1.31, and Terror's mark (slots 0x10/0x11, com1:0x6C73D), which it makes after a unit's
     movement store, its cower roll taken as resisted (the project CLAUDE.md, *Rulings*, as F818
     proposes it); a stated slot of PASS_GATES' others halts. Its healing, stop and confusion
     branches are not run, as in 1.31;
  4a. A unit stating "summoned" was summoned during the combat (the calculator's CoM 1 Combat
     Summoned, and its MoM 1.31 and CP 1.60 roster card of a type that exists only as a combat
     summon: the resolver's class-0 case, or for a MoM Demon the Demon Lord's summon, after its
     Create_Unit; native/prepare.c). Its `_UNITS` record is on Create_Unit's plane 9 at square
     (0, 0) (131:0x82EFF..0x82F21, 0x87C67..0x87C91; com1:0x82F04..0x82F21). It states no "xp"
     and level 0, so no Calc_Unit_Level return is stored in its Level. Steps 1 and 2 leave it
     out, and its battle slot is the vacant record (VACANT_RECORD) until its own summon, on which
     neither step 4 nor an earlier unit's summon makes BU_Construct or
     BU_Apply_Battlefield_Effects: in the game the summon appends the unit past every slot the
     combat start and the earlier summons rebuild (F841.com1-summon-vacant-slot.evidence.md;
     F847.mom-combat-summon.evidence.md). Then, in unit order, the game's slot placement
     FUN_75BE4 (0x75BE4, far 0310:0061, which both summons call) loads it, run with
     `_combat_total_unit_count` at the unit's own slot so that the append (0x75BF3..0x75C09)
     loads it there; the slots are this oracle's convention, as the port's single-unit
     preparation's are, and the count is then the spec's again. Combat_Figure_Load (0xF2D72, far
     0518:0039), the figure picture, returns 0. In CoM 1 the loader (com1:0x75C69) draws
     `Random(4)` for a Demon below slot 0x13 (com1:0x75D27), answered with the unit's
     "summoned": {"demon_draw": face}, and the case's exit follows, its
     `Calc_Battlefield_Bonuses` (com1:0x82F5F -> 0x82A9C). MoM 1.31's and CP 1.60's loader draws
     nothing ("summoned": {}), and neither summon's exit rebuilds a battle unit (131:0x82F61..
     0x82F70; 0x87D27, 0x83301 -> 0x83F0C; 160:=). Any other draw halts. The arrival animation and
     the redraws, whose writes are display fields (F455.3; F468; F837.com1-demon-draw.evidence.md),
     are not run;
  5. when combat.square is stated, the end test (0x7B750, at 0x6B3EE), with the
     out-of-scope retreat answered no; only a continuing combat runs the combat
     requests, each through the target screen and the resolver;
  5a. CoM 1, in a continuing combat: one more `Calc_Battlefield_Bonuses(structure)`, whose tail
     rebuilds every battle unit (com1:0x99874): the project CLAUDE.md's Ruling that the records
     at the click are those one more all-unit rebuild leaves after the last request's;
  6. each unit's "damage", its Damage Taken, through the game's `BU_ApplyDamage`
     (0x87389) as regular damage: the unit entered the combat undamaged and
     received it after the combat start and before the click (the project
     CLAUDE.md's Ruling on Damage Taken). A damage that leaves no figure standing
     halts: the routine's elimination tail (0x8752F) is not run. In CoM 1, a unit
     whose figures a return left holding more damage is instead healed the
     difference by the game's `Battle_Unit_Heal` (0x7FCBA) with temp_hits 0 (see
     *CoM 1's returns* below).
Combat-time rules outside these routines (to-hit assembly, the defender To
Block penalty, damage) are not run; `to_hit_*` below are only the stored
fields.

Usage:
    python tools/oracle.py --version mom_1.31|mom_cp_1.60.00|com_6.08 spec.json|- [--exe WIZARDS.EXE] [--raw]

A JSON list of specs runs as a batch and prints a list of results.

Spec (JSON; integers may be given as "0x.." strings):
    {"combat": {"attacker": 0, "defender": 1, "structure": 0, "node_type": -1,
                "combat_enchantments": {"0x0E": 1}, "passes": 2, "square": 1},
     "players": [{"globals": {"10": 1}, "warlord": 1}, {}],
     "battlefield": {"walled": 1, "walls": [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1],
                     "wall_of_fire": 0, "wall_of_darkness": 0},
     "units": [{"type": 39, "row": {"Melee": 7, "race": 0, "To_Hit": 7},
                "owner": 0, "level": 0, "weapon": 0, "mutations": 0,
                "enchantments": 0, "damage": 0,
                "battle": {"enchantments": 0, "combat_effects": 0},
                "summoned": {"demon_draw": 1}}],
     "requests": [{"spell": "Holy Weapon", "target": 0, "caster": 0},
                  {"spell": "Warp Creature", "target": 0, "caster": 1, "draw": 2}]}
Each result's "casts" gives every request's outcome: "refused" is null for a cast
the screens admitted, else "target screen", "pick cancelled", "no pick" or
"reroll" (*Cast requests*).

Requires: pip install unicorn (measured with unicorn 2.1.4). Two quirks of that
version shape the code: without a per-instruction hook, the CS:IP written by
the INT 3Fh hook is not honoured; and a UC_HOOK_MEM_READ whose range covers the
stack makes `retf` return to a wrong address, so a read tracer must exclude
the stack, DGROUP below STACK_TOP.
"""
import argparse
import hashlib
import json
import os
import re
import struct
import sys

from unicorn import Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_INTR, UC_HOOK_CODE, UC_HOOK_MEM_READ
from unicorn.x86_const import (UC_X86_REG_AX, UC_X86_REG_BP, UC_X86_REG_CS, UC_X86_REG_DS,
                               UC_X86_REG_ES, UC_X86_REG_IP, UC_X86_REG_SI, UC_X86_REG_SP,
                               UC_X86_REG_SS)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from resolve_dos_overlays import Overlays  # noqa: E402
import dos_record_layouts  # noqa: E402

BINARIES_DOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Reference docs',
                            'MoM binary analysis.md')


def binaries_row(name):
    """(path, md5) of the binaries table's row `name`, the single home of both."""
    for line in open(BINARIES_DOC, encoding='utf-8'):
        cells = [c.strip().strip('`') for c in line.split('|')]
        if len(cells) > 3 and cells[1] == name:
            return cells[2], cells[3]
    raise SystemExit(f'{BINARIES_DOC}: no `{name}` row in the binaries table')


# Each build the instruments run, by the calculator's version id: its rows in the binaries table.
VERSIONS = {
    'mom_1.31': {'exe': 'MoM 1.31', 'spells': 'MoM 1.31 spell table',
                 'magic': 'MoM 1.31 new-game initialization'},
    'mom_cp_1.60.00': {'exe': 'MoM CP 1.60', 'spells': 'MoM CP 1.60 spell table',
                       'magic': 'MoM CP 1.60 new-game initialization'},
    # The binaries table has no CoM 1 MAGIC.EXE row: a CoM 1 hero halts (`binary`).
    'com_6.08': {'exe': 'CoM 1', 'spells': 'CoM 1 spell table', 'magic': None},
}
BASE_VERSION = 'mom_1.31'   # the build whose addresses this module states
TRUST_WINDOW = 16
# The addresses a build uses that the byte and overlay test (`Machine.difference`) refuses, each
# with its evidence: a 1.31 address that is the same code in the build, reached the same way, or
# an address of the build's own that its callers reach in place of 1.31's. The evidence files are
# under `Reference docs/DOS reconstructed/`.
ESTABLISHED = {
    'mom_cp_1.60.00': {
        # Stubs whose entry is preceded by changed bytes of another routine or data; the body
        # from the entry to its retf is 1.31's bytes.
        0x181FC: 'entry of 0118:006C; 0x181EC..0x181FA, before it, are data',
        0x1FC82: 'entry of 0120:6C22; the changed 0x1FC5F..0x1FC73 are the event read 0x1FC38',
        0xB1A03: 'entry of 0430:004D; the changed 0xB19F0..0xB19F8 are the routine before it',
        # The screens (F250.4.dos.evidence.md, *CP 1.60 diff pass*; F404b.target-picker.
        # evidence.md, *CP 1.60*; F404.target-screen.evidence.md, *CP 1.60*): entries and bounds
        # at 1.31's addresses in overlays 70 and 113, which are not relinked; the frames grow.
        0x50200: 'picker entry, far 0230:0020; frame sub sp,0x50 (F404b, CP 1.60)',
        0x85BF7: 'combat target screen entry, far 0388:002A; frame sub sp,0x2C (F250.4, CP 1.60)',
        0x86958: "combat target screen's retf; its class table follows (F250.4, CP 1.60)",
        0x5EC80: "Unit_Stack_Popup entry; returns the row's unit as in 1.31 (F404b, CP 1.60)",
        0x1DF57: "CP 1.60's key-field call, far 0120:4EF7, from the two screens' input loops "
                 '(F250.4, CP 1.60: 0x85D52, 0x85D5D; F404b, CP 1.60: 0x506FD, 0x50709)',
        0x43FE0: "overlay 57 slot 9 (01C8:004D), relinked; CP 1.60's own, the picker's call at "
                 '0x50719 (F404b, CP 1.60; BUILD_STUBS)',
        # Overlay 67 is relinked in slot 4 only (F789.cp160-diff-map.md); these builders' slots
        # 2, 8 and 11 enter its unchanged body at 1.31's offsets.
        0x4D9D7: 'overlay 67 slot 2 (0218:002A), unchanged',
        0x4DCE7: 'Build_Cell_Entities, overlay 67 slot 8 (0218:0048), unchanged (F404b, CP 1.60)',
        0x4E310: 'overlay 67 slot 11 (0218:0057), unchanged',
        # The attack (attack_oracle.py).
        0x9932C: "the ranged phase's BU_ProcessAttack return; the call at 0x99329 is 1.31's, the "
                 'damage fold after it is rewritten (combat.c, R6.2a, 160:0x9932F..0x99357; '
                 'F448.3.cp160-click.evidence.md)',
        0xD8FC8: 'battlefield layout builder entry, overlay 154 not relinked; it clears walled '
                 'on entry (F426.battlefield-walls.evidence.md, CP 1.60)',
        # Calc_Battlefield_Bonuses: the provider scan's `xor si,si` after the clear loop's
        # `jl` (0x9A96C) in both builds; CP 1.60 then clears its prayer-source bytes at 0x9A970
        # (combat.c, R6.5d.evidence.md).
        0x9A96E: 'the received-bonus hook: after every side-array clear, before the scan',
        # Zombie Mastery's tests (IN_PLACE_TESTS): in [0x9C398,0x9C55D) CP 1.60's bytes differ
        # from 1.31's only at 0x9C3C3..0x9C3CF and within 0x9C41E..0x9C55C, its stores, so its
        # tests start and end at 1.31's addresses; 0x9C3C9 is CP 1.60's own immunity test
        # (F778.in-place-conversions.evidence.md, *CP 1.60*; combat.c, F778).
        0x9C398: "Zombie Mastery branch head; the status-5 branch before it is CP 1.60's own",
        0x9C3A2: "Zombie Mastery's Globals test, 1.31's bytes",
        0x9C3B9: "Zombie Mastery's status test, 1.31's bytes; the nop fill follows",
        0x9C3C9: "CP 1.60's Magic/Death Immunity test (test byte es:[bx+0x18], 0x60)",
        0x9C3D0: "Zombie Mastery's race test, 1.31's bytes",
        0x9C55D: "the branch's loop increment, where its refusals jump; the stores before it are "
                 "CP 1.60's own",
        # The combat summon (step 4a): FUN_75BE4's append path [0x75BE4, 0x75C49) is 1.31's
        # bytes; the changed 0x75BC0..0x75BE3 are the routine before it, and its reuse path
        # from 0x75C49 differs (F847.mom-combat-summon.evidence.md).
        0x75BE4: "FUN_75BE4, far 0310:0061, the slot placement; its near call 0x75C03 enters "
                 "CP 1.60's loader 0x75C69 (R9-G1a-R1, F847)",
    },
    # CoM 1 keeps every overlay body's base and size but 147's and 164's
    # (F816.com1-diff-map.md, *Layout*); these are its routines rewritten in place behind 1.31's
    # entries, or 1.31's code in an overlay whose other slots moved.
    'com_6.08': {
        # Overlay 116: 1.31's base, size and export slots; every routine starts at 1.31's
        # address and is rewritten in place (F449.5a.com1-constructor.evidence.md, *Layout*;
        # F449.5b.com1-battlefield.evidence.md).
        0x8EDFD: 'BU_Construct, overlay 116 slot 6 (F449.5a, *Layout*)',
        0x8FF09: 'BU_Apply_Battlefield_Effects, overlay 116 slot 8 entry (F449.5b)',
        # Calc_Battlefield_Bonuses: 0x9A96E is the `xor si,si` after the clear loop's `jl`
        # (com1:0x9A96C), which in CoM 1 also clears the five hero-aura groups; 0x9A970 then
        # clears the prayer-source bytes, as in CP 1.60, and the scan starts at 0x9A975
        # (F449.5b, *Rulings addresses*).
        0x9A96E: 'the received-bonus hook: after every side-array clear, before the scan',
        # FUN_9E979 is identical at 1.31's address, [0x9E979,0x9EAAF) (F816, *Identical at
        # 1.31's address*); the bytes before it are the preceding routine's epilogue.
        0x9E979: 'FUN_9E979 entry, overlay 124 slot 37; its body is 1.31\'s bytes',
        # The outer loader's special-type status blocks (see `prepare`) are 1.31's bytes from 16
        # before to 16 after; overlay 98's slot 47 alone moved, to 0x74638 (F399, *CoM 1*), and
        # the blocks are entered directly, not through a slot.
        0x75DF8: "attacker block of the loader's status test, 1.31's bytes (F399, *CoM 1*)",
        0x75E3E: "its join, 1.31's bytes", 0x75FB4: "defender block, 1.31's bytes",
        0x75FFA: "its join, 1.31's bytes",
        # Battle_Unit_Moves2, overlay 124 slot 62 (far 03E0:003E), rewritten in place behind
        # 1.31's entry (`MoM binary analysis.md`, its CoM 1 row; unitcalc.c, R6.1g).
        0x9F12D: 'Battle_Unit_Moves2 entry, overlay 124 slot 62',
        # Random: 1.31's entry and frame, which also saves CX (com1:0xFFB0, popped at 0x10031),
        # and a 13-bit draw (0xFFCF) through CP 1.60's taps (F816, *Other differences*).
        0xFFA8: 'Random entry, resident; its argument and far return are where 1.31 has them',
        # The cast routines (see *Cast requests*).
        0xB29D4: 'overland cast routine entry, far 0438:0034, 1.31\'s target (F404, *CoM 1*); '
                 'the frame grows to 0x32 (0xB29DA)',
        0xB48BC: 'the overland routine\'s end: its jump table follows, 1.31\'s from 0xB48C4 '
                 '(F404, *CoM 1*)',
        0x81DBE: 'resolver entry, far 0378:0048; CoM 1 jumps from 0x81DC9 to the island 0x82039 '
                 'and back to 0x81DCC (F449.5e, *The resolver*)',
        0x82F70: "the resolver's end: the class table at 0x82F71 is 1.31's; CoM 1's exit "
                 '0x82F6B jumps to the Calc_Battlefield_Bonuses call at 0x82A9C (F449.5e)',
        0x85BF7: 'combat target screen entry, overlay 113 slot 2; frame sub sp,0x2A (F449.5f)',
        0x86958: "combat target screen's retf; its class table follows (F449.5f)",
        0x5EC80: "Unit_Stack_Popup entry; the bytes before it are data (F404b, *CoM 1*)",
        0x767A0: 'a redraw stub, far 0318:0020, the slot the resolver exit calls (F449.5e)',
        0xB1D29: 'a display stub, far 0430:0052; the changed bytes before it are the routine '
                 'before it',
        0xDB9DC: 'mouse-to-square entry; the changed byte before it is the routine before it',
        # The attack (attack_oracle.py). Overlay 91's slots 0 and 1 moved to the pass's new
        # entry 0x6C580 (F399, *CoM 1*); the click handler and the grid fill, entered directly,
        # are 1.31's bytes but for the fill's 0x6D695 (F449.3.com1-click.evidence.md).
        0x6D1AB: 'Combat_Click_Grid_Square, identical at 1.31\'s address (F449.3)',
        # Its failed tests' branches, the click's verdict sites (attack_oracle.CLICK_STOPS),
        # inside [0x6D1AB,0x6D3EE), whose bytes are 1.31's (F449.3).
        **{fa: "a failed test's branch in Combat_Click_Grid_Square, 1.31's bytes (F449.3)"
           for fa in (0x6D1D0, 0x6D1F9, 0x6D210, 0x6D2A0, 0x6D303, 0x6D314, 0x6D380, 0x6D3BF)},
        0x6D3EE: "the grid fill FUN_6D3EE; CoM 1 differs only at 0x6D695 (F449.3)",
        0x99292: "BU_AttackTarget entry, called at com1:0x9AF40 as in 1.31; frame sub sp,0x14 "
                 "(1.31 0x12), one more local, the First Strike flag (F449.5d)",
        0x999C9: "BU_ProcessAttack entry; frame sub sp,0x34 (1.31 0x2E), the marker [bp-0x30] "
                 "among the new locals (F449.5d); its seven arguments are 1.31's",
        0x9EE71: "Check_Wall_Of_Fire_Attack: the return of the call 0x9EE6C that fills [bp-6], "
                 "which BU_ApplyDamage (0x9EE79) then reads, as in 1.31; CoM 1 pushes 0x0A where "
                 "1.31 pushes 0 (0x9EE60)",
        0xD8FC8: 'battlefield layout builder entry; CP 1.60\'s bytes, which clear walled on entry '
                 '(F426.battlefield-walls.evidence.md, *CoM 1*)',
        0x10032: "Random's exit: AX holds the result from 0x1002D; CoM 1 enters it by falling "
                 'through the `pop cx` at 0x10031, not by a jump (attack_oracle.RANDOM_EXIT)',
        # Zombie Mastery's tests (IN_PLACE_TESTS): CoM 1's branch is CP 1.60's at CP 1.60's
        # addresses, its count test a `cmp` followed by `jmp 0x9C408`, and its refusals jump to
        # the loop increment 0x9C55D (F778.in-place-conversions.evidence.md, *CoM 1*; D37).
        0x9C398: "Zombie Mastery branch head (D37)",
        0x9C3A2: "Zombie Mastery's Globals test", 0x9C3B9: "its status test",
        0x9C3C9: "its Magic/Death Immunity test, CP 1.60's", 0x9C3D0: "its race test",
        0x9C3F5: "its Hero_Slot test", 0x9C3FF: "its count compare, followed by jmp 0x9C408",
        0x9C408: "the branch's stores", 0x9C55D: "the branch's loop increment",
        # Lycanthropy's tests: CP 1.60's bytes at its addresses, 1.31's tests (F778, *CoM 1*).
        0xAD895: "Lycanthropy after its pick (F778, *CoM 1*)", 0xAD8A2: "its type test",
        0xAD8A9: "its type refusal's message", 0xAD8F4: "its Fantastic test",
        0xAD8FC: "its Fantastic refusal's message", 0xAD939: "its mutations test",
        0xAD940: "its mutations refusal's message", 0xAD970: "its admitted pick",
        # Chaos Channels' screen and its call: 1.31's bytes (F404, *CoM 1*).
        0xA4EEE: "Chaos Channels' screen, far 0408:0048 (F404, *CoM 1*)",
        0xA5052: "the screen's end",
        # The returns (F468; D35; F449.5e): Raise Dead and Animate Dead at 1.31's entries, patched
        # in place, and the arrival animation, rewritten in place behind 1.31's entry
        # (F457.4.com1-returns.evidence.md).
        0xAB04D: "Raise Dead entry, far 0418:0048 (D35)", 0xAB850: "Animate Dead's end",
        0xAF380: "the arrival animation's entry, far 0428:0066, rewritten in place (F457.4)",
        0xAF5D2: "the arrival animation's end, its retf at 0xAF5D1",
        0x7A50E: "the arrival's unit redraw, far 0338:003E, which CoM 1's slot resolves to "
                 "(resolve_dos_overlays.py); a display stub",
        # The combat summon's slot placement and loader (step 4a): CoM 1's own code at 1.31's
        # entry (F455.3.com1-summon.evidence.md; F837.com1-demon-draw.evidence.md).
        0x75BE4: "FUN_75BE4, far 0310:0061, the slot placement; its near call 0x75C03 enters "
                 "the loader 0x75C69 (F455.3, F837)",
    },
}


def binary(version, kind='exe'):
    """(path, md5) of the build's file `kind` ('exe', 'spells' or 'magic')."""
    if version not in VERSIONS:
        raise SystemExit(f'version {version!r} is none of {sorted(VERSIONS)}')
    if VERSIONS[version][kind] is None:
        raise SystemExit(f'{version}: the binaries table states no {kind} file')
    return binaries_row(VERSIONS[version][kind])


def read_checked(version, kind, path=None):
    """The bytes of the build's file `kind`, its md5 checked."""
    default, expected = binary(version, kind)
    raw = open(path or default, 'rb').read()
    digest = hashlib.md5(raw).hexdigest()
    if digest != expected:
        raise SystemExit(f'{path or default}: md5 {digest}, expected {version} {expected}')
    return raw


LS = 0x1000          # load segment
DGROUP_REL = 0x26AA  # `mov dx, 0x26AA` at the entry point
OVL_BASE = 0x4800    # overlay pool
HEAP = 0x8000        # crafted far tables
HEAP_END = 0x9000
# The stack, in DGROUP as the game's (SS = DS): its routines pass near pointers to stack locals
# and read them through DS (Battle_Unit_Heal's store loop, 131:0x7FD77..0x7FD7C).
STACK_TOP = 0xFF00
SENT_SEG = 0xF000    # far-return sentinel

# Raw file offsets of the routines (131; another build's: the module docstring).
LOAD_BATTLE_UNIT = 0x8EAB9
BU_CONSTRUCT = 0x8EDFD
BU_APPLY_BATTLEFIELD_EFFECTS = 0x8FF09
CALC_BATTLEFIELD_BONUSES = 0x9A8AB
CALC_UNIT_LEVEL = 0x9761F
WATER_SIDE_STATUS = 0x9E979
COMBAT_ENDED = 0x7B750
BU_APPLY_DAMAGE = 0x87389         # far; (battle unit, near pointer to the three damage kinds)
BATTLE_UNIT_HEAL = 0x7FCBA        # far 0370:002A; (battle unit, healing, temp_hits)
DS_DAMAGE_ARRAY = 0xFF20          # DGROUP: the damage kinds the Damage Taken call passes
BATTLE_UNIT_MOVES2 = 0x9F12D      # far 03E0:003E
# The combat summon (the module docstring, step 4a): the slot placement, far 0310:0061; CoM 1's
# loader's return site from its Demon draw `Random(4)` (com1:0x75D27..0x75D2D); and the figure
# picture load, far 0518:0039, which the returns' arrival also stubs (BUILD_STUBS).
SUMMON_PLACEMENT = 0x75BE4
SUMMON_DEMON_DRAW_SITE, SUMMON_DEMON_DICE = 0x75D32, 4
COMBAT_FIGURE_LOAD = 0xF2D72
UNITS_WP_COMBAT_SUMMON = 9
# The builds whose preparation pass is CoM 1's (the module docstring, *Protocol*).
COM1_PASS = {'com_6.08'}
# The preparation pass's combat-enchantment-gated branches (combat.c, FUN_6C5C7; F399, *One
# pass*, *CoM 1*): 0x1A/0x1B, the drain 0x87E1D (131:0x6C5EE  160:=  com1:=), which the oracle
# runs in every build; 0x12/0x13, 0xAE3E9 (131:0x6C5F3..0x6C617  com1:=); 0x08/0x09, 0xAE126
# (131:0x6C61D..0x6C641  com1:=); 0x10/0x11, Terror (131:0x6C6F4..0x6C7B2  com1:=); and in 1.31
# and CP 1.60 0x18/0x19, Entangle (131:0x6C7B7..0x6C858), which CoM 1 nops (com1:0x6C7B7..
# 0x6C82D). PASS_GATES are the slots per build whose branch the oracle does not run; a spec
# stating one halts. CoM 1's Terror mark is run (`terror_mark`).
PASS_BRANCHES = {0x08: 'FUN_AE126', 0x09: 'FUN_AE126', 0x10: 'Terror', 0x11: 'Terror',
                 0x12: 'FUN_AE3E9', 0x13: 'FUN_AE3E9', 0x18: 'Entangle', 0x19: 'Entangle'}
PASS_GATES = {
    'mom_1.31': (0x08, 0x09, 0x10, 0x11, 0x12, 0x13, 0x18, 0x19),
    'mom_cp_1.60.00': (0x08, 0x09, 0x10, 0x11, 0x12, 0x13, 0x18, 0x19),
    'com_6.08': (0x08, 0x09, 0x12, 0x13),
}
DRAIN = 0x87E1D                            # combat.c, section F457.3; 131:0x6C5EE  160:=  com1:=
DRAIN_SLOTS = (0x1A, 0x1B)
COM1_TERROR_SLOTS = (0x10, 0x11)           # the defender's units, the attacker's (com1:0x6C6F4)
COM1_TERROR_MARK = 0x04                    # `or byte [bx+0x17],4`, Move_Flags 0x0400 (com1:0x6C73D)

LAYOUTS = dos_record_layouts.load()
_BU, _UNITS_L, _UT = LAYOUTS['BATTLE_UNIT'], LAYOUTS['_UNITS'], LAYOUTS['unit_types']
_PL, _BF, _DG = LAYOUTS['players'], LAYOUTS['battlefield'], LAYOUTS['DGROUP']
_HERO, _HERO_SLOT = LAYOUTS['s_HERO'], LAYOUTS['hero_slots']

# DGROUP offsets: the far-pointer words and scalar words the layouts state, and the two tables
# F398 does not collate (items, and the events record).
DS_ITEMS, DS_HEROES = 0x9136, _HERO['pointer']
# The events record, zeroed: no event is active. CoM 1's BU_Apply_Battlefield_Effects compares
# its words +0x50 (Bad Moon) and +0x58 (Conjunction Nature) with 2 (com1:0x90374..0x90395;
# unitcalc.c, R6.1d COM1); no `les bx,[0x9998]` site in either build is followed by an offset
# above +0x62, a word.
DS_EVENTS, EVENTS_SIZE = 0x9998, 0x64
EVENT_WORDS = {'bad_moon': 0x50, 'nature_conjunction': 0x58}
EVENT_ACTIVE = 2
DS_BATTLE_UNITS, DS_COMBAT_ENCH = _BU['pointer'], LAYOUTS['combat_enchantments']['pointer']
DS_BATTLEFIELD, DS_UNITS = _BF['pointer'], _UNITS_L['pointer']
DS_PLAYER_GLOBALS = _PL['base'] + _PL['fields']['Globals'][0]
DS_PLAYER_WARLORD = _PL['base'] + _PL['fields']['warlord'][0]


def _com1_divergence(family):
    """CoM 1's amended fields of record `family`, name -> offset, from the layouts' single home's
    divergence block (`Calculator/dos_records.js`)."""
    text = open(dos_record_layouts.RECORDS_JS, encoding='utf-8').read()
    match = re.search(r'/\* DOS-RECORD-LAYOUT-DIVERGENCES:BEGIN \*/(.*?)/\* '
                      r'DOS-RECORD-LAYOUT-DIVERGENCES:END \*/', text, re.S)
    if not match:
        raise SystemExit('Calculator/dos_records.js: no DOS-RECORD-LAYOUT-DIVERGENCES block')
    return {f['name']: int(f['offset'], 16) for f in json.loads(match.group(1))['com1'][family]}


COM1_PLAYER_RETORTS = {name: _PL['base'] + off
                       for name, off in _com1_divergence('players').items()}
DS_COM1_HERO_AURAS = _com1_divergence('DGROUP')['hero_aura_maxima']
COM1_AURA_GROUPS = {'guiding_beacon': 1, 'soul_linker': 2, 'divine_barrier': 3}
COM1_AURA_GROUP_BYTES = 7
PLAYER_STRIDE = _PL['stride']
DS_NUM_PLAYERS = _DG['fields']['num_players'][0]
DS_DEFENDER = _DG['fields']['_combat_defender_player'][0]
DS_ATTACKER = _DG['fields']['_combat_attacker_player'][0]
DS_BU_COUNT = _DG['fields']['_combat_total_unit_count'][0]
DS_NODE_TYPE = _DG['fields']['_combat_node_type'][0]
DS_LEADERSHIP = LAYOUTS['leadership_bonus']['pointer']
DS_RESIST_PRAYER = LAYOUTS['resistance_to_all']['pointer']
DS_HOLY_BONUS = LAYOUTS['holy_bonus']['pointer']
DS_UNIT_TYPES, UNIT_TYPE_STRIDE, UNIT_TYPE_COUNT = _UT['base'], _UT['stride'], _UT['rows']
BU_STRIDE, UNIT_STRIDE = _BU['stride'], _UNITS_L['stride']
CITY_ENCHANTMENTS = _BF['fields']['city_enchantments'][0]
# The battlefield words a spec's "battlefield" block may state, by F398 name.
BF_WORDS = {name: _BF['fields'][name] for name in ('walled', 'walls', 'wall_of_fire',
                                                    'wall_of_darkness')}

# unit_types[] record: name -> (offset, size), every field the layout states but the name pointer.
ROW_FIELDS = {name: (off, width) for name, (off, width, _sign, _count) in _UT['fields'].items()
              if name != 'name'}
# BATTLE_UNIT fields reported: name -> (offset, size, signed), per element for an array. A field
# whose signedness F398 leaves unresolved is read unsigned.
BU_FIELDS = {}
for _name, (_off, _width, _sign, _count) in _BU['fields'].items():
    for _k in range(_count):
        BU_FIELDS[_name if _count == 1 else f'{_name}[{_k}]'] = (
            _off + _k * _width, _width, _sign == 's')
UNIT_FIELD = {name: (off, width) for name, (off, width, _s, _c) in _UNITS_L['fields'].items()}
# A vacant battle slot (`prepare`) over zeros: status BUS_GONE (combat.c), which every loop over the
# battle units that reads the slot's other fields tests first (131:0x6D414, 0x6D606, 0x7B770,
# 0x7BDC0, 0x7BF6B, 0x82813, 0x9A985 read its status), and a controller that is no player's, so the
# water test's loops, which read controller_idx before status (0x9E9AE, 0x9EA46; combat.c FUN_9E979),
# skip it. 1.31's resolver also ORs its enchantment words through an unwritten index
# (0x81DF0..0x81E4A, F313.D), which only the class-14 guard reads. These are the reads of a vacant
# slot 3 on the both-ally sweep cases of both builds.
VACANT_RECORD = {'status': 6, 'controller_idx': 0x7F}


def num(v):
    return int(v, 0) if isinstance(v, str) else int(v)


class Machine:
    def __init__(self, path, version):
        self.version = version
        read_checked(version, 'exe', path)
        # The 1.31 build each address this module states is checked against (`established`).
        self.reference = None
        if version != BASE_VERSION:
            read_checked(BASE_VERSION, 'exe')
            self.reference = Overlays(binary(BASE_VERSION)[0])
        self.established_at = {}
        ov = self.ov = Overlays(path)
        d = ov.data
        mu = self.mu = Uc(UC_ARCH_X86, UC_MODE_16)
        mu.mem_map(0, 0x110000)
        mu.mem_write(LS * 16, d[ov.hdr:ov.load_end])
        count, table = struct.unpack_from('<H', d, 6)[0], struct.unpack_from('<H', d, 0x18)[0]
        for k in range(count):
            off, seg = struct.unpack_from('<HH', d, table + 4 * k)
            a = LS * 16 + seg * 16 + off
            self.w16(a, self.r16(a) + LS)
        self.dgroup = LS + DGROUP_REL
        self.stub_by_seg = {(LS + ov.table[k][0]) & 0xFFFF: k
                            for k in range(ov.segnum) if ov.is_overlaid(k)}
        self.ovl_seg, self.ovl_next = {}, OVL_BASE
        mu.mem_write(SENT_SEG * 16, b'\xF4')
        mu.hook_add(UC_HOOK_INTR, self._intr)
        # The per-instruction hook also makes unicorn honour the CS:IP that _intr writes.
        self.step_hook = mu.hook_add(UC_HOOK_CODE, self._step)
        self.relabelled = False                     # Casts.relabel: players 0 and 1 exchanged
        self.restart_at = None                      # (CS, IP) an interrupt hook asks run_from() to restart at
        self.paused = False                         # a hook stopped the run on purpose
        self.heap_next = HEAP * 16
        self.stack = (self.dgroup, STACK_TOP)       # (SS, initial SP) for call()

    # -- memory -------------------------------------------------------------
    def r16(self, lin): return struct.unpack('<H', self.mu.mem_read(lin, 2))[0]
    def w8(self, lin, v): self.mu.mem_write(lin, struct.pack('<B', v & 0xFF))
    def w16(self, lin, v): self.mu.mem_write(lin, struct.pack('<H', v & 0xFFFF))
    def w32(self, lin, v): self.mu.mem_write(lin, struct.pack('<I', v & 0xFFFFFFFF))
    def ds(self, off): return self.dgroup * 16 + off

    def alloc(self, size, ds_ptr):
        lin = self.heap_next
        self.heap_next = (lin + size + 15) & ~15
        if self.heap_next > HEAP_END * 16:
            raise RuntimeError('heap exhausted')
        self.mu.mem_write(lin, b'\0' * size)
        self.mu.mem_write(self.ds(ds_ptr), struct.pack('<HH', lin & 0xF, lin >> 4))
        return lin

    # -- overlays -----------------------------------------------------------
    def load_overlay(self, k):
        if k in self.ovl_seg:
            return self.ovl_seg[k]
        ov, d = self.ov, self.ov.data
        s = ov.stub_file(k)
        fileoff, codesize, fixsize = struct.unpack_from('<IHH', d, s + 4)
        body = ov.area + fileoff
        code = bytearray(d[body:body + codesize])
        applied, retired = set(), []
        for j in range(0, fixsize, 2):
            o = struct.unpack_from('<H', d, body + codesize + j)[0]
            v = struct.unpack_from('<H', code, o)[0]
            if self.reference is not None and (o in applied or v % 8 or v // 8 >= ov.segnum):
                # A retired CP 1.60 fixup (the module docstring), at a word in nop fill or
                # behind a jump (160:0xCF6C9, 0x85DBE, 0x868C7, 0x50777).
                retired.append(o)
                continue
            if v % 8 or v // 8 >= ov.segnum:
                raise RuntimeError(f'overlay {k}: fixup at {o:#x} holds {v:#x}, not a segment index')
            applied.add(o)
            struct.pack_into('<H', code, o, (LS + ov.table[v // 8][0]) & 0xFFFF)
        seg = self.ovl_next
        self.ovl_next += (codesize + 15) // 16 + 1
        if self.ovl_next >= HEAP:
            raise RuntimeError('overlay pool exhausted')
        self.mu.mem_write(seg * 16, bytes(code))
        self.ovl_seg[k] = seg
        for o in retired:
            self.mu.hook_add(UC_HOOK_CODE, self._retired_fixup, (k, o), seg * 16 + o,
                             seg * 16 + o + 1)
        return seg

    def _retired_fixup(self, mu, addr, size, where):
        k, o = where
        raise RuntimeError(f'overlay {k}: ran the word of a retired fixup at {o:#x}')

    def _intr(self, mu, intno, _):
        cs, ip = mu.reg_read(UC_X86_REG_CS), mu.reg_read(UC_X86_REG_IP)
        if intno == 0x3F and cs in self.stub_by_seg:
            # unicorn delivers INT to the hook with IP past `CD 3F` and no IRET frame pushed,
            # so the caller's far return address is still on top of the stack.
            target = self.r16(cs * 16 + ip)
            mu.reg_write(UC_X86_REG_CS, self.load_overlay(self.stub_by_seg[cs]))
            mu.reg_write(UC_X86_REG_IP, target)
            return
        raise RuntimeError(f'unexpected INT {intno:#x} at {cs:04X}:{ip:04X}')

    def _step(self, mu, addr, size, _):
        self.steps += 1
        if addr == SENT_SEG * 16:
            mu.emu_stop()

    def established(self, fa):
        """Halt unless the 1.31 address `fa` is the same code in this build, reached the same way
        (the module docstring)."""
        if self.reference is None or fa in ESTABLISHED.get(self.version, {}):
            return
        why = self.established_at.get(fa)
        if why is None:
            why = self.established_at[fa] = self.difference(fa)
        if why:
            raise RuntimeError(f'{fa:#x}: a MoM 1.31 address not established for {self.version}: '
                               f'{why}')

    def difference(self, fa):
        """Why the 1.31 address `fa` is not the same code in this build, or ''."""
        ref, ov = self.reference, self.ov
        lo, hi = fa - TRUST_WINDOW, fa + TRUST_WINDOW
        if ov.data[lo:hi] != ref.data[lo:hi]:
            return f'its bytes differ within {TRUST_WINDOW} bytes'
        for k in range(ref.segnum):
            if not ref.is_overlaid(k):
                continue
            base, size = ref.body(k)
            if not base <= fa < base + size:
                continue
            if not ov.is_overlaid(k) or ov.body(k) != (base, size):
                return f'overlay {k} has another body'
            slots = dict(ov.thunks(k))
            if any(slots.get(o) != target for o, target in ref.thunks(k)):
                return f'overlay {k} is relinked'
        return ''

    def code_address(self, fa):
        self.established(fa)
        if fa < self.ov.load_end:
            lin = LS * 16 + fa - self.ov.hdr
            return lin >> 4, lin & 0xF
        for k in self.stub_by_seg.values():
            base, size = self.ov.body(k)
            if base <= fa < base + size:
                return self.load_overlay(k), fa - base
        raise ValueError(f'{fa:#x} is in no code segment')

    def call(self, file_addr, *words, limit=5_000_000):
        return self.run_from(self.enter(file_addr, *words), limit, f'{file_addr:#x}')

    def enter(self, file_addr, *words):
        """Stack the arguments and a far return to the sentinel; returns the entry's linear address."""
        mu = self.mu
        seg, off = self.code_address(file_addr)
        ss, sp = self.stack
        for w in reversed(words):                   # cdecl: rightmost argument pushed first
            sp -= 2; self.w16(ss * 16 + sp, w)
        sp -= 2; self.w16(ss * 16 + sp, SENT_SEG)
        sp -= 2; self.w16(ss * 16 + sp, 0)
        for reg, v in ((UC_X86_REG_SS, ss), (UC_X86_REG_SP, sp),
                       (UC_X86_REG_DS, self.dgroup), (UC_X86_REG_ES, self.dgroup),
                       (UC_X86_REG_BP, 0), (UC_X86_REG_CS, seg)):
            mu.reg_write(reg, v)
        return seg * 16 + off

    def run_from(self, begin, limit=5_000_000, what='the run'):
        """Run until the sentinel and return AX, or return None if a hook paused the run.
        `limit` None runs without an instruction bound: a bound makes unicorn count every
        instruction, and a caller that passes None bounds the run itself."""
        mu = self.mu
        self.steps = 0
        self.paused = False
        while True:
            mu.emu_start(begin, SENT_SEG * 16, count=0 if limit is None else limit)
            if self.restart_at is None:
                break
            (cs, ip), self.restart_at = self.restart_at, None
            mu.reg_write(UC_X86_REG_CS, cs)
            begin = cs * 16 + ip
        if self.paused:
            return None
        if mu.reg_read(UC_X86_REG_CS) * 16 + mu.reg_read(UC_X86_REG_IP) != SENT_SEG * 16:
            raise RuntimeError(f'{what} did not return'
                               + ('' if limit is None else f' within {limit} instructions'))
        return mu.reg_read(UC_X86_REG_AX)

    # -- code hooks -----------------------------------------------------------
    def hook_at(self, lin, fn):
        return self.mu.hook_add(UC_HOOK_CODE, lambda mu, addr, size, _: fn(), None, lin, lin)

    def lin(self, fa):
        seg, off = self.code_address(fa)
        return seg * 16 + off

    def file_address(self, lin):
        """The file offset of the code at linear address `lin`."""
        for k, seg in self.ovl_seg.items():
            base, size = self.ov.body(k)
            if seg * 16 <= lin < seg * 16 + size:
                return base + lin - seg * 16
        return lin - LS * 16 + self.ov.hdr

    def far_return(self, ax):
        """From a far routine's entry, return to its caller with `ax`, running none of it."""
        mu = self.mu
        ss, sp = mu.reg_read(UC_X86_REG_SS), mu.reg_read(UC_X86_REG_SP)
        ip, cs = struct.unpack('<HH', mu.mem_read(ss * 16 + sp, 4))
        mu.reg_write(UC_X86_REG_SP, sp + 4)
        mu.reg_write(UC_X86_REG_AX, ax & 0xFFFF)
        self.restart_at = (cs, ip)
        mu.emu_stop()

    def return_site(self):
        """At a far routine's entry, the file offset its caller returns to."""
        ss, sp = self.mu.reg_read(UC_X86_REG_SS), self.mu.reg_read(UC_X86_REG_SP)
        ip, cs = struct.unpack('<HH', self.mu.mem_read(ss * 16 + sp, 4))
        return self.file_address(cs * 16 + ip)

    def entry_args(self, n):
        """At a far routine's entry, its first `n` argument words."""
        ss, sp = self.mu.reg_read(UC_X86_REG_SS), self.mu.reg_read(UC_X86_REG_SP)
        return list(struct.unpack('<%dh' % n, self.mu.mem_read(ss * 16 + sp + 4, 2 * n)))


# -- Cast requests ------------------------------------------------------------------------------
#
# A spec's "requests" are casts, each run through the game's own admission and store, in the
# spec's order: {"spell": record index or SPELLDAT name, "target": unit index (omitted for a
# combat enchantment), "caster": the casting player, "draw": the face a Random(3) the cast draws
# is answered with (Warp Creature's outcome, Chaos Channels' option), "destroyed_web": true for a
# Web whose web was destroyed in an earlier round (the calculator's Webbed control)}. The spell table is
# SPELLDAT.LBX's records, loaded at the far pointer DS:0x912C as the game's loader leaves it
# (F322, *Named record and live-table binding*; path and md5 from the binaries table).
#
# Rulings (project CLAUDE.md), each read here as the statement it makes:
#   - a spell that can also be cast overland is an overland cast, stored on the persistent record
#     before the combat loads: a request is overland when its signed SPELLDAT byte +0x18 `e` has
#     `e > -1 && e != 5` (the overland spellbook builder's test, F405), and every other request
#     is a combat cast, made after the preparation passes;
#   - the cast is admitted through the human player's target screen: the caster is player 0, so
#     the overland routine takes the player argument 0 (its human branch, 131:0xB3041), the player
#     0 word 0x9F1C holds the spell (0xB2A03, and the picker's copy at 0x5020E), and the combat
#     caster routine's human screen is the one called (131:0x83C69). The target is on the side
#     the spell addresses, which the screens' owner tests read (the picker's `_UNITS[].owner_idx`
#     against `g_BD8C`, 131:0x50410; the combat screen's `controller_idx == 0`, 131:0x85F0F). A
#     cast by player 1 therefore runs with the two players relabelled (`relabel`): for the whole
#     overland cast routine, and for the combat target screen, everything this state indexes by
#     player is exchanged between players 0 and 1, so that the caster is player 0 and every unit,
#     record and table still belongs to its own player under the new labels. Exchanging again
#     after the call restores the labels, and moves anything the call wrote under them to its
#     player. The resolver runs with the card's labels; its caster argument is 0x14 plus the
#     casting player (131:0x81DCC);
#   - a unit curse is assumed to have succeeded its resistance roll: the resolver's Random(10) is
#     answered 10, the face on which the curse lands whenever any face does. It fails only where
#     no face lands it, which the engine decides;
#   - a spell whose effect is drawn states its outcome: the cast's first Random(3) is answered
#     with the request's draw. A second Random(3) in the same cast is the writer's reroll, which
#     means the stated outcome is one the writer refuses: the cast is refused, and every write it
#     made is taken back. Before the reroll an overland cast has written only its routines' own
#     words, and a combat cast nothing a stat routine reads; the port's Warp writer then stores
#     nothing and its caller rebuilds the target from the state the last rebuild left.
#     A writer that never redraws (OUTCOME_DRAWS: CP 1.60's Warp Creature, which draws Random(3)
#     and then up to two Random(2), combat.c F250.3, 160:0xAE048..0xAE0B1) is run once for each
#     sequence of answers to its draws, in ascending order, until a run ORs the stated outcome's
#     bit, absent before the cast, into the target's Combat_Effects; that run is the cast. When
#     none does, the outcome is one the draw cannot produce for the unit: the cast is refused
#     ("no draw") and every write it made is taken back.
# Any other Random call during a cast halts: no request the port makes draws one.
#
# A request may instead be a stated conversion, run in the overland pass at its place in the
# spec's order: a conversion the card states its unit already had, which no cast here makes
# (project CLAUDE.md, *Rulings*: a card that states an already-converted unit):
#   - {"stated": "in_place", "target", "type"}: the stores Zombie Mastery's post-combat branch
#     (131:0x9C441, 0x9C483, 0x9C4A4) and Lycanthropy (0xADA5A, 0xADA6B, 0xADA7E) make when they
#     admit the unit: the row over its type, XP 0 and Level 0. The conversion's own tests run
#     first (`in_place_refusal`), and a refusal halts: the Ruling states that the conversion
#     admitted the unit;
#   - {"stated": "undead_marker", "target"}: the Undead marker, admitted where the Ruling's rule
#     admits it on the record as it stands: the type row isn't Fantastic, or the unit isn't a hero,
#     its battle race isn't Death and its type is none of COMBAT_SUMMON_ROWS. The battle race is
#     the row's, or Chaos where a Chaos Channels mutation makes it Chaos (BU_Apply_Specials,
#     131:0x8F6FE, 0x8F71B, 0x8F738). An admitted marker ORs UM_UNDEAD into `mutations`.
# The hold-back (project CLAUDE.md, *Rulings*: a request whose admission before such an implicit
# conversion would make the conversion's own admission fail is taken as cast after it): an
# overland request that a stated conversion of its target follows is cast, and where it stores
# and one of those conversions that admitted the target before it now refuses it, by the test
# `stated_refusal` runs, every write it made is taken back and it is refused ("held back for"
# the conversion). Its run in the stage after the conversion is its next attempt.
#
# CoM 1's returns (the project CLAUDE.md, *Rulings*, as F818 proposes them): a request with
# "return": true (Raise Dead, Animate Dead) kills its target by its remaining hit points as regular
# damage through the game's BU_ApplyDamage, whose elimination tail runs, and is cast through the
# screen on an empty square (RETURN_SQUARES) and the resolver, whose returns read the computer's
# target words and the list stated below; a return that returns nothing is taken back. A request
# with "after_return": true runs only after a return of its target stored: a record of
# eligibility 1 is refused ("return cleared"), any other is cast as a combat cast ("rerun"). A
# request with "after_summon": true states one of a combat-summoned unit's overland requests,
# which has no overland existence (the project CLAUDE.md, *Rulings*): it runs in the combat pass,
# after the summon, where a record of eligibility 1 is refused ("summoned: overland only") and
# any other is cast as a combat cast ("rerun"). A
# unit's "damage" in CoM 1 is its damage at the click: where its figures already hold more, the
# difference is healed by one call of the game's own Battle_Unit_Heal (BATTLE_UNIT_HEAL) with
# temp_hits 0 (`run_combat_stage` and `apply_card_damage`, native/prepare.c), and where they hold
# less, the rest is applied as below.
#
# A "destroyed_web" request states, after a combat cast that set BUE_WEB, what the preparation
# pass of a round after the web broke leaves (the calculator's convention for its Webbed control,
# `state_destroyed_web`, native/combat_casts.c): Web_HP 0 (the pass's floor, 131:0x6C97B), action 0 (0x6C6EE), and
# movement_points the game's own Battle_Unit_Moves2 (0x9F12D) of the unit (0x6C6C7..0x6C6DD).
#
# The human-UI loops are scripted, as the click mode states the grid (tools/attack_oracle.py):
#   - the combat screen `0x85BF7` (far 0388:002A, called as the caster routine calls it at
#     131:0x83C69 with the spell and near pointers to the clicked square). Its field-creation calls
#     return two distinct field ids (1E187 for the grid, 1DB79 for Cancel), its event read
#     (1FC38) answers the grid field first and Cancel on every later read, and the square the two
#     mouse-to-square calls return (DB9DC, DBA05) is the target's, whose cell in the combat grid
#     (near row pointers at DS 0xC524, as the click mode states it) holds the target's index. A
#     screen that refuses the target loops to the event read and is cancelled, returning 0x3E7,
#     which the caster routine takes as no cast (131:0x83CCE). CP 1.60's screen and picker also
#     register two key fields each through 0x1DF57 (BUILD_SCRIPTS), whose ids are stated distinct
#     from the others and which the event read never answers;
#   - the picker `0x50200` (far 0230:0020, mode 0, called by the overland routine and by Chaos
#     Channels). Its field ids are stated distinct (DS 0x9740 the map, 0xC174 Cancel, 0xC072 and
#     0x973E two it never answers), the clicked map cell (DS 0x974E row, 0x9750 column) holds the
#     target's index in the cell table DS 0x964C, its event read answers the map field first and
#     Cancel on every later read, and the unit-stack popup (5EC80) returns the target: the row the
#     player clicks. A pick the picker refuses (the owner test) loops and is cancelled; a pick the
#     overland routine's tests refuse re-picks, and that pick is cancelled. Either returns 0, and
#     the routine writes nothing.
# Stubbed calls (STUBS, and a build's BUILD_STUBS): each returns 0 at its entry and runs none of
# its body. Every one is a draw, sound, message, text-load, field or input call of the screens
# (F404, F404b, P1.3), or the resolver prefix and the redraws whose writes F313.D, F322 and F402
# find to be display fields only; no stat, attack or admission routine reads what they write. A
# stub answers only a call made from the cast routines listed in CAST_ROUTINES (and a build's
# BUILD_CAST_ROUTINES); a call from
# anywhere else halts.

# CoM 1's Mystic Surge grant loop 0x80DEF (F328), whose draws its wrapper 0x80DE3 makes, both
# returning at 0x80DEB: each grant draw, Random(31), is taken to select Mystic Surge's own
# enchantment bit, high word 0x0020 (face 22: `dec al` gives 21, less 16 is bit 5; 0x80DF5,
# 0x80E0A..0x80E19), so the loop grants nothing beyond it (the project CLAUDE.md, *Rulings*, as
# F818 proposes it); the continuation draw, Random(100), is answered 100, which ends the loop
# (`cmp ax,0x46; jle`, 0x80E2C), since a repeat grants the same bit.
MYSTIC_SURGE_DRAWS = {'com_6.08': {0x80DEB: {31: 22, 100: 100}}}
SPELL_DATA_POINTER = 0x912C       # DS far pointer to the live SPELLDAT records
SPELLDAT_FIRST = 0x224            # record 0 in SPELLDAT.LBX (entry 0 at 0x220, its 4-byte header)
SPELLDAT_COUNT, SPELLDAT_STRIDE = 0xD7, 0x24
SPELL_NAME_LEN = 0x13
SPELL_CLASS, SPELL_ELIGIBILITY = 0x15, 0x18
ELIGIBILITY_NO_BOOK = 5
NO_TARGET_CLASSES = (0x0A, 0x15)  # the caster routine skips the screen (131:0x83C01..0x83C1F)
NO_TARGET = 0x63                  # its target for them (131:0x83CBF)
SCREEN_CANCELLED = 0x3E7          # the screen's return on Cancel (131:0x85DCE)
CASTER_WIZARD_BASE = 0x14         # the resolver's caster argument for a player (131:0x81DCC)
RANDOM = 0xFFA8                   # Random(faces), resident
CURSE_DIE = 10                    # the curse Ruling's face

OVERLAND_CAST = 0xB29D4           # far 0438:0034
TARGET_SCREEN = 0x85BF7           # far 0388:002A
SPELL_RESOLVE = 0x81DBE           # far 0378:0048
BUE_WEB = 0x1000                  # Combat_Effects: Web's effect word (SPELLDAT record 5 +0x20)
DS_PLAYER_SPELL = 0x9F1C          # player word: the spell being cast (131:0xB2A03)
DS_GRID_ROWS = 0xC524             # the combat grid's near row pointers (F442)
GRID_ROWS, GRID_WIDTH, GRID_EMPTY = 22, 21, 0xFE
REQUEST_GRID = 0xE000             # the stated grid rows, below the stack
REQUEST_SQUARE = 0xFF10           # the screen's two out-words, the clicked square
# The picker's stated fields and cell (F404b, *Argument 0*).
PICKER_FIELDS = {0x9740: 0x21, 0xC174: 0x22, 0xC072: 0x23, 0x973E: 0x24}
PICKER_MAP_FIELD, PICKER_CANCEL_FIELD = 0x21, 0x22
PICKER_CELL_TABLE, PICKER_ROW, PICKER_COL, PICKER_CELL = 0x964C, 0x974E, 0x9750, (5, 6)
SCREEN_GRID_FIELD, SCREEN_CANCEL_FIELD = 0x31, 0x32

# The routines a cast runs through, [start, end) file offsets: only a call from one of these is
# answered by a stub.
CAST_ROUTINES = {
    'overland cast routine': (0xB29D4, 0xB48BC), 'Chaos Channels': (0xA4EEE, 0xA5052),
    'picker': (0x50200, 0x50A85), 'target screen': (0x85BF7, 0x86958),
    'resolver': (0x81DBE, 0x82F70),
}
# A build's own cast routines: CoM 1's returns, Raise Dead and Animate Dead, and their arrival
# animation (F468; D35; F457.4.com1-returns.evidence.md), which only its requests reach.
BUILD_CAST_ROUTINES = {
    'com_6.08': {'returns': (0xAB04D, 0xAB850), 'arrival': (0xAF380, 0xAF5D2)},
}
# Stubbed callees, by file offset (far selector, or the near call site in the picker's segment).
STUBS = {
    # shared by the screens: redraw, refresh, delay, text load into DS 0xC7FC, message boxes
    0x224B9: '0120:9459', 0x22515: '0120:94B5', 0x1E9D3: '0120:5973', 0x1A147: '0120:10E7',
    0x1FC82: '0120:6C22', 0x1BDB9: '0120:2D59', 0x07246: '0010:0006', 0x0726C: '0010:002C',
    0x06DC3: '0008:0503', 0x071FF: '0008:093F', 0x08C3F: '0050:09FF', 0x181FC: '0118:006C',
    0x0B2A7: '0070:0217', 0x07CC2: '0040:0222', 0x07CF0: '0040:0250',
    0xCF622: '04A8:002A', 0xCF636: '04A8:002F',
    # the combat screen's redraw (near call at 131:0x8691C)
    0x85B59: '0x85B59',
    # the resolver: its prefix (animation; its result is ignored at every call site) and the
    # redraws after a store (F313.D, F322, *Census of the cast paths' calls*; F402)
    0xAAE11: '0418:0043', 0x1278A: '00E0:001A', 0x767A0: '0318:0020',
    # the overland routine and Chaos Channels: the refusal and post-pick display calls (F404)
    0x4A5D0: '0200:0020', 0xB16B3: '0430:0039', 0xB1D29: '0430:0052', 0xB1A03: '0430:004D',
    0xB1D9F: '0430:0057',
    # the picker: view, field and cell-table builders, draws (F404b); the cell table and the
    # field ids are stated instead
    0x4D9D7: '0218:002A', 0x4E310: '0218:0057', 0x4DCE7: '0218:0048 Build_Cell_Entities',
    0x0C62F: '0088:00EF', 0xD24E0: '04B0:0020', 0x4A5FE: '0200:002A', 0x7B57E: '0340:0075',
    0x50AB2: '0x50AB2 fields', 0x50B84: '0x50B84', 0x50CC9: '0x50CC9', 0x50CFA: '0x50CFA',
    0x50F0A: '0x50F0A',
}
# A build's own stubbed callees. CP 1.60's picker calls overlay 57 slot 9 (01C8:004D) with
# ([bp-0x50], -1) at each pass of its input loop (160:0x50719): it registers the map-scroll key
# fields through 0x1DF57 and stores their ids in the buffer and at DS 0xC046..0xC04D
# (160:0x43FE0..0x4407E), which only the picker's call of overlay 57 slot 8 for a click that is
# not the map field (160:0x509E1) and the stubbed field builder 0x50AB2 (160:0x50AC3..0x50AD5)
# read.
BUILD_STUBS = {
    'mom_cp_1.60.00': {0x43FE0: '01C8:004D'},
    # CoM 1's returns and their arrival animation (BUILD_CAST_ROUTINES): draws, picture handles,
    # sounds, the unit's redraw and the screen redraws, whose writes are display fields (F468,
    # *What each writes*; F457.4.com1-returns.evidence.md)
    'com_6.08': {
        0xF2840: '0518:0025', 0x127E3: '00E0:0073', 0x883E4: '0388:0061 Battle_Unit_Pict_Open',
        0xF2D72: '0518:0039 Combat_Figure_Load', 0xDB8CE: '04D0:0052', 0x2467B: '0130:076B',
        0x08283: '0050:0043', 0x7A50E: '0338:003E', 0x88174: '0388:005C', 0x13176: '00F0:0056',
        0x1312F: '00F0:000F', 0x17775: '0108:07E5', 0x0B250: '0070:01C0', 0x15FD4: '00F0:2EB4',
        0x1530B: '00F0:21EB'},
}
# A build's own scripted callees: file offset -> {return site: answer}. CP 1.60's key-field call
# 0x1DF57 (0120:4EF7) returns the new field's id, the field counter DS 0xE8A2 before its
# increment (160:0x1DF5F..0x1DF65); each of its four calls is stated its own id.
BUILD_SCRIPTS = {
    'mom_cp_1.60.00': {
        0x1DF57: {0x85D57: 0x33, 0x85D62: 0x34,     # the combat screen's [bp-0x2C], [bp-0x2A]
                  0x50702: 0x25, 0x5070E: 0x26},    # the picker's [bp-6], [bp-0x10]
    },
}
# A build's drawn outcomes that its writer reaches through several draws and never redraws (see
# *Cast requests*): the return site of the writer's Random call -> the Combat_Effects bit each
# stated draw (1, 2, 3) names. CP 1.60's Warp Creature draws through its near wrapper's call at
# 0xAE032 (combat.c F250.3); the bits are its stores, attack 0xAE05B, defense 0xAE076, resistance
# 0xAE086.
OUTCOME_DRAWS = {
    'mom_cp_1.60.00': {0xAE037: (0x0080, 0x0100, 0x0200)},
    'com_6.08': {0xAE037: (0x0080, 0x0100, 0x0200)},     # CP 1.60's writer (F457.2)
}
# CoM 1's returns (see *Cast requests*): the square each return's caster clicks, which holds no
# unit, a convention the calculator states (`return_clicked_square`, native/prepare.c): column 12
# where the caster's side attacks, 9 otherwise, row 10; the faces the square draws of a computer
# caster are answered with (their return sites in Raise Dead, com1:0xAB1D4..0xAB1F8, and Animate
# Dead, 0xAB5FB..0xAB61F), which draw the same squares; the computer's target words DS:0x4995 and
# DS:0x4997, which state the card's unit (the project CLAUDE.md, *Rulings*, as F818 proposes it);
# and player 0's unit list 0xCF89D (far 04A8:003E), which picks the card's unit, the first
# candidate, or is cancelled when it lists none.
RETURN_SQUARES = {'attacker': (12, 10), 'other': (9, 10)}
RETURN_SQUARE_DRAWS = {0xAB1D9: 2, 0xAB1ED: 1, 0xAB1FD: 2, 0xAB600: 2, 0xAB614: 1, 0xAB624: 2}
DS_RAISE_DEAD_TARGET, DS_ANIMATE_DEAD_TARGET = 0x4995, 0x4997
RETURN_LIST = 0xCF89D
# The stated Undead marker's rule (see *Cast requests*). The types `Battle_Unit_Is_Summoned_Creature`
# names (131:0x9F0B2..0x9F122): SPELLDAT's unit-type words of Fire Elemental, Earth Elemental,
# Phantom Beast, Phantom Warriors and Air Elemental, and Demon
# (`Reference docs/DOS reconstructed/F777.undead-paths.evidence.md`).
COMBAT_SUMMON_ROWS = (0x9E, 0xBB, 0xBF, 0xC0, 0xC2, 0xA9)
UA_FANTASTIC = 0x0001             # unit_types Abilities
UM_CHAOS_CHANNELS = 0x04 | 0x08 | 0x10   # mutations: Armor, Wings, Breath
UM_UNDEAD = 0x20
UE_BLACK_CHANNELS = 0x0010        # enchantments
RT_CHAOS, RT_DEATH = 18, 20
HERO_SLOT_NONE = 0xFF
# The stated in-place conversions' own tests (see *Cast requests*;
# `Reference docs/DOS reconstructed/F778.in-place-conversions.evidence.md`): for each conversion,
# the row it stores, the first instruction of its tests, the test instructions in order (a
# build's own where its tests differ), the instruction reached once every test admits the unit,
# and the instructions a refusal goes to.
ZOMBIES_ROW = 0xAE                # Zombie Mastery's type store (131:0x9C441, 160:0x9C460)
IN_PLACE_TESTS = {
    'Zombie Mastery': {
        'entry': 0x9C398,         # the branch's head: bx = [bp+6] * 0x4C8, its player's record
        'tests': {'mom_1.31': (0x9C3A2, 0x9C3B9, 0x9C3D0, 0x9C3F5, 0x9C3FF),
                  'mom_cp_1.60.00': (0x9C3A2, 0x9C3B9, 0x9C3C9, 0x9C3D0, 0x9C3F5, 0x9C3FF),
                  'com_6.08': (0x9C3A2, 0x9C3B9, 0x9C3C9, 0x9C3D0, 0x9C3F5, 0x9C3FF)},
        'admitted': 0x9C408, 'refused': (0x9C55D,)},        # the loop increment
    'Lycanthropy': {
        'entry': 0xAD895,         # after the picker returned its pick in [bp-2] (0xAD883)
        'tests': {'mom_1.31': (0xAD8A2, 0xAD8F4, 0xAD939),
                  'mom_cp_1.60.00': (0xAD8A2, 0xAD8F4, 0xAD939),
                  'com_6.08': (0xAD8A2, 0xAD8F4, 0xAD939)},
        'admitted': 0xAD970, 'refused': (0xAD8A9, 0xAD8FC, 0xAD940)},   # each refusal's message
}
# CoM 1's in-place stores beyond the row, XP and Level (F778.in-place-conversions.evidence.md,
# *CoM 1*; D37): Zombie Mastery's `_UNITS` Sight_Range 1, Finished 1, moves2 0 and Status 0
# (com1:0x9C45B, 0x9C465, 0x9C46A, 0x9C46F), and Lycanthropy's AND of the enchantments with
# 0xD66FFFFF and of the mutations with 0xFC (com1:0xADA71, 0xADA77). CoM 1's Undead marker is
# admitted on every unit not Combat Summoned (the project CLAUDE.md, *Rulings*, as F818 proposes
# it), which the mapping never states here.
COM1_ZOMBIE_STORES = {'Sight_Range': 1, 'Finished': 1, 'moves2': 0, 'Status': 0}
COM1_LYCANTHROPY_KEPT_ENCHANTMENTS, COM1_LYCANTHROPY_KEPT_MUTATIONS = 0xD66FFFFF, 0xFC
# CoM 1's Blood Lust conversion (the project CLAUDE.md, *Rulings*: marked effects are admitted
# in stages): {"stated": "blood_lust_undead", "target"} states the Undead bit the constructor's
# Blood Lust block stores on the persistent record (com1:0x8F4AC) on a unit whose enchantments
# carry Blood Lust (0x00000004), as a build of the unit after the cast leaves it.
UE_BLOOD_LUST_COM1 = 0x00000004
# CoM 1's Animated earlier (the project CLAUDE.md, *Rulings*): {"stated": "animated_earlier",
# "target"} states a unit Animate Dead returned in an earlier combat, which survived it. It is
# admitted where Animate Dead's candidate loop admits the unit's persistent record: not Undead,
# not a hero and not on the combat-summon plane (com1:0xAB52B, 0xAB533, 0xAB53A); an admitted
# stage makes the return's persistent stores, `enchantments` Animate Dead's bit alone and the
# Undead mutation (com1:0xAB724, 0xAB782). The unit is already its own side's, so the return's
# owner and plane stores change nothing.
UE_ANIMATED_COM1 = 0x00000010
BUS_DEAD = 4                      # combat.c BUS_DEAD: the status Zombie Mastery converts from
NULL_PAGE = 0x10000               # linear 0..0xFFFF: below the load module
PICKER_COLUMNS = 12               # the cell table's row: 12 words (F404b, 10x12)


def spelldat(version):
    """The build's SPELLDAT.LBX records, the md5 checked."""
    raw = read_checked(version, 'spells')
    return raw[SPELLDAT_FIRST:SPELLDAT_FIRST + SPELLDAT_COUNT * SPELLDAT_STRIDE]


def load_spell_table(m):
    """SPELLDAT.LBX's records at the far pointer DS:0x912C, once; returns them."""
    records = spelldat(m.version)
    if m.r16(m.ds(SPELL_DATA_POINTER)) or m.r16(m.ds(SPELL_DATA_POINTER + 2)):
        return records
    m.mu.mem_write(m.alloc(len(records), SPELL_DATA_POINTER), records)
    return records


def shipped_unit_types(version):
    """The build's shipped unit_types rows, each as {field: unsigned value} of ROW_FIELDS, read from
    its WIZARDS.EXE's initialised DGROUP."""
    raw = read_checked(version, 'exe')
    base = struct.unpack_from('<H', raw, 8)[0] * 16 + DGROUP_REL * 16 + DS_UNIT_TYPES
    rows = []
    for t in range(UNIT_TYPE_COUNT):
        row = base + t * UNIT_TYPE_STRIDE
        rows.append({name: int.from_bytes(raw[row + off:row + off + size], 'little')
                     for name, (off, size) in ROW_FIELDS.items()})
    return rows


def spell_index(records, spell):
    if not isinstance(spell, str):
        return num(spell)
    for i in range(SPELLDAT_COUNT):
        name = records[i * SPELLDAT_STRIDE:i * SPELLDAT_STRIDE + SPELL_NAME_LEN].split(b'\0')[0]
        if name.decode('latin-1') == spell:
            return i
    raise SystemExit(f'no SPELLDAT record named {spell!r}')


class Casts:
    """The spec's requests, each through the game's own admission and store (see above)."""

    def __init__(self, m, requests, unit_base, bu_base, slots):
        self.m, self.unit_base, self.bu_base, self.slots = m, unit_base, bu_base, slots
        # A target is both a `_UNITS` index and a battle index (the target screen's return, the
        # picker's cell): only a unit whose battle slot is its own index can be one.
        n_units = next((i for i, slot in enumerate(slots) if slot != i), len(slots))
        records = load_spell_table(m)
        self.requests = []
        for k, r in enumerate(requests):
            if 'stated' in r:
                if (r['stated'] in ('blood_lust_undead', 'animated_earlier')
                        and m.version != 'com_6.08'):
                    raise SystemExit(f'request {k}: {r["stated"]} is a CoM 1 conversion')
                if r['stated'] not in ('in_place', 'undead_marker', 'blood_lust_undead',
                                       'animated_earlier'):
                    raise SystemExit(f'request {k}: no stated conversion {r["stated"]!r}')
                if not 0 <= num(r['target']) < n_units:
                    raise SystemExit(f'request {k}: target {r["target"]} is not a unit')
                self.requests.append({'stated': r['stated'], 'name': f'stated {r["stated"]}',
                                      'target': num(r['target']), 'type': r.get('type'),
                                      'overland': True})
                continue
            s = spell_index(records, r['spell'])
            rec = records[s * SPELLDAT_STRIDE:(s + 1) * SPELLDAT_STRIDE]
            eligibility = struct.unpack_from('<b', rec, SPELL_ELIGIBILITY)[0]
            target = r.get('target')
            if target is not None and not 0 <= num(target) < n_units:
                raise SystemExit(f'request {k}: target {target} is not a unit')
            self.requests.append({
                'spell': s, 'name': rec[:SPELL_NAME_LEN].split(b'\0')[0].decode('latin-1'),
                'class': rec[SPELL_CLASS], 'target': None if target is None else num(target),
                'caster': num(r['caster']), 'draw': r.get('draw'),
                'destroyed_web': bool(r.get('destroyed_web')),
                'terror_mark': bool(r.get('terror_mark')),
                'return': bool(r.get('return')), 'after_return': bool(r.get('after_return')),
                'after_summon': bool(r.get('after_summon')),
                'eligibility': eligibility,
                'overland': r.get('overland',
                                  eligibility > -1 and eligibility != ELIGIBILITY_NO_BOOK)})
        self.outcomes = [None] * len(requests)
        self.returned = set()
        # Scripted callees: file offset -> the answer, given the cast in progress.
        self.scripts = {
            0x1E187: lambda: SCREEN_GRID_FIELD, 0x1DB79: lambda: SCREEN_CANCEL_FIELD,
            0xDB9DC: lambda: self.square[0], 0xDBA05: lambda: self.square[1],
            0x1FC38: self.event, 0x5EC80: lambda: self.cast['target'],
        }
        if m.version in BUILD_CAST_ROUTINES:
            self.scripts[RETURN_LIST] = lambda: 0 if m.entry_args(1)[0] > 0 else 0xFFFF
        for fa, by_site in BUILD_SCRIPTS.get(m.version, {}).items():
            self.scripts[fa] = lambda fa=fa, by_site=by_site: self.by_site(fa, by_site)
        self.outcome_draws = OUTCOME_DRAWS.get(m.version, {})

    def by_site(self, fa, answers):
        """A BUILD_SCRIPTS callee's answer for the call in progress."""
        site = self.m.return_site()
        if site not in answers:
            raise RuntimeError(f'{fa:#x} called from {site:#x}, which its script does not answer')
        return answers[site]

    # -- hooks ----------------------------------------------------------------------------------
    def install(self):
        m = self.m
        self.routines = {**CAST_ROUTINES, **BUILD_CAST_ROUTINES.get(m.version, {})}
        for lo, hi in self.routines.values():
            m.established(lo)
            m.established(hi)
        self.hooks = [m.hook_at(m.lin(RANDOM), self.random)]
        for fa in list(STUBS) + list(BUILD_STUBS.get(m.version, {})) + list(self.scripts):
            self.hooks.append(m.hook_at(m.lin(fa), lambda fa=fa: self.answer(fa)))
        self.null_reads = set()
        self.hooks.append(m.mu.hook_add(UC_HOOK_MEM_READ,
                                        lambda mu, acc, addr, size, v, _: self.null_reads.add(addr),
                                        None, 0, NULL_PAGE - 1))

    def remove(self):
        for h in self.hooks:
            self.m.mu.hook_del(h)

    def answer(self, fa):
        m = self.m
        site = m.return_site()
        if not any(lo <= site < hi for lo, hi in self.routines.values()):
            raise RuntimeError(f'{fa:#x} called from {site:#x}, outside the cast routines: '
                               'its stub or script does not answer it')
        self.cast['calls'].append(f'{fa:#x}<-{site:#x}')
        m.far_return(self.scripts[fa]() if fa in self.scripts else 0)

    def event(self):
        """The event read: the first answers the cast's field, every later one Cancel."""
        self.cast['events'] += 1
        if self.cast['events'] == 1:
            return self.first_event
        return self.cancel_event

    def random(self):
        m = self.m
        faces = m.entry_args(1)[0]
        cast = self.cast
        site = m.return_site()
        cast['randoms'].append(f'Random({faces})<-{site:#x}')
        if site in self.outcome_draws and cast['draw'] is not None:
            k = len(cast['answered'])                 # the run's answers, then 1s (`answers_after`)
            value = cast['answers'][k] if k < len(cast['answers']) else 1
            cast['answered'].append((site, faces, value))
        elif cast.get('return') and site in RETURN_SQUARE_DRAWS:
            value = RETURN_SQUARE_DRAWS[site]
        elif site in MYSTIC_SURGE_DRAWS.get(m.version, {}):
            draws = MYSTIC_SURGE_DRAWS[m.version][site]
            if faces not in draws:
                raise RuntimeError(f'{cast["name"]}: Random({faces}) at {site:#x} is no draw of '
                                   "Mystic Surge's grant loop")
            value = draws[faces]
        elif faces == CURSE_DIE:
            value = CURSE_DIE
        elif faces == 3 and cast['draw'] is not None and not cast['drawn']:
            value, cast['drawn'] = num(cast['draw']), True
        elif faces == 3 and cast['drawn']:
            cast['reroll'] = True                     # the writer rejected the stated outcome
            m.paused = True
            m.mu.emu_stop()
            return
        else:
            raise RuntimeError(f'{cast["name"]}: Random({faces}) is no draw a request states')
        m.far_return(value)

    # -- state ----------------------------------------------------------------------------------
    def snapshot(self):
        m = self.m
        return [(lin, bytes(m.mu.mem_read(lin, n))) for lin, n in
                ((m.ds(0), 0x10000), (HEAP * 16, m.heap_next - HEAP * 16))]

    def restore(self, snap):
        for lin, data in snap:
            self.m.mu.mem_write(lin, data)

    def relabel(self):
        """Exchange players 0 and 1 in everything the state indexes by player (see *Cast
        requests*): the two player records (Warlord, Globals, hero slots, the spell word), every
        unit's `owner_idx` and battle unit's `controller_idx`, the combat attacker and defender
        words, the two hero banks, and each side-maxima table's two entries; and the side the
        received bonuses join (`Machine.relabelled`). Its own inverse."""
        m = self.m
        if m.r16(m.ds(DS_NUM_PLAYERS)) < 2:
            raise RuntimeError('relabel: the state has fewer than two players')
        p0, p1 = m.ds(_PL['base']), m.ds(_PL['base'] + PLAYER_STRIDE)
        r0, r1 = bytes(m.mu.mem_read(p0, PLAYER_STRIDE)), bytes(m.mu.mem_read(p1, PLAYER_STRIDE))
        m.mu.mem_write(p0, r1)
        m.mu.mem_write(p1, r0)
        flips = [self.unit_base + UNIT_STRIDE * i + UNIT_FIELD['owner_idx'][0]
                 for i in range(len(self.slots))]
        # A summoned unit's slot before its summon (step 4a) is the vacant record, no player's.
        flips += [lin for lin in (self.bu_base + BU_STRIDE * slot + BU_FIELDS['controller_idx'][0]
                                  for slot in self.slots)
                  if m.mu.mem_read(lin, 1)[0] != VACANT_RECORD['controller_idx']]
        for lin in flips:
            v = m.mu.mem_read(lin, 1)[0]
            if v not in (0, 1):
                raise RuntimeError(f'relabel: player byte {v} at {lin:#x}')
            m.w8(lin, 1 - v)
        for name in (DS_ATTACKER, DS_DEFENDER):
            v = m.r16(m.ds(name))
            if v not in (0, 1):
                raise RuntimeError(f'relabel: combat side word {v}')
            m.w16(m.ds(name), 1 - v)
        h0, h1 = m.ds(DS_HEROES), m.ds(DS_HEROES + 4)
        b0, b1 = bytes(m.mu.mem_read(h0, 4)), bytes(m.mu.mem_read(h1, 4))
        m.mu.mem_write(h0, b1)
        m.mu.mem_write(h1, b0)
        for pointer in (DS_LEADERSHIP, DS_RESIST_PRAYER, DS_HOLY_BONUS):
            table = m.r16(m.ds(pointer)) + 16 * m.r16(m.ds(pointer + 2))
            w0, w1 = m.r16(table), m.r16(table + 2)
            m.w16(table, w1)
            m.w16(table + 2, w0)
        m.relabelled = not m.relabelled

    def relabelled_call(self, fa, *words, setup=None):
        """`call`, with the players relabelled for a cast by player 1; `setup`, if given, writes
        the call's inputs under the labels the call runs with."""
        swap = self.cast['caster'] == 1
        if swap:
            self.relabel()
        try:
            if setup:
                setup()
            return self.call(fa, *words)
        finally:
            if swap:
                self.relabel()

    def call(self, fa, *words):
        m = self.m
        ax = m.call(fa, *words)
        if self.null_reads:
            raise RuntimeError(f'{self.cast["name"]}: read through a null far pointer at linear '
                               + ', '.join(f'{a:#x}' for a in sorted(self.null_reads)))
        return ax

    # -- the casts ------------------------------------------------------------------------------
    def run(self, overland):
        m = self.m
        trace = []
        self.install()
        try:
            for k, r in enumerate(self.requests):
                if r['overland'] != overland:
                    continue
                if r.get('after_return'):
                    if r['target'] not in self.returned:
                        continue
                    if r['eligibility'] == 1:
                        self.outcomes[k] = {'name': r['name'], 'refused': 'return cleared',
                                            'cleared': True, 'overland': False}
                        trace.append(f"{r['name']}: cleared by the return")
                        continue
                if r.get('after_summon') and r['eligibility'] == 1:
                    self.outcomes[k] = {'name': r['name'], 'refused': 'summoned: overland only',
                                        'cleared': True, 'overland': False}
                    trace.append(f"{r['name']}: refused on the summoned unit, cast only overland")
                    continue
                if r.get('return'):
                    self.outcomes[k] = self.cast_return(k, r)
                    trace.append(f"combat return {r['name']}: "
                                 + (f"refused ({self.outcomes[k]['refused']})"
                                    if self.outcomes[k]['refused']
                                    else self.outcomes[k].get('unstored', 'returned')))
                    continue
                if 'stated' in r:
                    refused = self.stated(r)
                    self.outcomes[k] = {'stated': r['stated'], 'name': r['name'], 'overland': True,
                                        'target': r['target'], 'refused': refused}
                    trace.append(f"{r['name']}: " + (f'refused ({refused})' if refused else 'stored'))
                    continue
                # The stated conversions still to run on the request's target (see *Cast
                # requests*: the hold-back), and what refuses each before the request.
                pending = [p for p in self.requests[k + 1:]
                           if 'stated' in p and p['target'] == r['target']] if overland else []
                refusing = [self.stated_refusal(p) for p in pending]
                snap = self.snapshot()
                before = self.combat_effects(r['target']) if self.outcome_draws else None
                answers = []
                while True:
                    self.cast = dict(r, events=0, randoms=[], calls=[], drawn=False,
                                     reroll=False, answers=answers, answered=[])
                    refused = (self.overland if overland else self.combat)()
                    if self.cast['reroll']:
                        self.restore(snap)
                        refused = 'reroll'
                    if refused or not self.cast['answered']:
                        break
                    if self.outcome_drawn(before):
                        break
                    answers = self.answers_after(self.cast['answered'])
                    self.restore(snap)
                    if answers is None:
                        refused = 'no draw'
                        break
                if not refused and pending:
                    made = [p['name'] for p, was in zip(pending, refusing)
                            if not was and self.stated_refusal(p)]
                    if made:
                        self.restore(snap)
                        refused = f'held back for {made[0]}'
                out = {key: self.cast[key] for key in ('spell', 'name', 'overland', 'target',
                                                       'caster', 'draw', 'events', 'randoms',
                                                       'calls')}
                out['refused'] = refused
                if r.get('after_return') or r.get('after_summon'):
                    out['rerun'] = True
                self.outcomes[k] = out
                trace.append(f"{'overland' if overland else 'combat'} cast {r['name']}: "
                             + (f'refused ({refused})' if refused else 'admitted'))
        finally:
            self.remove()
        return trace

    def cast_return(self, k, r):
        """A return (see *Cast requests*): the target killed by its remaining hit points as
        regular damage, through the game's BU_ApplyDamage and its elimination tail, then cast;
        where nothing returns it, every write is taken back."""
        m = self.m
        snap = self.snapshot()
        bu = self.bu_base + BU_STRIDE * self.slots[r['target']]
        rd = lambda name: m.mu.mem_read(bu + BU_FIELDS[name][0], 1)[0]  # noqa: E731
        if rd('status') == 0:
            remaining = rd('Cur_Figures') * rd('hits') - rd('front_figure_damage')
            for j, v in enumerate((remaining, 0, 0)):
                m.w16(m.ds(DS_DAMAGE_ARRAY + 2 * j), v)
            self.call(BU_APPLY_DAMAGE, self.slots[r['target']], DS_DAMAGE_ARRAY)
        self.cast = dict(r, events=0, randoms=[], calls=[], drawn=False, reroll=False,
                         answers=[], answered=[])
        refused = self.combat()
        returned = not refused and rd('status') == 0
        if returned:
            self.returned.add(r['target'])
        else:
            self.restore(snap)
        out = {key: self.cast[key] for key in ('spell', 'name', 'overland', 'target', 'caster',
                                               'events', 'randoms', 'calls')}
        out['refused'] = refused
        if not refused and not returned:
            out['unstored'] = 'nothing returned'
        return out

    def combat_effects(self, target):
        """The battle record's Combat_Effects of unit `target`, or None for no target."""
        if target is None:
            return None
        return self.m.r16(self.bu_base + BU_STRIDE * target + BU_FIELDS['Combat_Effects'][0])

    def outcome_drawn(self, before):
        """Whether the run of an OUTCOME_DRAWS writer ORed the stated outcome's bit, absent
        before the cast, into the target's Combat_Effects (see *Cast requests*)."""
        cast = self.cast
        bits = self.outcome_draws[cast['answered'][0][0]]
        draw = num(cast['draw'])
        if not 1 <= draw <= len(bits) or before is None:
            raise SystemExit(f'{cast["name"]}: draw {draw} names no outcome of its target')
        bit = bits[draw - 1]
        return bool(self.combat_effects(cast['target']) & bit) and not before & bit

    @staticmethod
    def answers_after(answered):
        """The next sequence of answers after a run's (site, faces, value) draws, in ascending
        order, or None after the last."""
        for j in range(len(answered) - 1, -1, -1):
            _site, faces, value = answered[j]
            if value < faces:
                return [v for _s, _f, v in answered[:j]] + [value + 1]
        return None

    def overland(self):
        """The overland cast routine for player 0; the target is the unit the player picks."""
        m, cast = self.m, self.cast
        if cast['target'] is None:
            raise SystemExit(f'{cast["name"]}: an overland request names its target')
        for off, v in PICKER_FIELDS.items():
            m.w16(m.ds(off), v)
        row, col = PICKER_CELL
        m.w16(m.ds(PICKER_ROW), row)
        m.w16(m.ds(PICKER_COL), col)
        m.w16(m.ds(PICKER_CELL_TABLE + row * 2 * PICKER_COLUMNS + col * 2), cast['target'])
        self.first_event, self.cancel_event = PICKER_MAP_FIELD, PICKER_CANCEL_FIELD
        # Player 0's word, in the player record: written once the caster is player 0.
        self.relabelled_call(OVERLAND_CAST, 0,
                             setup=lambda: m.w16(m.ds(DS_PLAYER_SPELL), cast['spell']))
        if cast['reroll']:
            return None
        if cast['events'] != 1:
            return 'pick cancelled' if cast['events'] else 'no pick'
        return None

    def combat(self):
        """The combat target screen, unless the spell has none, then the resolver."""
        m, cast = self.m, self.cast
        if cast['class'] in NO_TARGET_CLASSES:
            target, square = NO_TARGET, (0, 0)
        elif cast.get('return'):
            # The caster's own side attacks or not; the screen runs relabelled, so the test of
            # player 0 reads the caster's side (the target-screen Ruling).
            attacks = m.r16(m.ds(DS_ATTACKER)) == cast['caster']
            self.square = square = RETURN_SQUARES['attacker' if attacks else 'other']
            for r in range(GRID_ROWS):
                row = REQUEST_GRID + GRID_WIDTH * r
                m.w16(m.ds(DS_GRID_ROWS + 2 * r), row)
                m.mu.mem_write(m.ds(row), bytes([GRID_EMPTY]) * GRID_WIDTH)
            self.first_event, self.cancel_event = SCREEN_GRID_FIELD, SCREEN_CANCEL_FIELD
            target = self.relabelled_call(TARGET_SCREEN, cast['spell'], REQUEST_SQUARE,
                                          REQUEST_SQUARE + 2)
            if target == SCREEN_CANCELLED:
                return 'target screen'
            if target != NO_TARGET:
                raise RuntimeError(f'{cast["name"]}: the screen returned {target}')
            slot = self.slots[cast['target']]
            m.w16(m.ds(DS_RAISE_DEAD_TARGET), slot)
            m.w16(m.ds(DS_ANIMATE_DEAD_TARGET), slot)
        else:
            if cast['target'] is None:
                raise SystemExit(f'{cast["name"]}: a unit-targeted request names its target')
            bu = self.bu_base + BU_STRIDE * cast['target']
            self.square = square = (m.r16(bu + BU_FIELDS['cgx'][0]), m.r16(bu + BU_FIELDS['cgy'][0]))
            for r in range(GRID_ROWS):
                row = REQUEST_GRID + GRID_WIDTH * r
                m.w16(m.ds(DS_GRID_ROWS + 2 * r), row)
                m.mu.mem_write(m.ds(row), bytes([GRID_EMPTY]) * GRID_WIDTH)
            m.w8(m.ds(REQUEST_GRID + GRID_WIDTH * square[1] + square[0]), cast['target'])
            self.first_event, self.cancel_event = SCREEN_GRID_FIELD, SCREEN_CANCEL_FIELD
            target = self.relabelled_call(TARGET_SCREEN, cast['spell'], REQUEST_SQUARE,
                                          REQUEST_SQUARE + 2)
            if target == SCREEN_CANCELLED:
                return 'target screen'
            if target != cast['target']:
                raise RuntimeError(f'{cast["name"]}: the screen returned {target}')
            square = (m.r16(m.ds(REQUEST_SQUARE)), m.r16(m.ds(REQUEST_SQUARE + 2)))
        self.call(SPELL_RESOLVE, cast['spell'], target, CASTER_WIZARD_BASE + cast['caster'],
                  square[0], square[1], 0, 1)
        if cast['terror_mark']:
            # A marked Terror states the preparation pass's mark and its rebuild (the module
            # docstring), on every unit the pass marks.
            ce = m.r16(m.ds(DS_COMBAT_ENCH)) + 16 * m.r16(m.ds(DS_COMBAT_ENCH + 2))
            for slot in self.slots:
                bu = self.bu_base + BU_STRIDE * slot
                if m.mu.mem_read(bu + BU_FIELDS['status'][0], 1)[0] == 0:
                    terror_mark(m, ce, bu)
            self.call(CALC_BATTLEFIELD_BONUSES, m.structure)
        if cast['destroyed_web']:
            bu = self.bu_base + BU_STRIDE * cast['target']
            if m.r16(bu + BU_FIELDS['Combat_Effects'][0]) & BUE_WEB:
                m.w8(bu + BU_FIELDS['Web_HP'][0], 0)
                m.w16(bu + BU_FIELDS['action'][0], 0)
                moves = self.call(BATTLE_UNIT_MOVES2, cast['target'])
                m.w8(bu + BU_FIELDS['movement_points'][0], moves & 0xFF)
        return None

    def stated(self, r):
        """A stated conversion (see *Cast requests*); returns the rule that refused it, or None."""
        m = self.m
        rec = self.unit_base + UNIT_STRIDE * r['target']
        field = lambda name: rec + UNIT_FIELD[name][0]  # noqa: E731
        if r['stated'] == 'blood_lust_undead':
            ench = struct.unpack('<I', m.mu.mem_read(field('enchantments'), 4))[0]
            if ench & UE_BLOOD_LUST_COM1:
                m.w8(field('mutations'), m.mu.mem_read(field('mutations'), 1)[0] | UM_UNDEAD)
            return None
        refused = self.stated_refusal(r)
        if r['stated'] == 'animated_earlier':
            if not refused:
                m.mu.mem_write(field('enchantments'), struct.pack('<I', UE_ANIMATED_COM1))
                m.w8(field('mutations'), m.mu.mem_read(field('mutations'), 1)[0] | UM_UNDEAD)
            return refused
        if r['stated'] == 'in_place':
            if refused:
                raise SystemExit(f'stated in_place: {refused} refuses unit {r["target"]}, which '
                                 'the Ruling states the conversion admitted')
            m.w8(field('type'), num(r['type']))
            m.w16(field('XP'), 0)
            if m.version == 'com_6.08':
                if num(r['type']) == ZOMBIES_ROW:
                    for name, value in COM1_ZOMBIE_STORES.items():
                        m.w8(field(name), value)
                else:
                    ench = struct.unpack('<I', m.mu.mem_read(field('enchantments'), 4))[0]
                    m.mu.mem_write(field('enchantments'), struct.pack(
                        '<I', ench & COM1_LYCANTHROPY_KEPT_ENCHANTMENTS))
                    m.w8(field('mutations'), m.mu.mem_read(field('mutations'), 1)[0]
                         & COM1_LYCANTHROPY_KEPT_MUTATIONS)
            m.w8(field('Level'), 0)
            return None
        if not refused:
            m.w8(field('mutations'), m.mu.mem_read(field('mutations'), 1)[0] | UM_UNDEAD)
        return refused

    def stated_refusal(self, r):
        """What refuses the stated conversion `r` on its target's records as they stand, which it
        leaves as they are: for an in-place conversion its own test that refuses the unit, for
        the Undead marker the Ruling's rule; None where it admits the unit. Blood Lust's stated
        store admits every unit."""
        if r['stated'] == 'blood_lust_undead':
            return None
        if r['stated'] == 'animated_earlier':
            m = self.m
            rec = self.unit_base + UNIT_STRIDE * r['target']
            if m.mu.mem_read(rec + UNIT_FIELD['mutations'][0], 1)[0] & UM_UNDEAD:
                return 'undead'
            if m.mu.mem_read(rec + UNIT_FIELD['Hero_Slot'][0], 1)[0] != HERO_SLOT_NONE:
                return 'hero'
            if m.mu.mem_read(rec + UNIT_FIELD['wp'][0], 1)[0] == UNITS_WP_COMBAT_SUMMON:
                return 'combat summon'
            return None
        if r['stated'] == 'in_place':
            snap = self.snapshot()
            try:
                return self.in_place_refusal(r['target'], num(r['type']))
            finally:
                self.restore(snap)
        m = self.m
        rec = self.unit_base + UNIT_STRIDE * r['target']
        field = lambda name: rec + UNIT_FIELD[name][0]  # noqa: E731
        unit_type = m.mu.mem_read(field('type'), 1)[0]
        mutations = m.mu.mem_read(field('mutations'), 1)[0]
        enchantments = struct.unpack('<I', m.mu.mem_read(field('enchantments'), 4))[0]
        if mutations & UM_UNDEAD or enchantments & UE_BLACK_CHANNELS:
            raise SystemExit('stated undead_marker: the unit is already Undead or has Black '
                             'Channels, which follow the marker in the conversions\' order')
        if m.version == 'com_6.08':
            return None
        row = m.ds(DS_UNIT_TYPES + unit_type * UNIT_TYPE_STRIDE)
        if m.mu.mem_read(row + ROW_FIELDS['Abilities'][0], 1)[0] & UA_FANTASTIC:
            race = m.mu.mem_read(row + ROW_FIELDS['race'][0], 1)[0]
            if mutations & UM_CHAOS_CHANNELS:
                race = RT_CHAOS
            if m.mu.mem_read(field('Hero_Slot'), 1)[0] != HERO_SLOT_NONE:
                return 'hero'
            if race == RT_DEATH:
                return 'Death race'
            if unit_type in COMBAT_SUMMON_ROWS:
                return 'combat summon'
        return None

    def in_place_refusal(self, target, row):
        """The in-place conversion that stores `row`, its tests (IN_PLACE_TESTS) run by the game
        on unit `target`'s records: the address of the test that refuses it, or None. Zombie
        Mastery's read the battle record of the combat the unit died in, which the game's
        Load_Battle_Unit builds here from the unit's records into its battle slot; the tests of
        that combat's state, the winner's Zombie Mastery, the record's dead status and the
        winner's unit count, are stated passed (the unit's owner holds Zombie Mastery, the status
        is BUS_DEAD, the count is 0). Lycanthropy's read the picked unit's own records. The
        records are left changed: the caller restores them."""
        m = self.m
        records = load_spell_table(m)
        word20 = lambda name: struct.unpack_from(  # noqa: E731
            '<H', records, spell_index(records, name) * SPELLDAT_STRIDE + 0x20)[0]
        unit = self.unit_base + UNIT_STRIDE * target
        if row == ZOMBIES_ROW:
            tests, slot = IN_PLACE_TESTS['Zombie Mastery'], self.slots[target]
            bu = self.bu_base + BU_STRIDE * slot
            m.call(LOAD_BATTLE_UNIT, target, bu & 0xF, bu >> 4)
            owner = m.mu.mem_read(unit + UNIT_FIELD['owner_idx'][0], 1)[0]
            m.w8(m.ds(DS_PLAYER_GLOBALS + owner * PLAYER_STRIDE + word20('Zombie Mastery')), 1)
            m.w8(bu + BU_FIELDS['status'][0], BUS_DEAD)
            return self.run_tests(tests, si=slot, frame={6: owner, -8: 0})
        if row == word20('Lycanthropy') & 0xFF:      # its store's row (0xADA48, 0xADA5A)
            return self.run_tests(IN_PLACE_TESTS['Lycanthropy'], si=0, frame={-2: target})
        raise SystemExit(f'stated in_place: row {row} is the row of no in-place conversion')

    def run_tests(self, tests, si, frame):
        """Run a routine's test instructions `tests` (IN_PLACE_TESTS) from their first, with SI
        and the frame words {bp offset: word} stated, until every test admits or one refuses:
        returns None, or the address of the test that refused, as a hex string."""
        m = self.m
        reached, ended = [], []

        def stop(how):
            ended.append(how)
            m.paused = True
            m.mu.emu_stop()
        hooks = [Machine.hook_at(m, m.lin(t), lambda t=t: reached.append(t))
                 for t in tests['tests'][m.version]]
        hooks.append(Machine.hook_at(m, m.lin(tests['admitted']), lambda: stop('admitted')))
        hooks += [Machine.hook_at(m, m.lin(fa), lambda: stop('refused')) for fa in tests['refused']]
        seg, off = m.code_address(tests['entry'])
        ss, sp = m.stack
        bp = sp - 0x40
        for disp, word in frame.items():
            m.w16(ss * 16 + bp + disp, word)
        for reg, v in ((UC_X86_REG_SS, ss), (UC_X86_REG_SP, bp - 0x40), (UC_X86_REG_BP, bp),
                       (UC_X86_REG_DS, m.dgroup), (UC_X86_REG_ES, m.dgroup),
                       (UC_X86_REG_SI, si), (UC_X86_REG_CS, seg)):
            m.mu.reg_write(reg, v)
        try:
            m.run_from(seg * 16 + off, what=f'the tests at {tests["entry"]:#x}')
        finally:
            for h in hooks:
                m.mu.hook_del(h)
        if not ended:
            raise RuntimeError(f'the tests at {tests["entry"]:#x} neither admitted nor refused')
        if ended[0] == 'admitted':
            return None
        return f'{reached[-1]:#x}'


def hero_starting_record(hero_type, extra, version):
    """Independent card mapping: immutable MAGIC bytes, physical talent words, empty equipment.
    Native draw legality is the translator's admission; this mapping states the selected result.
    The masks are hero_init.c's physical pairs, reconciled with the native label renderer.
    Unused record bytes, including the untouched +0B, are not asserted as native defaults."""
    raw = read_checked(version, 'magic')
    if not 0 <= hero_type < _HERO['rows']:
        raise SystemExit(f'hero type {hero_type} outside native hero table')
    row = struct.unpack_from('<9H', raw, 0x27AE0 + 18 * hero_type)
    bits, skill = row[2] | row[3] << 16, row[4]
    # Conventional little-endian dword at native +2, not concatenated DX:AX.
    talents = {
        'leadership': (0x1, 0x2), 'legendary': (0x8, 0x10),
        'armsmaster': (0x200, 0x400), 'blademaster': (0x40, 0x80),
        'might': (0x8000, 0x10000), 'constitution': (0x1000, 0x2000),
        'arcanePower': (0x40000, 0x80000), 'prayerMaster': (0x1000000, 0x2000000),
        'noble': (0x20000000, 0), 'charmed': (0x10000000, 0),
        'lucky': (0x8000000, 0), 'agility': (0x80000000, 0x4000000),
        'sage': (0x200000, 0x400000),
    }
    for name, increment in extra.items():
        increment = num(increment)
        if increment < 0:
            raise SystemExit(f'hero extra {name}: negative talent increment')
        if name == 'casting':
            skill += increment
            continue
        if name not in talents:
            raise SystemExit(f'hero extra {name}: unknown native talent')
        normal, upper = talents[name]
        fixed = 2 if upper and bits & upper else 1 if bits & normal else 0
        tier = fixed + increment
        if tier > (2 if upper else 1):
            raise SystemExit(f'hero extra {name}: tier {tier} cannot be represented')
        bits = bits & ~(normal | upper) | (upper if tier == 2 else normal if tier == 1 else 0)
    if not 0 <= skill <= 127:
        raise SystemExit(f'hero CastingSkill {skill} does not fit its positive signed byte')
    return bits, skill


def prepare(spec, exe, version, machine=Machine, bu_slots=1, vacant=None):
    """Build the stated engine state on build `version`'s `exe` and run the stat protocol; returns
    (machine, bu_base, trace). Unit i is `_UNITS[i]` and battle unit `m.slots[i]`, which is i
    unless `vacant` is a battle index below the spec's unit count: then that slot is vacant, inside
    `_combat_total_unit_count`, and the units from it on take the next slots. A vacant record is
    VACANT_RECORD over zeros. The battle-unit table has room for at least `bu_slots` records; the
    ones past the count are zero."""
    m = machine(exe, version)
    units = spec['units']
    if vacant is not None and vacant < len(units):
        m.slots = [i if i < vacant else i + 1 for i in range(len(units))]
    else:
        m.slots, vacant = list(range(len(units))), None
    n_battle = m.slots[-1] + 1 if units else 0
    combat = spec.get('combat', {})
    players = spec.get('players', [{}, {}])

    bu_base = m.alloc(BU_STRIDE * max(n_battle, bu_slots), DS_BATTLE_UNITS)
    # A battle record's far pointer as the game forms one, `&_battle_units[slot]`: the table's
    # segment, and its offset plus the record's. CoM 1's recompute takes the record's index from
    # that offset's difference with the table's (com1:0x90BD9..0x90BE6), so a pointer normalised
    # to another segment names another record there.
    far_bu = lambda slot: ((bu_base & 0xF) + BU_STRIDE * slot, bu_base >> 4)  # noqa: E731
    if vacant is not None:
        for name, value in VACANT_RECORD.items():
            m.w8(bu_base + BU_STRIDE * vacant + BU_FIELDS[name][0], value & 0xFF)
    # The units summoned during the combat (step 4a): each slot is vacant until the summon.
    summoned = [i for i, u in enumerate(units) if 'summoned' in u]
    for i in summoned:
        draw = units[i]['summoned'].get('demon_draw')
        if m.version not in COM1_PASS:
            # MoM 1.31's and CP 1.60's loader draws nothing (131:0x75C69..0x75D92, 160:=).
            if units[i]['summoned'] != {}:
                raise SystemExit(f'unit {i}: "summoned" states {units[i]["summoned"]!r}, not '
                                 f'{{}}: the {m.version} summon loader draws nothing')
        elif (type(draw) is not int or not 1 <= draw <= SUMMON_DEMON_DICE
                or set(units[i]['summoned']) != {'demon_draw'}):
            raise SystemExit(f'unit {i}: "summoned" states {units[i]["summoned"]!r}, not '
                             f'{{"demon_draw": 1..{SUMMON_DEMON_DICE}}}')
        if 'hero' in units[i] or any(num(v) for v in units[i].get('battle', {}).values()):
            raise SystemExit(f'unit {i}: a summoned unit states no hero and no battle state')
        # Create_Unit stores Level 0 (131:0x97C9A, com1:0x97CF5), and no Calc_Unit_Level store
        # reaches the unit before the click (the project CLAUDE.md's Rulings on the stored level
        # and on combat summons).
        if 'xp' in units[i] or num(units[i].get('level', 0)):
            raise SystemExit(f'unit {i}: a summoned unit states no xp and level 0')
        for name, value in VACANT_RECORD.items():
            m.w8(bu_base + BU_STRIDE * m.slots[i] + BU_FIELDS[name][0], value & 0xFF)
    # In the game the summon appends the unit at the count (com1:0x75BF3..0x75C09), past every slot
    # the combat start rebuilds (F841.com1-summon-vacant-slot.evidence.md); this oracle's slot sits
    # inside the count, where CoM 1's all-unit rebuild (com1:0x99874) would rebuild it whatever its
    # status. Until its own summon, each rebuild of a summoned unit's slot returns at its entry,
    # also in the rebuilds an earlier unit's summon makes. The vacant slot is no slot of the game's,
    # whose units are contiguous, so every rebuild of it returns at its entry, for the machine's
    # life.
    summon_skips = []
    unloaded = {far_bu(m.slots[i]) for i in summoned}
    if vacant is not None:
        unloaded.add(far_bu(vacant))
    if unloaded:
        def skip_unloaded():
            offset, segment = (w & 0xFFFF for w in m.entry_args(2))
            if (offset, segment) in unloaded:
                m.far_return(0)
        summon_skips = [Machine.hook_at(m, m.lin(entry), skip_unloaded)
                        for entry in (BU_CONSTRUCT, BU_APPLY_BATTLEFIELD_EFFECTS)]
    ce = m.alloc(0x40, DS_COMBAT_ENCH)
    hero_banks = [m.alloc(_HERO['stride'] * _HERO['rows'], DS_HEROES + 4 * p)
                  for p in range(len(players))]
    bf = m.alloc(0x1600, DS_BATTLEFIELD)
    unit_base = m.alloc(UNIT_STRIDE * max(len(units), 1), DS_UNITS)
    m.alloc(0x32 * 4, DS_ITEMS)
    for p in (DS_LEADERSHIP, DS_RESIST_PRAYER, DS_HOLY_BONUS):
        m.alloc(0x20, p)
    m.alloc(EVENTS_SIZE, DS_EVENTS)

    # CLAUDE.md, Rulings: original-side off-card maxima, supplied after each native clear,
    # before the participating provider scan and the final Holy Bonus fold. No extra units.
    received = combat.get('received_bonuses', [])
    for entry in received:
        if type(entry['owner']) is not int or not 0 <= entry['owner'] < len(players):
            raise ValueError('received_bonuses names no original player')
        for field in ('holy_bonus', 'resistance_to_all'):
            if type(entry[field]) is not int or not -50 <= entry[field] <= 50:
                raise ValueError('received_bonuses is outside the card integer range')
        for field in COM1_AURA_GROUPS:
            if field not in entry:
                continue
            if m.version not in COM1_PASS:
                raise ValueError(f'received_bonuses: {field} is a CoM 1 hero aura')
            if type(entry[field]) is not int or not 0 <= entry[field] <= 99:
                raise ValueError('received_bonuses is outside the card integer range')

    def apply_received_bonuses():
        for entry in received:
            for field, pointer in (('holy_bonus', DS_HOLY_BONUS),
                                   ('resistance_to_all', DS_RESIST_PRAYER)):
                slot = (m.r16(m.ds(pointer)) + 16 * m.r16(m.ds(pointer + 2))
                        + 2 * (num(entry['owner']) ^ m.relabelled))
                candidate = num(entry[field])
                current = m.r16(slot)
                if current >= 0x8000:
                    current -= 0x10000
                if candidate > current:
                    m.w16(slot, candidate)
            for field, group in COM1_AURA_GROUPS.items():
                if not entry.get(field):
                    continue
                side = num(entry['owner']) ^ m.relabelled
                at = m.ds(DS_COM1_HERO_AURAS + COM1_AURA_GROUP_BYTES * group + side)
                current = m.mu.mem_read(at, 1)[0]
                if current >= 0x80:
                    current -= 0x100
                if num(entry[field]) > current:
                    m.w8(at, num(entry[field]))

    # The native clear stores 0 in each maximum (combat.c, 131:0x9A93B, 0x9A94A), which a zero
    # contribution never exceeds: only a non-zero one is joined.
    if any(entry.get(field) for entry in received
           for field in ('holy_bonus', 'resistance_to_all', *COM1_AURA_GROUPS)):
        Machine.hook_at(m, m.lin(0x9A96E), apply_received_bonuses)

    m.w16(m.ds(DS_NUM_PLAYERS), len(players))
    m.w16(m.ds(DS_ATTACKER), num(combat.get('attacker', 0)))
    m.w16(m.ds(DS_DEFENDER), num(combat.get('defender', 1)))
    m.w16(m.ds(DS_BU_COUNT), n_battle)
    m.w16(m.ds(DS_NODE_TYPE), num(combat.get('node_type', -1)))
    # A stated city: the strategic attacker's overland move into it (the project CLAUDE.md,
    # *Rulings*: city context), whose `g_9284` CoM 1's Guardian block reads (com1:0x90595).
    m.w16(m.ds(_DG['fields']['g_9284'][0]), 1 if combat.get('city') else 0)
    for p, player in enumerate(players):
        for idx, v in player.get('globals', {}).items():
            m.w8(m.ds(DS_PLAYER_GLOBALS + p * PLAYER_STRIDE + num(idx)), num(v))
        if 'warlord' in player:
            m.w8(m.ds(DS_PLAYER_WARLORD + p * PLAYER_STRIDE), num(player['warlord']))
        for name, base in COM1_PLAYER_RETORTS.items():
            if name in player:
                if m.version not in COM1_PASS:
                    raise SystemExit(f'player {p}: {name} is a CoM 1 retort')
                m.w8(m.ds(base + p * PLAYER_STRIDE), num(player[name]))
    events = m.r16(m.ds(DS_EVENTS)) + 16 * m.r16(m.ds(DS_EVENTS + 2))
    for name, on in spec.get('events', {}).items():
        if name not in EVENT_WORDS:
            raise SystemExit(f'event {name!r} not in {sorted(EVENT_WORDS)}')
        if m.version not in COM1_PASS:
            raise SystemExit(f'event {name!r}: only CoM 1 reads the events record')
        if on:
            m.w16(events + EVENT_WORDS[name], EVENT_ACTIVE)
    for idx, v in combat.get('city_enchantments', {}).items():
        m.w8(bf + CITY_ENCHANTMENTS + num(idx), num(v))
    for name, v in spec.get('battlefield', {}).items():
        if name not in BF_WORDS:
            raise SystemExit(f'battlefield word {name!r} not in {sorted(BF_WORDS)}')
        off, width, _sign, count = BF_WORDS[name]
        values = v if isinstance(v, list) else [v]
        if len(values) != count or width != 2:
            raise SystemExit(f'battlefield {name}: {count} word(s) expected, got {v!r}')
        for k, value in enumerate(values):
            m.w16(bf + off + 2 * k, num(value) & 0xFFFF)

    rows_written = {}
    for i, u in enumerate(units):
        t = num(u['type'])
        if not 0 <= t < UNIT_TYPE_COUNT:
            raise SystemExit(f'unit {i}: type {t} outside 0..{UNIT_TYPE_COUNT - 1}')
        if u.get('row'):
            if t in rows_written:
                raise SystemExit(f'unit {i}: row {t} already overwritten by unit {rows_written[t]}')
            rows_written[t] = i
            row = m.ds(DS_UNIT_TYPES + t * UNIT_TYPE_STRIDE)
            m.mu.mem_write(row, b'\0' * UNIT_TYPE_STRIDE)
            for name, v in u['row'].items():
                if name not in ROW_FIELDS:
                    raise SystemExit(f'unit {i}: row field {name!r} not in {sorted(ROW_FIELDS)}')
                off, size = ROW_FIELDS[name]
                (m.w8 if size == 1 else m.w16)(row + off, num(v))
        rec = unit_base + UNIT_STRIDE * i
        owner = num(u.get('owner', 0))
        m.w8(rec + UNIT_FIELD['owner_idx'][0], owner)
        m.w8(rec + UNIT_FIELD['type'][0], t)
        m.w8(rec + UNIT_FIELD['Hero_Slot'][0], 0 if 'hero' in u else 0xFF)
        if 'hero' in u:
            bits, skill = hero_starting_record(t, u['hero'].get('extraTalents', {}), m.version)
            hero = hero_banks[owner] + _HERO['stride'] * t
            m.w32(hero + _HERO['fields']['abilities'][0], bits)
            m.w8(hero + _HERO['fields']['CastingSkill'][0], skill)
            slot = m.ds(_HERO_SLOT['base'] + PLAYER_STRIDE * owner)
            m.w16(slot + _HERO_SLOT['fields']['unit_idx'][0], i)
            item_offset, item_width, _sign, item_count = _HERO_SLOT['fields']['Items']
            for item in range(item_count):
                m.w16(slot + item_offset + item_width * item, 0xFFFF)
        m.w8(rec + UNIT_FIELD['Level'][0], num(u.get('level', 0)))
        m.w8(rec + UNIT_FIELD['mutations'][0], num(u.get('mutations', 0)) | num(u.get('weapon', 0)))
        m.w32(rec + UNIT_FIELD['enchantments'][0], num(u.get('enchantments', 0)))
        if 'xp' in u:
            m.w16(rec + UNIT_FIELD['XP'][0], num(u['xp']))
        if 'summoned' in u:
            # The summon's Create_Unit(type, owner, 0, 0, 9, 2000) square (step 4a): (0, 0),
            # which the record holds, on plane 9.
            m.w8(rec + UNIT_FIELD['wp'][0], UNITS_WP_COMBAT_SUMMON)

    trace = []
    # The stored level (the module docstring); the level routine reads the SPELLDAT bound.
    if any('xp' in u for u in units):
        load_spell_table(m)
    for i, u in enumerate(units):
        if 'xp' in u:
            m.w8(unit_base + UNIT_STRIDE * i + UNIT_FIELD['Level'][0], m.call(CALC_UNIT_LEVEL, i))
            trace.append('Calc_Unit_Level(%d) stored in Level' % i)
    casts = None
    if spec.get('requests'):
        casts = Casts(m, spec['requests'], unit_base, bu_base, m.slots)
        trace.extend(casts.run(overland=True))
        # The stored level at the click (the module docstring): a conversion that changes
        # Calc_Unit_Level's return, such as the Undead marker, which takes Crusade out of it
        # (131:0x97802), leaves no stale level.
        for i, u in enumerate(units):
            if 'xp' not in u:
                continue
            level_at = unit_base + UNIT_STRIDE * i + UNIT_FIELD['Level'][0]
            level = m.call(CALC_UNIT_LEVEL, i) & 0xFF
            if level != m.mu.mem_read(level_at, 1)[0]:
                m.w8(level_at, level)
                trace.append('Calc_Unit_Level(%d) stored in Level after the overland casts' % i)
    for i, slot in enumerate(m.slots):
        if i not in summoned:
            m.call(LOAD_BATTLE_UNIT, i, *far_bu(slot))
    trace.append('Load_Battle_Unit x%d' % (len(units) - len(summoned)))
    # The loader's two per-side calls (0x76242, 0x7624B), through 0x87823's call
    # at 0x8782E. The grid is sampled at (0,0,0): the stated word is Ocean (0)
    # or the non-terrain representative (1), F443.terrain-source.evidence.md.
    # 0x9E979 reads SPELLDAT's Floating Island type word, so bind its actual data.
    if 'square' in combat:
        load_spell_table(m)
        # The outer loader's special-type status test is outside Load_Battle_Unit.
        # Execute each native block through its join, with the loop's current BU
        # index in C588; stop before its graphics call (F399, loader census).
        for i, u in enumerate(units):
            if i in summoned:
                continue
            entry, join = ((0x75DF8, 0x75E3E)
                           if num(u.get('owner', 0)) == m.r16(m.ds(DS_ATTACKER))
                           else (0x75FB4, 0x75FFA))
            m.w16(m.ds(DS_BU_COUNT), m.slots[i])
            # A matching branch falls through into this join: it need not start a
            # translation block, so use Machine's instruction hook even when an
            # attack machine overrides hook_at with a block hook.
            stop = Machine.hook_at(m, m.lin(join), lambda: m.far_return(0))
            status = bu_base + BU_STRIDE * m.slots[i] + BU_FIELDS['status'][0]
            before = m.mu.mem_read(status, 1)[0]
            try:
                m.call(entry)
            finally:
                m.mu.hook_del(stop)
            if m.mu.mem_read(status, 1)[0] != before:
                # The block's one status store, 3 at 0x75E39 or 0x75FF5 (join - 5).
                trace.append('FUN_75D93: unit %d excluded at %#x' % (i, join - 5))
        m.w16(m.ds(DS_BU_COUNT), n_battle)
        trace.append('outer loader special-type status tests x%d' % (len(units) - len(summoned)))
        grid = m.alloc(2 * 2 * 0x12C0, LAYOUTS['grid']['pointer'])
        m.w16(grid, num(combat['square']))
        for name in ('g_C480', 'g_C47E', 'g_C47C'):
            m.w16(m.ds(_DG['fields'][name][0]), 0)
        for name in (DS_ATTACKER, DS_DEFENDER):
            side = m.r16(m.ds(name))
            excluded = m.call(WATER_SIDE_STATUS, side)
            trace.append('FUN_9E979(%d): %d excluded' % (side, excluded))
    ench_off = _BU['fields']['enchantments'][0]
    effects_off = _BU['fields']['Combat_Effects'][0]
    for i, u in enumerate(units):
        bu = bu_base + BU_STRIDE * m.slots[i]
        battle = u.get('battle', {})
        cur = struct.unpack('<I', m.mu.mem_read(bu + ench_off, 4))[0]
        m.w32(bu + ench_off, cur | num(battle.get('enchantments', 0)))
        cur = m.r16(bu + effects_off)
        m.w16(bu + effects_off, cur | num(battle.get('combat_effects', 0)))
    for idx, v in combat.get('combat_enchantments', {}).items():
        m.w8(ce + num(idx), num(v))
    structure = num(combat.get('structure', 0))
    com1_pass = m.version in COM1_PASS
    passes = num(combat.get('passes', 1 if com1_pass else 2))
    if com1_pass:
        if passes != 1:
            raise SystemExit(f'{m.version} runs one preparation pass before the first action, '
                             f'not {passes} (F399, *CoM 1*)')
    unrun = sorted(num(k) for k, v in combat.get('combat_enchantments', {}).items()
                   if num(v) and num(k) in PASS_GATES[m.version])
    if unrun:
        raise SystemExit(f'{m.version}: combat enchantment slot(s) '
                         + ', '.join(f'{k:#04x} ({PASS_BRANCHES[k]})' for k in unrun)
                         + ' gate a preparation-pass branch the oracle does not run (PASS_GATES)')
    m.call(CALC_BATTLEFIELD_BONUSES, structure)
    trace.append('Calc_Battlefield_Bonuses')
    m.structure = structure
    ce_byte = lambda slot: m.mu.mem_read(ce + slot, 1)[0]  # noqa: E731
    for _ in range(passes):
        if any(ce_byte(slot) for slot in DRAIN_SLOTS):
            m.call(DRAIN)                                            # 131:0x6C5EE  com1:=
            trace.append('FUN_87E1D')
        m.call(CALC_BATTLEFIELD_BONUSES, structure)
        active = 0
        for i in range(n_battle):
            if m.mu.mem_read(bu_base + BU_STRIDE * i + BU_FIELDS['status'][0], 1)[0] != 0:
                continue                         # preparation's status gate, 0x6C67E..0x6C692
            bu = bu_base + BU_STRIDE * i
            m.call(BU_CONSTRUCT, *far_bu(i))
            m.call(BU_APPLY_BATTLEFIELD_EFFECTS, *far_bu(i))
            if com1_pass:
                moves = m.call(BATTLE_UNIT_MOVES2, i)                     # com1:0x6C6C8
                # +0x17, Move_Flags' high byte in CoM 1 (F449.1.com1-records.evidence.md)
                flags = bu + BU_FIELDS['Move_Flags'][0] + 1
                m.w8(flags, m.mu.mem_read(flags, 1)[0] & 0xE7)           # com1:0x6C6DD
                m.w8(bu + BU_FIELDS['movement_points'][0], moves & 0xFF)  # com1:0x6C6EA
                terror_mark(m, ce, bu)                                    # com1:0x6C6F4..0x6C73D
                m.call(CALC_BATTLEFIELD_BONUSES, structure)               # com1:0x6CA8E
            active += 1
        trace.append('pass: Calc_Battlefield_Bonuses, then BU_Construct and '
                     'BU_Apply_Battlefield_Effects x%d' % active
                     + (', each followed by Battle_Unit_Moves2 and Calc_Battlefield_Bonuses'
                        if com1_pass else ''))
    for i in summoned:
        unloaded.discard(far_bu(m.slots[i]))
        def demon_draw(i=i):
            faces, site = m.entry_args(1)[0], m.return_site()
            if (not com1_pass or site != SUMMON_DEMON_DRAW_SITE
                    or faces != SUMMON_DEMON_DICE):
                raise RuntimeError(f'unit {i}: Random({faces}) from {site:#x} is no draw the '
                                   'combat summon states')
            m.far_return(units[i]['summoned']['demon_draw'])
        hooks = [Machine.hook_at(m, m.lin(RANDOM), demon_draw),
                 Machine.hook_at(m, m.lin(COMBAT_FIGURE_LOAD), lambda: m.far_return(0))]
        m.w16(m.ds(DS_BU_COUNT), m.slots[i])
        try:
            m.call(SUMMON_PLACEMENT, num(units[i].get('owner', 0)), i, 0, 0)
        finally:
            for h in hooks:
                m.mu.hook_del(h)
        m.w16(m.ds(DS_BU_COUNT), n_battle)
        if com1_pass:
            m.call(CALC_BATTLEFIELD_BONUSES, structure)                # com1:0x82F5F -> 0x82A9C
            trace.append('FUN_75BE4(%d), demon draw %d; Calc_Battlefield_Bonuses'
                         % (i, units[i]['summoned']['demon_draw']))
        else:
            trace.append('FUN_75BE4(%d)' % i)                         # no rebuild: 131:0x82F61
    if vacant is None:
        for h in summon_skips:
            m.mu.hook_del(h)
    m.entry_ended = -1
    if 'square' in combat:
        # The first-input end test (0x6B3EE). State the pass count and the active
        # strategic side; as in the port, the out-of-scope retreat call answers no.
        for name, value in (('g_C51C', num(combat.get('passes', 2))),
                            ('g_C434', num(combat.get('attacker', 0))),
                            ('g_C408', 1 if combat.get('city_enchantments') else 0)):
            m.w16(m.ds(_DG['fields'][name][0]), value)
        retreat = m.hook_at(m.lin(0x9F7B8), lambda: m.far_return(0))
        try:
            ended = m.call(COMBAT_ENDED)
        finally:
            m.mu.hook_del(retreat)
        m.entry_ended = ended if ended < 0x8000 else ended - 0x10000
        trace.append('FUN_7B750: %d' % m.entry_ended)
    def held(i):
        """The damage unit i's figures have lost: (Max_Figures - Cur_Figures) * hits + front."""
        bu = bu_base + BU_STRIDE * m.slots[i]
        rd = lambda name: m.mu.mem_read(bu + BU_FIELDS[name][0], 1)[0]  # noqa: E731
        return (rd('Max_Figures') - rd('Cur_Figures')) * rd('hits') + rd('front_figure_damage')
    if casts and m.entry_ended == -1:
        trace.extend(casts.run(overland=False))
    if casts:
        m.casts = casts.outcomes
    if m.version == 'com_6.08' and m.entry_ended == -1:
        # 5a. CoM 1's battle records at the click are those one more all-unit rebuild leaves
        # after the last request's (the project CLAUDE.md, *Rulings*): one more
        # `Calc_Battlefield_Bonuses(structure)`, whose tail rebuilds every battle unit
        # (com1:0x9ACFE -> 0x99874), as each round's preparation pass makes it (com1:0x6CA8E).
        m.call(CALC_BATTLEFIELD_BONUSES, structure)
        trace.append('Calc_Battlefield_Bonuses: the Ruling\'s rebuild before the click')
    for i, u in enumerate(units):
        damage = num(u.get('damage', 0))
        bu = bu_base + BU_STRIDE * m.slots[i]
        if m.version == 'com_6.08':
            damage -= held(i)
            if damage < 0:
                m.call(BATTLE_UNIT_HEAL, m.slots[i], -damage, 0)
                trace.append('Battle_Unit_Heal(%d, %d, 0): Damage Taken %d'
                             % (i, -damage, num(u.get('damage', 0))))
                if held(i) != num(u.get('damage', 0)):
                    raise SystemExit(f'unit {i}: the heal leaves {held(i)} damage, not the '
                                     f"Damage Taken {num(u.get('damage', 0))}")
                continue
        if not damage:
            continue
        hit_points = (m.mu.mem_read(bu + BU_FIELDS['Cur_Figures'][0], 1)[0]
                      * m.mu.mem_read(bu + BU_FIELDS['hits'][0], 1)[0]
                      - m.mu.mem_read(bu + BU_FIELDS['front_figure_damage'][0], 1)[0])
        if damage >= hit_points:
            raise SystemExit(f'unit {i}: damage {damage} leaves no figure standing')
        for k, v in enumerate((damage, 0, 0)):
            m.w16(m.ds(DS_DAMAGE_ARRAY + 2 * k), v)
        m.call(BU_APPLY_DAMAGE, m.slots[i], DS_DAMAGE_ARRAY)
        trace.append('BU_ApplyDamage(%d): Damage Taken %d' % (i, damage))
    return m, bu_base, trace


def terror_mark(m, ce, bu):
    """CoM 1's preparation pass on the battle record at `bu`: Terror's mark on a unit of the side
    opposed to a holder of slot 0x10 (the defender's units) or 0x11 (the attacker's), set before
    the cower roll, which is taken as resisted (com1:0x6C6F4..0x6C73D; the module docstring)."""
    controller = m.mu.mem_read(bu + BU_FIELDS['controller_idx'][0], 1)[0]
    defender, attacker = m.r16(m.ds(DS_DEFENDER)), m.r16(m.ds(DS_ATTACKER))
    held = lambda slot: m.mu.mem_read(ce + slot, 1)[0] != 0  # noqa: E731
    if ((held(COM1_TERROR_SLOTS[0]) and controller == defender)
            or (held(COM1_TERROR_SLOTS[1]) and controller == attacker)):
        flags = bu + BU_FIELDS['Move_Flags'][0] + 1
        m.w8(flags, m.mu.mem_read(flags, 1)[0] | COM1_TERROR_MARK)


def _com1_battle_fields():
    """BU_FIELDS with CoM 1's amended battle-record fields (the layouts' CoM 1 divergences in
    `Calculator/dos_records.js`), among them its word Move_Flags (F449.1)."""
    text = open(dos_record_layouts.RECORDS_JS, encoding='utf-8').read()
    match = re.search(r'/\* DOS-RECORD-LAYOUT-DIVERGENCES:BEGIN \*/(.*?)/\* '
                      r'DOS-RECORD-LAYOUT-DIVERGENCES:END \*/', text, re.S)
    fields = dict(BU_FIELDS)
    for f in json.loads(match.group(1))['com1']['BATTLE_UNIT']:
        fields[f['name']] = (int(f['offset'], 16), f['width'], f['sign'] == 's')
    return fields


COM1_BU_FIELDS = _com1_battle_fields()


def read_battle_unit(m, bu):
    """The BU_FIELDS of the battle record at linear address `bu` (CoM 1's, COM1_BU_FIELDS, on
    CoM 1), plus its raw bytes."""
    raw = bytes(m.mu.mem_read(bu, BU_STRIDE))
    rec = {}
    fields = COM1_BU_FIELDS if m.version in COM1_PASS else BU_FIELDS
    for name, (off, size, signed) in fields.items():
        fmt = {1: 'b', 2: 'h', 4: 'i'}[size]
        rec[name] = struct.unpack_from('<' + (fmt if signed else fmt.upper()), raw, off)[0]
    rec['_raw'] = raw.hex()
    return rec


def run(spec, exe, version):
    m, bu_base, trace = prepare(spec, exe, version)
    out = [read_battle_unit(m, bu_base + BU_STRIDE * slot) for slot in m.slots]
    res = {'protocol': trace, 'overlays_loaded': sorted(m.ovl_seg), 'units': out}
    if spec.get('requests'):
        res['casts'] = m.casts
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('--version', required=True, choices=sorted(VERSIONS))
    ap.add_argument('--exe', help="default: the version's path in the binaries table")
    ap.add_argument('--raw', action='store_true', help='include the raw 0x6E-byte record')
    a = ap.parse_args()
    exe = a.exe or binary(a.version)[0]
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    # A list of specs is a batch: one fresh machine per spec, results in the same order.
    batch = spec if isinstance(spec, list) else [spec]
    results = []
    for one in batch:
        try:
            res = run(one, exe, a.version)
        except Exception as err:  # a halted run is reported, not hidden
            res = {'error': f'{type(err).__name__}: {err}'}
        for u in res.get('units', []):
            if not a.raw:
                u.pop('_raw')
        results.append(res)
    print(json.dumps(results if isinstance(spec, list) else results[0], indent=1))


if __name__ == '__main__':
    main()
