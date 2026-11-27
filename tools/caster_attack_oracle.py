# INSTRUMENT: attack damage of a modern version (CoM2 1.05.11, Warlord 1.5.12.9; draw log, exact enumeration, seeded sampling) computed by Caster.exe's own PerformMeleeAttack / PerformRangedAttack under CPU emulation. Read by whoever ports a modern attack and checks its PMF against the game.
"""Run Caster.exe's own attack routine over a stated engine state, with every die under control.

The counterpart of `attack_oracle.py` for `Caster.exe`. The version, the machine and the engine
state (units, wizards, map, combat entry, the half-turns before the click, overland and combat
requests, the records at the click) are `caster_oracle.py`'s (`Oracle.run`), with its conventions
and its answers to the draws. A spec with a request of one of `caster_preparation_oracle.py`'s
stated kinds (a summoned card's "summon") is run by that module's `PreparationOracle`, with its
spec additions ("summoned_click_record" among them), and halts where the summon is refused; its
own hooks (`Cansee`, `SeaworthyStack`, `GetReviveTargets`) are conventions of its casts and are
dropped once the state is made. The unit a summon made is the unit index after the spec's units.
Then, each step the
game's own routine unless marked CONVENTION:
  0. `@Combat@CheckCombatEnd` ($5BB800), which `@Ui@CombatUI` calls first ($6D38C4, through
     `@Castercore@CheckCombatEnd`) and on True returns ($6D38CB) without reaching the click
     (`CombatattackOrderByHuman`, $6D3B16): a side with no unit `incombat` and not `dead` ends
     the combat. CONVENTION: its `@Combat@Combatend` call is not run. Where it ends the combat,
     the matchup is one combat entry cannot construct (CLAUDE.md, Rulings).
  1. The click's admission, the human click's tests after `CheckCombatEnd` in `@Ui@CombatUI`'s
     order (`Caster binary/F521.evidence.md`, `F459.8.evidence.md`), each read-only (the run
     halts on a write outside the stack):
       - `@Castercore@HumanCombatTurn` ($643164; `CombatUI` $6D391A): the click is in player 0's
         half-turn;
       - the selection: `@Combat@Iscombatunitof(0, au)` ($5B0DC8) and
         `@Castercore@UnitCombatMovesLeft(au)` ($64833C) above 0, the test both of the round's
         selections make (`@Combat@autoselectnextcombatunit` $5BB013..$5BB090; arm A
         $6D3A09..$6D3A29: `CombatUnitOntile` skips a unit `dead` or not `incombat`, and
         `UnitOwner(u) = 0`; F459.8, *What keeps a dead attacker from making the click*);
       - the target: `@Combat@CombatUnitOnTile(cox, coy)` ($5B411C; arm B $6D3ACF) of the
         defender's square returns the defender;
       - the choice: `@Ui@HumanAttackType(au, du)` ($6D20AC), 2 ranged, 1 melee, 0 neither.
         CONVENTION Shift (`GetKeyState(VK_SHIFT)`, $6D20BA) is held iff the spec's attack is
         melee (CLAUDE.md, Rulings: the Ranged attack control states that the player clicks
         without Shift when ticked and holds Shift when unticked). Each failing test of
         `@Combat@Meleeattackvalid` ($5BB300) and `@Combat@Rangedattackvalid` ($5BB5AC) clears
         the result at its own `mov byte [ebp-9],0` (VALIDITY_CLEARS, checked at start-up to be
         each routine's only such stores); each store reached is recorded by its test's site.
     The click is admitted where the choice is the spec's kind; else it is refused at the first
     test that failed: in that order, and within the choice, the first failing site of the
     routine the spec's kind names (CLAUDE.md, Rulings: a ranged click the engine would make as
     melee is refused, naming the ranged test). "admission" reports each test. Where the matchup
     ends at step 0 or the click is refused, "refused" names why, steps 2 to 5 do not run, and
     the results are those of no attack, every change 0.
     "admission" also reports, as "pre_click", each card unit's `combatmovesleft`, `dead` and
     `incombat` as the game's own combat entry and half-turns left them, before the
     "click_record" (`caster_oracle.py` step 12) overwrote them.
  2. CONVENTION the routine: `@Combat@PerformMeleeAttack(au, du)` ($5B35A4) or
     `@Combat@PerformRangedAttack(au, du)` ($5B3338), as the admission chose it, is called
     directly, without the animation that calls it (`Caster binary/F521.evidence.md`: nothing
     writes a unit record between the click and the attack routine).
  3. `@Castercore@SetCombatAttackerandDefender(au, du)` ($64C474) writes `CAAttackerunit^`
     (`[$708534]`) and `CADefenderunit^` (`[$709588]`), as `CombatattackOrderByHuman` does before
     either attack ($6D27D0, $6D27ED). `PerformRangedAttack` passes `CAAttackerunit^` to
     `CrushWall` ($5B334B) and `Dealdamage` books its accumulators by them ($5B4422, $5B445B).
     CONVENTION: the human order's call; the AI's orders write the same two globals
     (`@Aicombat@AiCombatUnitOrders` $549B96, $549BA0).
  4. The routine runs to its return. CONVENTION: where `PerformMeleeAttack` reaches its call of
     `CombatGetMoveMatrix` ($5B3EC1; only for a living attacker of owner 0,
     `Combat.PerformAttacks.pas`), the run ends before that call: it computes movement, which is
     out of scope ("ended before CombatGetMoveMatrix" says so).
  5. The run ends at the routine's closing `RecalculateUnits(True, -1, -1, -1)` call ($5B3E4F
     melee, $5B3599 ranged) unless something reported can depend on it, which is when either:
       - the spec reports "all", the attack is melee and the attacker's `BaseUnits.dead` is 0:
         the `CombatGetMoveMatrix` gate after the call reads the recalculated `Units.owner`;
       - `UnitRecalculateEnabled` (`[$709AF8]^`) is set, the version's `MASTER.CAS` defines
         `EncTacticalRetreat`, and a unit the recalculation visits (not `dead`, `incombat`) has
         that flag in its `BaseUnits.CombatEnchantmentFlags`: `UnitCalc.CAS` then deals it 1000
         damage (Warlord `UnitCalc.CAS!NOTACTICRETREAT!-7 "GETCOMBATENCHANTMENTFLAG(U,EncTacticalRetreat,0)=0"`,
         `UnitCalc.CAS!NOTACTICRETREAT!+3 "IF GETCOMBATENCHANTMENTFLAG(U,EncTacticalRetreat,0) THEN"`).
         The recalculations of `caster_oracle.py`'s combat entry already deal it, so a card unit stated with the flag is dead at step 0,
         and the rule fires only for one that survives 1000 damage.
     Otherwise the call writes nothing reported. Every memory operand of the compiled routine
     ($599920..$5A7A70) and its compiled callees with a `BaseUnits` displacement writes only
     `PandoraBoxBudget`, `OverlandEnchantmentFlags`, `EnchantmentFlags`, `race`, `Fantastic`,
     `attackflags`, `experience`, `level` and `combatmovesleft`, and `Totaldamage` and
     `Overdamage` only when `Iscombat` is false (`Units.RecalculateUnits.pas`:774, :2669..:2684);
     none calls `Random` or names `RandSeed` or a `Dealdamage` accumulator. CoM2's unit scripts are
     disabled (`MODDING.INI` `UnitRecalculateEnabled=0`). Warlord's `UnitCalcPre.CAS` and
     `UnitCalc.CAS`, tactical-combat code included (`EnterCombat.CAS` raises `TACTICALCOMBAT`,
     `caster_oracle.py` step 9), write no damage, `dead` or `bonushp` field and no accumulator
     except through that `DEALCOMBATDAMAGE`. The tactical-combat code's other `BaseUnits` writes
     (`UnitCalc.CAS!ENDOFTACTICALCOMBAT!-732..+0 "IF (TACTICALCOMBAT=0) THEN" "!ENDOFTACTICALCOMBAT!"`,
     those after `UnitCalc.CAS~"IF (TACTICALCOMBAT=0) THEN { HALT; }"`,
     `UnitCalcPre.CAS!NOTREGULARACTIVETURN!-10 "IF (TACTICALCOMBAT>0) THEN"` and
     `UnitCalcPre.CAS!NOTTACTICALCOMBAT!-88..+0 "IF (TACTICALCOMBAT=0) THEN" "!NOTTACTICALCOMBAT!"`)
     are `ChargesLeft`
     (`UnitCalc.CAS!NOREDBOTTON!-5..+32 "SETSTAT(U,SChargesLeft,1,0)" "SETSTAT(U,SChargesLeft,1,0)"`),
     the first-turn `EncLiftedShip` clear
     (`UnitCalc.CAS!DROPSHIP!-3 "SETENCHANTMENTFLAG(U,EncLiftedShip,1,0)"`) and Frenzy's
     `EncNoHeal` (`UnitCalc.CAS!NOTFRENZY!-3 "SETCOMBATENCHANTMENTFLAG(U,EncNoHeal,1,1)"`), none
     reported. Their only `RND` draws are in the first-turn combat-map blocks
     (`UnitCalc.CAS!NOTSNEAKATTACK!+2..+280 ": more rocks in the hill :" "NEXT X;"`), each behind a `MASTER.CAS` switch only `EnterCombat.CAS`
     raises and the block itself lowers; `caster_oracle.py`'s combat entry, whose `Normalcombat`
     recalculates after the script, reaches them first, and answers their draws
     (`caster_oracle.FIRST_TURN_DRAWS`).

Results. Nothing is capped. Per side ("attacker" is card unit `attack.attacker`):
  - "<side> total", "<side> irrecoverable", "<side> undead", "<side> normal": the change the
    attack made to the side's `BaseUnits` `Totaldamage`, `Irrecoverabledamage` and `Undeaddamage`,
    the fields `@Combat@Dealdamage` ($5B41C0) adds to; normal is the total's change less the other
    two. A heal (`Combatheal`) inside the attack is in the same change.
  - "<side> record <field>": those three fields, `bonushp` and `dead` as the attack leaves them.
  - "CAattdamage", "CAdefdamage": `Dealdamage`'s per-click accumulators (`[$708BEC]^`,
    `[$7081D0]^`), which `PerformMeleeAttack` clears ($5B35B1) and `PerformRangedAttack` does not.
  - "phase <site>[#n] <attack type> <attacker|defender>": each `@Combat@ApplyAttack` ($5B1970) call,
    keyed by its call site (the n-th call there after the first), its result's total;
    "... by category" its (irrecoverable, undead, normal) result (`inferred_AttackResultT`). This is
    the damage the call computed, before `Dealdamage`; the dealt damage is the side's totals.
  - "joint (to defender, to attacker)".
A spec's "attack" "report" is "damage", the default, which reports every key above except "ended
before CombatGetMoveMatrix", or "all", which reports them all.

Draws. Every `@System@Random(n)` ($40495C) is the game's
`RandSeed := RandSeed * $08088405 + 1; Result := (n * RandSeed) shr 32` (`F347.evidence.md`,
*Warp Creature's outcome domain*), `RandSeed` at $6F0008. Its value v, 0 <= v < n, comes from the
`RandSeed` values s with `v * 2^32 <= n * s < (v + 1) * 2^32`; the update is a bijection of the
2^32 seeds, so over a uniform seed v has weight
    (ceil((v + 1) * 2^32 / n) - ceil(v * 2^32 / n)) / 2^32,
which is the 'game' weighting (`face_weight`). `Random(0)` is 0 with weight 1; a negative n
(read as `Cardinal(n)` by the game) halts an enumeration. An answered draw returns v in EAX and
EDX, as the game's `mul`/`mov eax,edx` leaves them, and does not advance `RandSeed`.

Modes:
  log        the game's own generator, `RandSeed` stated by --seed, one run: each draw's range,
             value, caller and the `ApplyAttack` call it happened in; each `ApplyAttack` call's
             arguments and result; each `Dealdamage` call's arguments by their TD32 names
             (`u, normal, undead, irrec, overland`); whether the closing
             `RecalculateUnits` ran (step 5); and the results.
  enumerate  every face of every draw, weighted by `face_weight`. The run pauses at each Random
             entry, and at the routine's closing `RecalculateUnits` call where step 5 runs it,
             and paused states that are equal are merged: the CPU registers (at a draw,
             less EDX and the flags, which Random writes before reading), every byte that differs
             from the attack's start except the dead stack below ESP, and the phase bookkeeping.
             This takes the compiled code not to read the stack below ESP, as `attack_oracle.py`
             takes the DOS code. A merged state runs on with one of its members' dead stack.
             Equal states run on identically, so the cost is the number of distinct
             states at each pause times the faces, not the product of all faces. --seconds
             bounds the wall time; the states paused at one pause are run by --jobs processes.
             CONVENTION, face classes: at the three draws THRESHOLD_SITES names, the faces run are
             two, v = 0 for the faces below the compared threshold T and v = T for the others,
             each weighted by its class's `face_weight` sum (a class that is empty is not run).
             Each site is `mov eax,64h; call Random`, then `cmp eax,[ebp+d]; jge` (bytes
             `3B 45 d 7D`, checked at start-up) and nothing else reads EAX before
             the loop's next `mov eax,64h` or the routine's `mov eax,[ebp-0Ch]`:
             `@Units@AttackRoll` $595E5D (hits counted, d = -8), `@Units@DefenseRoll` $595ECA
             (blocks counted, d = -8) and `@Combat@ApplyAttack` $5B2FFA (d = -$44). EDX, which an
             answered draw writes, is written before it is read on every path out: Random's
             own `imul edx` ($40495F) in the loop; `mov edx,[ebp-24h]` at $5B3012 after
             ApplyAttack's loop; and after AttackRoll's and DefenseRoll's returns at their
             callers $5B2ED0, $5B301D (`mov edx,[709188h]` at $5B3045), $5B30C3,
             $5C16C1 ($5C16E1), $5C16F6 and $5C17F5 ($5C1720, $5C181F), and $5CADF3
             (`mov edx,eax`). Faces of one class therefore run on identically.
             CONVENTION, the same for `@Units@ResistanceRoll`'s draw `Random(10)` ($595D1A) where
             its caller is one of RESISTANCE_TEST_CALLERS: the faces below the threshold
             `i = [ebp-14h]` (the unit's resistance plus the modifier, stored at $595D12) give a
             margin of 0 and the others `v + 1 - i > 0` ($595D1F..$595D48); faces v = 0 and v = i
             are run, i clamped to 0..10. The routine reads the drawn value only there, and the
             Fate Mastery re-draw ($595D73) runs only where the margin is 0, with `mov edx,23h`
             first ($595D57), its caller's `fate` byte `[ebp+8]` set ($595D52) and its player
             holding Fate Mastery; every such caller pushes `fate` 0 (`push 0` before the call).
             Each caller's next instructions are `test eax,eax; jle` (bytes `85 C0 7E`, checked at
             start-up with the routine's bytes $595D1A..$595D55), and on every path from that
             test neither EAX nor EDX is read before it is written (walked over the instructions
             and the callees they reach, error calls $406EE0 and $406EE8 ending a path):
             `@Combat@ApplyAttack`'s calls returning to $5B1D78, $5B2629, $5B273D, $5B2AC4,
             $5B2B8B, $5B2C52, $5B2DBB and $5B2E58 (Cause Fear, each attacking figure's roll
             against a defender with `fear`, modifier -3; Death Gaze, Stoning Gaze, Exorcise,
             Stoning Touch, Death Touch, Destruction and Poison; `Combat.ApplyAttack.pas`).
             Life Steal's call (returning to $5B2D1A) stores the margin as damage, and every
             other caller keeps every face.
  sample     --samples runs from the attack's start, in --jobs parts, each with the game's own
             generator: part i seeds `RandSeed` with `attack_oracle.sample_seed(--seed, i)` and
             carries it over between its runs. Each probability carries its standard error.
             Random is not hooked: a run's draws are the generator steps from its seed to the
             `RandSeed` it leaves (`draws_between`).

  auto       enumerate bounded by --seconds; where that does not finish, sample.

Restoring the start. The pages a run writes are tracked by a write hook over every page outside
a set that is restored after every run; a page found written joins that set and leaves the hook's
ranges. That set starts as the stack page holding the attack's starting ESP.

Cache. enumerate, sample and auto results are cached, one file per key, outside the repository:
--cache DIR, else $CASTER_ATTACK_ORACLE_CACHE, else ~/.cache/caster-attack-oracle; --no-cache
neither reads nor writes it. The key is the sha256 of the spec, the mode and the arguments the
mode reads, and `fingerprint(version)`: the version, the sha256 of each Python source under tools/
this process has imported, the executable's md5, the sha256 of each file of the version's virtual
install, and unicorn's version. An enumeration that exceeds --seconds is cached as that outcome, so
auto goes straight to its sample; no other error is cached. An entry is written to a temporary file
renamed into place, and records its wall time.

Usage:
    python tools/caster_attack_oracle.py --version com2_1.05.11|com2_warlord_1.5.12.9 spec.json|-
        [--mode log|enumerate|sample|auto] [--samples N] [--seed S] [--seconds S] [--jobs N]
        [--hang-seconds S]
        [--cache DIR | --no-cache]
    python tools/caster_attack_oracle.py --version ... --fingerprint

Spec: `caster_oracle.py`'s, with "combat", plus
    "attack": {"kind": "melee" | "ranged", "attacker": 0, "defender": 1, "report": "damage" | "all"}
(unit indices into "units", a summoned unit's the one after them). A spec's own draws are the requests' (`caster_oracle.py`).

Requires numpy, beside `caster_oracle.py`'s unicorn, pefile and capstone.
"""
import argparse
import hashlib
import json
import faulthandler
import math
import os
import pickle
import re
import struct
import sys
import threading
import time
import zlib
from collections import defaultdict

