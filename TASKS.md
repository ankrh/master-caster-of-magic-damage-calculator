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
| 1 | **F951** | Warlord Buried refused on a Wall square under intact walls. Category: workaround. |
| 2 | **F952** | CoM2 offers Buried. Category: faithfulness. |
| 3 | **F465.d.1** | Where Caster.exe puts a lair's or node's defenders at combat entry. Category: binary reconstruction. |
| 4 | **F465.d.2** | Which neutral stack a neutral card states. Category: decision. |
| 5 | **F465.d.3** | The Warlord neutral side, player 15. Category: faithfulness. |
| 6 | **F465.d.4** | The neutral options' hashed outcomes. Category: faithfulness. |
| 7 | **F943** | The Warlord creation city runs `refreshreplacedbuildings`. Category: faithfulness. |
| 8 | **F945** | Warlord Ally has Wind Walking. Category: faithfulness. |
| 9 | **F944** | The matrix's fixed settings that derive from both cards are decided per pair. Category: other. |
| 10 | **F948** | The preset-equivalence gate's single-value test under a scope without CoM2. Category: other. |
| 11 | **F922** | Every Warlord fixture's expectation taken from the Caster.exe oracles. Category: faithfulness. |
| 12 | **F947** | Summoned cards in the attack compare. Low priority. Category: other. |
| 13 | **F923** | Warlord sweep, as F861 was CoM2's. Category: other. |
| 14 | **F946** | River tiles in the records compare. Low priority. Category: other. |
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
`MASTER.CAS` values Warlord changes. The F465 sub-rows follow its proposed split (user,
2026-11-20); their line ranges are file extents for sizing, and each row ports whole labels.
`Reference docs/Warlord control set.md` (F919) holds each control's verdict and the user's
answers, cited below as control-set D1–D10.

### F951 — Warlord Buried on a Wall square under intact walls

Category: **workaround**. After the user merges the `PROPOSALS.md` entry that refuses a Warlord
Buried control on a unit whose City position is Wall under intact City walls (user, 2026-11-25),
replace `run_statement`'s support gap for that case (`native/caster/requests.c`, the Buried arm)
with the refusal, its reason naming Buried and City walls. Damaged walls state the broken segment
(`Reference docs/Caster binary/F950.evidence.md`; `F856.3.evidence.md`, `$005CB738`).

### F952 — Buried in CoM2

