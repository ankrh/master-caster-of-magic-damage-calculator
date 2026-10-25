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
| 1 | **F851** | The Rulings and deviations for CoM2. Category: decision. |
| 2 | **F825** | `tools/caster_oracle.py`: CoM2 and Warlord stats and requests computed by `Caster.exe` itself under emulation; city state remains. Category: other. |
| 3 | **F852** | `Caster.exe` record layouts: `CombatdataT`, `GameDataType`, the battle-unit state and the `WizardT` drift. Category: binary reconstruction. |
| 4 | **F459.2** | The lair branch of combat entry: `laircombat`, `CreateLairDefenders`, `lairontile` and the lair dialog's response. Category: binary reconstruction. |
| 5 | **F459.3** | `GenerateCombatTerrain`, part 1: entry to the block before its `CityTile` call, with `Isvalidcombattile` and `addmountainifvalid`. Category: binary reconstruction. |
| 6 | **F459.4** | `GenerateCombatTerrain`, part 2: to the block before the first `addriver` call, with `CityTile` and `IsRiverTile`. Needs F459.3. Category: binary reconstruction. |
| 7 | **F459.5** | `GenerateCombatTerrain`, part 3: to the routine's end, with `addriver`. Needs F459.4. Category: binary reconstruction. |
| 8 | **F459.6** | The combat city and the starting squares: `GenerateCombatCity`, `CentralStructure`, `fortress` and `CombatUnitStartingPosition`. Category: binary reconstruction. |
| 9 | **F459.7** | The script interpreter's `GETTERRAIN` arm, `CombatTileTerrain` and `CombatUnitOnTile`. Category: binary reconstruction. |
| 10 | **F459.8** | Round 1 up to the click: `CombatUI`'s branches before the click, the human and AI turn entries, `CheckCombatEnd`. Category: binary reconstruction. |
| 11 | **F459.9** | `CombatEndTurn`, if F459.8 finds a half-turn before the click. Needs F459.8. Category: binary reconstruction. |
| 12 | **F459.10** | `CETProcess` and its UI triggers, under the same condition as F459.9. Needs F459.8. Category: binary reconstruction. |
| 13 | **F459** | `tools/caster_oracle.py`'s combat-entry convention replaced by the reconstructed order. Needs F459.2–F459.10, F825. Category: other. |
| 14 | **F853** | `Caster.exe` reads that treat a player specially. Needs F459.8. Category: binary reconstruction. |
| 15 | **F854.2** | Which city, type and `newgame` flag each caller of `Newunitfromcity` passes, and what gates the call. Category: binary reconstruction. |
| 16 | **F854.3** | What the interpreter does for CoM2 `CreateUnit.CAS`'s statements: `RunScript`, `SetScriptNumVar` and the command arms. Category: binary reconstruction. |
| 17 | **F854.4** | A census of compiled tests of a unit's type index or template row against constants, and the remaining level and experience writers. Category: binary reconstruction. |
| 18 | **F855** | The loader bindings of `ApplyAttack`'s INI globals and of the spell path's script names. Category: binary reconstruction. |
| 19 | **F856** | `CombatSpellEffect`'s case bodies and `ValidCombatSpellTarget`'s body, by spell family. Category: binary reconstruction. |
| 20 | **F857** | The `Caster.exe` movement, terrain and water tests the Rulings rely on. Category: binary reconstruction. |
| 21 | **F849.1** | The DOS solver split into a shared core and a DOS step driver, by moves only (design option (c), C1). Category: other. |
| 22 | **F849.2** | The core's row extension, outcome type and word type become engine parameters (C2). Needs F849.1. Category: other. |
| 23 | **F849.3** | A second native engine: build, loader, ABI and a page layer that dispatches by engine. Needs F849.2. Category: other. |
| 24 | **F858** | CoM2 engine data as build products of `tools/` generators. Category: other. |
| 25 | **F460** | CoM2 build, records, translator, support table, `NewUnit` with `CreateUnit.CAS`, and the city-build Ruling. Needs F849.3, F852, F854.2, F854.3, F854.4, F858. Category: faithfulness. |
| 26 | **F461.1** | CoM2 `RecalculateUnits` region a, its level and magic-weapon callees, and the script gate. Needs F460. Category: faithfulness. |
| 27 | **F461.2** | CoM2 `RecalculateUnits` regions c and e: combat globals and auras. Needs F461.1. Category: faithfulness. |
| 28 | **F859** | CoM2 combat start, ported. Needs F459, F461.2. Category: faithfulness. |
| 29 | **F463.1** | CoM2 solver: the die model and the record hooks. Needs F849.3, F855, F859. Category: faithfulness. |
| 30 | **F463.2** | CoM2 solver: the `ApplyAttack` figure kernel. Needs F463.1. Category: faithfulness. |
| 31 | **F463.3** | CoM2 solver: the call steps and the melee exchange. Needs F463.2. Category: faithfulness. |
| 32 | **F463.4** | CoM2 solver: matrix means. Needs F463.3. Category: faithfulness. |
| 33 | **F463.5** | CoM2 solver: the card, and a comparison tool beside the attack instrument. Needs F463.3. Category: faithfulness. |
| 34 | **F463.6** | CoM2 solver: the sampler. Needs F463.3. Category: faithfulness. |
| 35 | **F464** | CoM2 requests, split by request family before starting. Needs F463.6, F856. Category: faithfulness. |
| 36 | **F860** | CoM2 fixtures re-baselined, and the UI suites proposed for CoM2. Needs F464. Category: other. |
| 37 | **F215.1** | CoM2 gains a positive Black Sleep and a positive Shatter assertion. |
| 38 | **F861** | CoM2 sweep against the `Caster.exe` oracles. Needs F860. Category: other. |
| 39 | **F862** | CoM2 control descriptions. Needs F860. Category: documentation. |
| 40 | **Q26** | The R9-G1a-R3 evidence-scope disagreement. |

### Later: Warlord