import numpy as np
from unicorn import UcError, UC_HOOK_MEM_WRITE
from unicorn.x86_const import (UC_X86_REG_EAX, UC_X86_REG_EBX, UC_X86_REG_ECX, UC_X86_REG_EDX,
                               UC_X86_REG_ESI, UC_X86_REG_EDI, UC_X86_REG_EBP, UC_X86_REG_ESP,
                               UC_X86_REG_EIP, UC_X86_REG_EFLAGS)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import caster_machine as cm  # noqa: E402
import caster_oracle as co  # noqa: E402
from attack_oracle import Workers, add, publish, sample_seed  # noqa: E402

ROUTINES = {'melee': '@Combat@PerformMeleeAttack', 'ranged': '@Combat@PerformRangedAttack'}
REPORTS = ('all', 'damage')
CLOSING_RECALCULATE = {'melee': 0x5B3E4F, 'ranged': 0x5B3599}   # `call RecalculateUnits`
P_RECALCULATE_ENABLED = 0x709AF8   # ^UnitRecalculateEnabled, read at $59A002 and $5A65B2
MOVE_MATRIX_CALL = 0x5B3EC1                                     # `call CombatGetMoveMatrix`
SET_ATTACKER_AND_DEFENDER = '@Castercore@SetCombatAttackerandDefender'
CHECK_COMBAT_END = '@Combat@CheckCombatEnd'
CHECK_COMBAT_END_COUNTED = 0x5BB935  # the unit loop's exit: `au` [EBP-$0C], `deu` [EBP-8] counted
COMBAT_END = '@Combat@Combatend'
# The click's admission (step 1).
HUMAN_COMBAT_TURN = '@Castercore@HumanCombatTurn'
IS_COMBAT_UNIT_OF = '@Combat@Iscombatunitof'
MOVES_LEFT = '@Castercore@UnitCombatMovesLeft'
UNIT_ON_TILE = '@Combat@CombatUnitOnTile'
HUMAN_ATTACK_TYPE = '@Ui@HumanAttackType'
ATTACK_TYPE_NAMES = {0: 'neither', 1: 'melee', 2: 'ranged'}
# The validity routines' tests: each failing test's `mov byte [ebp-9],0` -> the test's site, its
# conditional jump or call, as native/caster/click.c names them.
VALIDITY_CLEARS = {
    '@Combat@Meleeattackvalid': {0x5BB369: 0x5BB360, 0x5BB37B: 0x5BB373, 0x5BB3B9: 0x5BB3B0,
                                 0x5BB54B: 0x5BB541, 0x5BB59E: 0x5BB594},
    '@Combat@Rangedattackvalid': {0x5BB615: 0x5BB60C, 0x5BB647: 0x5BB63D, 0x5BB679: 0x5BB66F,
                                  0x5BB6D9: 0x5BB6CF, 0x5BB72C: 0x5BB722}}
