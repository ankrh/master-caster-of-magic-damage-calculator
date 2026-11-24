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
| 1 | **F465.a.2** | Lord Liberator's research and city inputs as two globals controls. Category: faithfulness. |
| 2 | **F465.d** | Warlord `EnterCombat.CAS`'s hashed outcomes. Category: faithfulness. |
| 3 | **F465.c** | Warlord `CreateUnit.CAS`'s Chaos' Blessing Chaos Channel. Category: faithfulness. |
| 4 | **F466.b.1** | Warlord Frozen, Trapped and Buried statements. Category: faithfulness. |
| 5 | **F935** | Warlord Goblin Pox as the fixed setting the Ruling states. Category: faithfulness. |
| 6 | **F936** | Warlord off-card ally slots. Category: faithfulness. |
| 7 | **F937** | Warlord City walls and Overland defender. Category: faithfulness. |
| 8 | **F938** | What a building's `Replaces` does to the city's `Buildings[]`. Category: binary reconstruction. |
| 9 | **F940** | Widen the request cause field to 16 bits. Category: other. |
| 10 | **F467** | Warlord click, attack calls and resolution. Category: faithfulness. |
| 11 | **F939** | The records compare's answers for the combat-map draws. Category: other. |
| 12 | **F942** | The records compare's cut of `EnterCombat.CAS`'s loop for a summoned card. Category: other. |
| 13 | **F922** | Every Warlord fixture's expectation taken from the Caster.exe oracles. Category: faithfulness. |
| 14 | **F923** | Warlord sweep, as F861 was CoM2's. Category: other. |
| 15 | **F941** | The engine's call site of `OverlandEndTurn.CAS`. Low priority. Category: binary reconstruction. |
| 16 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 17 | **F270** | Source-verify Warlord's control descriptions. Category: other. |
| 18 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 19 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. Category: documentation. |
| 20 | **T8.5** | The remaining current sources' unsourced engine claims get a citation or an evidence home. Category: documentation. |
| 21 | **Q1** | Warlord: Troll roster/manual discrepancies. Category: other. |
| 22 | **Q2** | Warlord: Draconian resistance question. Category: other. |
| 23 | **Q8** | Warlord: Wraith Life Steal magnitude. Category: other. |
| 24 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 25 | **H1** | Contact Seravy about the Blur bug. |
| 26 | **H2** | Contact Seravy about the Bless defense term admitting no unit attack. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 27 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 28 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 29 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 30 | **F41.3** | The modern nine-step hero table. |
| 31 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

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
`MASTER.CAS` values Warlord changes. The F465 and F466 sub-rows follow its proposed split (user,
2026-11-20); their line ranges are file extents for sizing, and each row ports whole labels.
`Reference docs/Warlord control set.md` (F919) holds each control's verdict and the user's
answers, cited below as control-set D1–D10.

### F465 — Warlord stat side

Category: **faithfulness**. The Warlord labels on the stat side, on the shared routines, each
checked against `tools/caster_oracle.py`. Needs the interpreter arms each row's labels
use (F924–F930).

`UnitCalcPre.CAS`'s hero-only spans (78–828, 1442–1474) and the span that needs a hero (1382–1441)
are not ported. Out of scope with them: the Arcane Ward
`EncIronSkin` grant (`UnitCalcPre.CAS`:455-459, a hero ability) and item powers 83, 74 and 55
(`!NOSACRED!`, hero equipment) (F295).

**F465.a.2 — Lord Liberator's inputs.** `UnitCalcPre.CAS!NOTGOSPEL!` (ported,
`native/caster/scripts_warlord.c`) acts on the strategic defender's units and reads the strategic
attacker's research 331 (`SPELLSTATE(A,SLordLiberator)`), its home race (`HOMERACE(A)`) and
whether it owns another city of the combat city's race (`MAXCITY`, `CITYOWNER`, `CITYRACE`). The
home race is stated from the attacker card's Home race control (CLAUDE.md, *Rulings*: in Warlord a
script's read of the other card's wizard). No control states research 331, so no wizard has
researched it and the block is not reached. Remaining (user, 2026-11-24): two globals checkboxes,
one stating that the strategic attacker has researched Lord Liberator, the other that it owns
another city of the combat city's race, from which `MAXCITY` and the other cities' `CITYOWNER` and
`CITYRACE` answer (`script_MAXCITY`, native/caster/scripts.c, is a support gap).

**F465.c — `CreateUnit.CAS`'s Chaos' Blessing.** `CreateUnit_CAS` (`native/caster/scripts_warlord.c`)
ports the script with the creation-city inputs; the one block it does not execute is a creation
city's Chaos' Blessing, whose Chaos Channel (`CreateUnit.CAS~"APPLYCHAOSCHANNEL(U);"`; Doom Mastery
is absent) halts NOT_PORTED, so the `creationChaosBlessing` row is unported. Needs the
`APPLYCHAOSCHANNEL` arm (`native/caster/scripts.c`, which halts NOT_PORTED) and the user's
decision how the channel's drawn outcome is stated.

