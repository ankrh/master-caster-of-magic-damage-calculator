<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Priority

Execution order, one row per subtask. Dependencies precede the work they unblock.

Warlord, without heroes, is the version under development (user, 2026-11-20). MoM 1.31, CP 1.60,
CoM 1 and CoM2 are done apart from their heroes; a defect found in any of them meanwhile is filed
and goes first. Work on another version starts only when the user instructs it, unless it blocks
or makes awkward Warlord calculator code; name such a row to the user before starting it. For a
row spanning versions, only its Warlord scope is active.

Guardian Spirit's node path (user, 2026-10-21): no node control; the Heavenly Light global's
tooltip says it also stands for a node melded with the defenders' Guardian Spirit. CoM 1 writes
battlefield Heavenly Light from such a node (`0x9EDD2..0x9EE15`, F449.1/F449.5h). The modern rows
apply the same decision.

Warlord shares CoM2's `Caster.exe` and its port (`native/caster/`). What Warlord adds is its INI
data and its scripts: `MODDING.INI` sets `UnitRecalculateEnabled=1` in Warlord and 0 in CoM2, so
`UnitCalcPre.CAS` and `UnitCalc.CAS` run at every `RecalculateUnits`, the click's closing one
included. The Caster.exe oracles (`tools/caster_oracle.py`, `tools/caster_attack_oracle.py`)
already run Warlord's scripts and `UNITS.INI` under emulation.

### Warlord

| # | Subtask | Next outcome |
|---|---|---|
| 4.1 | **F987** | Warlord Chaos Rift: drop "Held, no warp", which stores what None does. Category: other. |
| 4.2 | **F988** | Warlord Ally Goblins: cap it where the Warboss bonus saturates. Category: other. |
| 4.3 | **F989** | CoM2 and Warlord Ranged attack distance: cap at 9, and one value for 1–3. Category: other. |
| 4.4 | **F990** | Warlord creation city: Wild Game, Coal and Iron in range become checkboxes. Category: other. |
| 4.5 | **F991** | Warlord City race: two options, the defender's home race or another. Category: other. |
| 4.6 | **F992** | Warlord Gospel of Evangelism and City unrest: one number. Category: other. |
| 4.7 | **F993** | Warlord Moats folded into the City walls select. Category: other. |
| 4.8 | **F994** | CoM2 and Warlord Undead marker and Animated earlier: one select. Category: other. |
| 4.9 | **F995** | CoM2 and Warlord Combat Summoned and Lesser Demon: one control. Category: other. |
| 4.10 | **F996** | Warlord creation city: the 15 race-unique buildings become one checkbox. Category: other. |
| 4.11 | **F997** | Warlord creation city: any mark implies Built in a city. Category: other. |
| 4.12 | **F998** | Warlord Outlander-only research rows imply the Outlander control. Category: other. |
| 5 | **F922** | Every Warlord fixture's expectation taken from the Caster.exe oracles: the long confirmation runs and the hero-pending fixtures remain. Category: faithfulness. |
| 6 | **F923** | Warlord sweep, as F861 was CoM2's. Category: other. |
| 8 | **F979** | Caster.exe: the computer's melee reach, `CombatGetMoveMatrix` and `CProcesstile`. Category: binary reconstruction. |
| 9 | **F980** | WIZARDS.EXE: the computer's path to a melee target, `Combat_Move_Path_Find` and `0x8A6F6`. Category: binary reconstruction. |
| 10 | **F981** | WIZARDS.EXE: who stores the computer's actions `0x66` and `0x67`, and what `0x889E4` guards. Category: binary reconstruction. |
| 11 | **F985** | Warlord group-15 valid-targets line and Apotheosis. Category: documentation. |
| 12 | **F984** | `tools/caster_attack_compare.js` `resolveCard`'s redundant Warlord branch. Category: other. |
| 13 | **Q1** | Warlord: Troll roster/manual discrepancies. Category: other. |
| 14 | **Q2** | Warlord: Draconian resistance question. Category: other. |
| 15 | **Q8** | Warlord: Wraith Life Steal magnitude. Category: other. |
| 16 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 17 | **F977** | CoM2: verify the next batch of apparent bugs before any is reported to Seravy. Category: other. |
| 18 | **F986** | CoM 1 `bloodLustNoDoubleVsFantasticCoM`'s prose cites the deleted JavaScript port. Low priority. Category: documentation. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 22 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 23 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 24 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 25 | **F41.3** | The modern nine-step hero table. |
| 26 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

## Warlord port

