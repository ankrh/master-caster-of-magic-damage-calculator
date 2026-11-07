# INSTRUMENT: attack damage of a DOS build (MoM 1.31, MoM CP 1.60, CoM 1; draw log, exact enumeration, seeded sampling) computed by its WIZARDS.EXE's own BU_AttackTarget under CPU emulation. Read by whoever implements a new kind of DOS damage and checks its PMF against the game.
"""Run a DOS build's own attack resolution, `BU_AttackTarget` (131:0x99292), over a stated state.

The build (--version), the engine state and the stat protocol, with its cast requests, are
`oracle.py`'s (`prepare`), and so is the rule by which another build uses this module's 1.31
addresses (`Machine.established`), and so is its stack, in DGROUP (SS = DS) as in the game:
`BU_AttackTarget` passes near pointers to its stack locals to `BU_ProcessAttack`, which writes
through DS. They are run on a machine that differs in one way: there is no per-instruction
hook. When an overlay is first entered its stub's 5-byte `INT 3Fh` thunks are overwritten with far jumps (`EA off seg`) into the loaded body and the run restarts
at the thunk, so only a handful of addresses are hooked, each where a translation block starts
(`AttackMachine.hook_at`).

After the stat protocol this does what the one caller (0x9AD04, call at 0x9AF40) does just
before the call: it writes the defender's cell into the attacker's target cell (+0x48/+0x4A,
0x9AEE6..0x9AF2A) and pushes SpFx = 1 (0x9AF2E). The ranged flag is the spec's, unless the spec
asks for the click: then the game's own click handler (0x6D1AB) is run for the attacker on the
defender's square, through its tests and `Battle_Unit_Attack` (0x9AD04), up to the entry of the
`BU_AttackTarget` call it makes, and the ranged flag that call passes is used; a click that makes
no such call deals no damage to either side. The run stops at the first failed test, so a click
on a move target is not moved (0x6CC78 is not run). The state is restored after that run. The
result's "click" is the click's verdict as the game's own code reaches it (`AttackMachine.click`,
CLICK_STOPS, EXCHANGE_SITES): its status, 'attack' (with the ranged flag and the
`Battle_Unit_Attack` statement that set it), 'stopped' (a failed test of the handler), 'refused'
(`Battle_Unit_Attack`'s ranged refusal, 0x9ADD0), 'wall' (the wall arm's test, F549) or 'ended'
(the combat-entry test that ended the combat; no click); the routine and the test's address,
as Calculator/dos_sites.js names them; and the clicked grid byte. BU_AttackTarget's own ranged
gate is the "refused" key below. Nothing
after `BU_AttackTarget` is run: the result is the pair of damage arrays it fills, before the
caller applies them. Values are the engine's, uncapped.

Beside the two arrays:
  - a ranged exchange `BU_AttackTarget` refuses (the attacker has no `ranged` strength, or
    `Check_Attack_Ranged` does not report the defender visible; 131:0x992EF, 0x992F9) makes no
    `BU_ProcessAttack` call and books RANGED_ATTACK_REFUSED (-5) into each of the defender's damage
    kinds (0x99480). Such a run is keyed "refused" and deals no damage to either side, which is
    also what the caller's `BU_ApplyDamage` makes of it (its `total <= 0` return, 131:0x873B7);
  - Wall of Fire: `Check_Wall_Of_Fire_Attack` (0x9EDAA, called at 0x99670) applies its Fireball
    damage to the attacker's record itself, through `BU_ApplyDamage` (far 0388:003E, the call at
    0x9EE79), not through the attacker's array. That array is read before the call and counted in the
    attacker's damage ("attacker wall of fire");
  - healing: Life Steal's `Battle_Unit_Heal` (0x9A196) heals the unit making the
    BU_ProcessAttack call, on its record. Each heal is measured as the hit points the unit has
    after it less those before it, each read as the caller's `BU_ApplyDamage` would leave the
    record with the unit's damage array as it stands at the heal (`applied_hits`); each side's
    heals are summed ("attacker healed", "defender healed");
  - the spell table: SPELLDAT.LBX's records are always loaded at DGROUP 0x912C
    (`oracle.load_spell_table`), as Immolation's and Wall of Fire's Fireball calls
    (`Apply_Battle_Unit_Damage_From_Spell`, 0x87036) read them.

1.31's Haste repeat gate reads battle unit 3's `ranged_type` (131:0x9936C, the index the damage
loop leaves, NUM_DAMAGE_TYPES whatever the unit count). Slot 3 is stated with `ranged_type`
RAT_NONE: not magic, the project CLAUDE.md's Ruling on that read. With up to three units it is
past them and outside `_combat_total_unit_count`; a fourth unit takes slot 4, and slot 3 is then
`oracle.prepare`'s vacant slot (`oracle.VACANT_RECORD`), in every build.

The click's conventions: the handler reads the combat grid through the near row pointers at
DS:0xC524. Its native filler0x6D3EE runs after the redraw's Image_Effect pass on every
candidate placement. The cost grids come from0xD8FC8's current non-terrain branch and
0xDB3C8. Incoming block flags are zero (CLAUDE.md Rulings). Other builder arguments that
feed only graphics/slot-list fields are zero; those fields are not attack inputs. Its
0xDAC50 callee is omitted under F426's census: it writes the graphics prefix below+0x39C,
which supplies no cost-grid input. The stated city-wall words are restored after this
builder pass, including the damaged segments stated at the click. The redraw runs as the
existing per-unit native routines: Update_Sees_Illusions, then Image_Effect0,0x7BFC0 and
0x7BE3B for every active unit. Grid/path buffers use F544's native DGROUP allocations.
g_C432 is 1,
which suppresses only the two ranged-refusal messages `Battle_Unit_Attack` would load from
MESSAGE.LBX (0x9AD99..0x9AE19). For the click, positive movement points are stated as1,
the port's convention for the unreconstructed preparation-pass movement store under the
movement Ruling; a ported store leaving none, including Black Sleep, retains its0.

Every die is `Random(faces)` (resident, file 0xFFA8; `lcall 00B0:00D8` in the overlays). It
returns (9-bit LFSR output mod faces) + 1 (0xFFC7..0x10029), so the game's own dice are not
uniform when 512 is not a multiple of faces. The 'game' weighting takes each 9-bit output as
uniform over 0..511, a model of the LFSR rather than a reading of it. CP 1.60's Random keeps
1.31's output stage (nine shifts, the modulus, the +1) and has other feedback taps
(0xFFD8..0xFFE9); its log and sample modes run its own LFSR. CoM 1's Random has CP 1.60's taps and
draws 13 bits (`mov cx,0xD` at com1:0xFFCF): its output is mod faces of a 13-bit word, and its
'game' weighting takes each 13-bit output as uniform over 0..8191 (`RANDOM_BITS`).

Modes:
  log        the game's own LFSR (seeded by --seed), one run: every Random call's faces,
             value, call site and the BU_ProcessAttack call it happened in, in order; each
             BU_ProcessAttack call's arguments and result; and a census of the non-stack
             memory the attack read and wrote, by table and field.
  enumerate  every draw outcome. Each Random call is answered by a scripted value; outcomes
             are weighted 1/faces ('uniform') and by the 9-bit residue counts ('game').
             The run pauses at every Random call and paused states that are equal are
             merged (see `Enumerator.paused_state`), so the cost is the number of distinct
             states at each draw times its faces, not the product of all faces. The states
             paused at one draw are run by --jobs processes. --no-merge instead replays every
             whole draw sequence from the start, in one process (a check on the merge).
  sample     --samples runs, state restored between runs, in --jobs parts (`run_sample`).
             --dice game (the default) runs the game's own LFSR, the seed carried over within
             a part; --dice uniform answers each Random(faces) call with a uniform draw from
             Python's generator. Each probability carries its standard error.

Every mode keys results per BU_ProcessAttack call site in BU_AttackTarget (PHASE_SITES).
The enumerate and sample modes also key each side's battle record as the attack leaves it
(`record_keys`).

Usage:
    python tools/attack_oracle.py --version mom_1.31|mom_cp_1.60.00|com_6.08 spec.json|-
        [--mode log|enumerate|sample]
        [--samples N] [--seed S] [--dice game|uniform] [--max-runs N] [--seconds S]
        [--no-merge] [--jobs N]
        [--exe WIZARDS.EXE]
    python tools/attack_oracle.py --version mom_1.31|mom_cp_1.60.00|com_6.08 --fingerprint

--fingerprint prints what a result depends on beside the spec and the arguments: the version, the
sha256 of each Python source under tools/ this process has imported, of the record layouts as
`dos_record_layouts.load()` returns them, the md5 of the version's default WIZARDS.EXE, MAGIC.EXE
and SPELLDAT.LBX, and unicorn's version. `tools/attack_compare.js` keys its result cache on it.

Spec: `oracle.py`'s, plus
    "attack": {"attacker": 0, "defender": 1, "ranged": 0, "click": 0,
               "cells": [[cgx, cgy], [cgx, cgy]]}      # optional; every cell defaults to (0, 0)
("click": 1 runs the click handler, and "ranged", where stated, is the kind of attack the
click is meant to make). With "click": 1, "cell_candidates" may replace "cells": a list of cell
lists, each tried in turn, and the units stand on the first on which the click handler reaches a
BU_AttackTarget call of the stated kind (of any kind where "ranged" is not stated); else on the
first on which it reaches one of the other kind; else on the first whose clicked byte is not a
move target (-1); else on the first: the port's choice (match_prepared_units,
native/click_admission.c). The result's "cells" are the cells the attack ran on. With "click": 1, "spend_shots": 1 states a
melee click as the project CLAUDE.md's melee-click Ruling makes it: where the attacker's
`ranged_type` is one Battle_Unit_Has_Ranged_Attack admits (131:0x9BB1E..0x9BB34), the attacker's
record is given SPENT_SHOTS before the candidates are tried, and the protocol says so ("spent
shots: ...").
and, per unit, an optional "adjust": {"toblock": 7} added to one-byte battle-record fields
(BU_FIELDS names) after the stat protocol: a stated modifier the engine has no input for.

A read through a null far pointer (a table the state does not allocate) halts the run.

Requires numpy, beside `oracle.py`'s unicorn.
"""
import argparse
import hashlib
import json
import math
import multiprocessing
import multiprocessing.connection
import os
import pickle
import random
import struct
import sys
import threading
import time
import zlib
from collections import defaultdict