**F465.d — `EnterCombat.CAS`'s hashed outcomes.** `EnterCombat_CAS` and `CombatEndTurn_CAS`
(`native/caster/scripts_warlord.c`) port both scripts; each hashed outcome no control states halts
NOT_PORTED where it is reached. Remaining:
- The Gods Play Dices option (`SGodsPlayDices`) and the card's dice flag (`godsPlayDicesFlag`) as
  ported controls, the flag refused without the option (CLAUDE.md, *Rulings*), and the compare's
  mapping of them onto the oracle's `"game"` `options[36]` and `"hashes"` `dice`.
- With a neutral side: the controls stating the neutral options' drawn outcomes (Nodeborne Souls'
  and Cosmic Chessboard's hashed buffs, as `EnterCombat.CAS` defines them; user, 2026-11-21), the
  lair re-buff (`EnterCombat.CAS!ENDOFUNIT!+4 "IF (D<NeutralPlayerID) THEN { GOTO"` onward, whose
  `IF (BUFF=1)` writes `EncLandLink`, F295) and the lair Great Unbinding `ShowErrorText` Ruling.
- The Witches' Convent and Altar of the Moon curses' outcomes, once a control states those
  combat-city buildings.
- The neutral side itself (CLAUDE.md, *Rulings*: a side is neutral exactly when its card marks a
  neutral-only control), Unstoppable Stampede among those controls.

### F466 — Warlord requests

Category: **faithfulness**. The Warlord requests on the shared request path
(`native/caster/requests.c`), with their script tails. Needs F465.

**F466.b.1 — combat requests.** The combat controls still unported (`WARLORD_REQUEST_ROWS`,
`Calculator/control_tables.js`, holds the rest):
- The Frozen, Trapped and Buried statements (CLAUDE.md, *Rulings*: the Warlord Frozen control;
  control-set D8).

### F467 — Warlord click

Category: **faithfulness**. As F463 was for CoM2: Warlord's click, attack calls and resolution
on the shared Caster code, with the closing `RecalculateUnits` running Warlord's `UnitCalc`.
Needs F466. Confirm for Warlord, against its scripts:
- Create Undead's damage goes to the undead category as the compiled code sends it, the whole
  conventional roll, with combat healing (F226.2).
- Exorcise's extra created-undead penalty gates on `EncUndead` alone (`Combat.ApplyAttack.pas`,
  `$005B2A85`) unless a script overwrites it (F229).
- The Supernatural floor's effective-defense-below-80 gate (`Combat.ApplyAttack.pas`; F280).
- No Warlord script adds a distance test to `Rangedattackvalid` (`Caster binary/F521.evidence.md`),
  so Warlord's distance-1 ranged fixtures stay (F495).

### F935 — Goblin Pox as a fixed setting

Category: **faithfulness**. The Goblin Pox blocks are ported, but no side's slot is ever stated,
and `CombatEndTurn.CAS` clears the other side's slot from a count that cannot see the other card,
so a preparation facing a Poxbearers card is wrong. State the slots as the Goblin Pox Ruling says,
from the globals' Poxbearers control and either card's Poxbearers unit, before either preparation.

### F936 — Off-card ally slots

Category: **faithfulness**. The Goblin and Warboss count, the engineer and the Lucky Star ally
loops are ported, but the engine state holds only the two cards' units, so `allyGoblins`,
`allyWarboss`, `mechanicalExpert` and `luckyStarAlly` are unported. Add the alive, in-combat ally
units the CLAUDE.md ally Ruling describes.

### F937 — Warlord City walls and Overland defender

Category: **faithfulness**. Both controls are unported in Warlord, which leaves
`EnterCombat.CAS`'s Disrupt block and a card A that is the strategic defender unreached.

### F938 — Buildings' `Replaces`

Category: **binary reconstruction**. What a building's `Replaces` does to `Buildings[]` on the build
path is not established. The creation city states only the marked buildings and the unit's
required ones, not their prerequisites (a Paladins city counts Shrine and Monastery toward Pillar of
Faith only where they are marked). Reconstruct the build path's handling of `Replaces`; the
calculator change it implies is a separate row.

### F939 — Combat-map draw answers for the records compare

Category: **other**. The records compare states no combat-map draws, so hill, wet grassland and
frozen-sea combats stop in the oracle. Add answers for those draws so the compare reaches these
tiles.

### F940 — Request cause width

Category: **other**. `CasterRequest.cause` is a byte and the request causes reach 255 (Bless), so a
cause inserted mid-list moves CoM2's. Widen the field to 16 bits.

### F941 — `OverlandEndTurn.CAS`'s call site

Category: **binary reconstruction**. Reconstruct the engine's call of the `OverlandEndTurn` script,
to replace the oracle's convention for it.

### F942 — Summoned cards in the records compare

Category: **other**. The records compare's per-script cut does not yet cover `EnterCombat.CAS`'s
loop for a Combat Summoned card, so those cards cannot be compared.

