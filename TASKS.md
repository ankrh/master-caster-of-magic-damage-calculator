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
| 5 | **F922** | Every Warlord fixture's expectation taken from the Caster.exe oracles: the pending fixtures remain. Category: faithfulness. |
| 6 | **F923** | Warlord sweep, as F861 was CoM2's. Category: other. |
| 7 | **F966** | Warlord combat city: Dishearten Prophecy, held by player 2 (user, 2026-11-28). Category: faithfulness. |
| 8 | **F967** | Warlord Weapon and Armor controls state the creation grant; Alchemist's Guild, Sorcerer's Stone, Magic Perimeter and the Alchemist retort retired. Category: faithfulness. |
| 9 | **F973** | Warlord Uphill Battle as a select stating the computer's side (user, 2026-11-28). Category: faithfulness. |
| 10 | **F974** | MoM 1.31, CP 1.60 and CoM 1: the human's click against the computer's attack path. Category: other. |
| 11 | **F975** | CoM2 and Warlord: the human's click against the computer's attack path. Category: other. |
| 12 | **F976** | MoM 1.31 and CoM 1: whether the human-attacker combat-start passes change a number. Category: other. |
| 13 | **F971** | Caster.exe: where `GenerateNewGame` stores a node centre's land type. Category: binary reconstruction. |
| 14 | **F972** | Warlord: refuse a node-type combat tile whose realm differs from the node aura (needs F971). Category: faithfulness. |
| 15 | **F961** | Remaining line-number citations in the page sources. Low priority. Category: documentation. |
| 16 | **F970** | CoM2 Holy Arms' valid-targets line and Destiny. Category: documentation. |
| 17 | **Q1** | Warlord: Troll roster/manual discrepancies. Category: other. |
| 18 | **Q2** | Warlord: Draconian resistance question. Category: other. |
| 19 | **Q8** | Warlord: Wraith Life Steal magnitude. Category: other. |
| 20 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 21 | **H1** | Contact Seravy about the Blur bug. |
| 22 | **H2** | Contact Seravy about the Bless defense term admitting no unit attack. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 23 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 24 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 25 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 26 | **F41.3** | The modern nine-step hero table. |
| 27 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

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

### F922 — Warlord fixtures from the oracles

Category: **faithfulness**. Every Warlord fixture the port computes agrees with
`tools/caster_records_compare.js` and `tools/caster_attack_compare.js`, or is one those skip
(off-card allies; Gods Play Dices). Remaining: take from the oracles each fixture still pending,
once its input is executed or decided, and confirm against them the fixtures the page began
computing when it published Warlord (user, 2026-11-28). Ask before a run longer than a few minutes.
- The pending fixtures wait on an unported input: heroes and Dishearten Prophecy.
  `levelThrownGateHeroCalculatedWarlord` states Champion, which an Outlander wizard cannot reach (user, 2026-11-04).
- Fixture prose still cites the deleted JavaScript port (`combat_*.js`, `combat.js`, its function
  names), mostly in `vacuity` notes of Warlord fixtures.

### F923 — Warlord sweep

Category: **other**. The CoM2 sweep's comparison with Caster.exe (F861) for Warlord.

### F962–F968 — Warlord's unported controls

Approved 2026-11-28 by the user in conversation. Category: **faithfulness**. Each row ports its
controls in `WARLORD_CONTROLS` (`Calculator/control_tables.js`, the rows `WARLORD_PORTED` lacks) or
its support-table entry (`CASTER_SUPPORT_TABLES`, `Calculator/caster_translate.js`): the
translation into engine state, the compiled reads CoM2's port already makes, every Warlord script
read of them on the click's path (`native/caster/scripts_warlord.c`), and their descriptions
(`WARLORD_DESCRIPTIONS`, `TOOLTIPS.md`). Each control's verdict and its known script reads are in
`Reference docs/Warlord control set.md` (sections 1b, 3 and 4), and the Rulings in `CLAUDE.md`
state the holders, counts and city settings. A row may split where one prompt cannot hold it.
- F966: Dishearten Prophecy (`UnitCalcPre.CAS!NOLUCKYSTAR!` block), held by a wizard who owns
  neither card's side, player 2 (user, 2026-11-28; CLAUDE.md, *Rulings*), so its `>0` test of
  the holder passes whichever card is player 0. The `>0` test is a suspected script bug
  (`Reference docs/Warlord notes for the mod author.md` §8).
- F967: the Weapon and Armor controls as the city-build Ruling's Warlord sentence states them
  (CLAUDE.md, user 2026-11-28): Warlord's support table offers Magic, Mithril, Adamantium and
  Orihalcon; the translation completes the creation city that produces the stated grant and
  refuses a card none does; the creation city's Alchemist's Guild, Sorcerer's Stone and Magic
  Perimeter controls and the Alchemist retort control are retired (*Purpose and scope*). The Warlord weapon fixtures that state
  their material through those controls (e257a44c) restate it by the Weapon control.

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

### F973 — Warlord Uphill Battle's computer side

