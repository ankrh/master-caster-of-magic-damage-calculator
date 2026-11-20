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
| 1 | **F919** | Warlord control set, as F850 was CoM2's. Category: decision. |
| 2 | **F920** | Warlord's Rulings, F864's first-round questions among them. Category: decision. |
| 3 | **F921** | Warlord groundwork: wasm build, INI data, unit types and a support table running a bare roster card through both script hooks. Category: faithfulness. |
| 4 | **F924** | Method B: the script interpreter's `GOTO`, `FOR`/`NEXT` and `LOOP`/`ENDLP`. Category: binary reconstruction. |
| 5 | **F925** | Method B: `GETSTAT` and every `SETSTAT` selector but 26, with the ability-strength forms. Category: binary reconstruction. |
| 6 | **F926** | Method B: `GETENCHANTMENTFLAG`, `GETCOMBATENCHANTMENTFLAG`, `GETOLENCHANTMENTFLAG`, `SETOLENCHANTMENTFLAG`. Category: binary reconstruction. |
| 7 | **F927** | Method B: `HASCOMBATGLOBAL` and `SETCOMBATGLOBAL`. Category: binary reconstruction. |
| 8 | **F928** | Method B: the interpreter's unit and combat queries. Category: binary reconstruction. |
| 9 | **F929** | Method B: the interpreter's wizard and game queries. Category: binary reconstruction. |
| 10 | **F930** | Method B: the interpreter's state-changing statements. Category: binary reconstruction. |
| 11 | **F465.a.1** | Warlord `UnitCalcPre.CAS` lines 1–77 and 829–1205 ported. Category: faithfulness. |
| 12 | **F465.a.2** | Warlord `UnitCalcPre.CAS` lines 1206–1381, 1475–1792 and 1819–1915 ported. Category: faithfulness. |
| 13 | **F465.b.1** | Warlord `UnitCalc.CAS` lines 1–104, 157–360, 438–673 and 1215–1294 ported. Category: faithfulness. |
| 14 | **F465.b.2** | Warlord `UnitCalc.CAS` lines 674–1214 ported. Needs F920. Category: faithfulness. |
| 15 | **F465.b.3** | Warlord `UnitCalc.CAS` lines 1295–1659 ported. Category: faithfulness. |
| 16 | **F465.c** | Warlord `CreateUnit.CAS` and `Settler.CAS` blocks and the city-build Ruling. Category: faithfulness. |
| 17 | **F465.d** | Warlord `EnterCombat.CAS` and `CombatEndTurn.CAS`. Needs F920. Category: faithfulness. |
| 18 | **F466.a.1** | Warlord overland requests and `OLSpell.CAS`'s non-summon blocks. Category: faithfulness. |
| 19 | **F466.a.2** | Warlord `OLSpell.CAS` overland summons. Only if F919/F920 state overland-summoned cards. Category: faithfulness. |
| 20 | **F466.b.1** | Warlord combat requests and `COSpell.CAS`'s non-summon, non-damage blocks. Category: faithfulness. |
| 21 | **F466.b.2** | Warlord `COSpell.CAS` combat summons, for Combat Summoned cards. Category: faithfulness. |
| 22 | **F466.b.3** | Warlord `COSpell.CAS` direct-damage spells. Only if F919 offers them. Category: faithfulness. |
| 23 | **F466.c** | Warlord conversions. Category: faithfulness. |
| 24 | **F467** | Warlord click, attack calls and resolution. Category: faithfulness. |
| 25 | **F922** | Every Warlord fixture's expectation taken from the Caster.exe oracles. Category: faithfulness. |
| 26 | **F923** | Warlord sweep, as F861 was CoM2's. Category: other. |
| 27 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 28 | **F270** | Source-verify Warlord's control descriptions. Category: other. |
| 29 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 30 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. Category: documentation. |
| 31 | **T8.5** | The remaining current sources' unsourced engine claims get a citation or an evidence home. Category: documentation. |
| 32 | **Q1** | Warlord: Troll roster/manual discrepancies. Category: other. |
| 33 | **Q2** | Warlord: Draconian resistance question. Category: other. |
| 34 | **Q8** | Warlord: Wraith Life Steal magnitude. Category: other. |
| 35 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 36 | **H1** | Contact Seravy about the Blur bug. |
| 37 | **H2** | Contact Seravy about the Bless defense term admitting no unit attack. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 38 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 39 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 40 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 41 | **F41.3** | The modern nine-step hero table. |
| 42 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

