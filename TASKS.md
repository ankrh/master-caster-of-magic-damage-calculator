<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Priority

Execution order, one row per subtask. Dependencies precede the work they unblock.

CoM2, without heroes, is the version under development (user, 2026-10-25). MoM 1.31, CP 1.60
and CoM 1 are done apart from their heroes; a defect found in any of them meanwhile is filed and
goes first. Work on another version starts only when the user instructs it, unless it blocks or
makes awkward CoM2 calculator code; name such a row to the user before starting it. For a row
spanning versions, only its CoM2 scope is active.

Guardian Spirit's node path (user, 2026-10-21): no node control; the Heavenly Light global's
tooltip says it also stands for a node melded with the defenders' Guardian Spirit. CoM 1 writes
battlefield Heavenly Light from such a node (`0x9EDD2..0x9EE15`, F449.1/F449.5h). The modern rows
apply the same decision.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F882** | CoM2 decisions the port records but the user has not settled. Category: decision. |
| 2 | **F870** | CoM2 combat requests whose caster is card A's side are cast in card A's half-turn. Category: faithfulness. |
| 3 | **F464** | CoM2 requests: family G, the combat globals, remains. Needs F870. Category: faithfulness. |
| 4 | **F868** | Every CoM2 read that tests whether a side is the human's is checked against the Rulings, and any whose result depends on card A being the human is named for an explicit Ruling. Needs F464. Category: faithfulness. |
| 5 | **F859** | CoM2 combat start: the pre-click `CETProcess` Ruling ported, and the arms the supported cards do not reach. Category: faithfulness. |
| 6 | **F872** | The UI suites run CoM2 cases. Category: other. |
| 7 | **F873** | CoM2 drowning decided in the port, replacing the translation's water refusal. Category: faithfulness. |
| 8 | **F874** | CoM2's Ally has Wind Walking control. Category: faithfulness. |
| 9 | **F877** | CoM2 roster cards state their modern ranged, thrown and breath values. Category: faithfulness. |
| 10 | **F460** | CoM2's city-build Ruling and Werewolves cards on water. Category: faithfulness. |
| 11 | **F878** | CoM2 city combat. Needs F460. Category: faithfulness. |
| 12 | **F879** | CoM2 Dark Force: its pre-click damage, then the custom-card control. Category: decision. |
| 13 | **F875** | CoM2 matrix cost of Haste with Life Steal. Category: other. |
| 14 | **F876** | The `Caster.exe` oracles state `GD.Maxwizards`, events and cities. Category: other. |
| 15 | **F861** | CoM2 sweep against the `Caster.exe` oracles. Needs F876. Category: other. |
| 16 | **F862** | CoM2 control descriptions. Category: documentation. |
| 17 | **F880** | The Mystic race as a CoM2 custom card's base race. Category: faithfulness. |
| 18 | **F881** | Single-source and stale-text cleanups from the CoM2 port. Category: other. |
| 19 | **Q26** | The R9-G1a-R3 evidence-scope disagreement. |

### Later: Warlord

Warlord rows, and the Warlord halves of rows shared with CoM2; they become a Warlord plan when
Warlord starts. The CoM2 halves are in: F464 (F283, F293),
*CoM2 control set* (F380, F381, F378, F334)
and F862 (F270); F299's and F495's are done. The CoM 1 halves of F226.2 and F229 are done (F456, F457.4); of F380, F381 and
F522 in CoM 1's control set; of F495 in F820; of F270 in F270.2.

| # | Subtask | Next outcome |
|---|---|---|
| 23 | **F864** | Warlord's Rulings for the first round and for `EnterCombat.CAS`'s hashed outcomes. Held until Warlord's turn. Category: decision. |
| 23a | **F883** | Warlord: re-derive `raiseDeadOverridesUndeadWarlord`. Category: faithfulness. |
| 24 | **F226.2** | Warlord: route Create Undead damage through the engine's native category gates and healing. Category: faithfulness. |
| 25 | **F229** | Warlord: verify the created-undead extra Exorcise penalty when its port runs. Category: faithfulness. |
| 26 | **F380** | Modern: Bad Moon, Good Moon and Nature Conjunction move from the unit card to the globals frame. Category: other. |
| 27 | **F381** | Modern: Spell Ward moves from the unit card to the globals frame as a combat-city ward select. Category: other. |
| 28 | **F495** | Warlord's distance-1 ranged fixtures, against its own adjacent ranged test (`Caster binary/F521.evidence.md`). Category: other. |
| 29 | **F270** | Finish source verification of control descriptions for the modern versions, including modern Wall of Darkness's missing targeting evidence. Low priority, deliberately late. |
| 8 | **T8.5** | The remaining current sources' unsourced engine claims get a citation or an evidence home. Category: documentation. |
| 9 | **Q1** | Warlord: Troll roster/manual discrepancies. Category: other. |
| 10 | **Q2** | Warlord: Draconian resistance question. Category: other. |
| 11 | **Q8** | Warlord: Wraith Life Steal magnitude. Category: other. |
| 12 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 30 | **F465** | Warlord INI data and script labels on the stat side. Category: faithfulness. |
| 31 | **F466** | Warlord requests with the absorbed Warlord rows; `wallOfFireBoost` goes. Needs F465. Category: faithfulness. |
| 32 | **F467** | Warlord click, attack calls and resolution in native code. Needs F466. Category: faithfulness. |
| 16 | **C13.b** | Warlord Tactical Drill / Discipline input semantics and native flag-layer mapping. Category: faithfulness. Split out of C13. |
| 17 | **C13.c** | Warlord Conjuring Pact admission, combat source, Creature Binding branch and continuation. Category: faithfulness. Split out of C13. |
| 18 | **C05.c.M** | Warlord Animate Dead **cast admission**. **Blocked, source gap**: the only `SETCOMBATENCHANTMENTFLAG …EncAnimated` in any shipped script is `SpellMysticSurge.CAS:33`, a random grant. The compiled cast is `Caster binary/F856.1.evidence.md` (extents 3 and 9). Split out of C05.M. Absorbed into F466. |
| 19 | **C05.d.M** | Warlord `enchantment:animated` remaining migration parts. **Blocked, source gap**: `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`, so the cast admission has no located record and three of the five parts stay unwritten until it resolves; the compiled cast is `Caster binary/F856.1.evidence.md`. Category: faithfulness. Split out of C05.M. Absorbed into F466. |
| 33 | **F372** | `applyUndeadImmunities` re-adds Death, Cold and Illusion Immunity, and Animated's grant Weapon Immunity, after the Warlord Hierophany strip. Low priority. Category: faithfulness. |
| 34 | **F375** | Warlord `OLSpell.CAS` `SChaosChannels` under the CLAUDE.md bracket ruling: Apotheosis beside a Chaos Channels mark goes native. Category: faithfulness. |
| 35 | **F376** | Re-check the calculator-modelled unbalanced `IF` lines against the CLAUDE.md bracket ruling. Category: faithfulness. |
| 36 | **F352** | The racial-building, generic-unit, type-id and Fantastic rulings are applied to Altar of the Sun and Alumni of Academy. Category: faithfulness. |
| 37 | **F353** | T03's "Wild game on a generic card" refusal narrows to type 37. Category: faithfulness. |
| 38 | **F354** | Pillar of Faith on a generic card runs native under the generic-unit ruling. Category: faithfulness. |
| 39 | **F355** | Great Unbinding's own-side exemption: `greatUnbindingActive` also skips when the enemy card marks Great Unbinding. Category: faithfulness. |
| 40 | **F358** | A Goblin Poxbearers card on either side implies Goblin Pox; the G07.c type-358 refusal goes. Low priority. Category: faithfulness. |
| 41 | **F359** | The Warlord heavy-unit block: types 189/260/261/331 with Flying lose it and gain Thrown +1. Low priority. Category: faithfulness. |
| 42 | **F360** | Warlord: establish what Explosive's +2 ranged does on a unit with no ranged attack. Low priority. Category: faithfulness. |
| 43 | **F361** | The Sapiens-label overwrite in T02's unique-building blocks. Low priority. Category: faithfulness. |
| 44 | **F364** | The Air Support Doctrine drone summon, so a drone reads non-Fantastic for the Pillar and Lava grants. Low priority. Category: faithfulness. |
| 45 | **F365** | A Warlord Water Walking enchantment control (`EncWaterWalking` to `U.waterwalking`). Low priority. Category: faithfulness. |
| 46 | **F366** | A Warlord Clairvoyance global control granting Forester. Low priority. Category: faithfulness. |
| 47 | **F367** | A Warlord Baray city control (type-219 creation and city-defender Water Walking). Low priority. Category: faithfulness. |
| 48 | **F373** | Warlord Midget Submarine's creation-time `EncInvisibility` is missing from its roster unit. Low priority. Category: faithfulness. |
| 49 | **F280** | Enforce Warlord Supernatural's effective-defense-below-80 gate and correct affected fixtures. |
| 50 | **F283** | Settle whether the base `EncTransmuteEquipment` grant refuses a Transmute Equipment cast. |
| 51 | **F285** | Warlord's stacked-Prayer arm makes its `SRanged`/`SRangedBuff` write. |
| 52 | **F286** | Poor Vision honours its own-wizard Eternal Night exclusion, with `ETERNALNIGHTCOUNT`'s population settled. |
| 53 | **F295** | Unmodelled script writes to `EncIronSkin` and `EncLandLink`. |
| 54 | **F296** | `LionheartoldHPBonus` is silently dropped. |
| 55 | **F299** | Wraith Form has no step in any engine. Split out of C09.c. |
| 56 | **F293** | The modern group-15 permanent-Fantastic refusal gets discriminating fixtures. |
| 57 | **F378** | Modern Blur moves from the unit card to the globals frame as the tactical defender's army Blur, with the CGADEnemy bug explained in its tooltip. Category: other. |
| 58 | **F382** | Pillar of Faith's faith count is bounded to 0..11 and its floor covers all four unique buildings. Category: faithfulness. |
| 59 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 60 | **F238** | The Warlord source-order tables in `CoM2 binary - unit recalculation.md` are re-derived against 1.5.12.9 with label-bounded rows. |
| 61 | **F334** | Breakthrough's `melee`/`meleeDef` select becomes a checkbox, with a stated saved-state migration. Category: other. |
| 62 | **F335** | Destiny/Apotheosis step labels agree on Warlord, and the Rust tooltip stops calling permanent-enchantment loss unmodelled. Category: documentation. |
| 63 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. |
| 64 | **F342** | A unique racial building together with a Lava Smelter grant follows `CreateUnit.CAS`'s `GOTO` past the Lava block. Low priority. Category: faithfulness. |
| 65 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 66 | **F345** | Evaluate whether the Warlord Obsolescence Rearmament end-of-turn upgrade pass should be modelled, and in what form. Low priority. Category: decision. |
| 67 | **F363** | Method B: the CAS `%R` operator's tie rounding, which decides Beat of Swiftness at Defense 5, 15, 25. Low priority. Category: binary reconstruction. |
| 68 | **F385** | The `mislead:combatSource` provenance is verified against `CombatSpellEffect`'s store `$5CA1F0`. Low priority. Category: documentation. |
| 69 | **F387** | Method B: the script `GETSTAT`/`SETSTAT` handling of selectors 100-119 and the recalculation copy of `UnitT.custom`. Low priority. Category: binary reconstruction. |
| 70 | **F540** | The Warlord Blood Sucker fixture notes cite code that no longer exists. Low priority. Category: documentation. |
| 59 | **H1** | Contact Seravy about the Blur bug. |
| 60 | **H2** | Contact Seravy about the Bless defense term admitting no unit attack. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 71 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 72 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 73 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 74 | **F41.3** | The modern nine-step hero table. |
| 75 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