import numpy as np
from unicorn import UC_HOOK_BLOCK, UC_HOOK_MEM_READ, UC_HOOK_MEM_WRITE
from unicorn.x86_const import (UC_X86_REG_AX, UC_X86_REG_BP, UC_X86_REG_CS, UC_X86_REG_DI,
                               UC_X86_REG_DS, UC_X86_REG_ES, UC_X86_REG_IP, UC_X86_REG_SI,
                               UC_X86_REG_SP, UC_X86_REG_SS)

import oracle

BU_ATTACK_TARGET = 0x99292
COMBAT_CLICK_GRID_SQUARE = 0x6D1AB
GRID_ROW_POINTERS = 0xC524     # DGROUP near pointers to the combat grid's rows (F442)
GRID_ROWS, GRID_WIDTH = 22, 21
GRID_BASE = 0xDDFE             # native row0 allocation (F544)
GRID_FILL = 0x6D3EE
BATTLEFIELD_LAYOUT = 0xD8FC8
BATTLEFIELD_GRAPHICS = 0xDAC50
MOVE_COST_POINTER, MOVE_COST_BASE = 0xD148, 0xD59A
PATH_COST_POINTER, PATH_COST_BASE = 0xD146, 0xD792
PATH_PARENT_POINTER, PATH_PARENT_BASE = 0xD144, 0xD98A
GRID_EMPTY = 0xFE              # 0x6D3EE's first write to every cell (0x6D56C)
GRID_WALL_CELL = 0x63          # its wall-cell pass (0x6D5DF; F544)
COMBAT_GRID_CELL_HAS_CITY_WALL = 0x9F046               # F413; the pass's test (0x6D5CF)
UA_WALL_CRUSHER = 0x0008                               # Abilities; the pass's test (0x6D5B1)
G_C432 = 0xC432                # 1 suppresses Battle_Unit_Attack's two messages (F442)
# The click's verdict (the module docstring). The three builds' bytes are identical over
# [0x6D1AB,0x6D3EE), [0x9AD04,0x9AF46) and [0x9B1F4,0x9B2BF) (F449.3, F448.3), so these are each
# build's. CLICK_STOPS: the first instruction of each branch on which a test fails, and the run
# reaches no BU_AttackTarget call, -> (its status, routine, the test's site). The handler's
# failures all leave for its exit (F442, *The click handler*); the run stops at the first, so a
# shared target (0x6D303, 0x6D380, 0x6D3BF) is reached only from its own test, BUA's returns being
# stopped at 0x9ADD0 or at BU_AttackTarget's entry. The sites are the tests' addresses as the
# port's site table names them (Calculator/dos_sites.js, DOS_CLICK_SITES).
CLICK_STOPS = {
    0x6D1D0: ('stopped', 'Combat_Click_Grid_Square', 0x6D3C1),   # clicked byte negative
    0x6D1F9: ('stopped', 'Combat_Click_Grid_Square', 0x6D1F3),   # same controller_idx
    0x6D210: ('stopped', 'Combat_Click_Grid_Square', 0x6D209),   # status != 0
    0x6D2A0: ('stopped', 'Combat_Click_Grid_Square', 0x6D299),   # movement_points <= 0
    0x6D303: ('stopped', 'Combat_Click_Grid_Square', 0x6D2ED),   # wall cell: class not 1..3
    0x6D314: ('stopped', 'Combat_Click_Grid_Square', 0x6D30F),   # BU_Can_Reach_Target != 1
    0x6D380: ('stopped', 'Combat_Click_Grid_Square', 0x6D36A),   # across the wall: class not 1..3
    0x6D3BF: ('stopped', 'Combat_Click_Grid_Square', 0x6D3A9),   # not adjacent: class not 1..3
    0x9ADD0: ('refused', 'Battle_Unit_Attack', 0x9ADD0),         # ranged_block, distance > 1
    0x9B20E: ('wall', 'Battle_Unit_Attack', 0x9B20E),            # F549: no Wall Crusher
    0x9B229: ('wall', 'Battle_Unit_Attack', 0x9B229),            # the city's owner
    0x9B23D: ('wall', 'Battle_Unit_Attack', 0x9B23B),            # segment not intact
    0x9B240: ('wall', 'Battle_Unit_Attack', 0x9B28F),            # every test passed
}
# Battle_Unit_Attack's statements that set the ranged flag [bp-0x14] it passes BU_AttackTarget
# (F442, steps 4-6): the last one run decides the exchange. 0x9AEE1 decides it only where it
# clears a flag of 1, which it is read for before it runs.
EXCHANGE_SITES = (0x9AE23, 0x9AE55, 0x9AE5C, 0x9AE8E, 0x9AEC0, 0x9AECF)
EXCHANGE_BLOCKED = 0x9AEE1
MOVE_TARGET = -1               # the clicked byte the handler moves the attacker to (0x6D3C1)
# The redraw's Image_Effect (F509): the per-unit pass 0x774FB's callees, and the loader's g_C436.
UPDATE_SEES_ILLUSIONS = 0x7BDA0                        # far 0348:003E, called at 0x77512
IMAGE_EFFECT_OVERLAY = 0x7BFC0                         # far 0348:0048, called at 0x775B5
IMAGE_EFFECT_INVISIBLE = 0x7BE3B                       # far 0348:0043, called at 0x775BF
DS_G_BD8C = oracle.LAYOUTS['DGROUP']['fields']['g_BD8C'][0]
DS_G_C436 = oracle.LAYOUTS['DGROUP']['fields']['g_C436'][0]
BU_PROCESS_ATTACK = 0x999C9
RANDOM = 0xFFA8
RANDOM_EXIT = 0x10032          # the epilogue, which the `jmp` at 0x10030 enters with the result in AX
# Builds that reach RANDOM_EXIT by falling through, so that no translation block starts there:
# it is hooked per instruction (`watch_draws`). CoM 1: `nop; pop cx` at 0x10030, 0x10031.
RANDOM_EXIT_FALLS_THROUGH = {'com_6.08'}
SEED = 0x7846                  # DGROUP dword read and written by Random (0xFFC7, 0x10018)
RANDOM_BITS = {'mom_1.31': 9, 'mom_cp_1.60.00': 9,    # `loop` count at 0xFFCF
               'com_6.08': 13}                       # com1:0xFFCF `mov cx,0xD` (F449.5d, *Random*)
NULL_PAGE = 0x10000            # linear 0..0xFFFF: the interrupt table and below the load module
RANDOM_INT = 0x60              # the scripted Random's interrupt; the attack path raises none
STACK_LIMIT = 0xE000           # DGROUP 0xE000..0xFFFF is zero in the file; the stack lives here
OUT_DEFENDER, OUT_ATTACKER = 0xFF00, 0xFF08
DAMAGE_TYPES = ('regular', 'undeath', 'irreversible')   # combat.c DMG_*
BU_DAMAGE_CEILING = 200                                # combat.c BU_DAMAGE_CEILING
BUS_ACTIVE = 0                                         # combat.c BUS_ACTIVE
RANGED_ATTACK_REFUSED = -5                             # combat.c RANGED_ATTACK_REFUSED
RAT_NONE = -1                                          # combat.c RAT_NONE
RAT_RANGED_FLOOR, RAT_THROWN = 0, 100                  # combat.c; Battle_Unit_Has_Ranged_Attack's bounds
# The record the last-shot stores leave (131:0x9B38C, 0x9B39E; 0x9B3EC, 0x9B3FE), with no
# ammunition or mana: the attacker of a "spend_shots" click (the module docstring).
SPENT_SHOTS = {'ranged_type': RAT_NONE, 'ranged': 0, 'ammo': 0, 'mana': 0}
# Check_Wall_Of_Fire_Attack: the return from the call at 0x9EE6C that fills its damage array
# [bp-6], which BU_ApplyDamage(attacker, &[bp-6]) (the call at 0x9EE79) then applies.
WALL_OF_FIRE_APPLY = 0x9EE71
# BU_ProcessAttack's Life Steal heal, Battle_Unit_Heal(attacker, i, 1) (`lcall 0370:002A` at
# 0x9A196): the fall-through of its SpFx test (JE at 0x9A18C), where DI holds the index of the
# unit making the call, and the call's return.
HEAL_BEFORE, HEAL_RETURN = 0x9A18E, 0x9A19B
BU_SLOTS = 4                   # the Haste gate's stale index 3 (131:0x9936C) is a slot
HASTE_STALE_SLOT = 3