## Warlord port

Approved 2026-11-20 by the user in conversation. The rows below take over the Warlord rows filed
before the port started. Their pointers were written against the deleted JavaScript port; a
pointer into that port is a lead only, and every claim is re-derived from the scripts and the
binary. Each script label is ported as CLAUDE.md's *Architecture* says: one function per label,
called from the compiled site that runs it. Every unbalanced `IF` a row ports is read by the
CLAUDE.md bracket ruling (`Reference docs/Script source/Unbalanced IF conditions.md`, whose
Readings table, F374's, is a lead). Candidates found earlier: `UnitCalc.CAS`:134 and :626,
`UnitCalcPre.CAS`:881, :1567, :1611 and :1821, `COSpell.CAS`:56 and :669, `CombatEndTurn.CAS`
(F376); `UnitCalc.CAS`:134 is hero-only.

`Reference docs/Script source/Warlord script census.md` (F918) lists the scripts the click's path
runs, their call sites, labels and extents, the interpreter arms they use, and the INI and
`MASTER.CAS` values Warlord changes. The F465 and F466 sub-rows follow its proposed split (user,
2026-11-20); their line ranges are file extents for sizing, and each row ports whole labels.

### F919 — Warlord control set

Category: **decision**. As F850 decided CoM2's (*CoM2 control set* below): a table, from
`WARLORD_CONTROLS` (`Calculator/control_tables.js`), of each control to drop, keep, add or move,
with its source, presented to the user. It decides:
- The heroes-only controls, and the controls CoM2 dropped because no click reads them; re-check
  each against Warlord's scripts.
- Bad Moon, Good Moon and Nature Conjunction (F380) and Spell Ward (F381) to the globals frame,
  as CoM2's moved. Blur to the globals frame as the tactical defender's army Blur, the tooltip
  stating the `CGADEnemy` bug (F378, user 2026-09-24; H1).
- The `wallOfFireBoost` mark goes, the Wall of Fire and Overland defender globals stating it;
  propose deleting CLAUDE.md's exception for it (*Input/output contract*).
- Breakthrough's checkbox (F334): whether Warlord's saved states holding `melee`/`meleeDef`/`none`
  get a migration.
- `cloudOfShadow` on Warlord once its reader is confirmed (user, 2026-09-29, from F485).
- Tactical Drill [221] and Discipline [271] input semantics, including whether Tattoo Magic is
  researched for the overland route (C13.b); their implementation is F466's.
- New controls: Water Walking, `EncWaterWalking` to `U.waterwalking` (`$0059E6A1`, F365);
  Clairvoyance granting `U.forester` (`$005A18AA`, F366); the Baray city, type-219 creation and
  city-defender Water Walking (F367); the Air Support Doctrine drone summon (spell 380, unit 364),
  which clears the drone's Fantastic flag before its Pillar and Lava blocks (`OLSpell.CAS`:181-230,
  :325-348; `COSpell.CAS`:208-257, :352-375; F364).
- Obsolescence Rearmament (F345). User instruction, quoted: "don't add a Obsolescence Rearmament
  input but file a task with low priority to evaluate whether we should model it or not". The
  `OverlandEndTurn.CAS` upgrade pass behind `STObsolescenceRearmament` grants Armorclad, Heat
  Power Engine, Magitek Science, Temporal Engineering and Xenoveterinary's Armorclad arm, and a
  permanent Frenzy under Pneuma Reactor. Present the options, an input stating the research or a
  ruling that the fresh-unit convention excludes the end-of-turn pass, with what each moves.

### F920 — Warlord's Rulings