Approved 2026-11-28 by the user in conversation. Category: **faithfulness**. The globals' Uphill
Battle (`uphillBattle`, `Calculator/fields.js`, a checkbox today) becomes a select: None, AI
attacker, AI defender, as CLAUDE.md's *Rulings* state. Its block
(`UnitCalcPre.CAS~"IF ( (A=0) %OR (D=0) )"`, ported in `native/caster/scripts_warlord.c`) gives
its bonus to the units of the named strategic side instead of testing player 0 and each unit's
owner. Retiring the checkbox's `true` needs a saved-state decision (CLAUDE.md, *Input/output
contract*).

### F974–F975 — the human's click against the computer's attack

Approved 2026-11-28 by the user in conversation. Category: **other**. Which card is player 0 is
arbitrary (CLAUDE.md, *Rulings*), so any difference between what the human's click may do and
what the computer's attack decision may do is a dependence on it. The port models the human's
click; the computer's attack path is unread. For each version, compare the two, read-only from
the reconstructions: what can be attacked and from where, the ranged or melee choice, visibility
and targeting tests, and anything else that differs. Report each difference to the user for
discussion, not a fix; where the computer's path is not reconstructed, propose a binary
reconstruction row.
- F974: MoM 1.31, CP 1.60 and CoM 1: the click handler (`0x6D1AB`, `click_image_effect`'s
  invisible-unit test at 131:0x7BF20) against the computer's unit turn (`0x8972C`) and the grid
  fill's computer-controlled branch (CP 1.60 and CoM 1, `0x9E760`, `0x9E885`).
- F975: CoM2 and Warlord: `@Ui@CombatUI`'s click (`Reference docs/Caster binary/F521.evidence.md`)
  against `AICombatTurn` (`$006D40F5`).

### F976 — do the human-attacker combat-start passes change a number

Approved 2026-11-28 by the user in conversation. Category: **other**. MoM 1.31's second
preparation pass and CoM 1's two extra rebuilds run only when the human is the strategic attacker
(`0x6B3D0`; `Reference docs/DOS reconstructed/F444.player-zero.evidence.md`, P3). They are run as
if card A's side is the human (CLAUDE.md, *Rulings*). Measure, with the port and
the instruments, whether any fixture's or matrix cell's number changes when they run for the other
side, as F444's *CoM 1 › Measurements* items 4 and 5 ask; flag any that does.

### F971–F972 — the node aura and a node combat tile

Approved 2026-11-28 by the user in conversation. Warlord accepts a Combat tile terrain of one
realm's node beside a Node aura of another realm or none. A node's tiles include its centre, and
node centres are at least distance 4 apart (`Reference docs/Caster binary/F459.11.evidence.md`,
T6/T7), so no node's centre is inside another's aura. Not established: that a node land type stands
only on a node centre (`MODDING.INI` `SeaNodeAfter` allows nodes on sea), and that the centre's
land type matches its `Nodetype`.
- F971 (**binary reconstruction**): reconstruct where `GenerateNewGame` (and any later writer)
  stores a node centre's land type, and whether a node land type can stand off a centre or on a
  centre of another realm.
- F972 (**faithfulness**): where F971 establishes it, refuse a matchup whose node-type Combat tile
  terrain's realm differs from the Node aura, with a reason naming both controls (user,
  2026-11-28: refuse once proved). Needs F971.

### F970 — CoM2 Holy Arms and Destiny

Approved 2026-11-28 by the user in conversation. Category: **documentation**. CoM2's Holy Arms
description (`COM2_GROUP15_TARGETS_LINE`, `Calculator/control_tables.js`) says it reaches units
"made … Fantastic". Destiny sets the persistent Fantastic flag (`$0059A3E3`), and Holy Arms' test
reads it (`$005A1088`, `native/caster/recalculate.c`), so a unit under Destiny is probably not
reached. Re-derive which conversions the test excludes, confirm with
`tools/caster_attack_compare.js`, and correct the line and any description sharing it.

### F961 — remaining line-number citations

Approved 2026-11-28 by the user in conversation. Category: **documentation**. Low priority.
`Calculator/presets_ranged_and_haste.js`:1752 cites `combat.c:4066` for 131:0x9996C, which is
no longer that line. Unchecked: `unitcalc.c:3336-3344` (:1956) and `unitcalc.c:3537-3552`
(:2368) in the same file, and the `.pas` line citations into `Reference docs/Caster binary/` in it
and in `Calculator/control_tables.js`. Re-derive each target and cite it by routine and address
where the reconstruction gives one, or correct the line. Comments and fixture `desc` strings only.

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

## Blocked on people

**H2** — Contact Seravy about the Bless defense term admitting no unit attack. The `EncBless`
term at `Caster.exe` `0x5966B8`-`0x596703` requires `spellid > 0` and a Chaos or Death realm, and
`ApplyAttack` passes `spellid` 0 (`0x5B28ED`), so Bless defends against no breath, gaze, touch or
other unit attack, only against Chaos and Death damage spells. The CoM 2 helptext promises breath,
gaze and touch too. Ask whether this is intended. Evidence in `Reference docs/Source
discrepancies.md` §17, which records the resolution.

**H1** — Contact Seravy about the confirmed CoM2/Warlord Blur bug: turn-relative `CGADEnemy` makes
the opposing army's Blur reduce that army's own retaliation gazes and counterattack. Record whether
it is intended and whether a future engine build should change it.