Approved 2026-11-20 by the user in conversation. The rows below take over the Warlord rows filed
before the port started. Their pointers were written against the deleted JavaScript port; a
pointer into that port is a lead only, and every claim is re-derived from the scripts and the
binary. Each script is ported as CLAUDE.md's *Architecture* says, called from the compiled site
that runs it. Every unbalanced `IF` a row ports is read by the
CLAUDE.md bracket ruling (`Reference docs/Script source/Unbalanced IF conditions.md`, whose
Readings table, F374's, is a lead). Candidates found earlier: `UnitCalc.CAS`:134,
`UnitCalcPre.CAS`:881, :1567, :1611 and :1821, `COSpell.CAS`:56 and :669, `CombatEndTurn.CAS`
(F376); `UnitCalc.CAS`:134 is hero-only.

`Reference docs/Script source/Warlord script census.md` (F918) lists the scripts the click's path
runs, their call sites, labels and extents, the interpreter arms they use, and the INI and
`MASTER.CAS` values Warlord changes.
`Reference docs/Warlord control set.md` (F919) holds each control's verdict and the user's
answers, cited below as control-set D1–D10.

### F987–F998 — controls that offer only what changes a number

Approved 2026-11-28 by the user in conversation, from the audit of the Warlord controls after the
terrain change (3d7ba70b). Category: **other**. Each row drops options or merges controls so that
a control offers only what changes a number, and no combination is only refused. A row that
changes a CLAUDE.md Ruling proposes the new text in PROPOSALS.md in the same change. Re-derive
every read before relying on it; the audit's pointers are leads.
- F987: Chaos Rift's draw face above 3 stores nothing (`CreateUnit_CAS`, Chaos Rift block in
  `native/caster/scripts_warlord.c`).
- F988: `GOBLIN` is 3 per Goblin, capped at 20, read only with a Warboss (the
  `UnitCalc.CAS!NOWARBOSS!` block).
- F989: `click_squares` admits 1..9 (`native/caster/click.c`); `RangedPenalty` starts at
  `VAR_RANGEDPENALTYSTARTS` 4 (`native/caster/apply_attack.c`).
- F990: the three ores' only reads are `ORE>0` in `CreateUnit_CAS`.
- F991: the combat city's race is read only by the Lord Protector block, against the owner's home
  race.
- F992: City unrest is read only by the Gospel of Evangelism block before
  `UnitCalcPre.CAS!NOTGOSPEL!`; unrest can be negative.
- F993: Moats with City walls None is refused (`caster_translate.js`).
- F994: the Undead marker is ignored beside Animated earlier; the Necromancy outcome shares the
  marker's admission and stores.
- F995: Lesser Demon alone states the summon, and is refused on all but a roster Demon.
- F996: each race-unique building is allowed to one race, and `CreateUnit.CAS` applies the first
  it finds.
- F997: every other creation mark is refused without Built in a city.
- F998: the Outlander rows are read inside the Outlander test, some also outside it.

### F922 — Warlord fixtures from the oracles