Category: **decision**. Each CLAUDE.md Ruling that names CoM2 alone states nothing for Warlord.
For each, establish whether Warlord's scripts change what it decides, and propose Warlord's
Ruling in `PROPOSALS.md`. Also:
- F864 (approved 2026-10-25): which half-turn of round 1 the click is in, which decides
  Irresistible Charge and the first-turn sneak-attack, Stasis and lifted-ship effects
  (`COMBATACTIVESIDE`, `COMBATTURN`, `SNEAKATTACK`; `EnterCombat.CAS`:24-48; Irresistible
  Charge, `UnitCalcPre.CAS`:1426, sits behind `HEROINCOMBAT` and waits for heroes); and `EnterCombat.CAS`'s outcomes hashed from `BASETURN`, the combat
  tile and the unit's slot (Great Unbinding, Time Stop, Gods Play Dices, the city curses), which
  the calculator cannot know. F829's leads: the click falls in card A's side's active turn; a
  Ruling in the spirit of the landed-curse Ruling. `tools/caster_oracle.py` runs no
  `CombatEndTurn` for Warlord until this is decided.
- Whether the caster of the globals frame's combat enchantments matters in Warlord; bring it to
  the user if it does (user condition, 2026-09-29).
- Cross-side state a card supplies: Great Unbinding's own-side exemption (`UnitCalcPre.CAS`:
  1362-1382, `HASGLOBAL(W,GEGreatUnbinding)`; user fact 2026-09-23, "Both wizards can have great
  unbinding"), and a Goblin Poxbearers card, type 358, raising its own side's `CGGoblinPox`
  (`UnitCalc.CAS`:259-264), which Goblin Pox opens on either side's global.
- The Outlander wizard: it has no spellbooks, so no Crusade (`EnterGame.CAS`, `EcoSkill.CAS`).
- The master variables the path reads and off-path scripts write (the census's table):
  `OVERLANDACTIVEPLAYER`, which several `UnitCalcPre.CAS` blocks test; the global-enchantment
  counts; `TACTICALCOMBAT`, `COMBATTURN`, `COMBATACTIVESIDE`, `SNEAKATTACK`; the terrain flags.
- The `SCORINGOPTION` game options the scripts read (Khan the Conqueror, Uphill Battle, Gods Play
  Dices, Nodeborne Souls, Unstoppable Stampede, Strategic Combat).
- `RND` in `UnitCalc.CAS`'s combat-map terrain rewrite and in `CombatEndTurn.CAS`; whether a
  `COMBATTURN=0` recalculation precedes the click.
- `CombatEndTurn.CAS`'s `DEALCOMBATDAMAGE` and `COMBATHEAL` before the click, as CoM2's
  `CETProcess` damage and heals are taken as not firing.
- Which units the scripts' combat-tile loops visit, and Tactical Retreat's `W<>0` player-0 test.

### F921 — Warlord groundwork

Category: **faithfulness**. Warlord's own wasm build of the Caster module, the generators of its
INI data and unit types from Warlord's sources (`Unit rosters/Warlord mod unit data/UNITS.INI`
and the Warlord script set), and a Warlord support table (`Calculator/caster_translate.js`) that
prepares a roster card with no requests through `RecalculateUnits` with both script hooks
calling empty label functions. A custom card's Warlord keys follow CoM2's custom-card Ruling and
`Reference docs/Caster binary/CoM2 custom-card keys.md`; record where Warlord's `UNITS.INI`
differs. Warlord's `MODDING.INI` raises `MaxCombatEnchantment` from 16 to 33 (the port's
`VAR_MAXCOMBATENCHANTMENTS` is 16, `native/caster/caster_native.h`) and `MaxSpells` from 236 to
400; its `MASTER.CAS` defines 1187 names to CoM2's 741 and changes eleven values
(`EncDiscipline` 56 to 87, `SFlameBlade` 86 to 281), while `CASTER_NATIVE_SCRIPT_CONSTANTS`
(`Calculator/caster_abi.js`) holds CoM2's. Each version gets its own. No requests and no click.

### F465 — Warlord stat side

Category: **faithfulness**. The Warlord labels on the stat side, on the shared routines, each
checked against `tools/caster_oracle.py`. Needs F921 and the interpreter arms each row's labels
use (F924–F930).

`UnitCalcPre.CAS`'s hero-only spans (78–828, 1442–1474), the span that needs a hero (1382–1441)
and the strategic-combat span (1793–1818) are not ported. Out of scope with them: the Arcane Ward
`EncIronSkin` grant (`UnitCalcPre.CAS`:455-459, a hero ability) and item powers 83, 74 and 55
(`!NOSACRED!`, hero equipment) (F295).