VALIDITY_EXTENT = {'@Combat@Meleeattackvalid': 0x2AC, '@Combat@Rangedattackvalid': 0x18C}
CLEAR_RESULT = bytes.fromhex('c645f700')        # mov byte ptr [ebp-9], 0
# The sites the admission names where it refuses before the choice.
SITE_COMBAT_END, SITE_HUMAN_TURN, SITE_SELECTION_UNIT, SITE_MOVES_LEFT, SITE_TARGET = \
    0x6D38C4, 0x6D391A, 0x5BB013, 0x6D3A22, 0x6D3ACF
PRE_CLICK = ('combatmovesleft', 'dead', 'incombat')
RANDOM = '@System@Random'
RANDOM_RESULT = 0x404974       # `pop ebx`: the result is in EAX
RANDSEED = 0x6F0008            # @System@RandSeed, read and written at $0040495F, $0040496A
APPLY_ATTACK = '@Combat@ApplyAttack'
APPLY_ATTACK_RETURN = 0x5B329A  # `ret 10h`, its one return
DEALDAMAGE = '@Combat@Dealdamage'
P_CA_ATTDAMAGE, P_CA_DEFDAMAGE = 0x708BEC, 0x7081D0
ATTACK_TYPES = {1: 'ranged', 2: 'melee', 3: 'fire breath', 4: 'lightning breath', 5: 'thrown',
                6: 'doom gaze', 7: 'death gaze', 8: 'stoning gaze'}   # AT* constants
DAMAGE = ('Totaldamage', 'Irrecoverabledamage', 'Undeaddamage')
RECORD = DAMAGE + ('bonushp', 'dead')
KEY_REGS = (UC_X86_REG_EAX, UC_X86_REG_EBX, UC_X86_REG_ECX, UC_X86_REG_ESI, UC_X86_REG_EDI,
            UC_X86_REG_EBP, UC_X86_REG_ESP, UC_X86_REG_EIP, UC_X86_REG_EDX, UC_X86_REG_EFLAGS)
# At Random's entry EDX and the flags are dead: `xor ebx,ebx` ($40495D) and `imul edx,...`
# ($40495F) write them before anything reads them, and an answered draw writes EDX.
LIVE_AT_DRAW = len(KEY_REGS) - 2
ENTRY_REGS = (UC_X86_REG_ESP, UC_X86_REG_EAX)
STACK_LOW = cm.STACK_TOP - cm.STACK_SIZE
RUN_SECONDS = 120              # one run (to the next pause or the end) longer than this halts
PAGE = cm.PAGE
# The stack page holding the attack's starting ESP takes most of a run's writes. It is restored
# and compared on every run instead of being tracked write by write.
TOP_STACK_PAGE = (cm.STACK_TOP - 1) & ~(PAGE - 1)
# Face classes (module docstring): the return address of a `call Random` whose result is only
# compared, `cmp eax,[ebp+d]; jge`, -> d.
THRESHOLD_SITES = {0x595E5D: -8, 0x595ECA: -8, 0x5B2FFA: -0x44}
# `ResistanceRoll`'s draw (module docstring): the return address of its `call Random`, the
# routine's bytes from that call to its `fate` test, the [ebp+d] of its threshold, and the return
# addresses of the callers that only test the margin `> 0`.
RESISTANCE_DRAW_RETURN = 0x595D1F
RESISTANCE_BYTES = bytes.fromhex(
    'e83dece6ff83c0017105e8bf11e7ff8945e88b45e83b45ec7f0733c08945f0eb108b45e82b45ec7105e8a011e7'
    'ff8945f0837d0c000f9dc022450874')
RESISTANCE_THRESHOLD = -0x14
RESISTANCE_TEST_CALLERS = {0x5B1D78, 0x5B2629, 0x5B273D, 0x5B2AC4, 0x5B2B8B, 0x5B2C52, 0x5B2DBB,
                           0x5B2E58}