## F495 — Ranged fixtures at distance 1 move to distance 2 unless the ranged/melee switch is their claim

Approved 2026-09-29 by the user in conversation. Category: **other**. At distance 1, 1.31's `Battle_Unit_Attack` makes the click ranged only when the attacker's ranged strength exceeds half its melee, it has a ranged attack, and the defender is not immune to that ranged class (Missile Immunity against missiles, Magic Immunity against magic); otherwise it melees (`Reference docs/DOS reconstructed/combat.c`, 131:0x9AE55..0x9AED6). F410's corrections to the Weapon-over-Missile-Immunity overwrite and to Black Sleep against Missile Immunity rested on distance-1 fixtures that melee'd, and were reversed on 2026-09-29 by restating them at distance 2. Review every fixture with `rangedDist: 1` on every version: move it to distance 2 unless the fixture exists to test the switch itself. Take each 1.31 expectation from the attack instrument. For the other versions, confirm that version's own distance-1 test before relying on it.
Re-scoped 2026-09-30 by the user: the MoM 1.31 half is done (`b8dad9e`); about 170 fixtures of the other versions remain at distance 1, all pending.
Re-scoped 2026-10-17: the CP 1.60 half is done (F791). Re-scoped 2026-10-20: the CoM 1 half is in F820.
Re-scoped 2026-10-28: the CoM2 half is done (F860). CoM2's click has no distance switch (`Rangedattackvalid` has no distance test, F521), so its distance-1 fixtures stay; `adjacentRangedClickStaysRangedCoM2` carries the claim. Warlord remains.

## F540 — Warlord Blood Sucker notes

Approved 2026-09-30 by the user in conversation, from the second parallel run. Category: **documentation**. Low priority; waits for the Warlord port. From F525: `bloodsuckerBasicMeleeWarlord`, `bloodsuckerRangedWarlord` and siblings (`Calculator/presets_warlord_effects.js`) cite a Blood Sucker block in `combat_fear_and_touch.js` and a ranged flag in `combat.js` that are gone.

## CoM2 control set