Warlord rows, and the Warlord halves of rows shared with CoM2; they become a Warlord plan when
Warlord starts. The CoM2 halves are in: F463 (F226.2, F229, F280, F360), F464 (F283, F293,
F299, C05.c.M, C05.d.M), *CoM2 control set* (F380, F381, F378, F334), F858 (Q1, Q2, Q8, T15), F860 (F495)
and F862 (F270). The CoM 1 halves of F226.2 and F229 are done (F456, F457.4); of F380, F381 and
F522 in CoM 1's control set; of F495 in F820; of F270 in F270.2.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F864** | Warlord's Rulings for the first round and for `EnterCombat.CAS`'s hashed outcomes. Held until Warlord's turn. Category: decision. |
| 2 | **F226.2** | Modern: route Create Undead damage through each engine's native category gates and healing. MoM 1.31 and CP 1.60 are complete. Category: faithfulness. |
| 3 | **F229** | Modern: verify the created-undead extra Dispel Evil / Exorcise penalty when their ports run. MoM 1.31 and CP 1.60 are complete. Category: faithfulness. |
| 4 | **F380** | Modern: Bad Moon, Good Moon and Nature Conjunction move from the unit card to the globals frame. Category: other. |
| 5 | **F381** | Modern: Spell Ward moves from the unit card to the globals frame as a combat-city ward select. Category: other. |
| 6 | **F495** | The modern distance-1 ranged fixtures, against each version's own adjacent ranged test (CoM2 and Warlord: `Caster binary/F521.evidence.md`). Category: other. |
| 7 | **F270** | Finish source verification of control descriptions for the modern versions, including modern Wall of Darkness's missing targeting evidence. Low priority, deliberately late. |
| 8 | **T8.5** | The remaining current sources' unsourced engine claims get a citation or an evidence home. Category: documentation. |
| 9 | **Q1** | Modern: Troll roster/manual discrepancies. Category: other. |
| 10 | **Q2** | Modern: Draconian resistance question. Category: other. |
| 11 | **Q8** | Modern: Wraith Life Steal magnitude. Category: other. |
| 12 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 13 | **F465** | Warlord INI data and script labels on the stat side. Needs F461.2. Category: faithfulness. |
| 14 | **F466** | Warlord requests with the absorbed Warlord rows; `wallOfFireBoost` goes. Needs F465, F463. Category: faithfulness. |
| 15 | **F467** | Warlord click, attack calls and resolution in native code. Needs F466. Category: faithfulness. |
| 16 | **C13.b** | Warlord Tactical Drill / Discipline input semantics and native flag-layer mapping. Category: faithfulness. Split out of C13. |
| 17 | **C13.c** | Warlord Conjuring Pact admission, combat source, Creature Binding branch and continuation. Category: faithfulness. Split out of C13. |
| 18 | **C05.c.M** | Modern Animate Dead **cast admission**. **Blocked, source gap**: the only `SETCOMBATENCHANTMENTFLAG …EncAnimated` in any shipped script is `SpellMysticSurge.CAS:33`, a random grant. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 19 | **C05.d.M** | Modern `enchantment:animated` remaining migration parts. **Blocked, source gap**: `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`, so the cast admission has no located record and three of the five parts stay unwritten until it resolves. Category: faithfulness. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 20 | **F372** | `applyUndeadImmunities` re-adds Death, Cold and Illusion Immunity, and Animated's grant Weapon Immunity, after the Warlord Hierophany strip. Low priority. Category: faithfulness. |
| 21 | **F375** | Warlord `OLSpell.CAS` `SChaosChannels` under the CLAUDE.md bracket ruling: Apotheosis beside a Chaos Channels mark goes native. Category: faithfulness. |
| 22 | **F376** | Re-check the calculator-modelled unbalanced `IF` lines against the CLAUDE.md bracket ruling. Category: faithfulness. |
| 23 | **F352** | The racial-building, generic-unit, type-id and Fantastic rulings are applied to Altar of the Sun and Alumni of Academy. Category: faithfulness. |
| 24 | **F353** | T03's "Wild game on a generic card" refusal narrows to type 37. Category: faithfulness. |
| 25 | **F354** | Pillar of Faith on a generic card runs native under the generic-unit ruling. Category: faithfulness. |
| 26 | **F355** | Great Unbinding's own-side exemption: `greatUnbindingActive` also skips when the enemy card marks Great Unbinding. Category: faithfulness. |
| 27 | **F358** | A Goblin Poxbearers card on either side implies Goblin Pox; the G07.c type-358 refusal goes. Low priority. Category: faithfulness. |
| 28 | **F359** | The Warlord heavy-unit block: types 189/260/261/331 with Flying lose it and gain Thrown +1. Low priority. Category: faithfulness. |
| 29 | **F360** | Establish what Explosive's +2 ranged does on a unit with no ranged attack. Low priority. Category: faithfulness. |
| 30 | **F361** | The Sapiens-label overwrite in T02's unique-building blocks. Low priority. Category: faithfulness. |
| 31 | **F364** | The Air Support Doctrine drone summon, so a drone reads non-Fantastic for the Pillar and Lava grants. Low priority. Category: faithfulness. |
| 32 | **F365** | A Warlord Water Walking enchantment control (`EncWaterWalking` to `U.waterwalking`). Low priority. Category: faithfulness. |
| 33 | **F366** | A Warlord Clairvoyance global control granting Forester. Low priority. Category: faithfulness. |
| 34 | **F367** | A Warlord Baray city control (type-219 creation and city-defender Water Walking). Low priority. Category: faithfulness. |
| 35 | **F373** | Warlord Midget Submarine's creation-time `EncInvisibility` is missing from its roster unit. Low priority. Category: faithfulness. |
| 36 | **F280** | Enforce modern Supernatural's effective-defense-below-80 gate and correct affected fixtures. |
| 37 | **F283** | Settle whether the base `EncTransmuteEquipment` grant refuses a Transmute Equipment cast. |
| 38 | **F285** | Warlord's stacked-Prayer arm makes its `SRanged`/`SRangedBuff` write. |
| 39 | **F286** | Poor Vision honours its own-wizard Eternal Night exclusion, with `ETERNALNIGHTCOUNT`'s population settled. |
| 40 | **F295** | Unmodelled script writes to `EncIronSkin` and `EncLandLink`. |
| 41 | **F296** | `LionheartoldHPBonus` is silently dropped. |
| 42 | **F299** | Wraith Form has no step in any engine. Split out of C09.c. |
| 43 | **F293** | The modern group-15 permanent-Fantastic refusal gets discriminating fixtures. |
| 44 | **F378** | Modern Blur moves from the unit card to the globals frame as the tactical defender's army Blur, with the CGADEnemy bug explained in its tooltip. Category: other. |
| 45 | **F382** | Pillar of Faith's faith count is bounded to 0..11 and its floor covers all four unique buildings. Category: faithfulness. |
| 46 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 47 | **T15** | The Markdown roster tools' drift from the roster JSON is fixed. |
| 48 | **F238** | The Warlord source-order tables in `CoM2 binary - unit recalculation.md` are re-derived against 1.5.12.9 with label-bounded rows. |
| 49 | **F334** | Breakthrough's `melee`/`meleeDef` select becomes a checkbox, with a stated saved-state migration. Category: other. |
| 50 | **F335** | Destiny/Apotheosis step labels agree on Warlord, and the Rust tooltip stops calling permanent-enchantment loss unmodelled. Category: documentation. |
| 51 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. |
| 52 | **F342** | A unique racial building together with a Lava Smelter grant follows `CreateUnit.CAS`'s `GOTO` past the Lava block. Low priority. Category: faithfulness. |
| 53 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 54 | **F345** | Evaluate whether the Warlord Obsolescence Rearmament end-of-turn upgrade pass should be modelled, and in what form. Low priority. Category: decision. |
| 55 | **F363** | Method B: the CAS `%R` operator's tie rounding, which decides Beat of Swiftness at Defense 5, 15, 25. Low priority. Category: binary reconstruction. |
| 56 | **F385** | The `mislead:combatSource` provenance is verified against `CombatSpellEffect`'s store `$5CA1F0`. Low priority. Category: documentation. |
| 57 | **F387** | Method B: the script `GETSTAT`/`SETSTAT` handling of selectors 100-119 and the recalculation copy of `UnitT.custom`. Low priority. Category: binary reconstruction. |
| 58 | **F540** | The Warlord Blood Sucker fixture notes cite code that no longer exists. Low priority. Category: documentation. |
| 59 | **H1** | Contact Seravy about the Blur bug. |
| 60 | **H2** | Contact Seravy about the Bless defense term's missing breath flag. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 2 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 3 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 4 | **F41.3** | The modern nine-step hero table. |
| 5 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |

