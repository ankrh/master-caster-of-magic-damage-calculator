<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Status

The groundwork is done (user, 2026-11-29): MoM 1.31, CP 1.60, CoM 1, CoM2 and Warlord are complete
apart from their heroes, and the calculator is in a bugfixing phase. A defect found in any version
is filed and goes first. The other rows wait until the user picks them.

## Priority

Execution order, one row per subtask. Dependencies precede the work they unblock.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F1001** | CoM2 `frozenAttackerRefusedCoM2`: whether the attack instrument's or the port's pre-click moves are wrong. Category: other. |
| 2 | **F999** | Warlord: what stands on the creation city's tile when a city builds the card's unit. Category: decision. |
| 3 | **F1000** | `tools/caster_attack_compare.js`: state the off-card ally units and the Gods Play Dices hash. Category: other. |
| 4 | **F984** | `tools/caster_attack_compare.js` `resolveCard`'s redundant Warlord branch. Category: other. |
| 5 | **F985** | Warlord group-15 valid-targets line and Apotheosis. Category: documentation. |
| 6 | **F986** | CoM 1 `bloodLustNoDoubleVsFantasticCoM`'s prose cites the deleted JavaScript port. Category: documentation. |
| 7 | **F977** | CoM2: verify the next batch of apparent bugs before any is reported to Seravy. Category: other. |
| 8 | **F979** | Caster.exe: the computer's melee reach, `CombatGetMoveMatrix` and `CProcesstile`. Category: binary reconstruction. |
| 9 | **F980** | WIZARDS.EXE: the computer's path to a melee target, `Combat_Move_Path_Find` and `0x8A6F6`. Category: binary reconstruction. |
| 10 | **F981** | WIZARDS.EXE: who stores the computer's actions `0x66` and `0x67`, and what `0x889E4` guards. Category: binary reconstruction. |
| 11 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 12 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 13 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 14 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 15 | **F41.3** | The modern nine-step hero table. |
| 16 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |
| 17 | **F922** | The Warlord hero-pending fixtures' expectations, taken from the Caster.exe oracles. Category: faithfulness. |

## Defects and their checks

### F1001 — CoM2 Frozen attacker's pre-click moves

Approved 2026-11-29 by the user in conversation. Category: **other**.
`node tools/caster_attack_compare.js --version com2_1.05.11 frozenAttackerRefusedCoM2` agrees on
the refusal, but reports the attacker's `combatmovesleft` before the click record as 0 in the port
and 1 in the game. Find whether the instrument's statement (no request is cast) or the port is
wrong; the fixture says it was not compared with the game.

## Decisions

### F999 — the creation city's tile

Approved 2026-11-29 by the user in conversation. Category: **decision**. A card whose unit a city
built is created on the city's tile, and `UnitCalcPre.CAS`'s Anti-Gravity Drive block reads that
tile's unit list (`UnitCalcPre.CAS~"IF (NMAX<2) THEN { GOTO"`) for an Outlander owner who has
researched Temporal Engineering. No Ruling states what stands there, so the card is unsupported
(the `NofUnitsOn` support gap, `tile_unit_count`, native/caster/translate.c). Needs the user's
Ruling on the tile's units.

## Tools and documentation

### F1000 — the attack instrument's unstated controls

Approved 2026-11-29 by the user in conversation. Category: **other**. `tools/caster_attack_compare.js`
skips a fixture or sweep case with an off-card ally control (Lucky Star ally, Ally Goblins, Ally
Warboss present, Ally engineer present) or a Gods Play Dices flag; `tools/caster_records_compare.js`
states both (its `ALLY_TYPES` units and `hashes`). State them in the attack instrument too, so the
sweep no longer needs `--exclude` for them.

### F984 — the oracle tool's redundant Warlord branch

Approved 2026-11-28 by the user in conversation. Category: **other**. Since the page publishes
Warlord, `ENGINE_ROUTINES.caster` is the page's routines, so `resolveCard`'s headless Warlord
branch in `tools/caster_attack_compare.js` duplicates the page path. Delete it if so (CLAUDE.md,
*Architecture*, compatibility-only code).

### F985 — Warlord group-15 targets and Apotheosis

Approved 2026-11-28 by the user in conversation. Category: **documentation**. As F970 found for
CoM2's Destiny: `WARLORD_GROUP15_TARGETS_LINE` (`Calculator/control_tables.js`) says the spells
reach units "made … Fantastic", while its comment says Apotheosis sets the persistent Fantastic
flag the target test reads (`$0059A3E3`). Re-derive which conversions the group-15 screen and
Warlord's Holy Arms read exclude, confirm with `tools/caster_attack_compare.js`, and correct the
line.

### F986 — CoM 1 Blood Lust fixture prose

Approved 2026-11-28 by the user in conversation. Category: **documentation**.
`bloodLustNoDoubleVsFantasticCoM` (`Calculator/presets_warlord_effects.js`) cites the deleted
JavaScript port (`bloodLustMeleeAttack`, `combat_effects.js`). Cite the DOS port instead.

## Bug reports to Seravy

### F977 — the next batch of CoM2 bug reports