Decided by the user 2026-10-25 (F850), from `COM2_CONTROLS` (`Calculator/control_tables.js`);
F460 and F464 implement it as each control's effect becomes supported. `COM2_CONTROLS` holds
every decision below except the globals still waiting on a reconstruction; a row whose effect is
not executed is unported. CoM2's stat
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
- Globals once reconstructed: Cloud of Shadow, whose reader is `CombatInitialize`'s seed of the
  defender's Darkness, Black Prayer, Terror and Mana Leak from city enchantment 7
  (`Caster binary/F459.1.evidence.md` R10; the index's name rests on the unvalidated `CityT`);
  Wall of Darkness (the
  ranged-target test); the node aura (`NodeAuraType`'s body). The node aura's form: CoM2 reads it at each unit's own overland tile
  (`Units.RecalculateUnits.pas`:1958), and combat entry stores `CombatNode` from the combat tile
  (`Caster binary/F459.1.evidence.md`); if the attacker reads the combat tile, one globals select
  (the user's lean), else to be decided. `Caster binary/F459.2.evidence.md`: a guarded node is fought as
  a lair, and every participant reads the combat square's aura except a conquered tower's garrison,
  on the defender's side, when the combat is on the tower's other square: it reads its own square's
  aura, which can differ (`Caster binary/F459.11.evidence.md`).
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
  R13, R15). The spells (`spells.ini` [8] and [63], overland only) are not offered yet: off water
  nothing reads them, and on water `CASTER_REQUEST_WATER` refuses every overland request on a card
  whose template has no Sailing.
- A custom card states every `UNITS.INI` key a click reads and nothing else (user, 2026-10-28;
  `Reference docs/Caster binary/CoM2 custom-card keys.md`): the four channel To hit modifiers
  have no key and no CoM2 control; Sailing, Transport, Wall Crusher, Amplifier, No Healing and
  Create Outpost are custom-card abilities; Caster states `Caster=20`. Dark Force is
  combat-relevant but waits on `CombatEndTurn`'s Dark Force damage and a Ruling on it.
- No saved-state migrations: a retired value stops restoring.

## F859 — CoM2 combat start

Approved 2026-10-25 by the user in conversation. Category: **faithfulness**. As F455.3 for CoM 1:
the combat-start schedule the F459 evidence reconstructs (`Caster binary/F459.1.evidence.md` and
its sequels), ported, so the click reads the records it leaves. The schedule card A's side's
click follows as the strategic attacker is in `native/caster/combat_start.c`. What remains: the
Ruling that a pre-click `CETProcess` phase that would deal damage or heal is taken as not firing
(user, 2026-10-28), which today halts instead; card A's side as the strategic defender, with the
Overland defender control (whether its first `CombatEndTurn` runs before the requests,
undecided); a city on the combat square (F878); and the arms only a stated effect reaches (Mana
Leak, the turn limit, `Insidewalls`). Out of scope (user, 2026-10-28): the fortress's lightning and
`GD.Difficulty`, Call the Wild's lair removal, Confusion's roll; Sky Fires is Fate Mastery's pass,
which CoM2 does not offer; Pandora's Box waits on heroes.

## F868 — CoM2 human-versus-computer review

Approved 2026-10-27 by the user in conversation. Category: **faithfulness**. The CoM2 Rulings take
card A's side as player 0, the human, and card B's as player 1, a computer wizard, on the
assumption that this changes nothing beyond what they state. Once the requests are ported, check
that assumption: list every compiled and script read the ported paths make that tests whether a
side, unit or caster is the human's or the computer's (a literal player 0, `humancombatturn`,
`AITurn`, `IsAIcasting`, `CD.Auto`, a `w > 0` test, the computer-only choice paths), confirm the
port treats each as a Ruling states, and name to the user any whose result depends on which side
is the human, so it gets an explicit Ruling. Leads: `Caster binary/F853.evidence.md`'s census,
`F853.2.evidence.md`, `F853.3.evidence.md`, and the literal-0 entries in
`Reference docs/CoM2 apparent bugs.md`.
The ported paths through family J are reviewed in `Caster binary/F868.evidence.md`. What remains:
family G's reads once it is ported (its group-10 store by `attackerturn`, the Wall of Fire/Darkness
`MainCaster <> 0` branches), and, once CoM2 offers the Overland defender control, `nonlaircombat`'s
Stops B and C and `CETProcess` phase 4's `Defender <> 0` scaling.

## F870 — CoM2 card A's combat requests in its half-turn

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. CLAUDE.md's Rulings
(user, 2026-10-28): the combat requests whose caster is card A's side are cast in card A's
half-turn, after its `CombatEndTurn` and before the click. The runner (`native/caster/requests.c`,
`prepare_combat` in `prepare.c`) runs every combat request before that `CombatEndTurn`; split it.

## F872 — the UI suites run CoM2

Approved 2026-10-28 by the user in conversation. Category: **other**. `TESTS.md` lists CoM2 as
active for entries 5–12, but `tests/helpers.js` `portedVersions()` reads only
`DOS_SUPPORT_TABLES`, so no CoM2 case runs. The CoM2 page has not been checked in a browser
(for example the Level row's no-effect mark on a summoned unit).

## F873 — CoM2 drowning in the port

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. An overland request
ends in `Checkfordrowning`, whose `UnitDies` is not ported, so the translation refuses every
overland request on water for a card whose unit has no Sailing (`CASTER_REQUEST_WATER`,
`casterRequestOverland`, which restates C's `request_is_overland`). That over-refuses seaworthy
units (flying, Water Walking, Wind Walking, Non-Corporeal). Decide the drowning in the module and
report it as the summon's `summon_site` is reported; then offer the Water Walking and Wind
Walking spells (`spells.ini` [8], [63]) as requests, and lift F460's Werewolves-on-water refusal.

## F874 — CoM2 Ally has Wind Walking

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. CLAUDE.md states the
control's CoM2 meaning (another unit of the card's side on the combat tile holds Wind Walking,
`Caster binary/F459.1.evidence.md`); `allyWindWalking` is not ported for CoM2.

## F875 — CoM2 Haste with Life Steal in the matrix

Approved 2026-10-28 by the user in conversation. Category: **other**. After the kernel cache and
the means terminal, the melee matrix with Haste on both takes about 17 s (CoM 1: 1.5 s), nearly
all of it Life Steal attackers (Death Knights, Wraiths): each heal state after the first strike
is its own key for the Haste repeat. Measure first whether storing each repeat entry's damage and
heal marginals separately, or narrowing the frontier rows to the words later steps read, pays.

## F876 — the `Caster.exe` oracles state what the port states

Approved 2026-10-28 by the user in conversation. Category: **other**. `tools/caster_oracle.py` and
`tools/caster_attack_oracle.py` do not write `GD.Maxwizards` or `GD.Events[k].startturn`, so a
holder count or an event disagrees with the port until written by hand; and the attack oracle
refuses any spec with a city although the oracle states cities. Changing the spec keys
invalidates the attack instrument's cache.

## F877 — CoM2 roster cards' modern attack values

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. A CoM2 roster card
states `modernAttacks` (ranged, thrown, fire and lightning breath) as 0, so the card's base can
disagree with the engine's template (Slingers: ranged 0 against 4). State them from `UNITS.INI`
in the roster translation (`rosterRecordStatement`).

## F878 — CoM2 city combat

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. The city arm of the
combat start (`CityOn`, the city's terrain, `GenerateCombatCity`), the City walls and city
enchantment globals (Spell Ward per realm, Flying Fortress, Wall of Fire, Wall of Darkness,
Heavenly Light), Guardian, Wall Crusher and Amplifier, and the Overland defender control. Wall of
Fire's click path (`DamageSpell`) has never been checked against the game. Needs F460.

## F879 — CoM2 Dark Force

Approved 2026-10-28 by the user in conversation. Category: **decision**. Dark Force adds To hit and
To block in `RecalculateUnits` (`native/caster/recalculate.c`:636), but `CombatEndTurn` also deals
Dark Force damage before the click (`combat_start.c`:503, NOT_PORTED), which the pre-click
`CETProcess` Ruling does not cover. Decide how that damage meets Damage Taken, then port it and
offer the custom card's Dark Force key.

## F880 — the Mystic race on a CoM2 custom card

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. Race 21 (Mystic,
`RCNoHeal`) changes `CanHealNaturally`, but the base-race options come from the roster, which has
no Mystic unit. Low priority.

## F881 — CoM2 port cleanups

Approved 2026-10-28 by the user in conversation. Category: **other**.
- `card_riders_finish` is in both `native/card_sink.c` and `native/caster/card_sink.c`; move it
  into `native/solver_core/card.c`, with the DOS digests.
- `globals.perSide` is assembled in four near-identical places (`card_state.js` `presetGlobals`,
  `page_state.js`, `ui_card.js`, `ui_matrix.js`).
- `DOS_REFUSAL_RANKING` (`dos_sites.js`) is read by the Caster engine too; give it a neutral home.
- CoM2's conversion order lives in `COM2_REQUESTS`, the DOS one in `CONTROL_CONVERSIONS`.
- `tools/dos_diff_map.py` reads `native/` non-recursively; `port_site_audit` prints `0x0x` in
  its failure message; `F276-source.evidence.md` and `F276-apotheosis.reconstruction.md` have no
  row in the Caster binary README; the rider-band open state in `ui.js` is keyed by phase kind;
  stale comments at `Calculator/presets_curses_and_undead.js` ("CoM2's click is not ported") and
  `Calculator/caster_translate.js` ("prepares no unit yet").

## F882 — CoM2 decisions to settle

Approved 2026-10-28 by the user in conversation. Category: **decision**. Each is implemented as
recommended and waits on the user:
- the card's totals: `TotalHpLeft` floored at 0 in the total and each phase's cap; the closing
  `RecalculateUnits` on each side's own prepared state; heals measured on the closing record
  (recommended: keep all three);
- the received auras enter `BuildAuraTable` after its clear and before the provider scan
  (recommended: keep, and say so in the CoM2 received-aura paragraph);
- Destiny's clear refuses a Chaos Channels outcome cast before it (recommended: accept);
- the Undead marker's and Animated earlier's stages end with `RecalculateUnit`, and the
  raising's trial recalculates first (recommended: accept);
- Damage Taken below what a Raise Dead return leaves is healed by one regeneration
  `Combatheal` (recommended: accept);
- a hover chain whose value returns to its base after a floor (Thrown "0" under Weakness) is
  shown (recommended: decide whether such a chain counts as modified);
- a unit type that more than one combat summon creates is unsupported as Combat Summoned
  (recommended: decide).

## F861 — CoM2 sweep

Approved 2026-10-25 by the user in conversation. Category: **other**. As F821 for CoM 1: the
combination sweep (`tools/combination_sweep.js`) over CoM2 against `tools/caster_oracle.py` and
`tools/caster_attack_oracle.py`, through the comparison instrument (`tools/caster_attack_compare.js`), each disagreement filed. Ask
before runs longer than a few minutes. Needs F876.

## F862 — CoM2 control descriptions

Approved 2026-10-25 by the user in conversation. Category: **documentation**. As F270.2 for
CoM 1: CoM2's control descriptions source-verified against the port, with `TOOLTIPS.md` as the
wording reference; F270's CoM2 half, including modern Wall of Darkness's targeting evidence.

## F883 — Warlord's Raise Dead fixture

Approved 2026-10-28 by the user in conversation. Category: **faithfulness**. Held until Warlord's
turn. `raiseDeadOverridesUndeadWarlord` expects 8.0, the value its CoM2 twin had until F860 found
that `GetReviveTargets` refuses a Fantastic target (`$005BF27C`); re-derive it on the Warlord port.

## F864 — Warlord's first-round Rulings

Approved 2026-10-25 by the user in conversation. Category: **decision**. Held until Warlord's turn.
From F829: which half-turn of round 1 the click is in, which decides Irresistible Charge and the
first-turn sneak-attack, Stasis and lifted-ship effects (`COMBATACTIVESIDE`, `COMBATTURN` and
`SNEAKATTACK`; `EnterCombat.CAS`:24-48, `UnitCalcPre.CAS`:1426); and `EnterCombat.CAS`'s outcomes
hashed from `BASETURN`, the combat tile and the unit's slot (Great Unbinding, Time Stop, Gods Play
Dices, the city curses), which the calculator cannot know. F829's leads: the click falls in card
A's side's active turn; a Ruling in the spirit of the landed-curse Ruling.

## F460 — CoM2 records and translator

Approved 2026-09-28 by the user in conversation, from the F414 split; re-scoped 2026-10-25.
Category: **faithfulness**. The Caster module's records, translation of roster and custom cards,
support table, `NewUnit`, `Newunitfromcity`, `UnitEXPToLevel`, `@Init@LoadUnitsINI`,
`WereWolfEffect` and the `CreateUnit` script are in place (`Calculator/caster_translate.js`,
`native/caster/`). What remains:
- the city-build Ruling's CoM2 form, over `races.ini` (`DisallowedBuildingN`), `buildings.ini`
  (`Requirement1/2`) and `UNITS.INI` (`Race`, `Building1/2`), formerly F415, and the city the
  translation states for a card whose Weapon or Armor is a grant of `CreateUnit.CAS`
  (`Caster binary/F854.3c.evidence.md`, *Findings*). It waits on a decision: the script also
  grants magic weapons through the owner's Alchemy retort and the Philosopher's Stone city
  enchantment, which no building grants;
- a Werewolves card on water, where `Checkfordrowning` (`native/caster/spelleffect.c`) drowns
  the unit through `UnitDies`, which is not reconstructed. On land it is supported.

## F464 — CoM2 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**.
Split by request family before starting, against *CoM2 control set*. The CoM2 requests through
`ValidUnitSpellTarget` (`F264.1.evidence.md`), `CombatSpellEffect` (`F250.2.combat.reconstruction.md`,
`F856.1.evidence.md`, `F856.2.evidence.md`, `F856.3.evidence.md` and `F856.5.evidence.md`) and the overland store (`F250.2.overland-store.reconstruction.md`), all
under `Reference docs/Caster binary/`, applying the Guardian Spirit decision above. Re-check
whether the caster of the globals frame's combat enchantments matters in this version, and bring
it to the user if it does (user condition, 2026-09-29). Includes the CoM2 halves of F283 and F293,
and base CoM2 Discipline (formerly C13.a): spell [221]
(`SpellTypeGroup=15`, combat, `EnchantmentID=56`, `NonHero=True`) through its native admission,
combat carrier and continuation, with the Discipline stat package and the Negate First Strike
reader; `F264.1.evidence.md` ends before the validator's realm/immunity tail, so establish whether
that tail is required for this spell.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on CoM2 once its reader is confirmed.
`@Spells@SpellEffect` is ported in `native/caster/spelleffect.c` (entry `SpellEffect(g, sp, w,
cause, draw)`, on `Vars.SpellTargetUnit`): its prefix with `OverlandBaseCost` and `TimeStop`, the
dispatch down to Lycanthropy's arm, the group 1/15 unit-enchantment arm (generic store,
continuation, Destiny's body from `F276-source.evidence.md`, Wraith Form's from `F299.evidence.md`,
`RecalculateUnits(False, p, x, y)`), Chaos Channels' arm
(`ChaosChannelsEffect` with the request's stated draw, `F346.evidence.md`), and the common tail
with `Checkfordrowning`. It halts NOT_PORTED at the other arms, at Power Link's gain, the Seismic Mastery trigger, the Fairy Ring summons and a drowned
unit's `UnitDies`, and at `OverlandBaseCost`'s item cost (spells 207, 211) and spell 213's
plane-ratio scaling; a slider spell halts SUPPORT_GAP on the unstated `OverlandSlider`.
The request list is `COM2_REQUESTS` (`Calculator/control_tables.js`), packed by
`casterOrderedRequests` (`caster_translate.js`) for the keys in the support table's `requests`:
the overland group 1/15 enchantments (family D: Resist Elements, Elemental Armor, Iron Skin, Resist
Magic, Guardian Wind, Invisibility, Magic Immunity, True Sight, Bless, Lionheart, Invulnerability,
Cloak of Fear, Immolation, Endurance, Land Linking, Focus Magic, Spell Lock, Holy Weapon, Holy
Armor, Flame Blade, overland Discipline, Heroism, Flight, Wraith Form) and the combat ones (family E: Haste,
Mystic Surge, Discipline cast in combat), and the overland conversions (family H: the Chaos
Channels outcomes, the Undead marker, Animated earlier, Blood Lust and Destiny), each with its write
cause (`CASTER_REQUEST_CAUSES`), after a Werewolves card's Lycanthropy conversion, which the
first stage's requests precede and the card's experience follows (`werewolf_conversion`; user,
2026-10-28); card a's slot in card b's preparation is stated `dead`
(user, 2026-10-28), and the overland casts are refused on water for a unit without Sailing
(`UnitDies`). Their outcomes are published as no-effect
marks (`casterNoEffectMarks`, `caster_prepare.js`). The runner (`native/caster/requests.c`) runs the overland stages with their conversion re-runs
and the combat stage before the `CombatEndTurn` that starts card A's half-turn, keeping each
request's outcome its last admitting stage's. The screens (`native/caster/spelltargeting.c`) are
`SpellInvalidConditions`, both arms, with C1a and O1b passing, and the whole
`ValidUnitSpellTarget` with `Immunitycheck` true; `IsOverlandSpell` and the enchantment-ID
helpers are `F464.1.evidence.md`. An overland request calls `SpellEffect`. A combat request
(`native/caster/combat_spells.c`) states `@Vars@Caster`, runs `ValidCombatSpellTarget` on the
unit's square (arms 1 and 2; arms 3–10 halt NOT_PORTED), `InitializeCombatSpellcasting` (its cost
not made, its counters taken as failing; the Apocalypse case halts) and
`CombatSpellEffect`: its prefix with
`GetSpellSaveModifier` and the immunity refusals, the group 1/15 store with Mystic Surge's
`SpellMysticSurge.CAS` tail (`SETCOMBATENCHANTMENTFLAG`, `F464.2.evidence.md`), the resistance
roll (taken as landed unless no die can pass) and curse stores with `WarpCreatureEffect` (its draw
the request's stated outcome, `drawn`), and the common tail; spells 5, 68, 46, 172 and 73's curse
arms and the group 4/12/10 and special-id arms halt NOT_PORTED. Haste, Mystic Surge, Discipline
cast in combat, Mind Storm, the Warp Creature outcomes, Vertigo, Weakness, Black Sleep, Shatter
and Mislead are executed; Black Prayer (group 10) is not; Discipline (group 15) does not reach `ValidUnitSpellTarget`'s immunity tail (groups 4,
13, 14, 16 and slots 5, 68, 89). Combat Summoned and Lesser Demon (family I) are executed on a
roster card one combat summon (`SpellGroup` 0, `IsCombatSpell`) creates, where the Level has no
effect (user, 2026-10-28): the summon runs first in the combat stage, its square the first of its side arm 2 admits, over the
`CD.Terrain` `GenerateCombatTerrain` now makes for the stated Ocean and Grassland squares; none
admitted is an invalid matchup (`summon_site`); the unit's requests run as combat casts, an
overland-only one and every overland conversion `RULED_OUT`. Lesser Demon states the off-card
Demon Lord caster and, marked alone, the summon too (user, 2026-10-28); it is refused on any other card. On a custom card, or a roster unit no combat
summon creates, Combat Summoned has no effect (user, 2026-10-28). The Undead marker's and Animated earlier's stages (`animatedEarlierWay`,
a select of Necromancy or Animate Dead) cast nothing and run on both cards; the raising's tests
read a trial record without the card's other requests (`raising_refusal`). A Chaos Channels
outcome no draw stands for is refused at `ChaosChannelsEffect`'s test; a request Destiny's
`RemoveNormalUniteffects` clears is cast again in the next stage, or, for a Chaos Channels outcome,
refused (`requests_out_of_effect`). Raise Dead and Animate Dead (family J) are executed as the
combat stage's conversions (`combat_return`): the kill by `Dealdamage` of the unit's remaining HP,
the cast's screens with the square `placement_square` picks (shared with the summon), and
`InitializeCombatSpellcasting`'s cases with `RemoveAllEnchantments`, `RemoveAllCurses`,
`IsUnitBuff`, `IsUnitCurse` and `UnitEnchantmentToSpellID` (`@Vars@Maxspells` and
`SpellTable.iscustom` added to the generated data); a refused return names the `GetReviveTargets`
test that refused the card's unit. After a stored return, each overland request that can be cast in
combat runs again as a combat cast, and one the return cleared that cannot is `RULED_OUT`
(`requests_after_return`). Damage Taken below what the return leaves is one `Combatheal(…, False,
True)`, the Herb Mastery/Regeneration heal (`apply_card_damage`).
The stated wizard state (family C) is in, translated into `GD.Wizards[0..13]`, `GD.Events` and the
aura table and read by the ported `RecalculateUnits`, with the control table reshaped; the
`COM2_CONTROLS` rows that remain unported are the requests and the city, click and combat-start
settings.

What remains: family G, the group-10 combat globals (Prayer, High Prayer, Supreme Light, Blazing
March, Black Prayer, Terror, Mass Invisibility, Darkness, Warp Reality, the defender's Blur),
Breakthrough on card B, Web, and Exaltation with `Combatheal`'s overheal arm.

## F465 — Warlord stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Warlord's INI data and its `.CAS` labels on the stat side (`Reference docs/Script source/Warlord 1.5.12.9/`), on the routines F461 ported, and the Warlord half of the city-build Ruling (formerly F415).

## F466 — Warlord requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The Warlord requests. Resolves the absorbed modern rows that concern Warlord. Removes Warlord's per-unit `wallOfFireBoost` mark, which the Wall of Fire and Strategic defender globals then state, and proposes deleting CLAUDE.md's exception for it (*Input/output contract*). Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F465.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on Warlord once its reader is confirmed.

## F467 — Warlord combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As the closed F463 was for CoM2: Warlord's click, attack calls and resolution in native code on the Caster step driver (`native/caster/`), with the card's distributions and hover chains. Needs F466. Re-scoped 2026-09-30 by the user: the step runner is already gone (F501).

## F334 — Breakthrough control becomes a checkbox

Approved 2026-09-22 from G08. Category: other. Breakthrough's `melee` and `meleeDef` options
(`Calculator/enchantments.js`, key `breakthrough`) state the same engine state: the engine picks
the +1 melee or +1 melee/+1 defense package from the unit, not from the caster. Re-verify that
against the reconstructed engine code, then
replace the select with a checkbox. Retiring the options obliges a stated migration of saved states
and share links holding `melee`/`meleeDef`/`none` (CLAUDE.md, Input/output contract). Presets using
the select move with it.
The checkbox is in, for both modern versions, which share the def, and the fixtures moved with it;
CoM2 takes no migration (*CoM2 control set*). What remains is Warlord's: whether its saved states
get one.

## F335 — Destiny/Apotheosis labels and the stale Rust tooltip

Approved 2026-09-22 from C12.M and T01. Category: documentation. On Warlord the per-recalculation
slot-229 steps are labelled "Destiny" while the slot-229 clears say "Apotheosis" (reported by the
C12.M agent); make the Warlord labels use the Warlord name. The Rust tooltip
(`Calculator/enchantments.js`, key `rust`) says "Not modeled: loss of permanent enchantments",
which is false on the native path since T01 (Rust clears a Lava Smelter Fiery Blade) and the Rust
pilot's nine permanent clears. Re-derive what the native path now models before rewording.

## F342 — unique building plus Lava Smelter GOTO

Approved 2026-09-22 by the user in conversation, from T02 filing 4. Category: faithfulness. Low
priority. `CreateUnit.CAS`'s `GOTO` skips the Lava Smelter block after a unique racial building.
Model the skip on the native path and retire T02's refusal of that combination.
Under `races.ini` the combination may be unreachable; if so, report that and state the refusal as
the ruling instead.

## F344 — city resource range for the resource counts

Approved 2026-09-22 by the user in conversation, from T03. Category: binary reconstruction (Method
B). Low priority. `OREINRANGE`'s range, the city catchment, is compiled behaviour no reconstruction
covers; the Nightshade (UI up to 99) and Power minerals (unbounded) counts therefore accept every
non-negative integer. Reconstruct the range from `CASTER.EXE`, then bound both controls with a
stated saved-state migration for values above it.

## F345 — whether to model the Obsolescence Rearmament upgrade pass

Approved 2026-09-23 by the user in conversation, from T04 filing 1. Category: **decision**. Low
priority. User instruction, quoted: "don't add a Obsolescence Rearmament input but file a task with
low priority to evaluate whether we should model it or not". Warlord's `OverlandEndTurn.CAS`
upgrade pass behind `STObsolescenceRearmament` grants Armorclad, Heat Power Engine, Magitek Science,
Temporal Engineering and Xenoveterinary's Armorclad arm, and a permanent Frenzy under Pneuma
Reactor, including to units the city-creation route cannot reach. No control states the research, so those cards
stay on the flat path. Evaluate the options - an input stating the research, or a ruling that the
fresh-unit starting-state convention excludes the end-of-turn pass - and what each moves, and
present them for a decision. Implements nothing.

## F352 — rulings applied to Altar of the Sun and Alumni of Academy

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Apply CLAUDE.md's city-build rulings (off-race refused, generic benefits, type-id matching on custom cards, Fantastic units not city-built) to Altar of the Sun and Alumni of Academy, which F243 migrated before the rulings. F340 names Holy Mother by type id 323 and the Settlers `<>44` term; F341 names the Fantastic half. Re-derive from `CreateUnit.CAS`. Sources: F340 filing A, F341 filing B.

## F353 — narrow T03's Wild game generic refusal

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. T03 refuses Wild game on a generic card because the generic unit's conversion to the city race precedes the block. F340 measured that the only type whose `RNG>0` test the conversion can change is type 37 in a Dark Elf city. Narrow the refusal to that case and add discriminating fixtures. Re-derive. Source: F340 To close item 4.

## F354 — Pillar of Faith on a generic card runs native

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Under the generic-unit ruling a generic card receives Pillar of Faith. F340 left Pillar on a generic card refused because the script converts a generic unit to the city race first; Pillar's own writes (+FAITH, Lucky) do not depend on that conversion. Let it run native and remove that part of the refusal; Military Workshop keeps its refusal because its ranged branch reads the converted ranged type. Re-derive. Source: F340 To close item 2.

## F355 — Great Unbinding own-side exemption

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. User fact, stated 2026-09-23: "Both wizards can have great unbinding". `UnitCalcPre.CAS:1362-1382` exempts a unit when `HASGLOBAL(W,GEGreatUnbinding)`, i.e. its own wizard also holds the global. The unit mark `greatUnbinding` states that the unit's opponent holds it, so the unit's own wizard holding it is the enemy card's mark. Project the enemy card's mark into the derivation (as `card_state.js` does for `enemyEternalNight`), make `greatUnbindingActive` skip the penalty when it is set, correct the tooltip's "Not modeled" note for the exemption, and pin the both-sides-marked case with a fixture on the native path. Source: G07.b unresolved item 1.

## F358 — Goblin Poxbearers imply Goblin Pox on both sides

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. Type 358 raises its own side's `CGGoblinPox` during recalculation (`UnitCalc.CAS:259-264`), and Goblin Pox opens on either side's global. Derive the global from a Poxbearers card on either side through a cross-side projection, and delete G07.c's type-358 refusal and `WARLORD_POXBEARER_TEMPLATE`. Source: G07.c filing B.

## F359 — Warlord heavy-unit Flying to Thrown block

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. `UnitCalc.CAS:1270-1282`: types 189/260/261/331 with calculated Flying lose it and gain Thrown +1. Not modelled on either path. Model it at its rank, after Hurricane's Flying clear. Source: G07.c filing C.

## F360 — Explosive on a unit with no ranged attack

Absorbed into the Warlord port: resolve within or after F466.

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. Explosive adds +2 ranged even to a unit with no ranged attack; what the engine does with that value is not established. Establish it and model it. Source: T05 filing 1.

## F361 — Sapiens-label overwrite in the unique-building blocks

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. T05 refuses the Altar of Storm over a stated Sapiens label because the block overwrites the label; T02's other unique buildings have the same overwrite and no refusal. Re-derive from `CreateUnit.CAS` and make them agree. Source: T05 filing 2.

## F363 — CAS `%R` tie rounding

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **binary reconstruction (Method B)**. Low priority. `Scripts.TXT:43` defines `%R` only as "Round the operand (3.75->4)"; the calculator uses ties-to-even, which is evidenced for compiled `@System@@ROUND`, not for this script operator. It decides Beat of Swiftness at Defense 5, 15, 25. Reconstruct the CAS expression evaluator's `%R` in `CASTER.EXE` (address range unknown). Source: G07.a.

## F364 — Air Support Doctrine drone summon

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. Air Support Doctrine (spell 380, unit 364) clears the drone's Fantastic flag before its Pillar and Lava blocks (`OLSpell.CAS:181-230`, `:325-348`; `COSpell.CAS:208-257`, `:352-375`). The calculator does not model the summon, so a drone card cannot receive them. Source: F341 filing A.

## F365 — Warlord Water Walking enchantment control

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. `EncWaterWalking` grants `U.waterwalking` (`$0059E6A1`), one of Favored Terrain's three abilities; no control states it. Source: F343 filing A.

## F378 — modern Blur to the globals frame

Approved 2026-09-24 by the user in conversation ("we choose to make it a global in the current modern versions, explaining the bug in the tooltip"), from F338 filing 3 (`Reference docs/Globals-frame control census.md`, BLUR). Category: **other**. On CoM2 and Warlord, `ApplyAttack` reads Blur from the turn-relative `CGADEnemy` side, so only the tactical defender's army Blur is read, in both directions of the exchange, including the counterattack (the H1 bug). Replace the per-card `blur` control on those two versions with one globals-frame control and a matrix global. The tooltip states the bug. The DOS versions keep the per-card control. Re-derive every claim.

## F380 — Moon and Conjunction globals to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 1 (`Reference docs/Globals-frame control census.md`). `badMoon` (CoM 1, CoM2, Warlord), `goodMoon` (CoM2, Warlord) and `natureConjunction` (CoM 1, CoM2, Warlord) apply to every unit of the matching realm with no owner test. Move them off the unit card into the globals frame and the matrix's global inputs, following F339's shape (`c2a4325`) and U02's shared version gate (`7e168ef`). Re-derive every claim.
Re-scoped 2026-10-20: the CoM 1 half is decided in *CoM 1 control set*.

## F381 — spell wards to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 2. Spell Ward (CoM2, Warlord, and CoM 1) apply their penalties to every unit of the warded realm fighting in the city, with no owner test. Replace the per-card controls with one globals-frame combat-city ward select and matrix global. The ward's counter of combat spells stays unmodelled (CLAUDE.md, Deliberate deviations); the tooltip says so. Re-derive every claim.
Re-scoped 2026-10-20: the CoM 1 half is decided in *CoM 1 control set*.

## F382 — Pillar of Faith range and floor

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. F338 filing 5. `CreateUnit.CAS`'s Pillar block sums eleven `FAITH=FAITH+1` terms, so the count is 0..11, and a Pillar city holding k of Altar of Storm, Altar of the Sun, Altar of the Moon and Basilica has faith of at least k. Set the control's maximum to 11, correct the tooltip (only the resulting Resistance is uncapped), extend the T02 faith-floor refusal (formerly `Calculator/cast_execution.js`, in the deleted JavaScript port) from Moon and Basilica to all four, and retire or rewrite `pillarOfFaithResistanceUncappedWarlord`. User decision: saved states above 11 halt on restore, with no migration. Re-derive every claim.

## F385 — Mislead combat-store provenance

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **documentation**. Low priority. F377 filing A. Verify the UNVERIFIED `mislead:combatSource` provenance against `CombatSpellEffect`'s generic store `$5CA1F0` and the combat-cast caller chain into it.

## F387 — script custom stat selectors

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **binary reconstruction** (Method B). Low priority. F351 filing A. Reconstruct the `Caster.exe` script interpreter's `GETSTAT`/`SETSTAT` handling of selectors 100-119 (`UnitT.custom`) and the per-recalculation copy of `custom` into the calculated `Units[]` record. This address-backs Custom2 (Lord of Storm, F351), Custom19 (Warlord Mechanical), Custom13 and Custom17, which now rest on `MASTER.CAS` declarations.

## F366 — Warlord Clairvoyance global control

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. The Clairvoyance global grants `U.forester` (`$005A18AA`); no control states it. Source: F343 filing B.

## F367 — Warlord Baray city control

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **faithfulness**. Low priority. The Baray grants Water Walking at type-219 creation and to city defenders; no control states it. Source: F343 filing C.

## F375 — Warlord `OLSpell.CAS` `SChaosChannels` under the bracket rule

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-23b closing block. Category: **faithfulness**. Takes over the remainder of C04.M and F371. Model the `OLSpell.CAS`:800-813 arm (condition line `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, Doom Mastery absent) on the branch the CLAUDE.md bracket ruling selects (per F374's readings, accepted by the user on 2026-09-24: the ELSE copy at :808-811; re-derive), then remove the Warlord branch of `modernC04Refusals` (formerly `Calculator/cast_execution.js`, in the deleted JavaScript port) so Warlord Apotheosis beside a Chaos Channels mark runs native, and confirm or correct the Warlord Chaos Channels single-outcome qualification (F371 claim 5).

## F376 — modelled unbalanced `IF` lines against the bracket rule

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-23b closing block. Category: **faithfulness**. For each line of `Reference docs/Script source/Unbalanced IF conditions.md` whose effect the calculator models (candidates include Warlord `UnitCalc.CAS`:134 and :626, `UnitCalcPre.CAS`:881, :1567, :1611 and :1821, `COSpell.CAS`:56 and :669, `DisAbil.CAS`, `CombatEndTurn.CAS`; re-derive which are modelled), compare the modelled reading with the CLAUDE.md bracket ruling and fix or narrow what differs. F374's readings table (`Reference docs/Script source/Unbalanced IF conditions.md`, Readings) is a lead; re-derive. F350 kept the Tactician gate (`UnitCalc.CAS`:626) as the card's mark alone; re-check it here. `OLSpell.CAS`:802 is F375's.

## F372 — combat-time Undead immunities after the Hierophany strip

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-23 closing block. Category: **faithfulness**. Low priority. `applyUndeadImmunities` grants Undead immunities at combat time and so re-adds Death, Cold and Illusion Immunity after Warlord Hierophany's `d:hierophany:immunities` and `d:hierophany:abilityStrip` clears. `applyAnimatedEffects` (Weapon Immunity) and the flat path's `applyRebuildEffects` also grant after the strip in `normalizeCombatUnit`. It also serves the flat-only Blood Lust, Vampirism and Revenant grants.

## F373 — Warlord Midget Submarine creation-time Invisibility

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-23 closing block. Category: **faithfulness**. Low priority. Warlord `CreateUnit.CAS`:233-235 sets `EncInvisibility` on the Midget Submarine at creation; roster unit 361 shows no Invisibility. Re-derive.

## C13.b — Warlord Tactical Drill and Discipline

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-21. Category: **faithfulness**. Split out of C13.
Define faithful input semantics for Warlord [221] Tactical Drill and disabled/custom [271]
Discipline, including whether Tattoo Magic is researched for the overland route. Model the
distinct old/new enchantment ids and overland/combat layers: `OLSpell.CAS`:68-140 writes generic
Discipline and clears the old overland flag under Tattoo Magic, while `UnitCalcPre.CAS` maps the
calculated new flag to the old flag before the compiled consumer. Preserve training and other
non-cast producers, repeated recalculation and native admission; do not keep a single scalar as a
proxy for both routes.

## C13.c — Warlord Conjuring Pact

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-21. Category: **faithfulness**. Split out of C13.
Replace the synthetic permanent `nausea` path with Warlord spell [343] Conjuring Pact
(`SpellTypeGroup=13`, combat, `EnchantmentID=94`, `Custom=True`, `NonMagic=True`). Join its
complete admission and continuation to the base combat flag. At `UnitCalcPre.CAS`:1131-1141 the
early hook reads that source: Fantastic units receive base combat Creature Binding, while other
units receive current To Hit and To Block penalties. Migrate both branches, remove the unsupported
automatic Magic Immunity refusal only when C01.M.c supplies the live record gate, and cover source
layer, refusal, ordering and repeated recalculation without inventing a permanent Nausea flag.

## Defects with evidence in hand

### F226 — Create Undead damage routing

Category: **faithfulness**.

The flag model is implemented: all-version
control/roster import, staged record projection, Warlord grants and the shared immunity gate.

**F226.2 — route the damage in the remaining versions.** MoM 1.31 routes conventional and
Poison damage through its native category gates and retains Death Gaze's regular category.
Five native-enumerated fixtures cover the gates, and `runRiderHistogramChecks` includes
Create Undead in its DOS non-normal composition family. Native healing consumes these
categories in its existing regular-then-undeath order.

For Warlord (the DOS builds and CoM2 are done), send the damage Create Undead colours into the
undead bucket as the engine does it: the whole conventional roll on Caster. Add the
corresponding composition rows and check affected fixtures and combat healing against the
build's source.

### F229 — Exorcise's created-undead penalty carries a realm term no version tests

Category: **faithfulness**. Remaining versions are deferred until their ports.

MoM 1.31 is complete: `BU_Attack` supplies -4 for an eligible Chaos or Death target and
subtracts another 5 solely for the persistent mutation bit `0x20`. The resolver uses that
native modifier without another realm gate. Canonical evidence is `combat.c`'s
`BU_Attack` Dispel Evil block (`0x99F72..0x99FF1`); the existing
`blackChannelsCastUndeadDispelEvilMoM131` fixture covers the persistent cast mutation.

Verify Warlord (the DOS builds and CoM2 are done) against its gate when its port runs: the
compiled additional penalty gate is `EncUndead` alone (`Combat.ApplyAttack.pas`, `$005B2A85`),
which a Warlord script may overwrite. Remove any additional realm requirement from the
extra-penalty clause in that port.

### F280 — Modern Supernatural damage floor has an effective-defense gate

Absorbed into the Warlord port: resolve within or after F466. The CoM2 port applies the gate, and
`supernaturalFloorBelowDefense80CoM2` and `supernaturalFloorWithheldAtDefense100CoM2` carry it.

*Category: faithfulness.* Approved 2026-09-14 from the F180 source-reading review.

`Combat.ApplyAttack.pas` applies the modern Supernatural minimum only on non-Doom attack rolls
when `aflags.supernatural` is set, effective defense is below 80, and post-defense damage is below
the floor. The calculator's `supernaturalMinDamageFn` currently supplies the floor without the
defense gate, so a target with Magic Immunity (effective defense 100) can receive a floor the
engine withholds. Add discriminating preset coverage for defense below and at/above 80, then move
the gate into the existing calculation path and correct affected fixture expectations. Keep the
Doom-arm exclusion and the source-specific modern scope. One subtask.

## Filed out of the rows 41–50 migration batch

Filed 2026-09-16 on the user's approval, out of the ten `To close` blocks of subtasks G02.D
(`2854b5c`) through G01.M (`61dc21b`). Each item below is one prompt. Where a row states a
gap the batch deliberately left open, the instruction is to close it toward the binary.

Two decisions from that batch were resolved without filing: the two Flame Blade target
refusals — fantastic-realm in MoM 1.31 / CP 1.60, permanent-Fantastic in the modern builds —
**stay**, being the group gates the binaries run. The `fantastic:weapon` flat-versus-cast
difference stays unfiled: the cutover erased it by deleting the flat path.

### F283 — The base `EncTransmuteEquipment` grant may be a duplicate-cast gate

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **binary reconstruction**.

`CreateUnit.CAS` grants a base `EncTransmuteEquipment` flag "to prevent redundent enchantment",
while the duplicate test the admission runs reads only the overland and combat layers. So the
calculator admits a Transmute Equipment cast on an already-equipped unit. Current behaviour
matches the preceding flat path and is pinned by a check. Establish from the scripts and the
binary whether the grant is meant to refuse that cast, and follow the result.

### F285 — Warlord's stacked-Prayer arm omits its ranged write

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **faithfulness**. Found by review during G01.M, verified against the script, and
deliberately left unasserted there rather than pinning the wrong value.

The stacked-Prayer arm writes `SRanged`/`SRangedBuff` (`UnitCalcPre.CAS!NORAGE!+9`), and the step
body writes only `atk`/`def`/`res`. A Warlord card holding both Prayer and High Prayer with a
ranged channel is therefore one point light. The defect sits on both execution paths, which is
why no A/B probe could see it. Add the write and a ranged assertion to the existing G01.M check
block. Expect preset movement.

### F286 — Poor Vision ignores its own-wizard Eternal Night exclusion

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **faithfulness**. Same provenance as F285.

Poor Vision requires the unit's own wizard *not* to hold Eternal Night
(`!NOBLOODANDIRON!+5`), and `warlordEternalNightActive` carries no own-side term, so a card
stating both own and enemy Eternal Night takes a −2 Ranged the engine skips. Also on both paths.

Settle `ETERNALNIGHTCOUNT`'s population as part of the fix — whether it counts all wizards or
opponents only is not established in the files read so far, though the `HASGLOBAL` guard the fix
turns on is unambiguous. Expect preset movement.

### F293 — The modern group-15 permanent-Fantastic refusal is unwitnessed

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **other** (coverage). Filed 2026-09-16 on the user's approval, out of F282.

Group 15 is `SGUnitBuffNormalUnit`, whose gate reads the **permanent** `BaseUnits[].Fantastic`
(`$0053DC9A`/`$0053DCC5`, `F264.1.evidence.md`), so a permanently Fantastic target refuses the cast
and reaches neither arm. Three modern records are group 15: Flame Blade (`spells.ini` [86] base
CoM2, [281] Warlord), Apotheosis/Destiny ([229], `EnchantmentID=57`) and Transmute Equipment ([264]).

F282's A/B probe found the refusal is **correct on the cast path and wrong on the flat path**, and
that **no fixture witnesses either**. Eight probe rows moved when admitting Fiery Fury switched
those cards from flat to cast: a base-Fantastic card carrying Destiny lost `atk 10→5`, `def 5→1`,
`res 5→1`, `hp 20→10`, and one carrying Flame Blade lost `atk 8→5` and its magic weapon. Every one
of those losses is the engine's own refusal finally applying. The suite stayed green throughout,
which is the point: the corpus cannot see it.

F281 hit the same shape from the other side and pinned its own case
(`flameBladeCombatSummonedRefusedWarlord`), but that fixture reaches the refusal through Combat
Summoned. What is unasserted is the refusal for a **stated** base-Fantastic card, and for Destiny
and Transmute Equipment at all.

Add discriminating preset fixtures for the refusal and its admitted sibling, per record and per
modern build. Do not change behaviour: the cast path already matches the binary. The flat path's
wrong grant went with the cutover, not this item.

### F296 — `LionheartoldHPBonus` is silently dropped

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **faithfulness**. Low priority. Filed 2026-09-16 on the user's approval, out of C09.b.

`Units.RecalculateUnits.pas:1738-1739` adds `LionheartoldHPBonus` to **both** `U.goldhp` and `U.hp`,
loaded through `$00709FE4` and applied separately to each destination. The calculator models it
nowhere — a repo-wide search finds the name only in the Pascal reconstruction and `MODDING.INI`.

`MODDING.INI:532` sets it to `0` in both shipped builds, so nothing observable is wrong today. A mod
that sets it diverges silently, which is the reason to record it rather than the reason to fix it
now. The two configured siblings are modelled: `EnduranceHpBonus=4` and `LionheartHpBonus=8`
(`:528`, `:530`).

### F299 — Wraith Form has no step in any engine

Absorbed into the Warlord port: resolve within or after F466. The shared `Caster.exe` arm is
ported from `Reference docs/Caster binary/F299.evidence.md`; Warlord's script writes remain.

Category: **faithfulness**. Filed 2026-09-16 on the user's approval, split out of C09.c so the
terrain keys could migrate without it.

Wraith Form is the one C09 key that is **not a carrier conversion**. There is no `c:wraithForm`, no
`DOS_SPECIALS_FLAGS` entry, no `steps.js` scope row, no manifest position and no PROVENANCE anchor in the deleted JavaScript
port, whose file and line pointers this row cites. Its effects were read straight off the finished ability map by two combat helpers —
`hasWeaponImmunityEffect` and `hasNonCorporealEffect` (`combat_special_attacks.js:742`, `:782`) —
plus the post-run `wraithFormBypassesWI` (`stats.js:2852-2855`) feeding the finished weapon ladder,
and the `encMagic` disjunct at `stats.js:1430`.

What the engines actually write:

- modern (`Units.RecalculateUnits.pas:1519-1525`): `weaponimmunity`, `noncorporeal`,
  `EnchantmentFlags[EncMagic]`
- MoM (`unitcalc.c:754-760`): non-corporeal, weapon immunity, swimming — **no** `Weapon_Plus1`
- CoM 1 (`:981-988`): the same three **plus** `Weapon_Plus1 = 1` (`com1:0x8F36B`), which
  `R6.1a.evidence.md:406-407` confirms is CoM 1's alone

No build changes realm or race. `EncWraithForm = 47` is evidenced (`SharedConstants.pas:782`), and
`spells.ini` [168] is group 1, `CastingLocation=0` in both modern builds.

Two things make this its own row rather than a sub-part:

1. **`weaponImmunity` and `nonCorporeal` are separate keys with their own producers, and neither
   lists Wraith Form** (`stats_origins.js:1462-1473`, `:980-983`). Giving Wraith Form a carrier means
   deciding whether those keys gain `buffs`-origin producer rows or whether the two helpers keep
   reading the merged map. No ruling exists.
2. **Ruler of Underworld writes `EncWraithForm` in the engine** — `Units.RecalculateUnits.pas:1512-1517`,
   `$0059EA93..$0059EB4D`, when the owner holds `GEKingOfUnderworld` — and the calculator models that
   as a **reader disjunct in three places**, not as a write. Once the flag is
   a carrier that write becomes representable, and the two routes must be reconciled or one doubles.

Also unmodelled and worth naming here rather than rediscovering: Warlord `COSpell.CAS:627` (Power of
Death) and `COSpell.CAS:481` + `CreateUnit.CAS:745` (a Necropolis-built unit gets permanent
`EncUndead` **and** `EncWraithForm`) both write the flag.

### F295 — Unmodelled script writes to `EncIronSkin` and `EncLandLink`

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Category: **faithfulness**. Filed 2026-09-16 on the user's approval, out of C09.a.D's review.

Three shipped Warlord script sites write `EncIronSkin` and the calculator models none of them:

- `UnitCalcPre.CAS:455-459` — Arcane Ward above 8 sets it.
- `UnitCalcPre.CAS:659-662` — a second Arcane Ward arm.
- `COSpell.CAS:575` — Power of Nature's mass grant writes it, the same shape as the Power of Chaos
  block that F282 established is *not* a spell's own cast.

`arcaneWard` is already a modelled key, so these are in scope rather than new functionality. They
became reachable when C09.a.D converted `c:ironSkin`'s gate to read the native carrier instead of
the card's ability map: a grant that writes the carrier now reaches the step, where before only a
marked control did.

The two `GETITEMPOWER` clears that also touch the flag (powers 83 and 74, base `UnitCalcPre.CAS:8-10`)
are **hero equipment**, which the project contract defers until everything else works. They are named
here so they are not filed separately, not because they are in this row's scope.

Four shipped script sites write `EncLandLink`, and the calculator models none of them either:

- `COSpell.CAS:573` — Power of Nature's mass grant, two lines above the `EncIronSkin` write at `:575`.
- `EnterCombat.CAS:527` — a combat-entry grant under `IF (BUFF=1)`.
- `SpellMysticSurge.CAS:31` — Warlord's random grant loop.
- `SpellMysticSurge.CAS:10` — the base CoM2 loop's `IF (R=7)` arm, so this half is not Warlord-only.

`landLinking` became reachable the same way `ironSkin` did, when C09.c converted `c:landLinking`'s
gate to read the native carrier. Item power 55 (`UnitCalcPre.CAS:586`) is hero equipment and is named
here for the same reason powers 83 and 74 are: so it is not filed separately.

### F292 — The modern blade/wind records have no group/location table

Category: **documentation**.

C08.D transcribed the DOS `SPELLDAT.LBX` rows for its records. Do the same for the modern
`spells.ini` rows behind Guardian Wind, both Flame Blade records and Fiery Fury — group, casting
location and enchantment id per build — in the CoM2 reference docs.

## Structure and duplication

### T8 — Give the code's unsourced engine claims a citation or an evidence home

*Category: documentation.* Run `node tools/comment_citation_census.js` before each pass;
its current flags cover the port and combat-resolution sources, including code documentation
that makes no engine claim. Read each block to distinguish those cases. A source pointer makes
a claim inspectable; an adjacent provenance anchor is needed for the provenance audit to see it.
Use `tools/comment_quotation_check.js` on the sources triaged and inspect every missing quote.

Deferred, other versions only: **T8.5** the remaining current sources. These resume when the user starts the other versions.
Re-measure the population rather than carrying counts or file lists from the deleted derivation
system. Missing binary evidence is filed through the project's reconstruction procedure,
not supplied by an inferred formula.

### F270 — The tooltip system is overhauled

*Category: other.* Low priority and deliberately late, on the user's 2026-09-07 ruling.
Nothing depends on this rewrite.

Write and source-verify the control descriptions for CoM2 and Warlord in each
version's control table (`Calculator/control_tables.js`) against each version's sources. Drafts
are the `tooltip` prose `ABILITY_DEFS` and `ENCHANTMENT_DEFS` carried at `92ac007`.
The modern Wall of Darkness description remains unsupported: the retained reconstructions
do not establish its targeting/visibility tests or which abilities see through it. Establish
that source before replacing the unsupported description with a precise mechanic.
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

### F238 — The Warlord source-order tables are pinned to a script set the tree no longer ships

Category: **documentation**. Filed 2026-09-02 on the user's approval, out of F227.6.

`Reference docs/Caster binary/CoM2 binary - unit recalculation.md` §"Warlord regions b and d:
source order" carries two `| Lines | Ordered block |` tables (46 rows) and six prose bullets whose
line numbers are 1.5.12.7's, pinned by the section's own md5 table. F227.6 left them whole and
corrected the preamble to say the release is no longer shipped and is recoverable at `2c0fd48^`.

They are not stale against what they cite, which is why F227 did not convert them: the section
states its referent. But they are the last script line numbers in the tree, and a reader who wants
the order in 1.5.12.9 has to re-derive every row against the alignment tables the F227 journal
entries record (`UnitCalcPre.CAS` shift 0 through 1084, +11 from 1119; `UnitCalc.CAS` +2 from 49, −8
from 345).

Re-derive the section against `Warlord 1.5.12.9` with each row bounded by the enclosing `!LABEL!`
rather than a line number, so the next script swap moves nothing. This is a reading of ~50 blocks,
not a citation swap.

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
| Q28 | Source settled: race and Fantastic are independent fields (`Units.RecalculateUnits.pas`:221-226, `combat.c`:112, :143-149), and native Warlord/DOS paths can produce Fantastic with an existing mundane race. Race-only readers see the mundane/no-realm value; the calculator's `fantastic_arcane` token is a compatibility deviation. Restricting the pair or changing affected consumers needs a separate task. |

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