## F495 — Ranged fixtures at distance 1 move to distance 2 unless the ranged/melee switch is their claim

Approved 2026-09-29 by the user in conversation. Category: **other**. At distance 1, 1.31's `Battle_Unit_Attack` makes the click ranged only when the attacker's ranged strength exceeds half its melee, it has a ranged attack, and the defender is not immune to that ranged class (Missile Immunity against missiles, Magic Immunity against magic); otherwise it melees (`Reference docs/DOS reconstructed/combat.c`, 131:0x9AE55..0x9AED6). F410's corrections to the Weapon-over-Missile-Immunity overwrite and to Black Sleep against Missile Immunity rested on distance-1 fixtures that melee'd, and were reversed on 2026-09-29 by restating them at distance 2. Review every fixture with `rangedDist: 1` on every version: move it to distance 2 unless the fixture exists to test the switch itself. Take each 1.31 expectation from the attack instrument. For the other versions, confirm that version's own distance-1 test before relying on it.
Re-scoped 2026-09-30 by the user: the MoM 1.31 half is done (`b8dad9e`); about 170 fixtures of the other versions remain at distance 1, all pending.
Re-scoped 2026-10-17: the CP 1.60 half is done (F791). Re-scoped 2026-10-20: the CoM 1 half is in F820.

## F540 — Warlord Blood Sucker notes

Approved 2026-09-30 by the user in conversation, from the second parallel run. Category: **documentation**. Low priority; waits for the Warlord port. From F525: `bloodsuckerBasicMeleeWarlord`, `bloodsuckerRangedWarlord` and siblings (`Calculator/presets_warlord_effects.js`) cite a Blood Sucker block in `combat_fear_and_touch.js` and a ranged flag in `combat.js` that are gone.

## F849 — a shared solver core and a second native engine

Approved 2026-10-25 by the user in conversation; split 2026-10-25 after F848. Category: **other**.
The user chose option (c) of `Reference docs/Modern solver design.md` (F848, 2026-10-25): one
engine-free solver core, and a step driver per engine, each engine its own wasm unity build. Its *(c)* section names the
core's contents, the hooks and the DOS proof.
- **F849.1** (C1): split the DOS solver files into the core and a DOS driver by moves only; each
  DOS build's `.wasm` stays byte-identical.
- **F849.2** (C2): the core's row extension, outcome type and word type become engine parameters,
  with no DOS number changing (`preset-checks` on the three DOS builds,
  `tools/matrix_native_digest.js` and `tools/native_card_digest.js`; ask before the long runs).
- **F849.3**: a second native engine beside the DOS one. `tools/build_native.js` builds only the DOS
  unity build `native/engine.c`; the wasm loader and ABI declarations are the DOS ones
  (`Calculator/dos_module.js`, `Calculator/dos_abi.js`); and the page and matrix worker call
  `dos*` routines directly. Give the engine-agnostic parts outside the solver one shared home
  (arena, recorder, sampler RNG, boundary, struct packing, loader) and make the page dispatch by
  engine, with no number changing in the DOS versions.

## CoM2 control set