**F465.a.1 — `UnitCalcPre.CAS` 1–77 and 829–1205.** The hook plumbing, the enchantment guards,
Fiery Fury, Insulation, Discipline, Divine Protection, Land Link, Zombie Mastery, the Outlander
blocks, the stack loop, Berserk, Conjuring Pact, Uphill Battle and Lucky Star. Items:
- Discipline: the calculated new flag maps to the old one before the compiled consumer
  (`UnitCalcPre.CAS`:858-859; C13.b).
- Conjuring Pact's early hook (`UnitCalcPre.CAS`:1131-1141): Fantastic units receive base combat
  Creature Binding, others To Hit and To Block penalties (C13.c; the cast is F466.b.1's).
- Explosive adds +2 ranged to a unit with no ranged attack (`UnitCalcPre.CAS`:1066-1080);
  establish what the engine does with it (F360).

**F465.a.2 — `UnitCalcPre.CAS` 1206–1381, 1475–1792 and 1819–1915.** Domain of Enchanter through
Great Unbinding, Rage through the city and Tactician blocks, Eye of Heaven, and the overland tail.
Items:
- Poor Vision requires the unit's own wizard not to hold Eternal Night (`!NOBLOODANDIRON!+5`);
  settle whether `ETERNALNIGHTCOUNT` counts every wizard or the opponents only (F286).
- The stacked-Prayer arm writes `SRanged`/`SRangedBuff` as well as attack, defense and resistance
  (`UnitCalcPre.CAS!NORAGE!+9`; F285).

**F465.b.1 — `UnitCalc.CAS` 1–104, 157–360, 438–673 and 1215–1294.** The non-hero effects shared
by overland and combat, and the combat enchantment effects up to Tactician and Sacred Ancient.
Items: the Tactician gate (`UnitCalc.CAS`:626, an unbalanced `IF`; F350 kept it as the card's mark
alone); the heavy-unit block, types 189/260/261/331 with calculated Flying lose it and gain Thrown
+1 (`UnitCalc.CAS`:1270-1282, after Hurricane's Flying clear; F359).

**F465.b.2 — `UnitCalc.CAS` 674–1214.** First-turn Lifted Ship and sneak attack, the combat-map
terrain rewrite, and Hillfort, Moats and Baray. Needs F920: whether a `COMBATTURN=0`
recalculation precedes the click, and the Ruling for its `RND` cells.

**F465.b.3 — `UnitCalc.CAS` 1295–1659.** The overland override, the combat override (Outlander,
State of Rot, Eye of Heaven, Blaze of Glory, Beat of Swiftness, Submarine, Hierophany, Trap, Red
Button) and Tactical Retreat (`DEALCOMBATDAMAGE`). Items:
- Beat of Swiftness's `%R` rounds half up for values >= 0 and truncates negatives toward 0
  (`Caster binary/F854.3b.evidence.md`:64-67).
- Hierophany's immunity and ability strip (`UnitCalc.CAS`:1547-): the Undead and Animated grants
  must not run after it unless the engine runs them after it (F372).

**F465.c — `CreateUnit.CAS`, `Settler.CAS` and the city-build Ruling.** The Warlord half of the
city-build Ruling (formerly F415). Items:
- A Settlers card built in a stated city runs the settler script (`TurnToSettler` `$005A8B67`,
  which reads the binary's `SettlerScript` key); the port halts on that branch
  (`native/caster/units.c`:110).
- Altar of the Sun and Alumni of Academy under the city-build rulings: Holy Mother by type id 323,
  the Settlers `<>44` term, Fantastic units not city-built (F352; F340 filing A, F341 filing B).
- Wild game on a generic card: the only type whose `RNG>0` test the race conversion changes is 37
  in a Dark Elf city (F353).
- Pillar of Faith on a generic card runs native; Military Workshop's branch reads the converted
  ranged type (F354).
- Pillar of Faith: eleven `FAITH=FAITH+1` terms, so 0..11, and a city holding k of Altar of
  Storm, Altar of the Sun, Altar of the Moon and Basilica has faith of at least k. User decision:
  saved states above 11 halt on restore, with no migration (F382).
- The Sapiens-label overwrite in every unique-building block (F361).
- The `GOTO` past the Lava Smelter block after a unique racial building; under `races.ini` the
  combination may be unreachable, in which case say so (F342).
- Midget Submarine's creation-time `EncInvisibility` (`CreateUnit.CAS`:233-235; F373).
- A Necropolis-built unit's permanent `EncUndead` and `EncWraithForm` (`COSpell.CAS`:481,
  `CreateUnit.CAS`:745; F299).

**F465.d — `EnterCombat.CAS` and `CombatEndTurn.CAS`.** Needs F920. Items: `EnterCombat.CAS`:527
writes `EncLandLink` under `IF (BUFF=1)` (F295), in the neutral-lair re-buff that runs only for
`D>=NeutralPlayerID` (`EnterCombat.CAS`:464), so unreachable while card B's side is player 1.

### F466 — Warlord requests

Category: **faithfulness**. The Warlord requests on the shared request path
(`native/caster/requests.c`), with their script tails. Needs F465.

**F466.a.1 — overland requests.** `OLSpell.CAS`'s head counters, 63–143, 487–500, 579–596,
797–838 and 1108–1173: Stasis, Tattoo Magic permanence, Tactical Drill, Spirit Link, Rebuild,
Chaos Channels, Transmute Equipment, Vampirism and the global-count recount. Items:
- The base `EncTransmuteEquipment` grant `CreateUnit.CAS` makes "to prevent redundent
  enchantment", against a duplicate test that reads only the overland and combat layers:
  establish whether it refuses a Transmute Equipment cast (F283).
- Group 15, `SGUnitBuffNormalUnit`, refuses a permanently Fantastic target
  (`$0053DC9A`/`$0053DCC5`, `F264.1.evidence.md`): fixtures for the refusal and its admitted
  sibling for Flame Blade [281], Destiny/Apotheosis [229] and Transmute Equipment [264] (F293).
- Discipline's overland route, `OLSpell.CAS`:68-140, which writes generic Discipline and clears
  the old overland flag under Tattoo Magic (C13.b).
- Destiny/Apotheosis step labels use Warlord's name (F335).
- `OLSpell.CAS`:800-813's `SChaosChannels` arm, condition `IF (HASGLOBAL(W,GEDoomMastery) THEN {`,
  on the branch the bracket ruling selects (F374's reading, accepted 2026-09-24: the ELSE copy
  at :808-811), and whether Warlord's Chaos Channels has a single outcome (F375, F371).

**F466.a.2 — overland summons.** `OLSpell.CAS` 179–486 (Air Support Doctrine) and 839–920
(Floating Island, Earth Elemental). Only if F919 or F920 states overland-summoned cards
(F364 is F919's); the Air Support Doctrine text is `COSpell.CAS`'s 180–486, so it may share a
port with F466.b.2.

**F466.b.1 — combat requests.** `COSpell.CAS`'s head counter, 514–747 and 1616–1718: the five
combat super-globals, the five Power spells, Focus Magic, Revenant, Hierophany, Rust, the Tactical
Retreat flags and the Raise/Animate Dead recount. Items:
- Conjuring Pact [343] (`SpellTypeGroup=13`, combat, `EnchantmentID=94`, `Custom=True`,
  `NonMagic=True`), joined to the base combat flag F465.a.1's hook reads (C13.c).
- Power of Nature writes `EncLandLink` and `EncIronSkin` on `TU` (`COSpell.CAS`:573, :575);
  whether the compiled code runs it once per unit is not established;
  Power of Death writes `EncWraithForm` (`COSpell.CAS`:627) (F295, F299).

**F466.b.2 — combat summons.** `COSpell.CAS` 1–513: the combat summons, Budding, Earth Elemental
and Air Support Doctrine, which `CombatSummonUnit` (`$005CC3C9`) runs for a Combat Summoned card.

**F466.b.3 — direct-damage spells.** `COSpell.CAS` 748–1607. Only if F919 offers them: a damage
spell cast before the click is the card's Damage Taken.

**F466.c — conversions.** Items:
- Animate Dead's cast is compiled (`Caster binary/F856.1.evidence.md`) and ported for CoM2;
  Warlord's `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`. The only
  `SETCOMBATENCHANTMENTFLAG …EncAnimated` in a shipped script is `SpellMysticSurge.CAS`:33, a
  random grant the Mystic Surge deviation leaves unmodelled (C05.c.M, C05.d.M).
- Apotheosis beside a Chaos Channels mark, after F466.a.1 ports the `SChaosChannels` arm (F375).
- Persistent stores inside every recalculation bear on the Undead conversion's order:
  `UnitCalc.CAS!NOCOLOSSALSTRENGTH!`'s Vampirism block writes base `EncUndead`, and
  `UnitCalcPre.CAS`'s Domain of Enchanter and Conjuring Pact blocks write base flags.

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

### F923 — Warlord sweep

Category: **other**. The CoM2 sweep's comparison with Caster.exe (F861) for Warlord.

## CoM2 control set

Decided by the user 2026-10-25 (F850), from `COM2_CONTROLS` (`Calculator/control_tables.js`);
its effects are implemented. `COM2_CONTROLS` holds
every decision below; a row whose effect is not executed is unported. CoM2's stat
scripts do not run (`UnitCalc.CAS` begins with `HALT`), so compiled code decides. Re-derive each
effect; citations are under `Reference docs/Caster binary/`.
- Drop: Charmed (hero-only, `Combat.ResolutionHelpers.pas`:114–116); Cold Immunity (read only
  against a Cold spell, `Combat.ResolutionHelpers.pas`:209, and an attack passes none); the
  Guiding Beacon, Prayermaster, Divine Barrier, Soul Linker and Leadership auras (heroes supply
  them, `Units.RecalculateUnits.pas`:2811); Dark Force (an item power).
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
  select of the combat square's aura (user, 2026-11-04; the Ruling is in `PROPOSALS.md`); Wall of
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

### F924 — control-flow statements

`GOTO`, `FOR`/`NEXT` and `LOOP`/`ENDLP`, including a `GOTO` to a label inside a `FOR` loop, which
the one-function-per-label port must express.

### F925 — `GETSTAT` and `SETSTAT`

`GETSTAT` and every `SETSTAT` selector but 26 (about 115), the four-argument `GETSTAT` and
five-argument `SETSTAT` ability-strength forms, and selectors 100-119 (`UnitT.custom`) with the
per-recalculation copy of `custom` into the calculated `Units[]` record, which address-backs
Custom2 (Lord of Storm, F351), Custom19 (Warlord Mechanical), Custom13 and Custom17 (formerly
F387). Likely splits by selector range.

### F926 — enchantment-flag arms

`GETENCHANTMENTFLAG`, `GETCOMBATENCHANTMENTFLAG`, `GETOLENCHANTMENTFLAG` and
`SETOLENCHANTMENTFLAG`.

### F927 — combat globals

`HASCOMBATGLOBAL` and `SETCOMBATGLOBAL`, with `SETCOMBATGLOBAL`'s side mapping.

### F928 — unit and combat queries

`BASEFANTASTIC`, `FANTASTIC`, `ISHERO`, `INCOMBAT`, `ALIVE`, `ATTACKER`, `DEFENDER`,
`COMBATX`/`COMBATY`/`COMBATP`, `CITYONTILE`, `NOFUNITSONTILE`, `UNITONTILE`, `MAXUNIT`,
`GETDAMAGE`, and `GETHEAB` and `GETITEMPOWER`, which the scripts call on units that are no hero.

### F929 — wizard and game queries

`SPELLSTATE`, `GETWIZARDDATA`, `HOMERACE`, `SCORINGOPTION`, `CLIMATE`, `BASETURN`, `OVERLANDTURN`,
`MAXCITY`, `GETCITYDATA`, `POPUNITS`, `ISFORTRESS`, `BANISHED`, `BUILDINGSOWNED`, `RND`, `ABS`.

### F930 — state-changing statements

`SETTERRAIN`, `DEALCOMBATDAMAGE`, `COMBATHEAL`, `APPLYCHAOSCHANNEL`, `SETCITYENCHANTOWNER`.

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