### F922 — Warlord fixtures from the oracles

Category: **faithfulness**. Every Warlord fixture's expectation was written for the deleted
JavaScript port. Take each from `tools/caster_oracle.py` or `tools/caster_attack_oracle.py`, and
restate or retire the fixtures the oracles cannot state. Ask before a run longer than a few
minutes. Known cases:
- `psychoForceWarlord`, `levelBonusAfterUpgradedExplosiveWarlord`,
  `levelThrownGateBaseRecordWarlord` and `levelThrownGateHeroCalculatedWarlord` state Champion,
  which an Outlander wizard cannot reach (user, 2026-11-04).
- `raiseDeadOverridesUndeadWarlord` expects 8.0, its CoM2 twin's value before F860 found that
  `GetReviveTargets` refuses a Fantastic target (`$005BF27C`) (F883).
- `bloodsuckerBasicMeleeWarlord`, `bloodsuckerRangedWarlord` and siblings cite code that is gone
  (F540).
- `rustStripsMagicWeaponWarlord` and `rustPreservesGolemItemProtectionWarlord` contradict the Rust
  deviation (CLAUDE.md, *Deliberate deviations*: Warlord's Rust is its compiled curse alone).
- Obsolescence Rearmament has no damage fixtures yet: Xenoveterinary Armorclad on a Fantastic unit
  and Beam Weapons on a mechanical unit.
- `frozenFlyingDefenderCoM2`, a CoM2 fixture on the shared path, stops in the oracle: Ice Bolt's
  `DamageSpell` draws inside it. Whether this predates F466.b.1's change is not confirmed.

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

### F344 — city resource range for the resource counts

Approved 2026-09-22 by the user in conversation, from T03. Category: binary reconstruction (Method
B). Low priority. `OREINRANGE`'s range, the city catchment, is compiled behaviour no reconstruction
covers; the Nightshade (UI up to 99) and Power minerals (unbounded) counts therefore accept every
non-negative integer. Reconstruct the range from `CASTER.EXE`, then bound both controls with a
stated saved-state migration for values above it.

## Structure and duplication

### T8 — Give the code's unsourced engine claims a citation or an evidence home

*Category: documentation.* Run `node tools/comment_citation_census.js` before each pass;
its current flags cover the port and combat-resolution sources, including code documentation
that makes no engine claim. Read each block to distinguish those cases. A source pointer makes
a claim inspectable; an adjacent provenance anchor is needed for the provenance audit to see it.
Use `tools/comment_quotation_check.js` on the sources triaged and inspect every missing quote.

**T8.5**: the remaining current sources.
Re-measure the population rather than carrying counts or file lists from the deleted derivation
system. Missing binary evidence is filed through the project's reconstruction procedure,
not supplied by an inferred formula.

### F270 — The tooltip system is overhauled

*Category: other.* Low priority and deliberately late, on the user's 2026-09-07 ruling.
Nothing depends on this rewrite.

Write and source-verify Warlord's control descriptions in its control table
(`Calculator/control_tables.js`) against its sources, as CoM2's were. Drafts
are the `tooltip` prose `ABILITY_DEFS` and `ENCHANTMENT_DEFS` carried at `92ac007`.
Wall of Darkness's compiled test is `Caster binary/F901.evidence.md`'s; Warlord's scripts are
checked against it. The Rust tooltip's "Not modeled: loss of permanent enchantments" is false
where the port clears permanent enchantments (F335); re-derive what Rust now models.
Keep calculated-output and rider
chains sourced from the port's write logs through `formatChainByCause` and
`formatWriteChainTooltip` (`Calculator/ui_card.js`).
Use `TOOLTIPS.md` as the wording reference, re-checking claims
against the current execution path and its sources.

Do not recreate per-control wording snapshots. UI presentation validation follows `TESTS.md`.

## Roster and documents

### F115 — Name the 44 Warlord spell ids the roster renders as `Spell#N`

44 of the 50 spell ids the Warlord roster uses have no display name, so 95 `Spellcaster=` entries in
`units_warlord.js` read like `Spell#260x3`. `SPELL_NAMES` in both roster generators lists six (Web,
Fireball, Doom Bolt, Healing, Raise Dead, Summon Demon); a miss renders the record's own id verbatim.
Nothing in `Calculator/` reads the value — only `tools/generate_com2_unit_roster.py` displays it — so
this is roster-document quality, not a calculation defect. `MASTER.CAS` is the numeric id map
(`S<Name> = <id>`) and `DESC.INI` carries the display spellings; transcribe both and reconcile them,
since the six existing entries use display names. Regeneration must move only these strings.

### F292 — The modern blade/wind records have no group/location table

Category: **documentation**.

C08.D transcribed the DOS `SPELLDAT.LBX` rows for its records. Do the same for the modern
`spells.ini` rows behind Guardian Wind, both Flame Blade records and Fiery Fury — group, casting
location and enchantment id per build — in the CoM2 reference docs.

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