Decided by the user 2026-10-25 (F850), from `COM2_CONTROLS` (`Calculator/control_tables.js`);
F460, F461.1–F461.2 and F464 implement it as each control's effect becomes supported. CoM2's stat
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
- Add once reconstructed (F856): Exaltation.
- Globals: Spell Ward as five checkboxes, one per realm (five consecutive city bytes,
  `CoM2 binary - unit recalculation.md`, *Spell Ward*); Blur (F378); Bad Moon, Good Moon and
  Nature Conjunction; Flying Fortress (`Units.RecalculateUnits.pas`:2332–2335); Eternal Night,
  other holders, a count (`Units.RecalculateUnits.pas`:1926–1932); Ruler of Underworld, another
  holder, a checkbox (`Units.RecalculateUnits.pas`:612–625); Chaos Surge and Blazing Eyes as
  counts of holders, the latter labelled Blazing Eyes holders. The counts' ranges wait on the
  player count (F852, F853).
- Globals once reconstructed: Cloud of Shadow, whose reader is not confirmed (no read in
  `RecalculateUnits`; the helptext implies a combat-start store, F459); Wall of Darkness (the
  ranged-target test); the node aura (`NodeAuraType`'s body). The node aura's form: CoM2 reads it at each unit's own overland tile
  (`Units.RecalculateUnits.pas`:1958), and combat entry stores `CombatNode` from the combat tile
  (`Caster binary/F459.1.evidence.md`); if the attacker reads the combat tile, one globals select
  (the user's lean), else to be decided. Guarded nodes: F459.2.
- Mithril, Adamantium and Orihalcon: the weapon controls and the city-build Ruling state them, as
  in CoM 1 (Adamantium overrides Mithril, `Units.RecalculateUnits.pas`:629–632).
- Not offered: Stone Skin (not defined in CoM2: `MASTER.CAS`:466 is a comment); Sanctify,
  Clairvoyance, Ruler of Heaven, Darkest Hour, Evil Omens, Call the Wild, Roots of Genesis and
  Sorcery Conjunction (no click read); Entangle (movement); Confusion, Possession and Creature
  Binding (change sides); Stasis (stops the unit acting); Counter Magic, Mana Leak, Call
  Lightning, Gate of Hades and Consecration (outside the click, or taken as landed); Fate Mastery
  (`fate=False` in every attack roll); Alchemy and Altar of Battle (stated by the weapon and
  experience controls); NoHealing, Amplifier and Egoism.
- Water Walking and Wind Walking wait on F857's water tests.
- No saved-state migrations: a retired value stops restoring.

## F851 — Rulings for CoM2

Approved 2026-10-25 by the user in conversation. Category: **decision**. As F818 for CoM 1: for
each CLAUDE.md Ruling and deviation that cites DOS addresses or names DOS versions, propose its
CoM2 form or its absence through `PROPOSALS.md`. In CLAUDE.md since 2026-10-25: the not-offered paragraph,
the random-outcome spells, Discipline's cast layer, Combat Summoned and Lesser Demon, Eternal
Night, Chaos Surge, Blazing Eyes and Ruler of Underworld, Terror, Entangle, the custom card's
ammunition and record, damaged walls, and the received bonuses. Remaining, by what each needs:
- F459.1 (`Caster binary/F459.1.evidence.md`) settles combat entry's tests, the loader's set-aside
  units and water participation. Still open: the retreat test and the rounds and passes before the
  click (F459.8–F459.10); the records at the click (F459.8–F459.10); City positions (F459.6, with
  `Caster binary/F521.evidence.md`'s wall clause); the click grid (F459.6, F459.7); the water map
  (F459.3–F459.5); guarded nodes (F459.2).
- `Caster binary/F521.evidence.md` settles the click's ranged-or-melee choice and the melee click's
  spent shots, ready to draft.
- F853: which players the card's sides are, the target-screen side, and the side a
  battlefield-wide combat enchantment is cast by; the ranges of the holder counts (also F852).
- F854.1 (`Caster binary/F854.1.evidence.md`) settles the stored level and the Fantastic rows as
  created; F854.2 and F854.3 the city-build grants of `CreateUnit.CAS`; F854.4 the custom card's
  answers to type-row tests.
- F856: the conversions CoM2 declares and their order, the Undead marker (`EncUndead` is read at
  `Units.RecalculateUnits.pas`:1649–1660; no writer outside Blood Lust and Animated is
  reconstructed), Raise Dead's and Animate Dead's returns, and Exaltation against Damage Taken.
- F857: the attacker's movement left, and the water participation the ally control states.
- The record CoM2's remaining HP after the click is read from, for the net HP loss `CLAUDE.md`
  *Architecture* states: `Combatheal` writes `BaseUnits.bonushp` while `HpPerFigure` reads the
  calculated record (`Reference docs/Modern solver design.md`, *Damage categories and record*).
Leads: the conventions `tools/caster_oracle.py` and `tools/caster_attack_oracle.py` name.

## F852 — `Caster.exe` record layouts

Approved 2026-10-25 by the user in conversation. Category: **binary reconstruction**. As F449.1
for CoM 1: the `CombatdataT` and `GameDataType` layouts (`Script source/CAS reference/Typedec.pas`),
the battle-unit state, and whether `WizardT`'s +8 drift is the record's or `GameDataType`'s
alignment (`tools/caster_record_layout.py`; `Caster binary/D33.evidence.md`). `CityT` is in `Caster binary/F827.evidence.md`.
Extend `tools/caster_record_layout.py`.

## F853 — `Caster.exe` player-specific reads

Approved 2026-10-25 by the user in conversation. Category: **binary reconstruction**. As F444 for
the DOS builds: the reads that treat a player specially — the human player, computer control,
`CGADEnemy`, `Immunitycheck`'s computer and auto-combat test, `PerformMeleeAttack`'s move-matrix
refresh for owner 0 — so F851 can state which players the card's sides are. Needs F459.8.

## F854.2 — `Newunitfromcity`'s callers

Split from F854 (approved 2026-10-25 by the user in conversation). Category: **binary
reconstruction**. Which city, type and `newgame` flag each caller of `Newunitfromcity` passes, and
what gates the call: `ProductionCompleted` `$5F5370..$5F5704` whole, and bounded windows around
`GenerateNewGame`'s calls at `$57D34C`, `$57D3AB` and `$57E20D`. F854.1 found these the only
callers (`Caster binary/F854.1.evidence.md`, *Findings*); re-derive the census.

## F854.3 — the `CreateUnit` script as the interpreter runs it

Split from F854. Category: **binary reconstruction**. `RunScript` `$582C14..$582D5F`,
`Clearvariables` `$5829F0`, `SetScriptNumVar`'s callees (`NextScriptLevel` `$590D54`,
`Enterlevel` `$5827D8`, `SetNumVar` `$589820`), the keyword dispatch, and the arms CoM2's
`CreateUnit.CAS` reaches (`CITYENCHANT`, `ISBUILT`, `OREINRANGE`, `SETSTAT`,
`SETENCHANTMENTFLAG`, and the expressions they read). F854.1's emulation trace located candidate
arms; they are leads, not evidence (`Caster binary/F854.1.evidence.md`, *Open*). Split again if
over 1200 instructions.

## F854.4 — type-row tests and level writers

Split from F854. Category: **binary reconstruction**. A census of compiled tests of a unit's type
index or template row against constants on the stat and admission paths, so the custom card's
type-row Ruling can be stated for CoM2; and the remaining writers of `BaseUnits.level` and
`experience` (`unitgainexp`, around `$5A7C31..$5A7DF1`; `SpellEffect` `$5C6932`).

## F855 — INI and script-name bindings

Approved 2026-10-25 by the user in conversation. Category: **binary reconstruction**. The loader
writes behind `ApplyAttack`'s inferred INI globals (`Caster binary/Combat.ApplyAttack.pas`), among
them the poison save penalty at `$00709F84` (`MODDING.INI` `PoisonSavePenalty`; formerly F307),
and behind the script names the spell path runs: `MysticSurgeScript` at `$708914`
(`F250.2.combat.reconstruction.md`, the Mystic Surge arm; formerly F349) and the `COSpell` name at
`$708640`. F829 found `RunScript` taking the name such a global holds (`[$70A260]^`, read from
`MODDING.INI`'s `EnterCombat` key at `$6352D6..$6352FA`).

## F856 — `CombatSpellEffect`'s case bodies

Approved 2026-10-25 by the user in conversation. Category: **binary reconstruction**. The case
bodies of `@Spells@CombatSpellEffect`, `$5CA369..$5CBBCA` (`F250.2.combat.reconstruction.md`
covers its prefix, tail and dispatch heads), and `ValidCombatSpellTarget`'s body beyond its head
(`F264.1.evidence.md`, `P2.1.reconstruction.md`), split by spell family when started, for the
spells *CoM2 control set* offers. Includes Animate Dead (formerly F469): `spells.ini` [195] is
`SpellTypeGroup=5` with no `EnchantmentID`, and the only script that sets `EncAnimated` is
`SpellMysticSurge.CAS`:33, a random grant; start from `Spells.CombatSummonUnit.pas`. Includes the
Chaos Channels combat caller at `$5CB1A1`.

## F857 — `Caster.exe` movement, terrain and water tests

Approved 2026-10-25 by the user in conversation. Category: **binary reconstruction**. As F449.5h
for CoM 1: the combat movement, terrain-class and water-participation tests the Rulings rely on
(the attacker-has-movement Ruling, the terrain and City positions Rulings, and the Sailing/city
deviation).

## F858 — CoM2 engine data

Approved 2026-10-25 by the user in conversation. Category: **other**. As F450.1 for CoM 1: CoM2's
engine data as build products of generators under `tools/`, from
`Reference docs/Script source/CoM2 1.05.11 base/` and `Unit rosters/CoM2 unit data/UNITS.INI`: the
unit table the translator states records from, and the INI tables the compiled code reads
(`MODDING.INI`, `spells.ini`, `Levelbonus.INI`, `races.ini`, `buildings.ini`, `RangedType.INI`).
Settles the CoM2 halves of Q1, Q2 and Q8 against it, and T15's CoM2 drift.

## F859 — CoM2 combat start

Approved 2026-10-25 by the user in conversation. Category: **faithfulness**. As F455.3 for CoM 1:
the combat-start schedule F459 reconstructs, ported, so the click reads the records it leaves.
Needs F459, F461.2.

## F860 — CoM2 fixtures and UI suites

Approved 2026-10-25 by the user in conversation. Category: **other**. As F820 for CoM 1: the CoM2
fixtures re-baselined against the port, including F495's CoM2 half against the adjacent ranged test of
`Caster binary/F521.evidence.md`; `combatDisciplineEliteNegatesFirstStrikeCoM2` (formerly F386), whose B has 11 HP at Elite
so A's 10 never kills it and First Strike cannot move the number, retargeted or deleted in favour
of `combatDisciplineNegateSavesFromLethalFirstStrikeCoM2`; and
`lightningResistKeepsAbilityAPBreathCoM2` (formerly F523), which expects the ability's Armor
Piercing to survive Lightning Resist. Then propose, through `PROPOSALS.md`, that `TESTS.md`
resumes the UI suites for CoM2. Needs F464.

## F861 — CoM2 sweep

Approved 2026-10-25 by the user in conversation. Category: **other**. As F821 for CoM 1: the
combination sweep (`tools/combination_sweep.js`) over CoM2 against `tools/caster_oracle.py` and
`tools/caster_attack_oracle.py`, through F463.5's comparison tool, each disagreement filed. Ask
before runs longer than a few minutes. Needs F860.

## F862 — CoM2 control descriptions

Approved 2026-10-25 by the user in conversation. Category: **documentation**. As F270.2 for
CoM 1: CoM2's control descriptions source-verified against the port, with `TOOLTIPS.md` as the
wording reference; F270's CoM2 half, including modern Wall of Darkness's targeting evidence.
Needs F860.

## F864 — Warlord's first-round Rulings

Approved 2026-10-25 by the user in conversation. Category: **decision**. Held until Warlord's turn.
From F829: which half-turn of round 1 the click is in, which decides Irresistible Charge and the
first-turn sneak-attack, Stasis and lifted-ship effects (`COMBATACTIVESIDE`, `COMBATTURN` and
`SNEAKATTACK`; `EnterCombat.CAS`:24-48, `UnitCalcPre.CAS`:1426); and `EnterCombat.CAS`'s outcomes
hashed from `BASETURN`, the combat tile and the unit's slot (Great Unbinding, Time Stop, Gods Play
Dices, the city curses), which the calculator cannot know. F829's leads: the click falls in card
A's side's active turn; a Ruling in the spirit of the landed-curse Ruling.

## F825 — `Caster.exe` stat and request oracle

Approved 2026-10-20 by the user in conversation, from F458. Category: **other**. Started out of
order at the user's instruction. As `tools/oracle.py` for the DOS builds: an instrument over
`tools/caster_machine.py` that runs CoM2's and Warlord's own code from a stated engine state —
units made by `NewUnit` from a roster type or stated as records, the stated wizard, combat and
city globals, overland and combat requests through the game's own cast routines with the state
their callers leave (the outcome flag `@Vars@SpellHadEffect` at `$7096E4`, which the game clears
at the start of each cast), then
`RecalculateUnits` — and prints the calculated records. The post-startup machine is cached.
State the instrument sets that no reconstruction establishes is named as a convention in the
instrument.
Re-scoped 2026-10-21 by the user: all but the city globals is done (`c3be7632`); stating a city
follows `Caster binary/F827.evidence.md`.

## F459.2 — the lair branch of combat entry

Split from F459 (approved 2026-09-28 by the user in conversation). Category: **binary
reconstruction**. As `Caster binary/F459.1.evidence.md`: `@Preparecombat@laircombat` (`$593F58`),
`@Preparecombat@CreateLairDefenders` (`$594090`), `@Map@lairontile` and the
`@Castercore@CreateLairDefenders` wrapper, with the YesNoUI window-6 response
(`$6DFE43..$6DFE6E`): which units a lair or guarded-node combat loads before `CombatInitialize`.

## F459.3 — `GenerateCombatTerrain`, part 1

Split from F459. Category: **binary reconstruction**. `@Combatterrain@GenerateCombatTerrain`
(`$53FD28`, jump tables `$53FE21` and `$5412AA`) from its entry to a block boundary before its
`CityTile` call at `$540B9B`, with `@Combat@Isvalidcombattile` (`$5B15C0`),
`@Combatterrain@addmountainifvalid` and `@Game@Saveseed`. At most 1200 instructions.

## F459.4 — `GenerateCombatTerrain`, part 2

Split from F459. Category: **binary reconstruction**. From F459.3's end to the block before the
first `addriver` call (`$54134B`), with `@Combatterrain@CityTile` and `@Map@IsRiverTile`.

## F459.5 — `GenerateCombatTerrain`, part 3

Split from F459. Category: **binary reconstruction**. From F459.4's end to the routine's end, with
`@Combatterrain@addriver`, `@Game@Rederror` and `@Game@Loadseed`. With F459.3 and F459.4: the
combat map that `GETTERRAIN` and the water-battle tests read.

## F459.6 — the combat city and the starting squares

Split from F459. Category: **binary reconstruction**. `@Combatterrain@GenerateCombatCity`,
`@Combatterrain@CentralStructure`, `@Combat@HasFlyingCity`, `@City@fortress`, `@Map@nodeontile`,
`@Combat@CombatUnitStartingPosition` (`$5BA6EC`) and `@Combat@Unitpositionpriority`; `HasWall`
and `ctws` are reconstructed (R5.2h, R5.2l). For the City positions Ruling.

## F459.7 — `GETTERRAIN` and the combat-map readers

Split from F459. Category: **binary reconstruction**. The script interpreter's `GETTERRAIN` arm,
not yet located (`@Scripts@commands` `$6FF7E4` lists it; `@Scripts@EvaluateExpression` `$583B94`
or `@Scripts@Run` `$58A400`), `@Castercore@CombatTileTerrain` (`$64689C`) and
`@Combat@CombatUnitOnTile` (`$5B411C`; its body is in `Caster binary/F521.evidence.md`).

## F459.8 — round 1 up to the click

Split from F459. Category: **binary reconstruction**. `@Ui@CombatUI` (`$6D38BC`) and its
branches before the click (`Caster binary/F521.evidence.md` covers the click arms), with
`@Castercore@HumanCombatTurn`, `@Combat@humancombatturn`, `@Combat@CombatturnPlayer`,
`@Combat@autoselectnextcombatunit`, `@Castercore@HandleAutoTurn`, `@Aicombat@AICombatTurn` and
`@Combat@CheckCombatEnd` (`$5BB800`). The AI's decision routines are named, not reconstructed.
Settles which half-turn of round 1 the click is in, which passes run before it, and what keeps a
dead attacker from making the click.

## F459.9 — `CombatEndTurn`

Split from F459. Category: **binary reconstruction**. `@Combat@CombatEndTurn` (`$5BB9DC`), if
F459.8 finds a half-turn before the click. Needs F459.8.

## F459.10 — `CETProcess`

Split from F459. Category: **binary reconstruction**. `@Combat@CETProcess` (`$5BD2AC`, jump table
`$5BD303`) and its UI triggers, under the same condition as F459.9. Needs F459.8.

## F459 — the oracle's combat entry

Approved 2026-09-28 by the user in conversation, from the F414 split; re-scoped 2026-10-25.
Category: **other**. The reconstruction is `Caster binary/F459.1.evidence.md` and F459.2–F459.10.
What remains (user, 2026-10-21, from F825): the reconstructed order replaces
`tools/caster_oracle.py`'s combat-entry convention, and `@Preparecombat@CombatInitialize` is
reconsidered for it. Needs F459.2–F459.10, F825.

## F460 — CoM2 records and translator

Approved 2026-09-28 by the user in conversation, from the F414 split; re-scoped 2026-10-25.
Category: **faithfulness**. As F455.1 for CoM 1: CoM2's native build on F849.3, its records (F852),
the translator from card to engine state, a CoM2 support table that widens as rows land, `NewUnit`
with the `CreateUnit` script (F854.2, F854.3), and CLAUDE.md's city-build Ruling over `races.ini`
(`DisallowedBuildingN`), `buildings.ini` (`Requirement1/2`) and `UNITS.INI` (`Race`,
`Building1/2`), formerly F415. The dice are weighted by `@System@Random`'s exact face counts over
its seeds (`Reference docs/Caster binary/F347.evidence.md`:195-210). Needs F849.3, F852, F854.2, F854.3, F854.4, F858.

## F461 — CoM2 `RecalculateUnits`

Approved 2026-09-28 by the user in conversation, from the F414 split; split 2026-10-25.
Category: **faithfulness**. Port `RecalculateUnits` and its compiled callees
(`Reference docs/Caster binary/Units.RecalculateUnits.pas` and its R5.1a-c evidence) for CoM2,
widening the support table as each lands.
- **F461.1**: region a, with `ApplyLevelBonus` (D21) and `ApplyMagicWeapons` (D33), and the
  `UnitRecalculateEnabled` gate on the two stat scripts, read from `MODDING.INI`, which CoM2 sets
  to 0 (`MODDING.INI`:1099).
- **F461.2**: regions c and e: the combat globals, the aura table and `applynodeaura` (F18).

## F463 — CoM2 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split; split 2026-10-25 after F848.
Category: **faithfulness**. Re-scoped 2026-10-06 by the user: CoM2's click, attack calls and
resolution (`ApplyAttack`, `PerformAttacks` and their helpers,
`Reference docs/Caster binary/Combat.*.pas`) are ported in native code, not JavaScript. They run
as the Caster step driver on F849's shared core, as `Reference docs/Modern solver design.md`
maps the click (its §1).
The modern gaze rider exclusion has one home here (formerly F153).
- **F463.1**: the die model (`@System@Random(n)`'s face counts over 2^32 seeds, which do not fit
  the core's 32-bit word fields) and the record hooks.
- **F463.2**: `ApplyAttack`'s figure kernel: the front-figure chain (`topfdam := dam2`,
  `$005B3158`), Fear rolled inside each call, the riders, Doom, Supernatural's floor with its
  effective-defense gate (F280's CoM2 half), Blur and Invisibility, Destruction by assignment
  (`field_00 := 150`), and Create Undead's routing (F226.2's CoM2 half). `FirstStrikeCap` is 999
  in both shipped tables (`Reference docs/CoM2 data tables.md`:164), so the First Strike gate can
  be decided when the plan is built.
- **F463.3**: the call steps and the melee exchange: gaze, breath, thrown and ranged calls dealt
  at once, Haste repeats, Wall of Fire through `DamageSpell`, the held exchange and its deals
  skipped on a dead target, Explosive on a unit with no ranged attack (F360's CoM2 half), and the
  created-undead Exorcise penalty (F229's CoM2 half).
- **F463.4**: matrix means.
- **F463.5**: the card, and (user, 2026-10-21, from F826) a modern counterpart of
  `tools/attack_compare.js` that sets the CoM2 card beside `tools/caster_attack_oracle.py`.
- **F463.6**: the sampler.

## F464 — CoM2 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**.
Split by request family before starting, against *CoM2 control set*. The CoM2 requests through
`ValidUnitSpellTarget` (`F264.1.evidence.md`), `CombatSpellEffect` (`F250.2.combat.reconstruction.md`,
and F856's case bodies) and the overland store (`F250.2.overland-store.reconstruction.md`), all
under `Reference docs/Caster binary/`, applying the Guardian Spirit decision above. Re-check
whether the caster of the globals frame's combat enchantments matters in this version, and bring
it to the user if it does (user condition, 2026-09-29). Includes the CoM2 halves of F283, F293,
F299, C05.c.M and C05.d.M, and base CoM2 Discipline (formerly C13.a): spell [221]
(`SpellTypeGroup=15`, combat, `EnchantmentID=56`, `NonHero=True`) through its native admission,
combat carrier and continuation, with the Discipline stat package and the Negate First Strike
reader; `F264.1.evidence.md` ends before the validator's realm/immunity tail, so establish whether
that tail is required for this spell. Needs F463.6, F856.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on CoM2 once its reader is confirmed.

## F465 — Warlord stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Warlord's INI data and its `.CAS` labels on the stat side (`Reference docs/Script source/Warlord 1.5.12.9/`), on the routines F461 ported, and the Warlord half of the city-build Ruling (formerly F415).
Needs F461.2.

## F466 — Warlord requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The Warlord requests. Resolves the absorbed modern rows that concern Warlord. Removes Warlord's per-unit `wallOfFireBoost` mark, which the Wall of Fire and Strategic defender globals then state, and proposes deleting CLAUDE.md's exception for it (*Input/output contract*). Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F465, F463.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on Warlord once its reader is confirmed.

## F467 — Warlord combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F463 for Warlord. Needs F466. Re-scoped 2026-09-30 by the user: the step runner is already gone (F501).

## F334 — Breakthrough control becomes a checkbox

Approved 2026-09-22 from G08. Category: other. Breakthrough's `melee` and `meleeDef` options
(`Calculator/enchantments.js`, key `breakthrough`) state the same engine state: the engine picks
the +1 melee or +1 melee/+1 defense package from the unit, not from the caster. Re-verify that
against the reconstructed engine code, then
replace the select with a checkbox. Retiring the options obliges a stated migration of saved states
and share links holding `melee`/`meleeDef`/`none` (CLAUDE.md, Input/output contract). Presets using
the select move with it.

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

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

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

For both modern ports (CP 1.60 and CoM 1 are done), send the damage Create Undead colours into the
undead bucket to the extent each engine does it: the whole conventional roll on Caster,
and each DOS site that tests the flag. Add the corresponding composition rows and check
affected fixtures and combat healing against each build's source.

### F229 — Exorcise's created-undead penalty carries a realm term no version tests

Category: **faithfulness**. Remaining versions are deferred until their ports.

MoM 1.31 is complete: `BU_Attack` supplies -4 for an eligible Chaos or Death target and
subtracts another 5 solely for the persistent mutation bit `0x20`. The resolver uses that
native modifier without another realm gate. Canonical evidence is `combat.c`'s
`BU_Attack` Dispel Evil block (`0x99F72..0x99FF1`); the existing
`blackChannelsCastUndeadDispelEvilMoM131` fixture covers the persistent cast mutation.

Verify both modern builds (CP 1.60 and CoM 1 are done) against their own gates when their ports run.
The legacy `isCreatedUndeadTarget` predicate requires `fantastic_death`; the modern
additional penalty gate is `EncUndead` alone (`Combat.ApplyAttack.pas`, `$005B2A85`),
and the DOS builds test `mutations & 0x20`. Remove any additional realm requirement
from the extra-penalty clause in those ports.

### F280 — Modern Supernatural damage floor has an effective-defense gate

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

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

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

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

## Version scoping

### F215 — Two effects are asserted only by absence claims in a version

Surfaced by the sweep's `version-dead` flag during T2.11–T2.23 and confirmed by enumerating every
preset across all seven `Calculator/presets_*.js`. In each case the code path is live in that
version but every fixture configuring the key there is an exclusion claim, so the **positive**
behaviour is unasserted and a regression in it would be caught by nothing.

| Key | Version | The only fixtures configuring it there |
|---|---|---|
| `blackSleep` | com2_1.05.11 | `magicImmunityGatesBlackSleep` — the eight positive fixtures in `presets_curses_and_undead.js` all resolve to mom_1.31 through `TEST_TREE` |
| `shatter` | com2_1.05.11 | `magicImmunityGatesShatter` — the sole other, `shatterBeforeSupremeLightCoM`, is com_6.08 |

Add a positive fixture per key with its expected value derived from the code and its `desc` stating
the arithmetic that derivation implies. This is not mechanical — each needs the value worked out and
verified, which is why it is split by version.

Subtasks: **F215.1** the two CoM2 keys.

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

### T15 — Fix the Markdown roster tools' drift from the roster JSON

`RANGED_TYPE` (`tools/generate_mom_com2_unit_comparison.py:13`) is a third copy of a map T12 deleted,
keyed `missile`/`rock`/`magic_c`/`magic_n`/`magic_s`; every roster JSON carries the display spelling
instead, so no key matches and the tool's Ranged column falls to its `"?"` default. Drop it as T12
did. Separately, `breath_str` in **both** tools reads `breath` and `breath_type`, keys no roster JSON
has — the records carry `fire_breath`, `lightning_breath`, `thrown` and
`thrown_breath`/`thrown_breath_type` — so the Breath/Thrown column reads `-` for all 194 CoM2 units,
hiding 10 fire-breath, 2 lightning-breath, 8 thrown and 20 thrown-breath attackers, and `BREATH_TYPE`
is dead with it. Deciding which of those four fields the one column shows is the work. Only
`Unit rosters/CoM2 unit roster.md` regenerates.

Check whether the untracked `tools/generate_com2_warlord_unit_comparison.py` is a fourth copy.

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
| Q1 | Modern (CoM 1 and CP 1.60 are settled in *CoM 1 Troll and Draconian rows* and *CP 1.60 Troll and Draconian rows*): Troll Shaman/Magician roster values versus the manual and possible racial melee modifiers. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Troll roster*. |
| Q2 | Modern (CoM 1 and CP 1.60 are settled in *CoM 1 Troll and Draconian rows* and *CP 1.60 Troll and Draconian rows*): apparent Draconian common-unit +1 Resistance. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Draconian resistance*. |
| Q8 | Modern (CP 1.60 and CoM 1 are settled beside the 1.31 answer): Wraith Life Steal magnitude. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Wraith Life Steal magnitude*. |
| Q12 | CoM 1 and modern (CP 1.60 is settled beside the 1.31 answer): attack-class terminology. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *Attack-type classification*. |
| Q26 | The R9-G1a-R3 evidence-scope disagreement. The base, target address/value and constructor linkage are undisputed. |
| Q28 | Source settled: race and Fantastic are independent fields (`Units.RecalculateUnits.pas`:221-226, `combat.c`:112, :143-149), and native Warlord/DOS paths can produce Fantastic with an existing mundane race. Race-only readers see the mundane/no-realm value; the calculator's `fantastic_arcane` token is a compatibility deviation. Restricting the pair or changing affected consumers needs a separate task. |

## Blocked on people

**H2** — Contact Seravy about the Bless defense term's missing breath flag. The `EncBless` term
at `Caster.exe` `0x5966B8`-`0x596703` requires `spellid > 0`, so it cannot admit breath or gaze,
while Resist Elements (`0x59667D`) and Elemental Armor (`0x5966A2`) two instructions away each do
`ismagic2 OR isbreath`. The CoM 2 helptext describes the behaviour the missing clause would
produce. Ask whether the omission is intended. Evidence in `Reference docs/Source
discrepancies.md` §17, which records the resolution.

**H1** — Contact Seravy about the confirmed CoM2/Warlord Blur bug: turn-relative `CGADEnemy` makes
the opposing army's Blur reduce that army's own retaliation gazes and counterattack. Record whether
it is intended and whether a future engine build should change it.