Category: **faithfulness**. Each computed Warlord fixture is to agree with
`tools/caster_records_compare.js` and `tools/caster_attack_compare.js`, or be one those skip
(off-card allies; Gods Play Dices). Ask before a run longer than a few minutes.
- Not yet confirmed under the oracles' current sources: the corpus through both tools, `node
  tools/caster_attack_compare.js --version com2_warlord_1.5.12.9 --all --parallel 6` (about
  1.3 s a fixture, so about 10 min) and `node tools/caster_records_compare.js --version
  com2_warlord_1.5.12.9` (about 2.5 s a fixture, so about 20 min).
- The pending fixtures wait on an unported input: heroes.
  `levelThrownGateHeroCalculatedWarlord` states Champion, which an Outlander wizard cannot reach (user, 2026-11-04).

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

Approved 2026-11-28 by the user in conversation. Category: **documentation**. Low priority.
`bloodLustNoDoubleVsFantasticCoM` (`Calculator/presets_warlord_effects.js`) cites the deleted
JavaScript port (`bloodLustMeleeAttack`, `combat_effects.js`). Cite the DOS port instead.

### F923 — Warlord sweep

Category: **other**. The CoM2 sweep's comparison with Caster.exe (F861) for Warlord.

## CoM2 control set

Decided by the user 2026-10-25 (F850), from `COM2_CONTROLS` (`Calculator/control_tables.js`);
its effects are implemented. `COM2_CONTROLS` holds
every decision below; a row whose effect is not executed is unported. CoM2's stat
scripts do not run (`UnitCalc.CAS` begins with `HALT`), so compiled code decides. Re-derive each
effect; citations are under `Reference docs/Caster binary/`.
- Drop: Charmed (hero-only, `Combat.ResolutionHelpers.pas`:114–116); the Guiding Beacon,
  Prayermaster, Divine Barrier, Soul Linker and Leadership auras (heroes supply them,
  `Units.RecalculateUnits.pas`:2811); Dark Force (an item power).
- Add (F933, user 2026-11-21): Frozen, a request stating that the other side's Ice Bolt froze the
  unit, and Cold Immunity, which blocks it (`Caster binary/F933.evidence.md`).
- Add (F952, user 2026-11-25): Buried, a request casting the other side's Cracks Call that buried
  the unit (`Caster binary/F950.evidence.md`).
- Keep: Lightning Resist, which removes Armor Piercing from lightning attacks
  (`Combat.ResolutionHelpers.pas`:202–203); Death Touch and Destruction for custom cards; Caster,
  for Supreme Light's mana gate (`Units.RecalculateUnits.pas`:2620–2624); Combat Summoned.
- Combat Summoned gains a sub-control stating that a Demon Lord summoned the unit, which makes it
  a Lesser Demon (`Spells.CombatSummonUnit.pas`:122–136).
- Breakthrough: a checkbox; the card's Fantastic, Non-Corporeal and Combat Summoned state picks
  the package (`Units.RecalculateUnits.pas`:2086–2120).
- Discipline: a select stating whether it was cast overland or in combat; the combat cast's level
  4 tier is Negate First Strike (`Units.RecalculateUnits.pas`:1541–1574).
- Add to the card: Bloodsucker (`Combat.ApplyAttack.pas`:632–640), Heroism, Crusade, the Warlord
  retort, Flight, Wind Mastery, Web, Mass Invisibility, and Terror as a curse whose cower roll is
  taken as resisted.
- Add: Exaltation (`Caster binary/F856.1.evidence.md`).
- Globals: Spell Ward as five checkboxes, one per realm (five consecutive city bytes,
  `CoM2 binary - unit recalculation.md`, *Spell Ward*); Blur (F378); Bad Moon, Good Moon and
  Nature Conjunction; Flying Fortress (`Units.RecalculateUnits.pas`:2332–2335); Eternal Night,
  other holders, a count (`Units.RecalculateUnits.pas`:1926–1932); Ruler of Underworld, another
  holder, a checkbox (`Units.RecalculateUnits.pas`:612–625); Chaos Surge and Blazing Eyes as
  counts of holders, the latter labelled Blazing Eyes holders, ranged as CLAUDE.md's *Rulings*
  state.
- Globals reconstructed after the decision: the node aura (`Caster binary/F897.evidence.md`), a
  select of the combat square's aura (user, 2026-11-04; the Ruling is in CLAUDE.md); Wall of
  Darkness (`Caster binary/F901.evidence.md`), confirming the existing checkbox; Cloud of Shadow
  (`Caster binary/F899.evidence.md`), a checkbox stating city enchantment 7, which seeds the
  strategic defender's Darkness, Black Prayer, Terror and Mana Leak.
- Mithril, Adamantium and Orihalcon: the weapon controls and the city-build Ruling state them, as
  in CoM 1 (Adamantium overrides Mithril, `Units.RecalculateUnits.pas`:629–632).
- Not offered: Stone Skin (not defined in CoM2: `MASTER.CAS`:466 is a comment); Sanctify,
  Clairvoyance, Ruler of Heaven, Darkest Hour, Evil Omens, Call the Wild, Roots of Genesis and
  Sorcery Conjunction (no click read); Entangle (movement); Confusion, Possession and Creature
  Binding (change sides); Stasis (stops the unit acting); Counter Magic, Mana Leak, Call
  Lightning, Gate of Hades and Consecration (outside the click, or taken as landed); Fate Mastery
  (`fate=False` in every attack roll); Alchemy and Altar of Battle (stated by the weapon and
  experience controls); Egoism.
- Water Walking and Wind Walking: a custom card's `UNITS.INI` `Waterwalking` and `Windwalking`,
  which on water `InitIncombatStatus` and `Seaworthy` read (`Caster binary/F459.1.evidence.md`,
  R13, R15), and the spells (`spells.ini` [8] and [63], overland only), requests.
- A custom card states every `UNITS.INI` key a click reads and nothing else (user, 2026-10-28;
  `Reference docs/Caster binary/CoM2 custom-card keys.md`): the four channel To hit modifiers
  have no key and no CoM2 control; Sailing, Transport, Wall Crusher, Amplifier, No Healing and
  Dark Force are custom-card abilities; Caster states `Caster=20`. Exception: `CreateOutpost`,
  read only by Destiny's target screen, is not offered, since settlers are not in the roster
  (user, 2026-11-13).
- No saved-state migrations: a retired value stops restoring.

## Binary reconstruction

Rows F924-F930 reconstruct the `Caster.exe` script-interpreter arms that Warlord's on-path
scripts use and no reconstruction covers (`Reference docs/Script source/Warlord script census.md`,
*Interpreter arms*; filed by F918). Already covered: the statement loop and `HALT`, assignment and
`MASTERVARSET`, `IF`/`ELSE`, the expression evaluator (`F854.3b`, `%R` included),
`SETENCHANTMENTFLAG`, `SETCOMBATENCHANTMENTFLAG`, `SETSTAT`'s dispatch and selector 26,
`CreateUnit.CAS`'s functions (`F854.3c`) and `GETTERRAIN` (`F459.7`). A row may split by arm where
one prompt cannot hold it.

## Structure and duplication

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

## Heroes

CP 1.60 is developed without heroes (user, 2026-10-16); these rows wait.

### F771 — the hidden hero talents

Approved 2026-10-13 by the user in conversation. Category: **documentation**. F768 hid the 1.31 hero talent fields ("leave them disabled for now, we will revisit them later"). A draft agent wrote verified 1.31 talent formulas in terms of R, the hero's level + 1, which the user has not yet reviewed.

### F41 — Engine-specific hero progression

*Categories: faithfulness (F41.1–F41.3), decision (F41.4).* Start from existing reconstructed
source. Use Method B only for a specific necessary fact missing from its coverage.

**F41.1**: integrate CP 1.60 and CoM 1 hero records, starting-state translation, XP and stat
ladders, hero hit points and constructor prerequisites when those versions start.

**F41.2**: port CP 1.60 and CoM 1 template-ability formulas through
`BU_Apply_Hero_Abilities` and their constructor integration when those versions start.
Use the build-specific coverage in `Reference docs/DOS reconstructed/unitcalc.c` and
[R6.1f](Reference%20docs/DOS%20reconstructed/R6.1f.evidence.md).

**F41.3**: reconcile the modern nine-step hero table with existing level-bonus evidence
before implementation, identifying any missing extent. Deferred with modern-version work.

**F41.4**: expose CP 1.60, CoM 1 and modern hero progression in the card and matrix
when those versions start, using their own implemented ladders and the stored-level Ruling.
The modern builds also need F41.3. Use unit-specific rank dropdowns; predefined talents
are locked, and the user specifies additional talents.

Hero equipment remains deferred by CLAUDE.md's scope. Retain this accepted pointer for that
later work (user, 2026-09-29): an item with the Chaos power grants Doom in all DOS builds
(`BU_Apply_Item_Attack_Specials`, 131:0x8E57D, `unitcalc.c`:1489-1490).

## Open evidence questions

Each is one prompt: read the named sources, answer, record the answer where the subject lives.

| id | Question |
|---|---|
| Q1 | Warlord: Troll Shaman/Magician roster values versus the manual and possible racial melee modifiers. MoM 1.31, CP 1.60 and CoM 1 are resolved in `Reference docs/MoM binary analysis.md` (*MoM 1.31 Troll roster*, *CP 1.60 Troll and Draconian rows*, *CoM 1 Troll and Draconian rows*), CoM2 in `Reference docs/CoM2 data tables.md`, *CoM2 templates: Trolls, Draconians and Wraiths*. |
| Q2 | Warlord: apparent Draconian common-unit +1 Resistance. MoM 1.31, CP 1.60 and CoM 1 are resolved in `Reference docs/MoM binary analysis.md` (*MoM 1.31 Draconian resistance*, *CP 1.60 Troll and Draconian rows*, *CoM 1 Troll and Draconian rows*), CoM2 in `Reference docs/CoM2 data tables.md`, *CoM2 templates: Trolls, Draconians and Wraiths*. |
| Q8 | Warlord: Wraith Life Steal magnitude. MoM 1.31, CP 1.60 and CoM 1 are resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Wraith Life Steal magnitude*, CoM2 in `Reference docs/CoM2 data tables.md`, *CoM2 templates: Trolls, Draconians and Wraiths*. |
| Q12 | CoM 1 and modern (CP 1.60 is settled beside the 1.31 answer): attack-class terminology. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *Attack-type classification*. |
| Q26 | The R9-G1a-R3 evidence-scope disagreement. The base, target address/value and constructor linkage are undisputed. |