# BU_ProcessAttack call sites in BU_AttackTarget (combat.c R6.2a addresses, MoM 1.31).
PHASE_SITES = {
    0x99329: 'ranged', 0x9944B: 'ranged repeat (Haste)',
    0x994CA: 'thrown/breath/gaze', 0x99540: 'thrown/breath repeat (Haste)',
    0x99635: 'defender gaze counter', 0x9972A: 'first strike melee',
    0x99823: 'defender melee counter', 0x99876: 'defender counter repeat (Haste)',
    0x99939: 'attacker melee', 0x9999D: 'attacker melee repeat (Haste)',
}
# The sites a build does not have. CoM 1's defender counter is not repeated for Haste: `jmp
# 0x998C1` at com1:0x99849 passes 1.31's call at 0x99876, whose bytes are the start of
# Calc_Battlefield_Bonuses' relocated tail 0x99874 (F449.5d, F449.5b).
PHASE_SITES_ABSENT = {'com_6.08': {0x99876}}
# Registers a state paused at Random's entry is keyed by. Borland C treats AX-DX, ES and the flags
# as scratch across a far call, and Random returns in AX, so only these are live there. The
# return address is on the stack, which is keyed.
KEY_REGS = (UC_X86_REG_SP, UC_X86_REG_BP, UC_X86_REG_SI, UC_X86_REG_DI, UC_X86_REG_CS,
            UC_X86_REG_IP, UC_X86_REG_DS, UC_X86_REG_SS)
# Frame slots (BP-relative) dead at a Random call site: written before any read on every path.
# CMB_AttackRoll keeps the last die in [bp-2], stored at 0x98F78 right after this call.
DEAD_SLOTS = {0x98F72: (-2,)}
RUN_SECONDS = 30               # a run that has not returned by then is a runaway (the watchdog)