Category: **faithfulness**. The user wants CoM2 to offer Buried (user, 2026-11-25; the CoM2
control set). CoM2's `SpellCracksCall.CAS` buries only a hero or `BASEFANTASTIC` unit its 25% roll
hits, after 21 irrecoverable damage, and skips a merging, flying or Non-Corporeal unit. Its
consequences that reach the click are in `Reference docs/Caster binary/F950.evidence.md`:
`Dealdamage`'s irrecoverable merge and `CombatEndTurn`'s moves and attacks store, which refuses a
Buried attacker's click as the movement Ruling's ported stores do. Propose the CoM2 Ruling (the
Warlord Trapped/Buried proposal's counterpart), then port the control on the shared
`run_statement` path, refused where the script's tests would not bury the unit.

### F465 — Warlord stat side

Category: **faithfulness**. The Warlord labels on the stat side, on the shared routines, each
checked against `tools/caster_oracle.py`. Needs the interpreter arms each row's labels
use (F924–F930).

`UnitCalcPre.CAS`'s hero-only spans (78–828, 1442–1474) and the span that needs a hero (1382–1441)
are not ported. Out of scope with them: the Arcane Ward
`EncIronSkin` grant (`UnitCalcPre.CAS`:455-459, a hero ability) and item powers 83, 74 and 55
(`!NOSACRED!`, hero equipment) (F295).

**F465.d.1 — lair and node garrisons at combat entry.** Category: binary reconstruction. Where
Caster.exe puts a lair's or node's defending units at combat entry, and whether the combat tile's
unit list (`NOFUNITSONTILE`, `UNITONTILE`) includes them. This decides `NEUTRALUNITINSTACK`
(`EnterCombat.CAS~"NEUTRALUNITINSTACK=0;"`) and so whether the lair block
(`EnterCombat.CAS!ENDOFUNIT!+4 "IF (D<NeutralPlayerID) THEN { GOTO"` up to
`EnterCombat.CAS!NONEUTRALREAPPLY!`) can run on a neutral card's unit. The tile-loop Ruling
(CLAUDE.md, *Rulings*: the loop visits the two cards' units) puts a neutral card's unit in the
list, which skips the block.

**F465.d.2 — which neutral stack a neutral card states.** Category: decision. (a) A lair or node
garrison not in the tile's list, so the lair block runs on it, and the tile-loop Ruling is amended;
(b) a stack on the tile, so the lair block is unreachable, its controls are not offered and the
`ShowErrorText` Ruling's "In Warlord one is reachable" is corrected; (c) a card control states
which. After F465.d.1.

**F465.d.3 — the neutral side.** Category: faithfulness. The neutral side as player 15 (CLAUDE.md,
*Rulings*: a side is neutral exactly when its card marks a neutral-only control): Khan the
Conqueror and Unstoppable Stampede ported as game options, which mark the side neutral; owner,
`ATTACKER()` and `DEFENDER()` stated as 15 in the translation; the wizard-holding controls refused
on a neutral side; two neutral sides an invalid matchup; the records compare's mapping for player
15. After F465.d.2.

**F465.d.4 — the neutral options' outcomes.** Category: faithfulness. Nodeborne Souls'
combat-enchantment hash (`EnterCombat.CAS!NOTSIEGE!` up
to `EnterCombat.CAS!NODEISSOULESS!`), then, as F465.d.2 decides, the lair block's controls:
Nodeborne Souls' and Cosmic Chessboard's hashed buffs (user, 2026-11-21), the lair dice and the
lair Great Unbinding `ShowErrorText` refusal. After F465.d.2 and F465.d.3.

### F943 — `refreshreplacedbuildings` in the Warlord creation city

Category: **faithfulness**. `casterCreationCity` (`Calculator/caster_translate.js`) stores only the
required and marked buildings. The engine runs `@City@refreshreplacedbuildings` (`$00534E60`)
before each production step (`Reference docs/Caster binary/F938.evidence.md`), so the stated city
also holds, at 2, each building a stated one replaces, by that routine's id order. Port it and run
it on the stated city, check whether `CreateUnit.CAS` reads a building this exposes, and drop or
migrate a control it makes redundant.

### F945 — Warlord Ally has Wind Walking

Category: **faithfulness**. Port the control in Warlord (CLAUDE.md, *Rulings*: the Ally has Wind
Walking control in CoM2 and Warlord, and the ally loop Ruling): the compiled water participation
test, as in CoM2, and its visit in `UnitCalc.CAS`'s Wind Walking count, which decides whether a
Sailing unit is lifted.

### F944 — the matrix's fixed settings per pair

Category: **other**. `buildMatrixCache` (`Calculator/ui_matrix.js`) builds one context from
position-only card states, so a fixed setting a Ruling derives from both cards (Goblin Pox; the
other card's retorts and home race, `casterOtherCardWizard` in `Calculator/caster_translate.js`)
cannot differ per pair, and a state without `abilities` makes `casterOtherCardWizard` throw.
Before the Warlord matrix is enabled.

### F948 — the preset-equivalence gate under a scope without CoM2

Category: **other**. `tests/preset-equivalence-gate.spec.js`'s "no card-state or globals field is
compared at one single value" fails under a `UI_TEST_VERSION` that leaves out CoM2, with or without
the F465.d changes: no fixture in scope varies `eternalNightOthers`, the Spell Wards, Good Moon,
Flying Fortress and others. Confirm the cause, then fix the test's scoping.

### F941 — `OverlandEndTurn.CAS`'s call site

Category: **binary reconstruction**. Reconstruct the engine's call of the `OverlandEndTurn` script,
to replace the oracle's convention for it.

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
  `DamageSpell` draws inside it. Whether this predates commit 9c5fb054's change is not confirmed.

### F923 — Warlord sweep

Category: **other**. The CoM2 sweep's comparison with Caster.exe (F861) for Warlord.


### F947 — summoned cards in the attack compare

Category: **other**. Have `tools/caster_attack_oracle.py` and `tools/caster_attack_compare.js`
state a Combat Summoned card's unit as made by its side's combat summon after combat entry, so the
click compare reaches summoned cards; the records compare already checks their preparations. After
F922.

### F946 — river tiles in the records compare

Category: **other**. The records compare states a lone River or River Start combat tile, and
`GenerateCombatTerrain` raises at `$540EFA` (an unimplemented `RaiseException` in the oracle), so
these combats stop. Find the raise, then state the river neighbours a river tile needs, or rule on
them.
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
- Add (F952, user 2026-11-25): Buried, a statement that the other side's Cracks Call buried the
  unit (`Caster binary/F950.evidence.md`).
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