LCG_MUL = 0x08088405
MAX_DRAWS = 1 << 20            # draws_between halts past this many steps
STRADDLE = 16                  # bytes before a page's end a write may start and cross it


def s32(v):
    return struct.unpack('<i', struct.pack('<I', v & 0xFFFFFFFF))[0]


def face_weight(v, n):
    """P(Random(n) = v) over a uniform RandSeed (the module docstring)."""
    if n == 0:
        return 1.0
    cdiv = lambda a: -(-a // n)  # noqa: E731
    return (cdiv((v + 1) << 32) - cdiv(v << 32)) / (1 << 32)


def faces(n):
    """The faces of Random(n) an enumeration branches on; None for a negative n."""
    return None if n < 0 else max(n, 1)


def all_faces(n):
    """Every face of Random(n), as (v, weight)."""
    return tuple((v, face_weight(v, n)) for v in range(faces(n)))


def threshold_classes(n, t):
    """The faces of Random(n) at a THRESHOLD_SITES draw compared with `t`, as (v, weight): v = 0
    for the faces below t and v = t for the others, a class that is empty left out."""
    t = min(max(t, 0), n)
    classes = ((0, range(t)), (t, range(t, n)))
    return tuple((v, sum(face_weight(f, n) for f in fs)) for v, fs in classes if len(fs))


def oracle_class(spec):
    """The protocol that makes `spec`'s state (the module docstring): `caster_preparation_oracle`'s
    for a spec stating one of its kinds of request, else `caster_oracle`'s."""
    if any(r.get('kind') for r in spec.get('requests', [])) or 'summoned_click_record' in spec:
        import caster_preparation_oracle
        return caster_preparation_oracle.PreparationOracle
    return co.Oracle


def draws_between(seed, final):
    """The generator steps from `seed` to `final`: the draws of a run that started at `seed`."""
    k = 0
    while seed != final:
        seed = (seed * LCG_MUL + 1) & 0xFFFFFFFF
        k += 1
        if k > MAX_DRAWS:
            raise cm.Halt(f'RandSeed {final:#x} is not within {MAX_DRAWS} draws of the run\'s seed')
    return k


class Attack:
    """The machine at the attack's start, with its hooks and its phase bookkeeping."""

    def __init__(self, spec, version, start=None, sampling=False):
        """`sampling`: the game's own generator only, and Random not hooked (sample mode)."""
        a = spec.get('attack')
        if not a or a.get('kind') not in ROUTINES:
            raise SystemExit('"attack": {"kind": "melee" | "ranged", "attacker": i, "defender": j}')
        if not spec.get('combat'):
            raise SystemExit('an attack needs "combat"')
        if a.get('report', 'damage') not in REPORTS:
            raise SystemExit(f'"report" is one of {REPORTS}')
        self.version, self.kind, self.report = version, a['kind'], a.get('report', 'damage')
        m, snap = co.start_for(spec, version, start)
        m.restore(snap)
        self.m = m
        o = self.oracle = oracle_class(spec)(m, version)
        # Each unit's fields the click record overwrites, as the game left them (step 1).
        self.pre_click = {}
        click_records = o.click_records

        def pre_click(units, slots):
            summoned = getattr(o, 'summoned', None)
            for k, slot in enumerate(list(slots) + ([summoned] if summoned else [])):
                self.pre_click[k] = {f: co.read_field(m, o.base(slot), f) for f in PRE_CLICK}
            click_records(units, slots)
        o.click_records = pre_click
        try:
            slots = o.run(spec)
        finally:
            # The spec's conventions ("received") hold through the attack's own recalculations;
            # the Attack owns the machine for the rest of its life. A preparation oracle's own
            # hooks are conventions of its casts, and the click runs without them.
            o.unhook(spec=False)
            for h in list(getattr(o, 'hooks', ())):
                o.drop_hook(h)
        refused = [c for c in o.casts if c.get('kind') == 'summon' and c.get('refused')]
        if refused:
            raise SystemExit(f'the summon was refused: {refused[0]["refused"]}')
        for c in o.casts:
            c.pop('_draws', None)
        n = len(slots)
        ai, di = co.num(a['attacker']), co.num(a['defender'])
        if not (0 <= ai < n and 0 <= di < n and ai != di):
            raise SystemExit(f'attack: attacker {ai} and defender {di} are not two of the {n} units')
        self.au, self.du = slots[ai], slots[di]
        self.before = {s: self.record(u) for s, u in self.sides()}
        self.refused = self.combat_ended()
        if self.refused is not None:
            self.admission = {'verdict': 'ended', 'site': f'${SITE_COMBAT_END:08X}',
                              'pre_click': self.pre_click_of(ai, di)}
        else:
            self.refused = self.admit(ai, di)
        if self.refused is None:
            o.call(SET_ATTACKER_AND_DEFENDER, eax=self.au, edx=self.du)
            o.trace.append(f'CONVENTION {ROUTINES[self.kind]}({self.au}, {self.du}) is called '
                           'directly')
        master = m.win.files.get(cm.resolve(cm.GAME_DIR + '\\MASTER.CAS'), b'')
        found = re.search(rb'\bEncTacticalRetreat\s*=\s*(\d+)\s*;', master, re.I)
        self.retreat_flag = int(found.group(1)) if found else None
        self.script = None          # None: the game's own Random; else a list of answers
        self.log = False            # record the game's own draws (log mode)
        self.sites = {}             # return address -> its TD32 name
        self.pause = False          # pause at each Random entry and at a closing recalculation
        self.resuming = False       # the next pause point is the one the state stopped at
        # (faces, site, answers) of a paused draw, `answers` the (v, weight) it runs;
        # (1, 'recalculate', ((0, 1.0),)) at a closing recalculation
        self.paused = None
        self.reset_log()
        sym = m.sym
        self.random_at = sym.addr(RANDOM)
        if not sampling:
            m.hook_code(self.random_at, self._random_entry)
            m.hook_code(RANDOM_RESULT, self._random_result)
            for ret, d in THRESHOLD_SITES.items():
                code = m.read(ret - 5, 9)
                target = (ret + struct.unpack('<i', code[1:5])[0]) & 0xFFFFFFFF
                if code[0] != 0xE8 or target != self.random_at \
                        or code[5:9] != bytes((0x3B, 0x45, d & 0xFF, 0x7D)):
                    raise cm.Halt(f'{ret:#x} is not `call Random; cmp eax,[ebp{d:+#x}]; jge`')
            if m.read(RESISTANCE_DRAW_RETURN - 5, len(RESISTANCE_BYTES)) != RESISTANCE_BYTES:
                raise cm.Halt('@Units@ResistanceRoll is not the routine RESISTANCE_BYTES states')
            rr = sym.addr('@Units@ResistanceRoll')
            for ret in RESISTANCE_TEST_CALLERS:
                code = m.read(ret - 5, 8)
                target = (ret + struct.unpack('<i', code[1:5])[0]) & 0xFFFFFFFF
                if code[0] != 0xE8 or target != rr or code[5:8] != bytes((0x85, 0xC0, 0x7E)):
                    raise cm.Halt(f'{ret:#x} is not `call ResistanceRoll; test eax,eax; jle`')
        m.hook_code(sym.addr(APPLY_ATTACK), self._apply_entry)
        m.hook_code(APPLY_ATTACK_RETURN, self._apply_return)
        m.hook_code(sym.addr(DEALDAMAGE), self._deal_entry)
        m.hook_code(CLOSING_RECALCULATE[self.kind], self._closing)
        m.hook_code(MOVE_MATRIX_CALL, self._move_matrix)
        # The call, as `Machine.call` makes one, stopped at its first instruction.
        esp = cm.STACK_TOP - 0x100 - 4
        assert esp & ~(PAGE - 1) == TOP_STACK_PAGE
        m.w32(esp, cm.SENTINEL)
        uc = m.uc
        for r, v in ((UC_X86_REG_ESP, esp), (UC_X86_REG_EBP, 0), (UC_X86_REG_EAX, self.au),
                     (UC_X86_REG_EDX, self.du), (UC_X86_REG_ECX, 0)):
            uc.reg_write(r, v)
        self.begin = sym.addr(ROUTINES[self.kind])
        uc.reg_write(UC_X86_REG_EIP, self.begin)
        self.base = m.snapshot()
        self.base_pages = {p: np.frombuffer(b, np.uint8) for p, b in self.base[0].items()}
        self.base_digest = hashlib.blake2b(b''.join(
            p.to_bytes(4, 'little') + b for p, b in sorted(self.base[0].items()))).digest()
        # The pages restored after every run (the module docstring), and the pages written since
        # memory last equalled `base` with those; None when not tracked.
        self.restored = {TOP_STACK_PAGE}
        self.dirty = set(self.restored)
        self.write_hooks = None
        self.track(True)
        machine_write = m.write

        def write(addr, b):         # import handlers write through Machine.write
            if self.dirty is not None:
                self.dirty.update(range(addr & ~(PAGE - 1), addr + len(b), PAGE))
            machine_write(addr, b)
        m.write = write
        self.deadline, self.timed_out = None, False
        self.lock = threading.Lock()
        threading.Thread(target=self._watchdog, daemon=True).start()

    def sides(self):
        return (('attacker', self.au), ('defender', self.du))

    def combat_ended(self):
        """`@Combat@CheckCombatEnd` ($5BB800), which `@Ui@CombatUI` calls first
        ($6D38C4, through `@Castercore@CheckCombatEnd` $64C6F0) and on True returns ($6D38CB)
        without reaching the click (`CombatattackOrderByHuman`, $6D3B16). It counts the units
        `incombat` and not `dead`, a `confusioneffect` 2 unit on both sides, and a side counting
        none ends the combat. CONVENTION: its `@Combat@Combatend` call is not run; the hook
        returns from it at once. The reason, or None."""
        m, o = self.m, self.oracle
        counted, ended = [], []

        def count(uc, addr, size, user):
            ebp = uc.reg_read(UC_X86_REG_EBP)
            counted.append((m.i32(ebp - 0xC), m.i32(ebp - 8)))

        def end(uc, addr, size, user):
            esp = uc.reg_read(UC_X86_REG_ESP)
            ended.append(s32(uc.reg_read(UC_X86_REG_EAX)))
            uc.reg_write(UC_X86_REG_ESP, esp + 4)
            uc.reg_write(UC_X86_REG_EIP, m.u32(esp))
        hooks = [m.hook_code(CHECK_COMBAT_END_COUNTED, count),
                 m.hook_code(m.sym.addr(COMBAT_END), end)]
        try:
            result = o.call(CHECK_COMBAT_END) & 0xFF
        finally:
            for h in hooks:
                m.uc.hook_del(h)
        if not result:
            return None
        (au, deu), = counted
        return (f'{CHECK_COMBAT_END} ($5BB800, called by @Ui@CombatUI at $6D38C4 before the '
                f'click) ends the combat: it counts {au} living units on the attacking '
                f'player\'s side and {deu} on the other, and calls {COMBAT_END}({ended[0]}); '
                'combat entry cannot construct the matchup (CLAUDE.md, Rulings)')

    def pre_click_of(self, ai, di):
        return {'attacker': self.pre_click.get(ai), 'defender': self.pre_click.get(di)}

    def admit(self, ai, di):
        """The click's admission (step 1) into `admission`; the reason it refuses, or None."""
        m, o = self.m, self.oracle
        sym = m.sym
        for routine, clears in VALIDITY_CLEARS.items():
            begin = sym.addr(routine)
            code = m.read(begin, VALIDITY_EXTENT[routine])
            found = {begin + k for k in range(len(code)) if code.startswith(CLEAR_RESULT, k)}
            if found != set(clears):
                raise cm.Halt(f'{routine}: its result clears are at '
                              f'{sorted(hex(a) for a in found)}, not VALIDITY_CLEARS')
        writes = []

        def written(uc, access, addr, size, value, user):
            if not cm.STACK_TOP - cm.STACK_SIZE <= addr < cm.STACK_TOP:
                writes.append(addr)
        failed = []

        def cleared(site):
            return lambda uc, addr, size, user: failed.append(site)
        hooks = [m.uc.hook_add(UC_HOOK_MEM_WRITE, written)]
        hooks += [m.hook_code(store, cleared(site))
                  for clears in VALIDITY_CLEARS.values() for store, site in clears.items()]
        shift = self.kind == 'melee'
        m.win.shift = shift
        au, du = self.au, self.du
        out = {'shift': shift, 'pre_click': self.pre_click_of(ai, di)}
        try:
            out['human_turn'] = bool(o.call(HUMAN_COMBAT_TURN) & 0xFF)
            out['selection'] = {
                'Iscombatunitof(0, attacker)': bool(o.call(IS_COMBAT_UNIT_OF, eax=0, edx=au) & 0xFF),
                'UnitCombatMovesLeft(attacker)': s32(o.call(MOVES_LEFT, eax=au))}
            x, y = (co.read_field(m, o.base(du), f) for f in ('cox', 'coy'))
            out['target'] = s32(o.call(UNIT_ON_TILE, eax=x, edx=y))
            kind = s32(o.call(HUMAN_ATTACK_TYPE, eax=au, edx=du))
        finally:
            m.win.shift = None
            for h in hooks:
                m.uc.hook_del(h)
        if writes:
            raise cm.Halt('the admission wrote outside the stack: '
                          f'{sorted(set(map(hex, writes)))[:8]}')
        routines = {r: [site for site in failed if site in clears.values()]
                    for r, clears in VALIDITY_CLEARS.items()}
        out['kind'] = ATTACK_TYPE_NAMES[kind]
        out['failed_sites'] = {r.split('@')[-1]: [f'${a:08X}' for a in v]
                               for r, v in routines.items()}
        sel = out['selection']
        moves = sel['UnitCombatMovesLeft(attacker)']
        site = why = None
        if not out['human_turn']:
            site, why = SITE_HUMAN_TURN, f"{HUMAN_COMBAT_TURN} is False: not player 0's half-turn"
        elif not sel['Iscombatunitof(0, attacker)']:
            site, why = SITE_SELECTION_UNIT, (f'{IS_COMBAT_UNIT_OF}(0, {au}) is False: the attacker '
                                              'is not a living player 0 unit in the combat')
        elif moves <= 0:
            site, why = SITE_MOVES_LEFT, (f'{MOVES_LEFT}({au}) is {moves}: the attacker cannot be '
                                          'selected to make the click')
        elif out['target'] != du:
            site, why = SITE_TARGET, (f'{UNIT_ON_TILE}({x}, {y}) is {out["target"]}, not the '
                                      f'defender {du}')
        elif out['kind'] != self.kind:
            named = routines['@Combat@Rangedattackvalid' if self.kind == 'ranged'
                             else '@Combat@Meleeattackvalid']
            if not named:
                raise cm.Halt(f'{HUMAN_ATTACK_TYPE} chose {out["kind"]} for a {self.kind} click, '
                              'and no test of its routine failed')
            site, why = named[0], (f'{HUMAN_ATTACK_TYPE} chose {out["kind"]} for a {self.kind} '
                                   f'click (Shift {"held" if shift else "up"}); the first failing '
                                   f'test is at ${named[0]:08X}')
        out['verdict'] = 'admitted' if site is None else 'refused'
        if site is not None:
            out['site'] = f'${site:08X}'
        self.admission = out
        if site is None:
            return None
        return f'the click is refused: {why} (CLAUDE.md, Rulings: a refused click deals no damage)'

    def record(self, slot):
        return {f: co.read_field(self.m, self.oracle.base(slot), f) for f in RECORD}

    # dirty pages ----------------------------------------------------------------------------
    def _written(self, uc, access, addr, size, value, user):
        self.dirty.add(addr & ~(PAGE - 1))
        self.dirty.add((addr + size - 1) & ~(PAGE - 1))

    def track(self, on):
        """Record the pages each write outside the restored pages touches, or stop (the closing
        recalculation's writes are many, and it is followed by a full restore). A hook range
        takes in the last STRADDLE bytes of each restored page, so that a write starting there
        and running into the next page is seen."""
        uc = self.m.uc
        if on and self.write_hooks is None:
            self.write_hooks, begin = [], 0
            for p in sorted(self.restored):
                if p + PAGE - STRADDLE > begin:
                    if p > begin:
                        self.write_hooks.append(
                            uc.hook_add(UC_HOOK_MEM_WRITE, self._written, begin=begin, end=p - 1))
                    begin = p + PAGE - STRADDLE
            self.write_hooks.append(
                uc.hook_add(UC_HOOK_MEM_WRITE, self._written, begin=begin, end=0xFFFFFFFF))
        elif not on and self.write_hooks is not None:
            for h in self.write_hooks:
                uc.hook_del(h)
            self.write_hooks = None
            self.dirty = None

    def base_page(self, p):
        b = self.base_pages.get(p)
        if b is None:
            b = self.base_pages[p] = np.frombuffer(self.m._initial(p), np.uint8)
        return b

    def to_base(self):
        """Memory and context as at the attack's start. The pages the run wrote join the
        restored pages."""
        if self.dirty is None:
            self.m.restore(self.base)
        else:
            for p in self.dirty:
                self.m.uc.mem_write(p, self.base_page(p).tobytes())
            self.m.uc.context_restore(self.base[1])
            if not self.dirty <= self.restored:
                self.restored |= self.dirty
                self.track(False)
        self.dirty = set(self.restored)
        self.track(True)

    # hooks ----------------------------------------------------------------------------------
    def reset_log(self):
        self.draws, self.phases, self.pending, self.dealt = [], [], [], []
        self.counts = {}            # site -> ApplyAttack calls booked on this path
        self.depth = 0              # draws on this path
        self.move_matrix = False
        self.closed = False         # the run ended at the closing RecalculateUnits call
        self.closing = None         # why that call ran (closing_needed)

    def _watchdog(self):
        while True:
            time.sleep(0.25)
            with self.lock:
                if self.deadline is not None and time.monotonic() > self.deadline:
                    self.deadline, self.timed_out = None, True
                    self.m.uc.emu_stop()

    def _stop(self, why):
        self.paused = why
        self.m.uc.emu_stop()

    def _random_entry(self, uc, addr, size, user):
        if self.script is None and not self.log:
            return
        m = self.m
        esp, eax = uc.reg_read_batch(ENTRY_REGS)
        ret = struct.unpack('<I', uc.mem_read(esp, 4))[0]
        n = s32(eax)
        site = self.sites.get(ret)
        if site is None:
            site = self.sites[ret] = m.sym.name(ret)
        if self.script is not None and faces(n) is None:
            m.halt = f'Random({n}) at {site} draws over Cardinal({n}) faces, too many to enumerate'
            uc.emu_stop()
            return
        if self.pause and not self.resuming:
            ebp = uc.reg_read(UC_X86_REG_EBP)
            d = THRESHOLD_SITES.get(ret)
            if d is None and ret == RESISTANCE_DRAW_RETURN \
                    and m.u32(ebp + 4) in RESISTANCE_TEST_CALLERS:
                d = RESISTANCE_THRESHOLD
            answers = all_faces(n) if d is None else threshold_classes(n, m.i32(ebp + d))
            self._stop((faces(n), site, answers))
            return
        self.resuming = False
        current = self.phases[self.pending[-1]]['site'] if self.pending else None
        if self.script is None:
            self.draws.append({'range': n, 'site': site, 'phase': current})
            return
        if not self.script:
            m.halt = f'Random({n}) at {site}: no scripted answer'
            uc.emu_stop()
            return
        v = self.script.pop(0)
        if not 0 <= v < faces(n):
            m.halt = f'scripted draw {v} is outside Random({n}) at {site}'
            uc.emu_stop()
            return
        self.depth += 1
        self.draws.append({'range': n, 'value': v, 'site': site, 'phase': current})
        uc.reg_write_batch(((UC_X86_REG_EAX, v), (UC_X86_REG_EDX, v), (UC_X86_REG_ESP, esp + 4)))
        uc.reg_write(UC_X86_REG_EIP, ret)   # not batched: a batched EIP write does not redirect the run

    def _random_result(self, uc, addr, size, user):
        self.depth += 1
        if self.draws and 'value' not in self.draws[-1]:
            self.draws[-1]['value'] = uc.reg_read(UC_X86_REG_EAX)

    def _apply_entry(self, uc, addr, size, user):
        m = self.m
        esp = uc.reg_read(UC_X86_REG_ESP)
        ret, ptr, simul, counter, figs = struct.unpack('<5I', m.read(esp, 20))
        au, du, at = uc.reg_read(UC_X86_REG_EAX), uc.reg_read(UC_X86_REG_EDX), \
            uc.reg_read(UC_X86_REG_ECX)
        self.pending.append(len(self.phases))
        self.phases.append({'site': ret - 5, 'type': ATTACK_TYPES.get(at, at), 'attacker': au,
                            'defender': du, 'figs': s32(figs), 'counter': counter & 0xFF,
                            'simul': simul & 0xFF, '_ptr': ptr})

    def _apply_return(self, uc, addr, size, user):
        p = self.phases[self.pending.pop()]
        ptr = self.m.u32(uc.reg_read(UC_X86_REG_ESP) + 4)
        if ptr != p['_ptr']:
            self.m.halt = 'ApplyAttack returned to another call than the one in progress'
            uc.emu_stop()
            return
        p['result'] = list(struct.unpack('<3i', self.m.read(ptr, 12)))

    def _deal_entry(self, uc, addr, size, user):
        esp = uc.reg_read(UC_X86_REG_ESP)
        # `Dealdamage(u, normal, undead, irrec, overland)` pushes `irrec` first, so at entry
        # `overland` is at [ESP+4] and `irrec` at [ESP+8] (`Combat.DamageHandling.R5.2f`).
        overland, irrec = struct.unpack('<Ii', self.m.read(esp + 4, 8))
        self.dealt.append({'site': self.m.u32(esp) - 5, 'u': uc.reg_read(UC_X86_REG_EAX),
                           'normal': s32(uc.reg_read(UC_X86_REG_EDX)),
                           'undead': s32(uc.reg_read(UC_X86_REG_ECX)), 'irrec': irrec,
                           'overland': overland & 0xFF})

    def closing_needed(self):
        """Why the closing RecalculateUnits must run (step 5 of the module docstring), or None."""
        m, o = self.m, self.oracle
        if self.kind == 'melee' and self.report == 'all' and not self.record(self.au)['dead']:
            return 'the attacker is alive and CombatGetMoveMatrix\'s gate reads its owner'
        if self.retreat_flag is None or not m.read(m.u32(P_RECALCULATE_ENABLED), 1)[0]:
            return None
        for u in range(1, o.maxunits() + 1):
            b = o.base(u)
            if co.read_field(m, b, 'dead') or not co.read_field(m, b, 'incombat'):
                continue
            if co.read_field(m, b, 'CombatEnchantmentFlags').get(self.retreat_flag):
                return f'slot {u} has EncTacticalRetreat, which UnitCalc.CAS answers with damage'
        return None

    def _closing(self, uc, addr, size, user):
        if self.resuming:
            self.resuming = False
            self.track(False)
            return
        self.closing = self.closing_needed()
        if self.closing is None:
            self.closed = True
            uc.emu_stop()
        elif self.pause:
            self._stop((1, 'recalculate', ((0, 1.0),)))
        else:
            self.track(False)

    def _move_matrix(self, uc, addr, size, user):
        self.move_matrix = True
        uc.emu_stop()

    # running --------------------------------------------------------------------------------
    def run(self, pc):
        """Run from `pc` to a pause (True) or the end (False)."""
        m, uc = self.m, self.m.uc
        m.halt, self.paused = None, None
        with self.lock:
            self.deadline, self.timed_out = time.monotonic() + RUN_SECONDS, False
        try:
            uc.emu_start(pc, cm.SENTINEL)
        except UcError as e:
            if m.halt is None:
                m.halt = '%s at %s' % (e, m.sym.name(uc.reg_read(UC_X86_REG_EIP)))
        finally:
            with self.lock:
                self.deadline = None
        if self.timed_out:
            m.halt = f'a run did not end within {RUN_SECONDS} s'
        if m.halt:
            raise cm.Halt(m.halt + '\n  stack: ' + ' <- '.join(m.backtrace()[:14]))
        if self.paused:
            return True
        eip = uc.reg_read(UC_X86_REG_EIP)
        if eip != cm.SENTINEL and not self.move_matrix and not self.closed:
            raise cm.Halt(f'stopped at {m.sym.name(eip)}')
        if self.pending:
            raise cm.Halt('an ApplyAttack call did not return')
        return False

    # results --------------------------------------------------------------------------------
    def leaf_keys(self):
        m = self.m
        keys = {}
        totals = {}
        for side, u in self.sides():
            r = self.record(u)
            d = {f: r[f] - self.before[side][f] for f in DAMAGE}
            totals[side] = d['Totaldamage']
            keys[f'{side} total'] = d['Totaldamage']
            keys[f'{side} irrecoverable'] = d['Irrecoverabledamage']
            keys[f'{side} undead'] = d['Undeaddamage']
            keys[f'{side} normal'] = d['Totaldamage'] - d['Irrecoverabledamage'] - d['Undeaddamage']
            for f in RECORD:
                keys[f'{side} record {f}'] = r[f]
        keys['CAattdamage'] = m.i32(m.u32(P_CA_ATTDAMAGE))
        keys['CAdefdamage'] = m.i32(m.u32(P_CA_DEFDAMAGE))
        if self.report == 'all':
            keys['ended before CombatGetMoveMatrix'] = int(self.move_matrix)
        keys['joint (to defender, to attacker)'] = (totals['defender'], totals['attacker'])
        return keys

    def phase_name(self, p, n):
        side = 'attacker' if p['attacker'] == self.au else \
            'defender' if p['attacker'] == self.du else f"unit {p['attacker']}"
        return f"phase {p['site']:#x}{'#%d' % n if n else ''} {p['type']} {side}"

    def book_phases(self, pmfs, w):
        """Book each returned ApplyAttack call of the path so far with weight `w`, and keep only
        the calls in progress."""
        keep = []
        for k, p in enumerate(self.phases):
            if 'result' in p:
                n = self.counts.get(p['site'], 0)
                self.counts[p['site']] = n + 1
                key = self.phase_name(p, n)
                pmfs[key][sum(p['result'])] += w
                pmfs[key + ' by category'][tuple(p['result'])] += w
            else:
                keep.append(k)
        self.pending = [keep.index(k) for k in self.pending]
        self.phases = [self.phases[k] for k in keep]

    # paused states --------------------------------------------------------------------------
    def paused_state(self):
        """(key, diffs) of the paused machine. Equal keys run on identically and report
        identically: the registers, every byte that differs from `base` except the dead stack
        below ESP, the calls in progress and the calls booked at each site. At a draw, the
        registers Random writes before it reads them are left out (LIVE_AT_DRAW). `diffs` is
        every byte that differs from `base`, by page."""
        m, uc = self.m, self.m.uc
        regs = list(uc.reg_read_batch(KEY_REGS))
        esp = regs[6]
        if self.paused[1] != 'recalculate':
            regs = regs[:LIVE_AT_DRAW]
        pages = sorted(self.dirty if self.dirty is not None else m.mapped)
        h = hashlib.blake2b(digest_size=16)
        h.update(repr((self.paused[:2],
                       [{k: v for k, v in p.items() if k != '_ptr'} for p in self.phases],
                       self.pending, sorted(self.counts.items()))).encode())
        h.update(struct.pack('<%dI' % len(regs), *regs))
        diffs = []
        for p in pages:
            cur = np.frombuffer(bytes(uc.mem_read(p, PAGE)), np.uint8)
            at = np.flatnonzero(cur != self.base_page(p)).astype(np.uint32)
            if not len(at):
                continue
            vals = cur[at]
            diffs.append((p, at.tobytes(), vals.tobytes()))
            live = ~((p + at >= STACK_LOW) & (p + at < esp))
            h.update(struct.pack('<I', p))
            h.update(at[live].tobytes())
            h.update(vals[live].tobytes())
        return h.digest(), diffs

    def pack(self, diffs):
        """The paused machine as a state `expand` resumes: its context, `diffs` (from
        `paused_state`), its phase bookkeeping and the pause."""
        book = pickle.dumps((self.phases, self.pending, self.counts, self.depth))
        return zlib.compress(pickle.dumps((self.m.uc.context_save(), diffs, book, self.paused)), 1)

    def resume(self, ctx, pages, book, paused, value):
        """Run a paused state on (its context, its pages as {page: bytes}, its pickled
        bookkeeping and its pause), its draw answered `value`; True when it paused again."""
        self.to_base()
        uc = self.m.uc
        for p, b in pages.items():
            uc.mem_write(p, b)
        self.dirty.update(pages)
        uc.context_restore(ctx)
        phases, pending, counts, self.depth = pickle.loads(book)
        self.draws, self.dealt, self.move_matrix, self.closed = [], [], False, False
        self.phases, self.pending, self.counts = phases, pending, counts
        self.resuming = True
        self.script = [] if paused[1] == 'recalculate' else [value]
        return self.run(uc.reg_read(UC_X86_REG_EIP))

    def expand(self, items):
        """Run every face of each (state, weight) in `items`: the distinct paused states reached,
        as (key, [state, weight, depth]), the finished paths' and booked phases' weights by key,
        and the number of runs."""
        reached, runs = {}, 0
        pmfs = defaultdict(lambda: defaultdict(float))
        for state, w0, _depth in items:
            ctx, diffs, book, paused = pickle.loads(zlib.decompress(state))
            pages = {}
            for p, at, vals in diffs:
                page = self.base_page(p).copy()
                page[np.frombuffer(at, np.uint32)] = np.frombuffer(vals, np.uint8)
                pages[p] = page.tobytes()
            for v, fw in paused[2]:
                w = w0 * fw
                again = self.resume(ctx, pages, book, paused, v)
                runs += 1
                self.book_phases(pmfs, w)
                if again:
                    key, nxt = self.paused_state()
                    if key in reached:
                        reached[key][1] += w
                        reached[key][2] = max(reached[key][2], self.depth)
                    else:
                        reached[key] = [self.pack(nxt), w, self.depth]
                else:
                    add(pmfs, self.leaf_keys(), w)
                    self.leaves.append(self.depth)
        return list(reached.items()), {k: dict(v) for k, v in pmfs.items()}, runs


# -- modes --------------------------------------------------------------------------------------

def header(at):
    o = at.oracle
    out = {'version': at.version, 'protocol': o.trace, 'casts': o.casts,
           'attack': {'kind': at.kind, 'attacker slot': at.au, 'defender slot': at.du,
                      'before': at.before}}
    if at.refused:
        out['refused'] = at.refused
    out['admission'] = at.admission
    return out


def run_log(spec, version, seed):
    at = Attack(spec, version)
    at.log = True
    at.m.w32(RANDSEED, seed)
    if not at.refused:
        at.run(at.begin)
    out = header(at)
    phases = [{**{k: v for k, v in p.items() if k != '_ptr'}, 'site': f"{p['site']:#x}"}
              for p in at.phases]
    for d in at.draws:
        d['phase'] = None if d['phase'] is None else f"{d['phase']:#x}"
    for d in at.dealt:
        d['site'] = at.m.sym.name(d['site'])
    out.update({'seed': seed, 'draws': at.draws, 'phases': phases, 'dealt': at.dealt,
                'closing RecalculateUnits': 'run: ' + at.closing if at.closing else 'not run',
                'results': at.leaf_keys()})
    out['results']['joint (to defender, to attacker)'] = list(
        out['results']['joint (to defender, to attacker)'])
    return out


_worker = None


def _start_worker(spec, version, digest):
    global _worker
    _worker = Attack(spec, version)
    _worker.pause, _worker.script, _worker.leaves = True, [], []
    if _worker.base_digest != digest:
        raise RuntimeError('a worker built a different machine from the spec')


def _expand(items):
    _worker.leaves = []
    reached, part, runs = _worker.expand(items)
    return reached, part, runs, max(_worker.leaves, default=0)


def run_enumerate(spec, version, seconds, jobs):
    """Raises SystemExit when the enumeration exceeds `seconds` (None: no bound)."""
    started = time.monotonic()
    at = Attack(spec, version)
    at.pause, at.script, at.leaves = True, [], []
    pmfs = defaultdict(lambda: defaultdict(float))
    runs, deepest, most, pauses = 1, 0, 1, 0
    layer = {}
    paused = not at.refused and at.run(at.begin)
    at.book_phases(pmfs, 1.0)
    if paused:
        key, diffs = at.paused_state()
        layer[key] = [at.pack(diffs), 1.0, at.depth]
    else:
        add(pmfs, at.leaf_keys(), 1.0)
    pool = None
    try:
        while layer:
            pauses += 1
            most = max(most, len(layer))
            print(f'pause {pauses}: {len(layer)} states, {runs} runs so far', file=sys.stderr,
                  flush=True)
            items = list(layer.values())
            chunks_n = min(len(items), jobs * 8)
            cuts = [len(items) * i // chunks_n for i in range(chunks_n + 1)]
            chunks = [items[a:b] for a, b in zip(cuts, cuts[1:])]
            if jobs > 1 and len(items) > 1:
                if pool is None:
                    pool = Workers(jobs, _start_worker, (spec, version, at.base_digest))
                results = pool.map(_expand, chunks, None if seconds is None else started + seconds,
                                   f'enumeration exceeds --seconds {seconds}')
            else:
                def local(chunk):
                    at.leaves = []
                    r = at.expand(chunk)
                    return (*r, max(at.leaves, default=0))
                results = map(local, chunks)
            following = {}
            for reached, part, n, leaf_depth in results:
                runs += n
                deepest = max(deepest, leaf_depth)
                for key, (state, w, depth) in reached:
                    if key in following:
                        following[key][1] += w
                        following[key][2] = max(following[key][2], depth)
                    else:
                        following[key] = [state, w, depth]
                for k, pmf in part.items():
                    for v, x in pmf.items():
                        pmfs[k][v] += x
                if seconds is not None and time.monotonic() - started > seconds:
                    raise SystemExit(f'enumeration exceeds --seconds {seconds}')
            layer = following
    finally:
        if pool is not None:
            pool.close()
    total = sum(pmfs['defender total'].values())
    if abs(total - 1) > 1e-9:
        raise RuntimeError(f'enumerated mass {total}, not 1')
    out = header(at)
    out.update({'runs': runs, 'pauses': pauses, 'most_draws_on_a_path': deepest,
                'most_distinct_states_at_one_pause': most,
                'weights': 'game: each face v of Random(n) weighted by its share of the 2^32 '
                           'RandSeed values (face_weight)',
                'game': publish(pmfs)})
    return out


def _sample_part(args):
    spec, version, samples, seed = args
    at = Attack(spec, version, sampling=True)
    pmfs = defaultdict(lambda: defaultdict(int))
    deepest = 0
    if at.refused:
        add(pmfs, at.leaf_keys(), samples)
        samples = 0
    for _ in range(samples):
        at.to_base()
        at.reset_log()
        at.m.w32(RANDSEED, seed)
        at.run(at.begin)
        final = at.m.u32(RANDSEED)
        deepest = max(deepest, draws_between(seed, final))
        seed = final
        at.book_phases(pmfs, 1)
        add(pmfs, at.leaf_keys(), 1)
    return {k: dict(v) for k, v in pmfs.items()}, seed, deepest, header(at)


def run_sample(spec, version, samples, seed, jobs):
    n = max(1, min(jobs, samples))
    parts = [(spec, version, samples // n + (i < samples % n), sample_seed(seed, i))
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
    for part, *_ in results:
        for k, pmf in part.items():
            for v, c in pmf.items():
                pmfs[k][v] += c
    out = results[0][3]
    out.update({'samples': samples, 'seed': seed, 'parts': n,
                'final_seeds': [r[1] for r in results],
                'most_draws_on_a_path': max(r[2] for r in results),
                'note': 'each pmf entry is [p, standard error sqrt(p(1-p)/N)]',
                'sampled': publish(pmfs, samples)})
    return out


# -- cache --------------------------------------------------------------------------------------

def fingerprint(version):
    """What a result depends on beside the spec and the arguments (the module docstring)."""
    here = os.path.dirname(os.path.abspath(__file__))
    sha = lambda b: hashlib.sha256(b).hexdigest()  # noqa: E731
    sources = {}
    for mod in list(sys.modules.values()):
        f = getattr(mod, '__file__', None)
        if f and os.path.dirname(os.path.abspath(f)) == here:
            sources[os.path.basename(f)] = sha(open(f, 'rb').read())
    files, _ini = cm.game_files(version)
    return {'version': version, 'sources': dict(sorted(sources.items())),
            'Caster.exe md5': cm.identity()[1],
            'virtual install': {k: sha(v) for k, v in sorted(files.items())},
            'unicorn': sys.modules['unicorn'].__version__}


def cache_dir(arg):
    return arg or os.environ.get('CASTER_ATTACK_ORACLE_CACHE') or os.path.join(
        os.path.expanduser('~'), '.cache', 'caster-attack-oracle')


def cache_key(spec, version, mode, args):
    h = hashlib.sha256()
    h.update(json.dumps([spec, mode, args, fingerprint(version)], sort_keys=True).encode())
    return h.hexdigest()


def cached(directory, spec, version, mode, args, compute):
    """`compute()`, or its cached result; an enumeration over its time bound is cached as
    {"exceeds": message}."""
    path = None
    if directory:
        path = os.path.join(directory, cache_key(spec, version, mode, args) + '.json')
        if os.path.exists(path):
            return json.load(open(path))
    t = time.monotonic()
    try:
        res = compute()
    except SystemExit as e:
        if mode != 'enumerate' or 'exceeds --seconds' not in str(e):
            raise
        res = {'exceeds': str(e)}
    res['wall seconds'] = round(time.monotonic() - t, 3)
    if path:
        os.makedirs(directory, exist_ok=True)
        tmp = f'{path}.{os.getpid()}.tmp'
        with open(tmp, 'w') as f:
            json.dump(res, f)
        os.replace(tmp, path)
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec', nargs='?')
    ap.add_argument('--version', required=True, choices=co.VERSIONS)
    ap.add_argument('--fingerprint', action='store_true')
    ap.add_argument('--mode', choices=('log', 'enumerate', 'sample', 'auto'), default='log')
    ap.add_argument('--samples', type=int, help='default 2000; 1000000 in auto')
    ap.add_argument('--seed', type=lambda s: int(s, 0), default=0x12345678)
    ap.add_argument('--seconds', type=float, help='bound an enumeration (default 600 in auto)')
    ap.add_argument('--jobs', type=int, default=os.cpu_count())
    ap.add_argument('--cache', help='the cache directory (the module docstring)')
    ap.add_argument('--no-cache', action='store_true')
    ap.add_argument('--hang-seconds', type=float,
                    help='dump every thread and exit once this has passed (default: 3600 plus '
                         'twice --seconds; none for an unbounded enumeration)')
    a = ap.parse_args()
    if a.fingerprint:
        print(json.dumps(fingerprint(a.version), indent=1))
        return
    if a.spec is None:
        ap.error('a spec is required')
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    # Loaded before the cache key is made, so that the fingerprint names its sources.
    oracle_class(spec)
    directory = None if a.no_cache else cache_dir(a.cache)
    try:
        if a.mode == 'log':
            res = run_log(spec, a.version, a.seed)
        else:
            seconds = a.seconds if a.seconds is not None or a.mode != 'auto' else 600.0
            hang = a.hang_seconds
            if hang is None and (seconds is not None or a.mode == 'sample'):
                hang = 3600 + 2 * (seconds or 0)
            if hang:
                faulthandler.dump_traceback_later(hang, exit=True)
            samples = a.samples or (1000000 if a.mode == 'auto' else 2000)
            res = None
            if a.mode in ('enumerate', 'auto'):
                res = cached(directory, spec, a.version, 'enumerate', {'seconds': seconds},
                             lambda: run_enumerate(spec, a.version, seconds, a.jobs))
                if 'exceeds' in res and a.mode == 'enumerate':
                    raise SystemExit(res['exceeds'])
            if a.mode == 'sample' or (a.mode == 'auto' and 'exceeds' in res):
                res = cached(directory, spec, a.version, 'sample',
                             {'samples': samples, 'seed': a.seed, 'jobs': a.jobs},
                             lambda: run_sample(spec, a.version, samples, a.seed, a.jobs))
    except cm.Halt as err:
        res = {'version': a.version, 'error': f'Halt: {err}'}
    print(json.dumps(res, indent=1))


if __name__ == '__main__':
    main()