Approved 2026-11-28 by the user in conversation. Category: **other**. Read-only; no calculator
change. Nothing more goes to Seravy until this row is done. Seravy answered the nine items of the
2026-11-01 post on the Realms Beyond calculator thread (`showthread.php?tid=11443`, post #7). The
next batch is these entries of `Reference docs/CoM2 apparent bugs.md`:
- `PerformRangedAttack`'s Wall Crusher test on `CAAttackerunit`;
- a combat-summoned unit dying of mostly undead damage keeps both death flags;
- Spell Ward's three realm-membership tests;
- the three Warps' assigned penalty display word;
- Black Prayer's ungated writes;
- Darkness's Death-unit bonuses and its Life and Death branches' guards;
- Entangle undone for fliers;
- The Chosen's calculated-only `Fantastic`;
- the group-15 and group-16 `Fantastic` reads;
- the `Missile` spell flag tested against Cold Immunity;
- Animate Ammo's base `Fantastic`.

Left out by the user: Destruction's 150 (in effect infinite), Lionheart's missing HP floor (likely
intended). For each entry, re-derive it from the binary, not from the summary, and settle:
whether the reading holds, the concrete effect in a game with the shipped data, a minimal example,
and whether Seravy's announced fixes (post #7) already change it. For the Warps, establish what
reads the display word: the game has no hover breakdown. The Darkness entry's summary and
`Units.RecalculateUnits.pas` disagree on the Life branch's guards, and the two open entries
(Wall Crusher, group 15/16) must close as reachable or not. Correct the bugs file with the
results, including its stale `TASKS.md` pointer (F293). Then draft a post for the user to
review; the user decides what is sent.

## Binary reconstruction

### F979–F981 — the computer's attack path

Approved 2026-11-28 by the user in conversation. Category: **binary reconstruction**, Method B.
The attack is admitted by the human's rules (CLAUDE.md, *Rulings*); these establish
where the computer's path differs, for the user to see. Leads from the F974 and F975 reports:
- F979: `@Combatmovement@CombatGetMoveMatrix` `$005421B0..$005433CF`, `CProcesstile`
  `$00541D54..$005421AF`, `CombatShortestPath` `$00541BF0..$00541D53` and `$005B3ECC`: whether
  the computer can melee an adjacent target across intact walls, corners, the gate and under
  Flying Fortress exactly where `Meleeattackvalid` allows it (flying, Teleporting, Merging,
  Non-Corporeal, Wall Crusher).
- F980: MoM 1.31 `Combat_Move_Path_Find` `0xDBC80` with the F571 source classes, and `0x8A6F6`
  `[0x8A6F6,0x8A90D)`; then the CP 1.60 and CoM 1 differences (CoM 1 changes its arguments at
  `com1:0x8AA31`). Which squares a melee path can end on.
- F981: MoM 1.31 `0x889E4` `[0x889E4,0x89431)` and its table `[0x89431,0x89448)`, with `0x886A0`
  `[0x886A0,0x889DB)` and `0x89505` `[0x89505,0x8972C)`: who stores actions `0x66` and `0x67`,
  and whether arm `0x66` (`0x88D57`) can make a ranged exchange at distance with no ranged attack.

## Heroes

No version offers heroes until hero support is complete (CLAUDE.md, *Purpose and scope*).

### F771 — the hidden hero talents

Approved 2026-10-13 by the user in conversation. Category: **documentation**. F768 hid the 1.31 hero talent fields ("leave them disabled for now, we will revisit them later"). A draft agent wrote verified 1.31 talent formulas in terms of R, the hero's level + 1, which the user has not yet reviewed.

### F41 — Engine-specific hero progression

*Categories: faithfulness (F41.1–F41.3), decision (F41.4).* Start from existing reconstructed
source. Use Method B only for a specific necessary fact missing from its coverage.

**F41.1**: integrate CP 1.60 and CoM 1 hero records, starting-state translation, XP and stat
ladders, hero hit points and constructor prerequisites.

**F41.2**: port CP 1.60 and CoM 1 template-ability formulas through
`BU_Apply_Hero_Abilities` and their constructor integration.
Use the build-specific coverage in `Reference docs/DOS reconstructed/unitcalc.c` and
[R6.1f](Reference%20docs/DOS%20reconstructed/R6.1f.evidence.md).

**F41.3**: reconcile the modern nine-step hero table with existing level-bonus evidence
before implementation, identifying any missing extent.

**F41.4**: expose CP 1.60, CoM 1 and modern hero progression in the card and matrix,
using their own implemented ladders and the stored-level Ruling.
The modern builds also need F41.3. Use unit-specific rank dropdowns; predefined talents
are locked, and the user specifies additional talents.

Hero equipment remains deferred by CLAUDE.md's scope. Retain this accepted pointer for that
later work (user, 2026-09-29): an item with the Chaos power grants Doom in all DOS builds
(`BU_Apply_Item_Attack_Specials`, 131:0x8E57D, `unitcalc.c`:1489-1490).

### F922 — Warlord hero-pending fixtures

Category: **faithfulness**. Every computed Warlord fixture agrees with
`tools/caster_records_compare.js` and `tools/caster_attack_compare.js`, or is one those skip
(off-card allies; Gods Play Dices; Uphill Battle naming card A's side). The pending fixtures wait
on heroes; when heroes are ported, take their expectations from the two instruments.
`levelThrownGateHeroCalculatedWarlord` states Champion, which an Outlander wizard cannot reach
(user, 2026-11-04).

## Open evidence questions

Each is one prompt: read the named sources, answer, record the answer where the subject lives.

| id | Question |
|---|---|
| Q12 | CoM 1 and modern (CP 1.60 is settled beside the 1.31 answer): attack-class terminology. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *Attack-type classification*. |
| Q26 | The R9-G1a-R3 evidence-scope disagreement. The base, target address/value and constructor linkage are undisputed. |