class AttackMachine(oracle.Machine):
    def __init__(self, path, version):
        self.addresses = {}         # linear -> file address, cleared when an overlay loads
        super().__init__(path, version)
        self.mu.hook_del(self.step_hook)
        self.script = None          # None: the game's LFSR; else a list of answers
        self.patched = False        # Random's entry is `int RANDOM_INT; retf`
        self.merge = False          # pause at every Random entry
        self.resuming = False       # the next Random entry is the one a paused state stopped at
        self.reset_log()
        self.random_lin = self.lin(RANDOM)
        self.random_code = bytes(self.mu.mem_read(self.random_lin, 3))
        self.watching = set()       # the Random hooks installed (`watch_draws`)
        self.null_reads = set()
        self.mu.hook_add(UC_HOOK_MEM_READ, self._null_read, None, 0, NULL_PAGE - 1)
        self.catching = False       # stop at BU_AttackTarget's entry (the click run)
        self.caught = None
        self.watch_lock = threading.Lock()
        self.deadline, self.timed_out = None, False
        threading.Thread(target=self._watchdog, daemon=True).start()

    def _watchdog(self):
        """Stop a run past its deadline. A run is bounded by this rather than by an
        instruction count, which makes unicorn count every instruction."""
        while True:
            time.sleep(0.25)
            with self.watch_lock:
                if self.deadline is not None and time.monotonic() > self.deadline:
                    self.deadline, self.timed_out = None, True
                    self.mu.emu_stop()

    def _null_read(self, mu, access, addr, size, value, _):
        self.null_reads.add(addr)

    def watch_draws(self, values=False):
        """Log each Random call at its entry, which a scripted answer and a merged
        enumeration's pause need; with `values`, also each value the game's own Random returns
        (a scripted draw's is logged when it is answered). The game's own dice need neither, and
        a run without them calls no Python on a draw."""
        if 'entry' not in self.watching:
            self.watching.add('entry')
            self.hook_at(self.random_lin, self._random_entry)
        if values and 'exit' not in self.watching:
            self.watching.add('exit')
            hook = (oracle.Machine.hook_at if self.version in RANDOM_EXIT_FALLS_THROUGH
                    else AttackMachine.hook_at)
            hook(self, self.lin(RANDOM_EXIT), self._random_return)

    def load_overlay(self, k):
        self.addresses.clear()
        return super().load_overlay(k)

    def file_address(self, lin):
        fa = self.addresses.get(lin)
        if fa is None:
            fa = self.addresses[lin] = super().file_address(lin)
        return fa

    def hook_at(self, lin, fn):
        """A block hook: every address hooked here starts a translation block (a routine's
        entry, a jump target, or the return address of a call), and unicorn tests a block hook
        once per block where it tests a code hook on every instruction."""
        return self.mu.hook_add(UC_HOOK_BLOCK, lambda mu, addr, size, _: fn(), None, lin, lin)

    def run_from(self, begin, limit=None, what='the run'):
        with self.watch_lock:
            self.deadline, self.timed_out = time.monotonic() + RUN_SECONDS, False
        try:
            ax = super().run_from(begin, limit, what)
        except RuntimeError:
            if self.timed_out:
                raise RuntimeError(f'{what} did not return within {RUN_SECONDS} s') from None
            raise
        finally:
            with self.watch_lock:
                self.deadline = None
        if self.null_reads:
            raise RuntimeError('read through a null far pointer at linear '
                               + ', '.join(f'{a:#x}' for a in sorted(self.null_reads)))
        return ax

    def reset_log(self):
        self.draws, self.phases, self.pending, self.current = [], [], {}, None
        self.wall_of_fire = [0, 0, 0]
        self.healed = [0, 0]        # the hit points the attacker's and the defender's heals restore
        self.heal_from = None       # (unit, side, hit points) at the heal in progress

    def stack_words(self, n):
        """(return linear address, n argument words) at a far routine's entry."""
        ss_sp = self.dgroup * 16 + self.mu.reg_read(UC_X86_REG_SP)
        ip, cs, *args = struct.unpack('<HH%dh' % n, self.mu.mem_read(ss_sp, 4 + 2 * n))
        return cs * 16 + ip, args

    def _intr(self, mu, intno, data):
        cs, ip = mu.reg_read(UC_X86_REG_CS), mu.reg_read(UC_X86_REG_IP)
        if intno == 0x3F and cs in self.stub_by_seg:
            k = self.stub_by_seg[cs]
            thunks = dict(self.ov.thunks(k))
            target = thunks[ip - 2]            # from the file: the stub in memory is patched
            seg = self.load_overlay(k)
            for o, body_off in thunks.items():
                mu.mem_write(cs * 16 + o, bytes([0xEA]) + struct.pack('<HH', body_off, seg))
            mu.ctl_remove_cache(cs * 16, cs * 16 + 0x20 + 5 * len(thunks))
            self.restart_at = (seg, target)
            mu.emu_stop()
        elif intno == RANDOM_INT and cs * 16 + ip == self.random_lin + 2:
            k = len(self.draws) - 1                     # recorded by the entry hook
            faces = self.draws[-1]['faces']
            if callable(self.script):
                value = self.script(faces)
            else:
                value = self.script[k] if k < len(self.script) else 1
            if not 1 <= value <= faces:
                raise RuntimeError(f'scripted draw {k} = {value} outside 1..{faces}')
            self.draws[-1]['value'] = value
            mu.reg_write(UC_X86_REG_AX, value)         # the patched `retf` follows
        else:
            super()._intr(mu, intno, data)

    def set_script(self, script):
        """None runs the game's own Random; a list answers the draws in order (then 1s); a
        function answers each draw with its value for the draw's faces.

        The code is rewritten only when it changes between the two: unicorn 2.1.4 crashes with an
        access violation in emu_start after about 950,000 rounds of rewriting this code, flushing
        its translation and running it again, which an enumeration reaches."""
        self.script = script
        if script is not None:
            self.watch_draws()
        if self.patched == (script is not None):
            return
        self.patched = script is not None
        self.mu.mem_write(self.random_lin, self.random_code if script is None
                          else bytes([0xCD, RANDOM_INT, 0xCB]))   # int RANDOM_INT; retf
        self.mu.ctl_remove_cache(self.random_lin, self.random_lin + 3)

    def _random_entry(self):
        if self.merge and not self.resuming:
            self.paused = True
            self.mu.emu_stop()
            return
        self.resuming = False
        ret, (faces,) = self.stack_words(1)
        self.draws.append({'faces': faces, 'site': self.file_address(ret) - 5,   # `9A off seg`
                           'phase': self.current})

    def _random_return(self):
        self.draws[-1]['value'] = self.mu.reg_read(UC_X86_REG_AX)

    def _process_attack_entry(self):
        ret, a = self.stack_words(7)
        site = self.file_address(ret) - 3                 # `0E E8 rel16`: the near call
        self.pending[ret] = (a[4] & 0xFFFF, len(self.phases))
        self.current = site
        self.phases.append({'site': site, 'name': PHASE_SITES.get(site, 'unknown'),
                            'attacker': a[0], 'figs': a[1], 'defender': a[2],
                            'mode': a[3], 'counter': a[5], 'SpFx': a[6]})

    def _process_attack_return(self):
        lin = self.mu.reg_read(UC_X86_REG_CS) * 16 + self.mu.reg_read(UC_X86_REG_IP)
        ptr, k = self.pending.pop(lin)
        self.current = None
        self.phases[k]['damage'] = list(struct.unpack('<3h', self.mu.mem_read(self.ds(ptr), 6)))

    def _wall_of_fire_apply(self):
        """At 0x9EE71, the damage array [bp-6] as BU_ApplyDamage (0x9EE79) will read it."""
        ptr = (self.mu.reg_read(UC_X86_REG_BP) - 6) & 0xFFFF
        self.wall_of_fire = list(struct.unpack('<3h', self.mu.mem_read(self.ds(ptr), 6)))

    def _heal_before(self):
        idx = self.mu.reg_read(UC_X86_REG_DI)
        side = self.sides.index(idx)
        self.heal_from = (idx, side, self.applied_hits(idx, side))

    def _heal_return(self):
        idx, side, before = self.heal_from
        self.heal_from = None
        self.healed[side] += self.applied_hits(idx, side) - before

    def applied_hits(self, idx, side):
        """The hit points of battle unit `idx` (side 0 the attacker, 1 the defender) as
        `BU_ApplyDamage` (0x8739D..0x87500) would leave its record with its side's damage array
        as it stands, never below 0. An array whose total is not positive, or a record not
        active, is not applied; otherwise Cur_Figures loses (total + front_figure_damage) / hits
        figures, at most all of them, and front_figure_damage becomes the remainder."""
        r = oracle.read_battle_unit(self, self.bu_base + oracle.BU_STRIDE * idx)
        total = sum(self.outputs()[1 - side])
        figures, front, hits = r['Cur_Figures'], r['front_figure_damage'], r['hits']
        if total > 0 and r['status'] == BUS_ACTIVE:
            total += front
            if total > 0:
                figures -= min(figures, total // hits)
                front = total % hits
        return max(0, figures * hits - front)

    def _attack_target_entry(self):
        if not self.catching:
            return
        _, self.caught = self.stack_words(6)
        self.verdict = {'status': 'attack', 'routine': 'Battle_Unit_Attack',
                        'site': f'0x{self.exchange_site:X}',
                        'ranged': self.caught[4]}
        self.paused = True
        self.mu.emu_stop()

    def _click_stop(self, fa):
        """A test of the click failed (CLICK_STOPS): stop with its verdict. The wall arm's
        stops leave its continuation unrun (F549/F572/F579): this instrument verifies native
        dispatch, not wall destruction, resource spending or renderer effects."""
        if not self.catching:
            return
        status, routine, site = CLICK_STOPS[fa]
        self.verdict = {'status': status, 'routine': routine, 'site': f'0x{site:X}',
                        'ranged': None}
        self.wall_dispatch = status == 'wall'
        self.paused = True
        self.mu.emu_stop()

    def _exchange_site(self, fa):
        if fa != EXCHANGE_BLOCKED:
            self.exchange_site = fa
            return
        bp = self.mu.reg_read(UC_X86_REG_BP)
        if self.r16(self.ds((bp - 0x14) & 0xFFFF)) == 1:               # [bp-0x14], F442 step 6
            self.exchange_site = fa

    def watch_click(self):
        """The verdict hooks, each on its one instruction (`oracle.Machine.hook_at`: the
        shared exits and the statements in Battle_Unit_Attack need not start a translation
        block). They are installed before the click handler first runs, and stay."""
        if getattr(self, 'click_watched', False):
            return
        self.click_watched = True
        self.hook_at(self.lin(BU_ATTACK_TARGET), self._attack_target_entry)
        for fa in CLICK_STOPS:
            oracle.Machine.hook_at(self, self.lin(fa), lambda fa=fa: self._click_stop(fa))
        for fa in (*EXCHANGE_SITES, EXCHANGE_BLOCKED):
            oracle.Machine.hook_at(self, self.lin(fa), lambda fa=fa: self._exchange_site(fa))

    def redraw(self, bu_base, n_units):
        """The redraw's Image_Effect on the units as they stand (the module docstring): the pass
        0x774FB's calls that write +0x60, in its order, run by the game's own routines."""
        self.call(UPDATE_SEES_ILLUSIONS)                               # 0x77512
        for i in range(n_units):
            bu = bu_base + oracle.BU_STRIDE * i
            if oracle.read_battle_unit(self, bu)['status'] != BUS_ACTIVE:   # 0x7751C..0x77530
                continue
            self.w16(bu + oracle.BU_FIELDS['Image_Effect'][0], 0)         # 0x775A0
            self.call(IMAGE_EFFECT_OVERLAY, i)                         # 0x775B5
            self.call(IMAGE_EFFECT_INVISIBLE, i)                       # 0x775BF

    def click(self, att, dfn, bu_base, n_units):
        """Run the click handler for unit `att` on unit `dfn`'s square, to the entry of the
        BU_AttackTarget call it makes or the first failed test (CLICK_STOPS); return that
        call's ranged flag, or None when it makes none. `self.verdict` is the click's: its
        status ('attack', 'stopped', 'refused' or 'wall'), the routine and site that decided it
        (for an attack, the exchange's statement, EXCHANGE_SITES), the ranged flag, and the
        clicked byte. A wall target is explicitly reported as dispatch-only evidence; its
        continuation is source-composed. The state is restored afterwards."""
        snap = snapshot(self)
        for r in range(GRID_ROWS):
            row = GRID_BASE + GRID_WIDTH * r
            self.w16(self.ds(GRID_ROW_POINTERS + 2 * r), row)
        for pointer, base in ((MOVE_COST_POINTER, MOVE_COST_BASE),
                              (PATH_COST_POINTER, PATH_COST_BASE),
                              (PATH_PARENT_POINTER, PATH_PARENT_BASE)):
            self.w16(self.ds(pointer), base)
        self.w16(self.ds(oracle.DS_BU_COUNT), n_units)
        self.w16(self.ds(0xC582), att)
        self.call(GRID_FILL)
        bf = far_pointer(self, oracle.DS_BATTLEFIELD)
        self.grid_fill = {
            'combat_grid': list(struct.unpack('<462b', self.mu.mem_read(self.ds(GRID_BASE), 462))),
            'move_cost_map': list(self.mu.mem_read(self.ds(MOVE_COST_BASE), 462)),
            'path_cost': list(self.mu.mem_read(self.ds(PATH_COST_BASE), 462)),
            'g_D144': list(struct.unpack('<462h', self.mu.mem_read(self.ds(PATH_PARENT_BASE), 924))),
        }
        for name in ('unknown_039C', 'unknown_056A', 'grid_0738', 'grid_0906', 'grid_0AD4', 'grid_0CA2'):
            off = oracle.LAYOUTS['battlefield']['fields'][name][0]
            self.grid_fill[name] = list(self.mu.mem_read(bf + off, 462))
        self.w16(self.ds(G_C432), 1)
        d = oracle.read_battle_unit(self, bu_base + oracle.BU_STRIDE * dfn)
        self.watch_click()
        self.catching, self.caught, self.verdict = True, None, None
        self.wall_dispatch, self.exchange_site = False, None
        try:
            self.run_from(self.enter(COMBAT_CLICK_GRID_SQUARE, att, d['cgx'], d['cgy']),
                          what='the click handler')
        finally:
            self.catching = False
        if self.verdict is None:
            raise RuntimeError('the click handler returned through no verdict site')
        self.verdict['clicked_cell'] = self.grid_fill['combat_grid'][GRID_WIDTH * d['cgy']
                                                                     + d['cgx']]
        caught = self.caught
        restore(self, snap)
        return None if caught is None else caught[4]

    def watch_attack(self, bu_base, att, dfn):
        self.bu_base, self.sides = bu_base, (att, dfn)
        self.hook_at(self.lin(HEAL_BEFORE), self._heal_before)
        self.hook_at(self.lin(HEAL_RETURN), self._heal_return)
        self.hook_at(self.lin(BU_PROCESS_ATTACK), self._process_attack_entry)
        for site in PHASE_SITES:
            if site not in PHASE_SITES_ABSENT.get(self.version, ()):
                self.hook_at(self.lin(site + 3), self._process_attack_return)
        self.hook_at(self.lin(WALL_OF_FIRE_APPLY), self._wall_of_fire_apply)

    def outputs(self):
        rd = lambda off: list(struct.unpack('<3h', self.mu.mem_read(self.ds(off), 6)))  # noqa: E731
        return rd(OUT_DEFENDER), rd(OUT_ATTACKER)

    def enter_attack(self, att, dfn, ranged):
        self.reset_log()
        for off in (OUT_DEFENDER, OUT_ATTACKER):
            self.mu.mem_write(self.ds(off), b'\0' * 6)
        return self.enter(BU_ATTACK_TARGET, att, dfn, OUT_DEFENDER, OUT_ATTACKER, ranged, 1)

    def attack(self, att, dfn, ranged):
        self.run_from(self.enter_attack(att, dfn, ranged), what='BU_AttackTarget')
        if self.pending:
            raise RuntimeError('a BU_ProcessAttack call did not return')
        defender, attacker = self.outputs()
        return {'defender': defender, 'attacker': attacker, 'wall_of_fire': self.wall_of_fire,
                'healed': self.healed, 'phases': self.phases, 'draws': self.draws}


def far_pointer(m, ds_off):
    off, seg = struct.unpack('<HH', m.mu.mem_read(m.ds(ds_off), 4))
    return seg * 16 + off


def setup(spec, exe, version):
    m, bu_base, trace = oracle.prepare(spec, exe, version, AttackMachine, bu_slots=BU_SLOTS,
                                       vacant=HASTE_STALE_SLOT)
    slots = m.slots
    count = max(slots) + 1
    oracle.load_spell_table(m)
    m.w8(bu_base + oracle.BU_STRIDE * HASTE_STALE_SLOT + oracle.BU_FIELDS['ranged_type'][0],
         RAT_NONE)
    a = spec.get('attack', {})
    att, dfn = oracle.num(a.get('attacker', 0)), oracle.num(a.get('defender', 1))
    bu_att, bu_def = (bu_base + oracle.BU_STRIDE * i for i in (att, dfn))

    if m.entry_ended != -1:
        # No click or redraw is reached after the first-input end test ends combat. The
        # verdict names the first combat-entry test, in the loader's order, that excluded a
        # unit: the special-type store (0x75E39, 0x75FF5), the water test (0x9E979, its
        # exclusion at 0x9EA99), else the end test itself (oracle.prepare's protocol lines).
        site = ('FUN_7B750', 0x7B750)
        for step in trace:
            if step.startswith('FUN_75D93: '):
                site = ('FUN_75D93', int(step.rsplit(' ', 1)[1], 16))
                break
            if step.startswith('FUN_9E979(') and not step.endswith(': 0 excluded'):
                site = ('FUN_9E979', 0x9EA99)
                break
        m.verdict = {'status': 'ended', 'routine': site[0], 'site': f'0x{site[1]:X}',
                     'ranged': None}
        m.watch_attack(bu_base, att, dfn)
        units = [oracle.read_battle_unit(m, bu_base + oracle.BU_STRIDE * slot) for slot in slots]
        for u in units:
            u.pop('_raw')
        return m, (att, dfn, None), units, trace, bu_base, []

    for i, u in enumerate(spec['units']):
        for name, delta in u.get('adjust', {}).items():
            off, size, _ = oracle.BU_FIELDS[name]
            if size != 1:
                raise SystemExit(f'unit {i}: adjust {name!r} is not a one-byte field')
            lin = bu_base + oracle.BU_STRIDE * slots[i] + off
            m.w8(lin, m.mu.mem_read(lin, 1)[0] + oracle.num(delta))

    click = oracle.num(a.get('click', 0))
    if click:
        bf = far_pointer(m, oracle.DS_BATTLEFIELD)
        saved_walls = {name: bytes(m.mu.mem_read(bf + off, width * count))
                       for name, (off, width, _sign, count) in oracle.BF_WORDS.items()}
        graphics = m.hook_at(m.lin(BATTLEFIELD_GRAPHICS), lambda: m.far_return(0))
        try:
            # Frame args06..1C. Current translated terrain gives arg0E0; arg14/16
            # are the incoming retained words before loader stores (the Ruling).
            m.call(BATTLEFIELD_LAYOUT, 2 if 'battlefield' in spec else 0,
                   0, 0, 0, 0, 0, 0, 0, 0,
                   oracle.num(spec.get('battlefield', {}).get('walled', 0)), 0, 0)
        finally:
            m.mu.hook_del(graphics)
        for name, data in saved_walls.items():
            m.mu.mem_write(bf + oracle.BF_WORDS[name][0], data)
        m.w16(m.ds(0xD152), 0)                 #0xD89F0's reset0xD8FAA
        trace.append('FUN_D8FC8 terrain0; FUN_DB3C8; native click gridfill')
    if click:
        for slot in slots:
            unit = oracle.read_battle_unit(m, bu_base + oracle.BU_STRIDE * slot)
            if unit['movement_points'] > 0:
                m.w8(bu_base + oracle.BU_STRIDE * slot + oracle.BU_FIELDS['movement_points'][0], 1)
        # The loader's g_C436 (0x76086..0x760A3), which 0x7BE3B reads (0x7BF20).
        attacker = m.r16(m.ds(oracle.DS_ATTACKER))
        m.w16(m.ds(DS_G_C436), attacker if attacker == m.r16(m.ds(DS_G_BD8C))
              else m.r16(m.ds(oracle.DS_DEFENDER)))

    def place(cells):
        for i, cell in enumerate(cells):
            bu = bu_base + oracle.BU_STRIDE * slots[i]
            m.w16(bu + 0x44, oracle.num(cell[0]))
            m.w16(bu + 0x46, oracle.num(cell[1]))
        m.w16(bu_att + 0x48, m.r16(bu_def + 0x44))   # 0x9AEE6..0x9AF2A
        m.w16(bu_att + 0x4A, m.r16(bu_def + 0x46))
        if click:
            m.redraw(bu_base, count)
    candidates = a.get('cell_candidates')
    if candidates is None:
        candidates = [a.get('cells', [])]
    elif 'cells' in a or not click or not candidates:
        raise SystemExit('attack: cell_candidates needs click 1, no cells, and a candidate')
    spend = oracle.num(a.get('spend_shots', 0))
    if spend and not click:
        raise SystemExit('attack: spend_shots needs click 1')
    if spend:
        rt = struct.unpack('<b', bytes(m.mu.mem_read(
            bu_att + oracle.BU_FIELDS['ranged_type'][0], 1)))[0]
        if RAT_RANGED_FLOOR < rt < RAT_THROWN:                     # 131:0x9BB1E..0x9BB34
            for name, value in SPENT_SHOTS.items():
                m.w8(bu_att + oracle.BU_FIELDS[name][0], value & 0xFF)
            trace.append("spent shots: the attacker's ranged type is one the game spends, so the "
                         'melee click is made with ranged_type RAT_NONE, ranged 0, ammo 0 and '
                         'mana 0 (CLAUDE.md, *Rulings*, the melee-click bullet)')
    ranged = oracle.num(a.get('ranged', 0))
    m.verdict = None
    cells = candidates[0]
    if not click:
        place(cells)
    else:
        # The pair the port's matchup query takes (match_prepared_units, native/click_admission.c):
        # the first on which the click reaches BU_AttackTarget as the stated kind ("ranged"; any
        # kind where none is stated), else the first on which it reaches it as the other kind,
        # else the first whose clicked byte is not a move target, else the first.
        intended = oracle.num(a['ranged']) if 'ranged' in a else None
        chosen = converted = first = None
        for c in candidates:
            place(c)
            ranged = m.click(att, dfn, bu_base, count)
            if ranged is not None and (intended is None or bool(ranged) == bool(intended)):
                chosen = c
                break
            if ranged is not None and converted is None:
                converted = c
            if first is None and m.verdict['clicked_cell'] != MOVE_TARGET:
                first = c
        cells = next(x for x in (chosen, converted, first, candidates[0]) if x is not None)
        if cells is not c:
            place(cells)
            ranged = m.click(att, dfn, bu_base, count)
    if getattr(m, 'wall_dispatch', False):
        trace.append('wall-dispatch-only: native stop at the wall arm tests (CLICK_STOPS); no wall/resource/renderer effects executed; zero unit damage composed from F549/F572/F579')
    m.watch_attack(bu_base, att, dfn)
    units = [oracle.read_battle_unit(m, bu_base + oracle.BU_STRIDE * slot) for slot in slots]
    for u in units:
        u.pop('_raw')
    return m, (att, dfn, ranged), units, trace, bu_base, cells


def no_attack(m):
    """The damage arrays of a click that makes no BU_AttackTarget call: none to either side."""
    m.reset_log()
    for off in (OUT_DEFENDER, OUT_ATTACKER):
        m.mu.mem_write(m.ds(off), b'\0' * 6)


# -- state snapshots ------------------------------------------------------------------------
def regions(m):
    """The memory an attack can write: DGROUP (globals and the stack) and the far tables."""
    return [(m.ds(0), 0x10000), (oracle.HEAP * 16, m.heap_next - oracle.HEAP * 16)]


def snapshot(m):
    """CPU context, writable memory, and the phase bookkeeping of the run so far."""
    book = ([dict(p) for p in m.phases], dict(m.pending), m.current, list(m.wall_of_fire),
            list(m.healed), m.heal_from)
    return (m.mu.context_save(), [(lin, bytes(m.mu.mem_read(lin, n))) for lin, n in regions(m)],
            book)


def restore(m, snap):
    ctx, mem, (phases, pending, current, wall_of_fire, healed, heal_from) = snap
    m.mu.context_restore(ctx)
    for lin, data in mem:
        m.mu.mem_write(lin, data)
    m.reset_log()
    m.phases, m.pending, m.current = [dict(p) for p in phases], dict(pending), current
    m.wall_of_fire = list(wall_of_fire)
    m.healed, m.heal_from = list(healed), heal_from


def resume_point(m):
    return m.mu.reg_read(UC_X86_REG_CS) * 16 + m.mu.reg_read(UC_X86_REG_IP)


# -- distributions ----------------------------------------------------------------------------
def game_weight(value, faces, version):
    """P(Random(faces) == value) if the build's LFSR output word (RANDOM_BITS) is uniform."""
    n = 1 << RANDOM_BITS[version]
    return len(range(value - 1, n, faces)) / n


def record_keys(m, bu_base, att, dfn):
    """Each side's battle record as the click leaves it: its damage kinds once the caller has
    applied the two arrays, its Extra_Hits, its remaining hit points before that,
    Cur_Figures * hits - front_figure_damage, and after it, floored at zero. The caller applies the
    arrays as filled,
    `BU_ApplyDamage(defender, &[bp-0xC])` then `BU_ApplyDamage(attacker, &[bp-0x12])` (0x9B1E1,
    0x9B1ED, the arrays passed to the call at 0x9AF40); `BU_ApplyDamage` does nothing when the
    array's total is not positive (0x873B7) or the record is not active (0x873CE), and otherwise
    adds each kind, saturated at BU_DAMAGE_CEILING (0x873F8), then divides the array's total plus
    front_figure_damage by hits into the figures lost, at most Cur_Figures, and the new
    front_figure_damage (0x87464..0x87500). The attack's own writes to a record are already in it:
    a Life Steal heal (Battle_Unit_Heal, 0x9A196) and Wall of Fire's damage."""
    defender, attacker = m.outputs()
    keys = {}
    for side, idx, damage in (('attacker', att, attacker), ('defender', dfn, defender)):
        r = oracle.read_battle_unit(m, bu_base + oracle.BU_STRIDE * idx)
        applies = sum(damage) > 0 and r['status'] == BUS_ACTIVE
        for k, t in enumerate(DAMAGE_TYPES):
            kind = r[f'damage[{k}]'] & 0xFF
            keys[f'{side} record {t} after the damage'] = (
                min(kind + damage[k], BU_DAMAGE_CEILING) if applies else kind)
        keys[f'{side} record Extra_Hits'] = r['Extra_Hits']
        keys[f'{side} record remaining hits'] = (r['Cur_Figures'] * r['hits']
                                                 - r['front_figure_damage'])
        figures, hits, front = r['Cur_Figures'], r['hits'], r['front_figure_damage']
        total = sum(damage) + front
        if applies and total > 0:
            if hits == 0:
                raise ValueError(f'{side}: BU_ApplyDamage divides by zero hits (0x8747E)')
            figures -= min(figures, total // hits)
            front = total % hits
        keys[f'{side} record remaining hits after the damage'] = max(0, figures * hits - front)
    return keys


def refused(defender, called):
    """BU_AttackTarget's ranged refusal: no attack call, and RANGED_ATTACK_REFUSED in each of the
    defender's kinds (0x99480)."""
    return not called and defender == [RANGED_ATTACK_REFUSED] * len(DAMAGE_TYPES)


def phase_key(site, n):
    """The key of the call at `site` that follows `n` earlier calls there."""
    return f"phase {site:#x}{'#%d' % n if n else ''} {PHASE_SITES.get(site, 'unknown')}"


def outcome_keys(defender, attacker, history, wall_of_fire, healed, called=None):
    """The damage each side takes on the click, by kind: a refused attack none, and the
    attacker's Wall of Fire damage added to its own; the hit points each side's heals restore;
    and each BU_ProcessAttack call's damage in `history`. `called` says whether any call was
    made, when `history` is not all of them."""
    no_attack = refused(defender, bool(history) if called is None else called)
    if no_attack:
        defender = [0] * len(DAMAGE_TYPES)
    attacker = [a + w for a, w in zip(attacker, wall_of_fire)]
    keys = {'defender total': sum(defender), 'attacker total': sum(attacker),
            'refused': int(no_attack), 'attacker wall of fire': sum(wall_of_fire),
            'attacker healed': healed[0], 'defender healed': healed[1]}
    for side, arr in (('defender', defender), ('attacker', attacker)):
        for t, v in zip(DAMAGE_TYPES, arr):
            keys[f'{side} {t}'] = v
    seen = defaultdict(int)
    for site, damage in history:
        n = seen[site]
        seen[site] += 1
        keys[phase_key(site, n)] = sum(damage)
    keys['joint (to defender, to attacker)'] = (sum(defender), sum(attacker))
    return keys


def add(pmfs, keys, w):
    for k, v in keys.items():
        pmfs[k][v] += w


def publish(pmfs, se_n=None):
    """Weights as probabilities; with `se_n`, the weights are counts out of se_n runs, each
    divided once here so a probability is never an accumulated sum of 1/se_n (which can exceed 1
    by a rounding error), and each carries its standard error."""
    out = {}
    for k, pmf in pmfs.items():
        joint = isinstance(next(iter(pmf)), tuple)
        rows = {}
        for v in sorted(pmf):
            p = pmf[v] / se_n if se_n else pmf[v]
            rows[','.join(map(str, v)) if joint else str(v)] = (
                [p, math.sqrt(p * (1 - p) / se_n)] if se_n else p)
        out[k] = {'pmf': rows} if joint else {
            'mean': sum(v * n for v, n in pmf.items()) / se_n if se_n
            else sum(v * p for v, p in pmf.items()), 'pmf': rows}
    return out


# -- modes ------------------------------------------------------------------------------------
def census(m, bu_base):
    """Label every non-stack byte the attack reads or writes by table and field."""
    tables = [('battle unit', bu_base, oracle.BU_STRIDE * max(max(m.slots) + 1, BU_SLOTS),
               oracle.BU_STRIDE),
              ('_UNITS', far_pointer(m, oracle.DS_UNITS), oracle.UNIT_STRIDE * len(m.slots),
               oracle.UNIT_STRIDE),
              ('combat_enchantments', far_pointer(m, oracle.DS_COMBAT_ENCH), 0x40, 0),
              ('battlefield', far_pointer(m, oracle.DS_BATTLEFIELD), 0x1600, 0)]
    bu_names = {off + j: name + (f'+{j}' if j else '')
                for name, (off, size, _) in oracle.BU_FIELDS.items() for j in range(size)}
    seen = {'read': defaultdict(set), 'write': defaultdict(set)}

    def label(lin):
        for name, base, size, stride in tables:
            if base <= lin < base + size:
                if not stride:
                    return name, f'{lin - base:#x}'
                i, off = divmod(lin - base, stride)
                field = bu_names.get(off, f'{off:#x}') if name == 'battle unit' else f'{off:#x}'
                return f'{name}[{i}]', field
        if m.ds(0) <= lin < m.ds(STACK_LIMIT):
            return 'DGROUP', f'{lin - m.ds(0):#x}'
        return 'other', f'{lin:#x}'

    def hook(mu, access, addr, size, value, kind):
        for j in range(size):
            where, what = label(addr + j)
            seen[kind][where].add(what)
    lo, hi = m.ds(0), m.ds(STACK_LIMIT) - 1
    hooks = [m.mu.hook_add(UC_HOOK_MEM_READ, hook, 'read', lo, hi),
             m.mu.hook_add(UC_HOOK_MEM_WRITE, hook, 'write', lo, hi),
             m.mu.hook_add(UC_HOOK_MEM_READ, hook, 'read', oracle.HEAP * 16, m.heap_next),
             m.mu.hook_add(UC_HOOK_MEM_WRITE, hook, 'write', oracle.HEAP * 16, m.heap_next),
             # Everything else outside the stack: an unallocated table read through a null
             # far pointer lands here.
             m.mu.hook_add(UC_HOOK_MEM_READ, hook, 'read', 0, lo - 1),
             m.mu.hook_add(UC_HOOK_MEM_READ, hook, 'read', m.ds(0x10000), oracle.HEAP * 16 - 1)]
    return seen, hooks


def run_log(spec, exe, version, seed):
    m, (att, dfn, ranged), units, trace, bu_base, cells = setup(spec, exe, version)
    if ranged is None:
        return {'protocol': trace, 'units': units, 'cells': cells,
                'grid_fill': getattr(m, 'grid_fill', None), 'click': m.verdict}
    m.w32(m.ds(SEED), seed)
    m.watch_draws(values=True)
    seen, hooks = census(m, bu_base)
    r = m.attack(att, dfn, ranged)
    for h in hooks:
        m.mu.hook_del(h)
    for d in r['draws']:
        d['site'] = f"{d['site']:#x}"
        d['phase'] = None if d['phase'] is None else f"{d['phase']:#x}"
    for p in r['phases']:
        p['site'] = f"{p['site']:#x}"
    sort = lambda s: sorted(s, key=lambda x: (len(x), x))  # noqa: E731
    return {'protocol': trace, 'units': units, 'cells': cells, 'click': m.verdict,
            'grid_fill': getattr(m, 'grid_fill', None), 'defender': r['defender'],
            'attacker': r['attacker'], 'wall_of_fire': r['wall_of_fire'], 'healed': r['healed'],
            'refused': refused(r['defender'], bool(r['phases'])),
            'phases': r['phases'], 'draws': r['draws'],
            'census': {kind: {k: sort(v) for k, v in sorted(t.items())}
                       for kind, t in seen.items()}}


def leaf_keys(m, bu_base, att, dfn, called=None):
    """The keys of a finished attack: its outcome, each BU_ProcessAttack call in `m.phases`,
    and each side's battle record."""
    if m.pending:
        raise RuntimeError('a BU_ProcessAttack call did not return')
    keys = outcome_keys(*m.outputs(), [(p['site'], p['damage']) for p in m.phases],
                        m.wall_of_fire, m.healed, called)
    keys.update(record_keys(m, bu_base, att, dfn))
    return keys


class Enumerator:
    """One process's machine in a merged enumeration. Every process builds its own from the
    spec, so all hold the same writable memory at BU_AttackTarget's entry (`base`), and a state
    paused at a Random entry travels between them as its CPU context, the bytes in which its
    memory differs from `base`, and its phase bookkeeping.

    A BU_ProcessAttack call's result is booked when the call returns, weighted by the path that
    reached it (`book_phases`), and a state keeps only the call in progress and the number of
    calls made at each site, so paths that differ only in how earlier calls split their damage
    merge. What is published is unchanged: each call's own distribution, never a joint."""

    def __init__(self, spec, exe, version):
        m, (self.att, self.dfn, self.ranged), *self.info = setup(spec, exe, version)
        self.m, self.bu_base = m, self.info[2]
        if self.ranged is None:
            return
        for site in DEAD_SLOTS:
            m.established(site)
        self.begin = m.enter_attack(self.att, self.dfn, self.ranged)
        m.merge = True
        m.set_script([])
        self.base = self.memory()
        self.base_digest = hashlib.blake2b(self.base.tobytes()).digest()
        self.counts = {}                     # site -> BU_ProcessAttack calls booked on this path

    def book_phases(self, pmfs, wu, wg):
        """Book each returned BU_ProcessAttack call of the path so far with its weights, and
        keep only the call in progress."""
        m = self.m
        keep, index = [], {}
        for k, p in enumerate(m.phases):
            if 'damage' in p:
                n = self.counts.get(p['site'], 0)
                self.counts[p['site']] = n + 1
                key, v = phase_key(p['site'], n), sum(p['damage'])
                pmfs['uniform'][key][v] += wu
                pmfs['game'][key][v] += wg
            else:
                index[k] = len(keep)
                keep.append(p)
        m.phases = keep
        m.pending = {ret: (ptr, index[k]) for ret, (ptr, k) in m.pending.items()}

    def finished_keys(self):
        return leaf_keys(self.m, self.bu_base, self.att, self.dfn, called=bool(self.counts))

    def memory(self):
        return np.frombuffer(b''.join(bytes(self.m.mu.mem_read(lin, n))
                                      for lin, n in regions(self.m)), np.uint8)

    def paused_state(self):
        """(key, state) of the state paused at a Random entry. Equal keys continue identically,
        and identically in what is reported: the live registers, the memory with the dead stack
        below SP and the call site's DEAD_SLOTS zeroed, every BU_ProcessAttack call so far with
        its result, and the Wall of Fire array."""
        m = self.m
        mem = self.memory()
        regs = [m.mu.reg_read(r) for r in KEY_REGS]
        sp, bp = regs[0], regs[1]
        at = np.flatnonzero(mem != self.base).astype(np.uint32)
        # The dead bytes are fixed by SP, BP and the return address, which the key holds, so it
        # takes the differing bytes outside them. DGROUP is the first region: offsets are DS's.
        live = (at < STACK_LIMIT) | (at >= sp)
        ret, _ = m.stack_words(0)
        for slot in DEAD_SLOTS.get(m.file_address(ret) - 5, ()):
            live &= (at < bp + slot) | (at >= bp + slot + 2)
        k_at = at[live]
        h = hashlib.blake2b(repr(([(p['site'], p.get('damage')) for p in m.phases],
                                  m.wall_of_fire, m.healed, m.heal_from,
                                  sorted(self.counts.items()))).encode(),
                            digest_size=16)
        h.update(struct.pack('<8H', *regs))
        h.update(k_at.tobytes())
        h.update(mem[k_at].tobytes())
        book = (m.phases, m.pending, m.current, m.wall_of_fire, m.healed, m.heal_from,
                self.counts)
        packed = zlib.compress(pickle.dumps((m.mu.context_save(), book, resume_point(m))), 1)
        return h.digest(), (packed, at.tobytes(), mem[at].tobytes())

    def resume(self, state, value):
        """Run the paused `state` on with its Random call answered `value`."""
        m = self.m
        packed, at, vals = state
        ctx, book, point = pickle.loads(zlib.decompress(packed))
        phases, pending, current, wall_of_fire, healed, heal_from, self.counts = book
        m.mu.context_restore(ctx)
        mem = self.base.copy()
        mem[np.frombuffer(at, np.uint32)] = np.frombuffer(vals, np.uint8)
        off = 0
        for lin, n in regions(m):
            m.mu.mem_write(lin, mem[off:off + n].tobytes())
            off += n
        m.reset_log()
        m.phases, m.pending, m.current, m.wall_of_fire = phases, pending, current, wall_of_fire
        m.healed, m.heal_from = list(healed), heal_from
        m.resuming = True
        m.set_script([value])
        m.run_from(point, what='BU_AttackTarget')

    def expand(self, items):
        """Run every face of each [state, uniform weight, game weight] in `items`. Returns the
        distinct paused states reached, in the order first reached, as (key, [state, weights]),
        the finished attacks' weights by key, and the number of runs."""
        m = self.m
        reached, runs = {}, 0
        pmfs = {w: defaultdict(lambda: defaultdict(float)) for w in ('uniform', 'game')}
        for state, wu0, wg0 in items:
            value, faces = 1, None
            while faces is None or value <= faces:
                self.resume(state, value)
                runs += 1
                faces = m.draws[0]['faces']
                wu, wg = wu0 / faces, wg0 * game_weight(value, faces, m.version)
                self.book_phases(pmfs, wu, wg)
                if m.paused:
                    key, nxt = self.paused_state()
                    if key in reached:
                        reached[key][1] += wu
                        reached[key][2] += wg
                    else:
                        reached[key] = [nxt, wu, wg]
                else:
                    keys = self.finished_keys()
                    add(pmfs['uniform'], keys, wu)
                    add(pmfs['game'], keys, wg)
                value += 1
        return (list(reached.items()), {w: {k: dict(v) for k, v in p.items()} for w, p in pmfs.items()},
                runs)


_worker = None


def _start_worker(spec, exe, version, base_digest):
    global _worker
    _worker = Enumerator(spec, exe, version)
    if _worker.base_digest != base_digest:
        raise RuntimeError('a worker built a different machine from the spec')


def _expand(items):
    return _worker.expand(items)


# -- workers ------------------------------------------------------------------------------------

def _serve(conn, init, initargs):
    """A worker: `init(*initargs)`, then for each (fn, item) received, send (True, fn(item)), or
    (False, the exception); it exits on None or when its parent is gone."""
    try:
        try:
            if init is not None:
                init(*initargs)
        except Exception as e:
            conn.send((False, e))
            return
        while True:
            task = conn.recv()
            if task is None:
                return
            fn, item = task
            try:
                conn.send((True, fn(item)))
            except Exception as e:
                conn.send((False, e))
    except (EOFError, OSError):
        return


class Workers:
    """`jobs` worker processes, each on its own pipe, all driven by the calling thread. No pipe has
    two writers, a worker's death is seen by its process sentinel, and `close` kills them all; a
    worker whose parent is gone exits at its next send or receive.
    (`multiprocessing.Pool.terminate` on Windows writes one unlocked pipe from two threads, which
    raised "concurrent send_bytes() calls are not supported" or blocked for good.)"""

    def __init__(self, jobs, init=None, initargs=()):
        self.procs, self.conns = [], []
        try:
            for _ in range(jobs):
                mine, theirs = multiprocessing.Pipe()
                p = multiprocessing.Process(target=_serve, args=(theirs, init, initargs),
                                            daemon=True)
                p.start()
                theirs.close()
                self.procs.append(p)
                self.conns.append(mine)
        except BaseException:
            self.close()
            raise

    def map(self, fn, items, deadline=None, late=None):
        """Yield fn(item) for each of `items`, in order. Past `deadline` (time.monotonic()), raise
        SystemExit(late)."""
        idle = list(range(len(self.procs)))
        busy, done, sent, nxt = {}, {}, 0, 0
        while nxt < len(items):
            while idle and sent < len(items):
                w = idle.pop()
                self.conns[w].send((fn, items[sent]))
                busy[w] = sent
                sent += 1
            timeout = None if deadline is None else max(0.0, deadline - time.monotonic())
            ready = set(multiprocessing.connection.wait(
                [self.conns[w] for w in busy] + [self.procs[w].sentinel for w in busy], timeout))
            for w in list(busy):
                if self.conns[w] in ready:
                    ok, r = self.conns[w].recv()
                    if not ok:
                        raise r
                    done[busy.pop(w)] = r
                    idle.append(w)
                elif self.procs[w].sentinel in ready:
                    raise RuntimeError(f'worker {w} died, exit code {self.procs[w].exitcode}')
            while nxt in done:
                yield done.pop(nxt)
                nxt += 1
            if deadline is not None and time.monotonic() > deadline:
                raise SystemExit(late)

    def close(self):
        for p in self.procs:
            p.kill()
        for p in self.procs:
            p.join()
        for c in self.conns:
            c.close()


def run_enumerate(spec, exe, version, max_runs, merge, jobs, seconds=None):
    """`max_runs` 0 bounds nothing; `seconds` bounds the wall time, checked as runs return."""
    pmfs = {w: defaultdict(lambda: defaultdict(float)) for w in ('uniform', 'game')}
    runs, draws_deep, most_states = 0, 0, 1
    started = time.monotonic()
    if merge:
        e = Enumerator(spec, exe, version)
        m, att, dfn, ranged = e.m, e.att, e.dfn, e.ranged
        units, trace, bu_base, cells = e.info
    else:
        m, (att, dfn, ranged), units, trace, bu_base, cells = setup(spec, exe, version)

    def count_runs(n):
        nonlocal runs
        runs += n
        if max_runs and runs > max_runs:
            raise SystemExit(f'enumeration exceeds --max-runs {max_runs}')
        if seconds is not None and time.monotonic() - started > seconds:
            raise SystemExit(f'enumeration exceeds --seconds {seconds}')

    def leaf(wu, wg):
        keys = leaf_keys(m, bu_base, att, dfn)
        add(pmfs['uniform'], keys, wu)
        add(pmfs['game'], keys, wg)

    if ranged is None:
        no_attack(m)
        count_runs(1)
        leaf(1.0, 1.0)
    elif merge:
        # A layer holds the distinct states paused at the entry of one more Random call. Its
        # states are run in contiguous chunks by the processes, and each chunk's states, merged
        # within the chunk, are merged into the next layer in the layer's order as it returns.
        # Each layer's size goes to stderr.
        m.run_from(e.begin, what='BU_AttackTarget')
        count_runs(1)
        e.book_phases(pmfs, 1.0, 1.0)
        layer = {}
        if m.paused:
            key, state = e.paused_state()
            layer[key] = [state, 1.0, 1.0]
        else:
            add(pmfs['uniform'], e.finished_keys(), 1.0)
            add(pmfs['game'], e.finished_keys(), 1.0)
        pool = None
        try:
            while layer:
                draws_deep += 1
                most_states = max(most_states, len(layer))
                print(f'draw {draws_deep}: {len(layer)} states, {runs} runs so far',
                      file=sys.stderr, flush=True)
                items = list(layer.values())
                layer = None
                n = min(len(items), jobs * 16)
                cuts = [len(items) * i // n for i in range(n + 1)]
                chunks = [items[a:b] for a, b in zip(cuts, cuts[1:])]
                if jobs > 1 and len(items) > 1:
                    if pool is None:
                        pool = Workers(jobs, _start_worker, (spec, exe, version, e.base_digest))
                    results = pool.map(_expand, chunks,
                                       None if seconds is None else started + seconds,
                                       f'enumeration exceeds --seconds {seconds}')
                else:
                    results = map(e.expand, chunks)
                following = {}
                for reached, part, n in results:
                    count_runs(n)
                    for key, (state, wu, wg) in reached:
                        if key in following:
                            following[key][1] += wu
                            following[key][2] += wg
                        else:
                            following[key] = [state, wu, wg]
                    for w, p in part.items():
                        for k, pmf in p.items():
                            for v, x in pmf.items():
                                pmfs[w][k][v] += x
                items = None
                layer = following
        finally:
            if pool is not None:
                pool.close()
    else:
        begin = m.enter_attack(att, dfn, ranged)
        start = snapshot(m)
        prefix = []
        while True:
            restore(m, start)
            m.set_script(prefix)
            m.run_from(begin, what='BU_AttackTarget')
            count_runs(1)
            values = [d['value'] for d in m.draws]
            faces = [d['faces'] for d in m.draws]
            draws_deep = max(draws_deep, len(values))
            leaf(math.prod(1 / f for f in faces),
                 math.prod(game_weight(v, f, m.version) for v, f in zip(values, faces)))
            # Odometer: advance the last draw not at its top face; drop the ones after it.
            k = len(values) - 1
            while k >= 0 and values[k] == faces[k]:
                k -= 1
            if k < 0:
                break
            prefix = values[:k] + [values[k] + 1]
    total = sum(pmfs['uniform']['defender total'].values())
    if abs(total - 1) > 1e-9:
        raise RuntimeError(f'enumerated uniform mass {total}, not 1')
    return {'protocol': trace, 'units': units, 'cells': cells, 'click_ranged': ranged,
            'click': m.verdict, 'runs': runs,
            'merge': merge,
            'most_draws_on_a_path': draws_deep, 'most_distinct_states_at_one_draw': most_states,
            'uniform': publish(pmfs['uniform']), 'game': publish(pmfs['game'])}


def sample_seed(seed, part):
    """The seed of one part of a sample run: `seed` itself for the first."""
    return (seed + part * 0x9E3779B9) & 0xFFFFFFFF


def _sample_part(args):
    """Run `samples` attacks from the spec's state; the counts by key, and the game's LFSR
    seed as the part leaves it (None for uniform dice)."""
    spec, exe, version, samples, seed, dice = args
    m, (att, dfn, ranged), units, trace, bu_base, cells = setup(spec, exe, version)
    if dice == 'uniform':
        rng = random.Random(seed)
        m.set_script(lambda faces: rng.randint(1, faces))
    start = snapshot(m)
    pmfs = defaultdict(lambda: defaultdict(int))      # counts; `publish` divides
    for _ in range(samples):
        restore(m, start)
        if dice == 'game':
            m.w32(m.ds(SEED), seed)
        if ranged is None:
            no_attack(m)
            r = {'defender': [0, 0, 0], 'attacker': [0, 0, 0], 'wall_of_fire': [0, 0, 0],
                 'healed': [0, 0], 'phases': []}
        else:
            r = m.attack(att, dfn, ranged)
        if dice == 'game':
            seed = struct.unpack('<I', m.mu.mem_read(m.ds(SEED), 4))[0]
        hist = [(p['site'], p['damage']) for p in r['phases']]
        keys = outcome_keys(r['defender'], r['attacker'], hist, r['wall_of_fire'], r['healed'])
        keys.update(record_keys(m, bu_base, att, dfn))
        add(pmfs, keys, 1)
    return ({k: dict(v) for k, v in pmfs.items()}, seed if dice == 'game' else None,
            (units, trace, cells, ranged, m.verdict))


def run_sample(spec, exe, version, samples, seed, dice, jobs):
    """--samples attacks in `jobs` parts, one process each. Part i runs from
    `sample_seed(seed, i)` (the game's LFSR, carried over within the part; or Python's
    generator for uniform dice), so one part is the whole run from --seed."""
    n = max(1, min(jobs, samples))
    parts = [(spec, exe, version, samples // n + (i < samples % n), sample_seed(seed, i), dice)
             for i in range(n)]
    if n > 1:
        pool = Workers(n)
        try:
            results = list(pool.map(_sample_part, parts))
        finally:
            pool.close()
    else:
        results = [_sample_part(parts[0])]
    pmfs = defaultdict(lambda: defaultdict(int))
    for part, _, _ in results:
        for k, pmf in part.items():
            for v, c in pmf.items():
                pmfs[k][v] += c
    units, trace, cells, ranged, verdict = results[0][2]
    return {'protocol': trace, 'units': units, 'cells': cells, 'click_ranged': ranged,
            'click': verdict, 'samples': samples,
            'dice': dice, 'parts': n,
            'final_seeds': [r[1] for r in results] if dice == 'game' else None,
            'note': 'each pmf entry is [p, standard error sqrt(p(1-p)/N)]',
            'sampled': publish(pmfs, samples)}


def fingerprint(version):
    """What a result depends on beside the spec and the arguments (the module docstring)."""
    here = os.path.dirname(os.path.abspath(__file__))
    sha = lambda b: hashlib.sha256(b).hexdigest()  # noqa: E731
    sources = {}
    for mod in list(sys.modules.values()):
        f = getattr(mod, '__file__', None)
        if f and os.path.dirname(os.path.abspath(f)) == here:
            sources[os.path.basename(f)] = sha(open(f, 'rb').read())
    md5 = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()  # noqa: E731
    return {'version': version, 'sources': dict(sorted(sources.items())),
            'record layouts': sha(json.dumps(oracle.LAYOUTS, sort_keys=True).encode()),
            'WIZARDS.EXE md5': md5(oracle.binary(version, 'exe')[0]),
            'MAGIC.EXE md5': (md5(oracle.binary(version, 'magic')[0])
                              if oracle.VERSIONS[version]['magic'] else None),
            'SPELLDAT.LBX md5': md5(oracle.binary(version, 'spells')[0]),
            'unicorn': sys.modules['unicorn'].__version__}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec', nargs='?')
    ap.add_argument('--version', required=True, choices=sorted(oracle.VERSIONS))
    ap.add_argument('--fingerprint', action='store_true')
    ap.add_argument('--mode', choices=('log', 'enumerate', 'sample'), default='log')
    ap.add_argument('--samples', type=int, default=2000)
    ap.add_argument('--seed', type=lambda s: int(s, 0), default=0x12345678)
    ap.add_argument('--dice', choices=('game', 'uniform'), default='game')
    ap.add_argument('--max-runs', type=int, default=200000, help='0: no bound')
    ap.add_argument('--seconds', type=float, help='bound an enumeration by wall time')
    ap.add_argument('--no-merge', action='store_true')
    ap.add_argument('--jobs', type=int, default=os.cpu_count(),
                    help='processes for a merged enumeration or a sample run (default: one per CPU)')
    ap.add_argument('--exe', help="default: the version's path in the binaries table")
    a = ap.parse_args()
    if a.fingerprint:
        print(json.dumps(fingerprint(a.version), indent=1))
        return
    if a.spec is None:
        ap.error('a spec is required')
    exe = a.exe or oracle.binary(a.version)[0]
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    if a.mode == 'log':
        res = run_log(spec, exe, a.version, a.seed)
    elif a.mode == 'enumerate':
        res = run_enumerate(spec, exe, a.version, a.max_runs, not a.no_merge, a.jobs, a.seconds)
    else:
        res = run_sample(spec, exe, a.version, a.samples, a.seed, a.dice, a.jobs)
    print(json.dumps(res, indent=1))


if __name__ == '__main__':
    main()
