<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Priority

Execution order, one row per subtask. Dependencies precede the work they unblock.

CoM 1, without heroes, is the version under development (user, 2026-10-20). MoM 1.31 and
CP 1.60 are done apart from their heroes; a defect found in either meanwhile is filed and goes
first. Work on another version starts only when the user instructs it, unless it blocks or makes
awkward CoM 1 calculator code; name such a row to the user before starting it. For a row spanning
versions, only its CoM 1 scope is active.

CoM 1 keeps 1.31's record layout but not its offsets (`Reference docs/MoM binary analysis.md`,
*The binaries*), so F789's CP 1.60 diff map does not carry over to it; CoM 1's is `Reference docs/DOS reconstructed/F816.com1-diff-map.md`.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F818** | The Rulings and deviations for CoM 1: drafted in `PROPOSALS.md` (2026-10-21), awaiting the user. The port rows code to the proposals meanwhile. Category: decision. |
| 2 | **F456** | CoM 1 click, attack calls and resolution as `BUILD` branches of the native port. Category: faithfulness. |
| 3 | **F457** | CoM 1 requests; split by request family before starting. Needs F456. Category: faithfulness. |
| 4 | **F820** | CoM 1 fixtures re-baselined, and the UI suites resumed for CoM 1. Needs F457. Category: other. |
| 5 | **F821** | CoM 1 sweep against the oracle. Needs F820. Category: other. |
| 6 | **F270.2** | CoM 1 control descriptions. Needs F820. Category: documentation. |
| 7 | **F560** | The CoM 1 half of F516: the two `_SPELL_DATA` writers' order and header skip. Optional, low priority. Category: binary reconstruction. |

### Later: the modern versions

The CoM 1 halves of F226.2 and F229 are in F456 and F457; of F380, F381 and F522 in *CoM 1 control set*; of
F495 in F820; of F270 in F270.2.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F829** | The Caster.exe oracles run Warlord's `EnterCombat.CAS` at combat entry, under the tactical-combat Ruling. High priority. Category: other. |
| 2 | **F827** | `Caster.exe` city state: `CityT`, the `Cities` base and the tile-to-city table, for the oracles. Category: binary reconstruction. |
| 3 | **F825** | `tools/caster_oracle.py`: CoM2 and Warlord stats and requests computed by `Caster.exe` itself under emulation; city state remains. Needs F827. Category: other. |
| 4 | **F226.2** | Modern: route Create Undead damage through each engine's native category gates and healing. MoM 1.31 and CP 1.60 are complete. Category: faithfulness. |
| 5 | **F229** | Modern: verify the created-undead extra Dispel Evil / Exorcise penalty when their ports run. MoM 1.31 and CP 1.60 are complete. Category: faithfulness. |
| 6 | **F380** | Modern: Bad Moon, Good Moon and Nature Conjunction move from the unit card to the globals frame. Category: other. |
| 7 | **F381** | Modern: Spell Ward moves from the unit card to the globals frame as a combat-city ward select. Category: other. |
| 8 | **F495** | The modern distance-1 ranged fixtures, once each version's own distance-1 test is reconstructed (F521). Category: other. |
| 9 | **F270** | Finish source verification of control descriptions for the modern versions, including modern Wall of Darkness's missing targeting evidence. Low priority, deliberately late. |
| 10 | **F307** | Locate the modern poison save modifier in `Caster.exe` before F463 and F467 write it. CoM 1's is reconstructed (`combat.c`:5697–5706). Category: binary reconstruction. |
| 11 | **T8.5** | The remaining current sources' unsourced engine claims get a citation or an evidence home. Category: documentation. |
| 12 | **Q1** | Modern: Troll roster/manual discrepancies. Category: other. |
| 13 | **Q2** | Modern: Draconian resistance question. Category: other. |
| 14 | **Q8** | Modern: Wraith Life Steal magnitude. Category: other. |
| 15 | **Q12** | CoM 1 and modern: attack-class terminology. MoM 1.31 and CP 1.60 are settled in the binary-analysis findings. Category: other. |
| 16 | **Q26** | The R9-G1a-R3 evidence-scope disagreement. |
| 17 | **F521** | Method B on the CoM2/Warlord routine that chooses ranged or melee for an adjacent click. Category: binary reconstruction. |
| 18 | **F459** | The modern combat-start schedule from the loader to the click. Method B. Category: binary reconstruction. |
| 19 | **F469** | `Caster.exe` Animate Dead (`spells.ini` [195]): the compiled cast and where it sets `EncAnimated`. Method B. Category: binary reconstruction. |
| 20 | **F460** | Modern records, INI tables, translator and a CoM2 support table for a plain-unit click. Needs F459. Category: faithfulness. |
| 21 | **F415** | Modern city-build rule from `races.ini`, `buildings.ini` and `UNITS.INI` in the modern translator. Needs F460. Category: faithfulness. |
| 22 | **F461** | `RecalculateUnits` and its compiled callees on CoM2. Needs F460. Category: faithfulness. |
| 23 | **F462** | CoM2 base `.CAS` labels at `RecalculateUnits`' `RunScript` sites. Needs F461. Category: faithfulness. |
| 24 | **F463** | CoM2 click, attack calls and resolution (`ApplyAttack`, `PerformAttacks` and their helpers) in native code. Needs F462. Category: faithfulness. |
| 25 | **F464** | CoM2 requests through `ValidUnitSpellTarget`, `CombatSpellEffect` and the overland store, with the absorbed CoM2 rows. Needs F463. Category: faithfulness. |
| 26 | **F465** | Warlord INI data and script labels on the stat side. Needs F462. Category: faithfulness. |
| 27 | **F466** | Warlord requests with the absorbed Warlord rows; `wallOfFireBoost` goes. Needs F465, F463. Category: faithfulness. |
| 28 | **F467** | Warlord click, attack calls and resolution in native code. Needs F466. Category: faithfulness. |
| 29 | **C13.a** | Base CoM2 Discipline group-15 cast, native carrier and continuation. Category: faithfulness. Split out of C13. |
| 30 | **C13.b** | Warlord Tactical Drill / Discipline input semantics and native flag-layer mapping. Category: faithfulness. Split out of C13. |
| 31 | **C13.c** | Warlord Conjuring Pact admission, combat source, Creature Binding branch and continuation. Category: faithfulness. Split out of C13. |
| 32 | **C05.c.M** | Modern Animate Dead **cast admission**. **Blocked, source gap**: the only `SETCOMBATENCHANTMENTFLAG …EncAnimated` in any shipped script is `SpellMysticSurge.CAS:33`, a random grant. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 33 | **C05.d.M** | Modern `enchantment:animated` remaining migration parts. **Blocked, source gap**: `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`, so the cast admission has no located record and three of the five parts stay unwritten until it resolves. Category: faithfulness. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 34 | **F372** | `applyUndeadImmunities` re-adds Death, Cold and Illusion Immunity, and Animated's grant Weapon Immunity, after the Warlord Hierophany strip. Low priority. Category: faithfulness. |
| 35 | **F375** | Warlord `OLSpell.CAS` `SChaosChannels` under the CLAUDE.md bracket ruling: Apotheosis beside a Chaos Channels mark goes native. Category: faithfulness. |
| 36 | **F376** | Re-check the calculator-modelled unbalanced `IF` lines against the CLAUDE.md bracket ruling. Category: faithfulness. |
| 37 | **F352** | The racial-building, generic-unit, type-id and Fantastic rulings are applied to Altar of the Sun and Alumni of Academy. Category: faithfulness. |
| 38 | **F353** | T03's "Wild game on a generic card" refusal narrows to type 37. Category: faithfulness. |
| 39 | **F354** | Pillar of Faith on a generic card runs native under the generic-unit ruling. Category: faithfulness. |
| 40 | **F355** | Great Unbinding's own-side exemption: `greatUnbindingActive` also skips when the enemy card marks Great Unbinding. Category: faithfulness. |
| 41 | **F357** | One named city-built predicate replaces the three spellings of the permanent Fantastic read in the creation-grant gates. Category: other. |
| 42 | **F358** | A Goblin Poxbearers card on either side implies Goblin Pox; the G07.c type-358 refusal goes. Low priority. Category: faithfulness. |
| 43 | **F359** | The Warlord heavy-unit block: types 189/260/261/331 with Flying lose it and gain Thrown +1. Low priority. Category: faithfulness. |
| 44 | **F360** | Establish what Explosive's +2 ranged does on a unit with no ranged attack. Low priority. Category: faithfulness. |
| 45 | **F361** | The Sapiens-label overwrite in T02's unique-building blocks. Low priority. Category: faithfulness. |
| 46 | **F362** | One helper for the engine-level conversion `levelRankOf + 1` (Soul Flay, Psycho Force). Low priority. Category: other. |
| 47 | **F364** | The Air Support Doctrine drone summon, so a drone reads non-Fantastic for the Pillar and Lava grants. Low priority. Category: faithfulness. |
| 48 | **F365** | A Warlord Water Walking enchantment control (`EncWaterWalking` to `U.waterwalking`). Low priority. Category: faithfulness. |
| 49 | **F366** | A Warlord Clairvoyance global control granting Forester. Low priority. Category: faithfulness. |
| 50 | **F367** | A Warlord Baray city control (type-219 creation and city-defender Water Walking). Low priority. Category: faithfulness. |
| 51 | **F373** | Warlord Midget Submarine's creation-time `EncInvisibility` is missing from its roster unit. Low priority. Category: faithfulness. |
| 52 | **F280** | Enforce modern Supernatural's effective-defense-below-80 gate and correct affected fixtures. |
| 53 | **F283** | Settle whether the base `EncTransmuteEquipment` grant refuses a Transmute Equipment cast. |
| 54 | **F285** | Warlord's stacked-Prayer arm makes its `SRanged`/`SRangedBuff` write. |
| 55 | **F286** | Poor Vision honours its own-wizard Eternal Night exclusion, with `ETERNALNIGHTCOUNT`'s population settled. |
| 56 | **F295** | Unmodelled script writes to `EncIronSkin` and `EncLandLink`. |
| 57 | **F296** | `LionheartoldHPBonus` is silently dropped. |
| 58 | **F299** | Wraith Form has no step in any engine. Split out of C09.c. |
| 59 | **F386** | `combatDisciplineEliteNegatesFirstStrikeCoM2` is retargeted to discriminate, or deleted. Low priority. Category: other. |
| 60 | **F293** | The modern group-15 permanent-Fantastic refusal gets discriminating fixtures. |
| 61 | **F378** | Modern Blur moves from the unit card to the globals frame as the tactical defender's army Blur, with the CGADEnemy bug explained in its tooltip. Category: other. |
| 62 | **F382** | Pillar of Faith's faith count is bounded to 0..11 and its floor covers all four unique buildings. Category: faithfulness. |
| 63 | **F215.1** | CoM2 gains a positive Black Sleep and a positive Shatter assertion. |
| 64 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 65 | **T15** | The Markdown roster tools' drift from the roster JSON is fixed. |
| 66 | **F238** | The Warlord source-order tables in `CoM2 binary - unit recalculation.md` are re-derived against 1.5.12.9 with label-bounded rows. |
| 67 | **F334** | Breakthrough's `melee`/`meleeDef` select becomes a checkbox, with a stated saved-state migration. Category: other. |
| 68 | **F335** | Destiny/Apotheosis step labels agree on Warlord, and the Rust tooltip stops calling permanent-enchantment loss unmodelled. Category: documentation. |
| 69 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. |
| 70 | **F342** | A unique racial building together with a Lava Smelter grant follows `CreateUnit.CAS`'s `GOTO` past the Lava block. Low priority. Category: faithfulness. |
| 71 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 72 | **F345** | Evaluate whether the Warlord Obsolescence Rearmament end-of-turn upgrade pass should be modelled, and in what form. Low priority. Category: decision. |
| 73 | **F349** | Bind `$708914` to the `MysticSurgeScript` handle through the script loader. Low priority. Category: binary reconstruction. |
| 74 | **F363** | Method B: the CAS `%R` operator's tie rounding, which decides Beat of Swiftness at Defense 5, 15, 25. Low priority. Category: binary reconstruction. |
| 75 | **F385** | The `mislead:combatSource` provenance is verified against `CombatSpellEffect`'s store `$5CA1F0`. Low priority. Category: documentation. |
| 76 | **F387** | Method B: the script `GETSTAT`/`SETSTAT` handling of selectors 100-119 and the recalculation copy of `UnitT.custom`. Low priority. Category: binary reconstruction. |
| 77 | **F523** | `lightningResistKeepsAbilityAPBreathCoM2` against the modern path. Category: faithfulness. |
| 78 | **F540** | The Warlord Blood Sucker fixture notes cite code that no longer exists. Low priority. Category: documentation. |
| 79 | **H1** | Contact Seravy about the Blur bug. |
| 80 | **H2** | Contact Seravy about the Bless defense term's missing breath flag. |

### Later: heroes

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F771** | Revisit the MoM 1.31 hero talent fields hidden by F768 (`HERO_TALENT_CONTROLS_OFFERED`, `Calculator/ability_gating.js`): their tooltips and when to show them again. Category: documentation. |
| 2 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. |
| 3 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. |
| 4 | **F41.3** | The modern nine-step hero table. |
| 5 | **F41.4** | Hero progression controls for CP 1.60, CoM 1 and the modern versions, after their own ladders. |
| 6 | **M3** | CP 1.60 and CoM 1 Destruction distributions, after their hero progression. |

## CoM 1 control set

Decided by the user 2026-10-20 (F817), from `COM1_CONTROLS` (`Calculator/control_tables.js`);
F455.1–F457 implement it as each control's effect becomes supported. Re-derive each effect.
- Drop: Lightning Resist, Cold Immunity, Charmed (returns with heroes).
- Keep Combat Summoned: CoM 1's combat-summon loader (`combat.c`:2504–2533) makes the unit
  Fantastic, sets some races and gives the Demon a random grant.
- Add: Flying, Teleporting, Merging, Flight, Web, Heroism, Crusade, the Warlord retort, Mass
  Invisibility; globals Flying Fortress and Cloud of Shadow.
- Add once reconstructed: Terror (F449.2), as a curse control whose cower roll is taken as
  passed; Orihalcon, a mark valid only with weapon quality 1–3 (`F290.com1-best-weapon.evidence.md`); Wind Walking, Water Walking and the ally control (F449.2); Stasis
  (F449.3); Raise Dead and Exaltation (F449.5e). Supernatural has no attack effect in CoM 1
  (F449.5d: its one resolver test is dead), so by the offering rule it is not offered.
- Bad Moon and Nature Conjunction move to the globals frame.
- The ward: five globals checkboxes, one per realm, labelled Spell Ward.
- Chaos Surge: a globals count of holders, 0–5.
- Eternal Night: a card control for the owner, plus a globals count (0–3) of other holders.
- The Overland defender control stays.
- Not offered, because another control already states the outcome or the Rulings take the cast as
  landed: Uranus' Blessing, Alchemy, Altar of Battle, Consecration, Herb Mastery, Gate of Hades,
  Mana Leak, Entangle, Counter Magic, Heroic Heart, Lycanthropy, Nightshade.

## F818 — Rulings for CoM 1

Approved 2026-10-20 by the user in conversation. Category: **decision**. For each CLAUDE.md
Ruling and deviation scoped to MoM 1.31 and CP 1.60 or citing their addresses, propose its CoM 1
form or its absence, through `PROPOSALS.md`. Leads from the manual, unverified: the conversions
CoM 1 declares and their order (Blood Lust, Animate Dead, Mystic Surge, Raise Dead's no-realm
Fantastic race, Incarnation); Mystic Surge's random grants (`F328.evidence.md`); whether
Werewolves keep weapon quality; Exaltation against the bonus-HP deviation; Supreme Light's
attacker first-turn exception; Invisibility revealed by an off-card Illusion-immune unit; the
received holy bonus and resistance controls against CoM 1's hero auras. Answers from F449.1–F449.4
are inputs where a Ruling cites an address; F449.4 lists the seven player-0 and strategic-side
Rulings with their CoM 1 sites in `F444.player-zero.evidence.md`, *CoM 1*.
From the control-set decisions: Terror's cower roll taken as passed; the Demon's random grant in
the combat-summon loader; Chaos Surge as a count, replacing the player-0 Ruling; Eternal Night's
other holders; Exaltation narrowing the bonus-HP deviation; "Realm Ward" renamed Spell Ward in
the spell-ward deviation; the strategic-defender Ruling with CoM 1 offering the control.
F816's map lists the *Rulings* addresses that have no CoM 1 match.
From F449.5h: the movement-left Ruling's `0x9F151` has no CoM 1 counterpart; what can leave no
movement in CoM 1 is the webbed return, the preparation pass's zero store for Black Sleep or Stasis
(`0x6C9DC`), Entangle's clamp and the movement catch-up adjustment.
From F290: Uranus' Blessing gives any unit built in the city weapon quality 1–3 and Orihalcon with
no building or race condition, and Evil Presence cancels the Alchemists' Guild route; the
built-in-city Ruling needs a CoM 1 form.
From F449.5e: Terror's request stores only its combat-enchantment slot (its mark and cower roll
come from the preparation pass); Stasis can be cast overland or in combat, and the overland-cast
Ruling would make it the overland form; every combat cast exits through an all-unit rebuild.
From F449.3 (`F449.3.com1-click.evidence.md`): an attacker with Teleporting or Merging and movement
left skips the path grid, so a no-city distance-1 melee click onto square (1,0) is a move, not an
attack; CoM 1 spends ammunition, never mana, on every ranged click, so the spent-shots and
caster-ammunition Rulings need CoM 1 forms (and where a caster's ammunition comes from); the
Ruling's `0x9B38C` is unreachable in CoM 1 and the ordinary last-shot stores are in the continuation.
From F449.2 (`F399.combat-start.evidence.md`, *CoM 1*): CoM 1's first preparation pass acts
before the click (the fortress lightning bolt; Cloud of Shadow's Mana Leak, Black Prayer and
Terror on the attacker, `0x9E8C0`; Uranus' Blessing's Counter Magic), so the rounds-before-the-click
Ruling needs a CoM 1 form; `0x85546` joins its turns without player input; the forced-retreat arm
cannot fire before the first action. CoM 1's counterparts of the Rulings' combat-start addresses
are tabled there.
CoM 1 has five more side maxima (the hero auras) that an off-card hero could supply, so the
received-bonus Ruling and controls need extending (F449.5b).
CoM 1's Lycanthropy clears the weapon quality and five enchantments (`com1:0xADA71`, `0xADA77`;
F449.5g), so the Werewolves half of the weapon-quality Ruling does not hold for CoM 1.

## F449 — CoM 1 records, combat start and click path

Approved 2026-09-28 by the user in conversation, from the F414 split; re-scoped 2026-10-17 to
CoM 1 alone; split 2026-10-20 into F449.1–F449.5h. Category: **binary reconstruction**, by diff
pass or Method B per routine (`CLAUDE.md`, *Methods*), from the CoM 1 diff map (`F816.com1-diff-map.md`). Establish CoM 1's record
layouts (F449.1: F398), combat entry, battlefield builder, walls and combat-start schedule
(F449.2: F424, F425, F426, F399), click handler (F449.3: F442), player-zero reads (F449.4: F444),
then the rest of the evidence the native port cites (F449.5a–F449.5h, split 2026-10-20 from the map), all under `Reference docs/DOS
reconstructed/`, as `com1:` annotations or stated divergences. Where a CLAUDE.md Ruling cites a
1.31 address, name CoM 1's counterpart or its absence. `unitcalc.c`:1064's `com1:=` is wrong: the
statement is at `com1:0x97E1F` (F816).

## F455 — CoM 1 stat side

Approved 2026-09-28 by the user in conversation, from the F414 split; split 2026-10-20 into
F455.1–F455.3. Category: **faithfulness**. As F452 for CoM 1, from F449.5a's evidence (`F449.5a.com1-constructor.evidence.md`) and its successors, including that build's constant
aliases (such as `UE_BLOOD_LUST` for the reused `UE_BERSERK` bit).
- **F455.1**: the `BUILD == COM1` native build, its wasm module, `com_6.08`'s entries in
  `DOS_SHIPPED_UNIT_TYPES` and `DOS_CUSTOM_UNIT_TYPES` (`Calculator/dos_translate.js`; the table
  `Calculator/unit_types_com1.js` is generated, F450.1), CoM 1's record layouts in
  `Calculator/dos_records.js` (the divergences in `F449.1.com1-records.evidence.md`) and an empty
  support table, then
  the constructor, `BU_Apply_Specials` with its CoM 1 Holy Weapon tail, and the level bonus with
  `com1_level_bonus_table`. Confirm against the binary that Land Link's melee write has no
  attack test between `com1:0x8F765` and `0x8F76C`, and that its ranged arm admits every ranged
  type above Thrown (`unitcalc.c`:1513–1523); F449.5a confirmed both. CoM 1's `Calc_Unit_Level` and
  `native/translate.c`'s `fantastic_row` take the immediate bound `0x97`, and `TBL_EXPERIENCE` CoM 1's
  values (`F449.5c.com1-level-creation.evidence.md`). Correct the comment at
  `native/unitcalc.c`:183–186: CP 1.60's `Attribs_2` import is a byte store (F449.5a).
- F455.1 is done: the COM1 module builds, CoM 1 has its record-layout divergences block in
  `dos_records.js`, an empty support table (which prepares nothing), and the constructor family,
  `Calc_Unit_Level` and the Eternal Night helper; 63 unported routines halt NOT_PORTED in CoM 1, and the
  click files are not compiled for it.
- **F455.2**: the recompute and battlefield effects (`F449.5b.com1-battlefield.evidence.md`; the
  recompute's `Battle_Unit_Moves2` call writes `movement_points` and `+0x6D`, so
  `native/combat_start.c`'s "writes nothing" is false for CoM 1, `F449.5h.com1-movement-walls.evidence.md`), including `Eternal_Night_Penalty_0x90B11`,
  Supreme Light (`unitcalc.c`:4494–4512) and the ward penalty.
- F455.2 is done: CoM 1 cards prepare through CoM 1's own combat start (support table
  `preparation: true`; Levels Normal–Elite). `FUN_85546` is modelled from F399's reading, not a
  reconstruction.
- F455.3 is done: the combat summon (Combat Summoned control, kind `summon`), the cast exit's
  all-unit rebuild, roster Catapult and Golem, and `COM1_CONTROLS`' own innate and special-flag rows.
  A summoned card's vacant battle slot 0 is taken to name the summoned unit at combat start's rebuilds
  (a convention; the slot's stale contents are not established).
- **F455.3**: `BU_UnitLoadToBattle`'s summon conversions, and the all-slot rebuild (the cast-exit
  bridge in `P1.1.evidence.md`) in `combat.c`. `com1_hero_mana_table` and
  `Set_Mana_Max_From_Table` are hero work and wait with F41.

## F456 — CoM 1 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As CP 1.60's click port (F453, `9da7f54`) for CoM 1, with the CoM 1 half of F226.2 (Create Undead damage routing). Every difference from CP 1.60's port, `Random`'s 8192-word draw included, is in `F449.5d.com1-attack.evidence.md`. Wall of Fire's defender-controller exemption and strength 10, and `0x9E8C0`'s CoM 1 city stores and node helper, are in `F449.5h.com1-movement-walls.evidence.md`. Check with the DOS instruments (`tools/oracle_compare.js`, `tools/attack_compare.js`, which run CoM 1 since F819; stated conversions halt there until F818's Rulings). Needs F455.3.
Also (user, 2026-09-30, from F490): sweep the CoM 1 fixture prose that cites the old DOS readers (`dosDefenseForAttack`, `getBlurChance`, `applyPairToHitModifiers`).

## F457 — CoM 1 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Split by request family before starting, against *CoM 1 control set*. The CoM 1 requests, including the CoM 1 halves of the absorbed DOS rows, Focus Magic and Spell Lock (`Reference docs/DOS reconstructed/F326.evidence.md`, `F327.evidence.md`), and the CoM 1 half of F229 (the created-undead Exorcise penalty). CoM 1's combat book omits Focus Magic, Spell Lock, Blood Lust, Endurance, Holy Armor, Land Linking, Chaos Channels, Water Walking and Wind Walking (SPELLDAT `+0x18 = 1`), so their requests take the overland writer, not F326/F327/F329's combat path; each combat-castable control's record, class, store and continuation is in `F449.5e.com1-spell-resolution.evidence.md`, and each combat curse's admission gates in `F449.5f.com1-target-screen.evidence.md`. The CoM 1 overland admissions and stores to port are in the *CoM 1* sections of `F404.target-screen.evidence.md`, `F404b.target-picker.evidence.md`, `F778.in-place-conversions.evidence.md` and D37 (F449.5g). Decision for the user, carried from F414: F429 moved the defending city's controls to the globals frame, and the `heavenlyLight` global states the city enchantment, so decide where Guardian Spirit's node path belongs (a Guardian Spirit melded with a node gives its defenders Heavenly Light's bonus, `Reference docs/CoM helptext.txt`:901). The modern rows apply the same decision. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F456.
Also (user, 2026-09-29, from F440): cite DOS sources for, or narrow, the PROVENANCE entries this version's pre-port readers use without a cited DOS source (`woundedTopFigureHp`, `damageSpellResolution`, `wallOfFireToHit`, `wallOfFireAreaShape`) when this row retires those readers.
Also the CoM 1 halves of the absorbed DOS rows; for Vertigo, CoM 1 has no local rebuild after the
cast (`F324.evidence.md`). The absorbed DOS rows' leads, whose MoM 1.31 and CP 1.60 halves are ported (CP 1.60 in F454);
each is re-derived for CoM 1:
- Vertigo (formerly F330): target-screen admission distinguished from Magic-Immunity resistance
  failure; MoM 1.31 and CP 1.60 run the constructor and battlefield passes after the cast;
  whether F324's three common opaque calls affect modelled state (`Reference docs/DOS
  reconstructed/F324.evidence.md`).
- Mind Storm (formerly F331): the two-stage admission ledger, target-screen existing-effect and
  Illusions refusal, then the resolver-local Magic and Illusions guards (`F325.evidence.md`).
- Haste (formerly F384): the target test `Combat_Effects & 0x0800` (`0x86403`,
  `F313.D.evidence.md`); whether CP 1.60's `+0x07` doubling reaches a modelled click or admission
  test.
- Resist Magic, Invisibility and Magic Immunity (formerly C01.a–c.D): the bits `0x00040000`,
  `UE_INVISIBILITY 0x00008000` (`unitcalc.c`:2461-2463 is `#if BUILD == CP160`) and
  `UE_MAGIC_IMMUNITY 0x00080000`, whose record field the curses read as an admission gate.
- Chaos Channels' three outcomes (formerly C04.c.D): `Apply_Chaos_Channels`, overlay 129 entry 7,
  `0xA4DEF..0xA4EEE`, `unitcalc.c`:404-480, reconstructed for all three builds.
- Animate Dead and Raise Dead (formerly C05.b.D and C05.d.D), with F468's question answered for
  CP 1.60.
- Eldritch Weapon (formerly C07.c.D), with no CoM 1 half: `BU_Apply_Specials` sets the attack-attribute
  flag from `UE_ELDRITCH_WEAPON` (`unitcalc.c`:838-843).
- Immolation (formerly C07.d.D): casts, native carriers and damage consumers.

## F820 — CoM 1 fixtures and UI suites

Approved 2026-10-20 by the user in conversation. Category: **other**. As F791 for CP 1.60: the
CoM 1 fixtures re-baselined against the port, including F495's CoM 1 half (the distance-1 ranged
fixtures, against CoM 1's own distance-1 test from F449.3). Then propose, through `PROPOSALS.md`,
that `TESTS.md` resumes the UI suites for CoM 1.

## F821 — CoM 1 sweep

Approved 2026-10-20 by the user in conversation. Category: **other**. As F792 for CP 1.60: the
combination sweep (`tools/combination_sweep.js`) over CoM 1 against the oracle, each
disagreement filed. Ask before runs longer than a few minutes.

## F270.2 — CoM 1 control descriptions

Approved 2026-10-20 by the user in conversation. Category: **documentation**. As F270.1 for
CP 1.60: CoM 1's control descriptions in `Calculator/control_tables.js`, source-verified against
the port, with `TOOLTIPS.md` as the wording reference. Where the helptext or manual disagrees with
the binary, the description states the binary and the disagreement goes to `Reference
docs/Source discrepancies.md`. Leads: High Prayer's +3 attack text against +2 (formerly Q6); the
ward helptext's −2 To Hit, −4 Defense, −4 Resistance against the executed `0x90A87..0x90A9B`
writes of −2/−3/−3 (formerly Q19); the helptext's retained Endurance and Giant Strength powers
against the manual's Teleportation, Inner Fire and Divine Protection, which the binary matches
(formerly Q21).

## F560 — CoM 1 spell-data writers

Approved 2026-10-01 by the user in conversation, from the sequence closing block. Category: **binary reconstruction**. Optional, low priority. From F516: the CoM 1 order of the two `_SPELL_DATA` writers and its header skip; `F470.spell-adjustment.evidence.md` still lists the CoM 1 half open.

## F495 — Ranged fixtures at distance 1 move to distance 2 unless the ranged/melee switch is their claim

Approved 2026-09-29 by the user in conversation. Category: **other**. At distance 1, 1.31's `Battle_Unit_Attack` makes the click ranged only when the attacker's ranged strength exceeds half its melee, it has a ranged attack, and the defender is not immune to that ranged class (Missile Immunity against missiles, Magic Immunity against magic); otherwise it melees (`Reference docs/DOS reconstructed/combat.c`, 131:0x9AE55..0x9AED6). F410's corrections to the Weapon-over-Missile-Immunity overwrite and to Black Sleep against Missile Immunity rested on distance-1 fixtures that melee'd, and were reversed on 2026-09-29 by restating them at distance 2. Review every fixture with `rangedDist: 1` on every version: move it to distance 2 unless the fixture exists to test the switch itself. Take each 1.31 expectation from the attack instrument. For the other versions, confirm that version's own distance-1 test before relying on it.
Re-scoped 2026-09-30 by the user: the MoM 1.31 half is done (`b8dad9e`); about 170 fixtures of the other versions remain at distance 1, all pending.
Re-scoped 2026-10-17: the CP 1.60 half is done (F791). Re-scoped 2026-10-20: the CoM 1 half is in F820.

## F540 — Warlord Blood Sucker notes

Approved 2026-09-30 by the user in conversation, from the second parallel run. Category: **documentation**. Low priority; waits for the Warlord port. From F525: `bloodsuckerBasicMeleeWarlord`, `bloodsuckerRangedWarlord` and siblings (`Calculator/presets_warlord_effects.js`) cite a Blood Sucker block in `combat_fear_and_touch.js` and a ranged flag in `combat.js` that are gone.

## F829 — `EnterCombat.CAS` in the `Caster.exe` oracles

Approved 2026-10-21 by the user in conversation, from F828, at high priority. Category: **other**.
Warlord's `TACTICALCOMBAT` switch is 0 (`MASTER.CAS`:1264) unless `EnterCombat.CAS`:27 raises it,
and `tools/caster_oracle.py` does not run that script, so `UnitCalc.CAS` skips its tactical-combat
code (lines 478–1210, and everything after the `HALT` at :1471) and `UnitCalcPre.CAS` its block at
:1705–:1793. Run `EnterCombat.CAS` at the oracle's combat entry, as a named convention until F459
locates where the engine runs it, with CLAUDE.md's tactical-combat Ruling applied to its test.
Then re-establish that the attack instrument's closing `RecalculateUnits` writes nothing reported
where the newly reached script code could, and check Tactical Retreat on a case that fires it.

## F827 — `Caster.exe` city state

Approved 2026-10-21 by the user in conversation, from F825. Category: **binary reconstruction**.
Establish `CityT`'s layout, the base and bound of `Cities`, and the tile-to-city table that
`@Map@cityontile` reads through `[$70813C]`, so that `tools/caster_oracle.py` can state a city
with its walls and enchantments and `tools/caster_attack_oracle.py` can run city combat.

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
waits for F827.

## F521 — modern adjacent ranged/melee choice

Approved 2026-09-30 by the user in conversation, from the parallel-sequence closing block. Category: **binary reconstruction** (Method B). From F495: the caller of `@Combat@PerformRangedAttack` ($005B3338) and `@Combat@PerformMeleeAttack` ($005B35A4) in `Caster.exe`. F495's modern half follows it.
Also (user, 2026-10-21, from F826): start from `@Ui@HumanAttackType` (`$6D20AC`), whose result
`@Ui@CombatattackOrderByHuman` branches on at `$6D27B2`.

## F523 — lightningResistKeepsAbilityAPBreathCoM2

Approved 2026-09-30 by the user in conversation, from the parallel-sequence closing block. Category: **faithfulness**. From F490: the fixture expects the ability's Armor Piercing to survive Lightning Resist (1), but the modern path (`computeCasterDefenseForAttack`'s thrown descriptor and the gate on `effectiveDefense:armorPiercing`) would give 0. It is pending; settle it against `Caster.exe` when CoM2 is ported.

## F459 — modern combat-start schedule

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). As F399 for `Caster.exe`: what runs from the combat loader (`Reference docs/Caster binary/F250.2.loader.reconstruction.md`) to the click, which records it writes and in what order. Where a CLAUDE.md Ruling names a DOS routine, name its modern counterpart or its absence.
Also (user, 2026-10-21, from F825): the reconstructed order replaces `tools/caster_oracle.py`'s
combat-entry convention, and `@Preparecombat@CombatInitialize` is reconsidered for it.

## F469 — `Caster.exe` Animate Dead

Approved 2026-09-28 by the user in conversation. Category: **binary reconstruction** (Method B). Unblocks C05.c.M and C05.d.M. The only shipped script that sets `EncAnimated` is `SpellMysticSurge.CAS`:33, a random grant, and `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`. Locate the compiled Animate Dead cast in `Caster.exe` and where it sets `EncAnimated`, starting from `CombatSpellEffect` (`Reference docs/Caster binary/F250.2.combat.reconstruction.md`) and `Spells.CombatSummonUnit.pas`.

## F460 — modern records and translator

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Implement the modern records (`unitT`, `BaseUnits`/`Units`, `WizardT`, `CombatdataT`; `Reference docs/Script source/CAS reference/Typedec.pas`), the INI constants as data tables (`Reference docs/CoM2 data tables.md`), a modern translator and a CoM2 support table admitting a plain-unit click. Use `modern_*.js` files for the compiled routines shared by CoM2 and Warlord, whose common executable is identified in `Reference docs/Caster binary/README.md`; their INI data and scripts remain version-specific as CLAUDE.md's *Architecture* requires. The rosters stay on `UNITS.INI`. Establish whether `Caster.exe`'s random generator has a bias like 1.31's `Random` (`RANDOM_WORDS`, `native/engine_constants.h`; `random10_words`, `native/plan.c`) and weight the modern dice to match. Needs F459.

## F415 — modern city-build rule

Approved 2026-09-26 by the user in conversation. Category: **faithfulness**.
Load `races.ini` (`DisallowedBuildingN`),
`buildings.ini` (`Requirement1/2`) and `UNITS.INI` (`Race`, `Building1/2`) for both modern builds,
and enforce CLAUDE.md's city-build ruling in the modern translator. The DOS versions need nothing:
they have no race-specific training grants, and the card states outcomes, not buildings. Needs
F460.

## F461 — CoM2 `RecalculateUnits`

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Port `RecalculateUnits` and its compiled callees (`Reference docs/Caster binary/Units.RecalculateUnits.pas` and its R5.1a-c evidence) for CoM2, widening the support table as each lands. Split further if it does not fit one prompt. Needs F460.

## F462 — CoM2 recalculation scripts

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM2 base `.CAS` labels called at `RecalculateUnits`' `RunScript` sites, ported by hand one function per label (`Reference docs/Script source/CoM2 1.05.11 base/`). The bracket and Mystic Surge rulings apply. Needs F461.

## F463 — CoM2 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Re-scoped 2026-10-06 by the user: CoM2's click, attack calls and resolution (`ApplyAttack`, `PerformAttacks` and their helpers, `Reference docs/Caster binary/Combat.*.pas`) are ported in native code, not JavaScript. Whether they share the DOS port's plan, solver or output code or stand as a parallel implementation is decided when the port starts, by which is more elegant; neither is assumed. The modern gaze rider exclusion has one home there (formerly F153). Needs F462.
Also (user, 2026-10-21, from F826): a modern counterpart of `tools/attack_compare.js` sets the
CoM2 card beside `tools/caster_attack_oracle.py`.

## F464 — CoM2 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM2 requests through `ValidUnitSpellTarget` (`F264.1.evidence.md`), `CombatSpellEffect` (`F250.2.combat.reconstruction.md`) and the overland store (`F250.2.overland-store.reconstruction.md`), all under `Reference docs/Caster binary/`. Resolves the absorbed modern rows that concern CoM2, applying F457's Guardian Spirit decision. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F463.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on CoM2 once its reader is confirmed.

## F465 — Warlord stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Warlord's INI data and its `.CAS` labels on the stat side (`Reference docs/Script source/Warlord 1.5.12.9/`), on the routines F461 ported. Needs F462.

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

## F349 — bind `$708914` to `MysticSurgeScript`

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **binary reconstruction (Method B)**. Low priority. The Mystic Surge cast runs `RunScript(ImportedI32($708914))` at `$5CA001` (`Caster binary/F250.2.combat.reconstruction.md`:341-361); no reconstruction proves that `$708914` holds the handle loaded from `MODDING.INI` `MysticSurgeScript=SpellMysticSurge`. Reconstruct the loader write. It confirms which script C10.d.M's deterministic tails come from; it does not block C10.d.M. Source: E02.b.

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

## F357 — one city-built predicate

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **other**. The creation-grant gates read the permanent Fantastic flag in three spellings (`isFantasticBase`, training-rank `u.fantastic`, the `fantastic_` unit-type prefix), which F341 states are one value; T04-T06 added more gates. Give the "can be city-built" test one named home and use it at every creation-grant gate. No behaviour change. Source: F341 To close item 3.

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

## F362 — one engine-level conversion helper

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-23 by the user in conversation, from the sequence 2026-09-22c closing block. Category: **other**. Low priority. The engine's level stat counts Recruit as 1; Soul Flay and Psycho Force each write `levelRankOf + 1`. Give the conversion one helper. No behaviour change. Source: T06 filing 1.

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

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 2. Spell Ward (CoM2, Warlord) and Realm Ward (CoM 1) apply their penalties to every unit of the warded realm fighting in the city, with no owner test. Replace the per-card controls with one globals-frame combat-city ward select and matrix global. The ward's counter of combat spells stays unmodelled (CLAUDE.md, Deliberate deviations); the tooltip says so. Re-derive every claim.
Re-scoped 2026-10-20: the CoM 1 half is decided in *CoM 1 control set*.

## F382 — Pillar of Faith range and floor

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. F338 filing 5. `CreateUnit.CAS`'s Pillar block sums eleven `FAITH=FAITH+1` terms, so the count is 0..11, and a Pillar city holding k of Altar of Storm, Altar of the Sun, Altar of the Moon and Basilica has faith of at least k. Set the control's maximum to 11, correct the tooltip (only the resulting Resistance is uncapped), extend the T02 faith-floor refusal (formerly `Calculator/cast_execution.js`, in the deleted JavaScript port) from Moon and Basilica to all four, and retire or rewrite `pillarOfFaithResistanceUncappedWarlord`. User decision: saved states above 11 halt on restore, with no migration. Re-derive every claim.

## F385 — Mislead combat-store provenance

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **documentation**. Low priority. F377 filing A. Verify the UNVERIFIED `mislead:combatSource` provenance against `CombatSpellEffect`'s generic store `$5CA1F0` and the combat-cast caller chain into it.

## F386 — Discipline Elite fixture

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. Low priority. F350 filing 2. In `combatDisciplineEliteNegatesFirstStrikeCoM2`, B has 11 HP at Elite and A's 10 never kills it, so First Strike cannot move the number. `combatDisciplineNegateSavesFromLethalFirstStrikeCoM2` is the real witness. Retarget the old fixture so it discriminates, or delete it and name the fixture now carrying the claim.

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

## C13.a — base CoM2 Discipline

Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord).

Approved 2026-09-21. Category: **faithfulness**. Split out of C13.
Join base CoM2 spell [221] (`SpellTypeGroup=15`, combat, `EnchantmentID=56`, `NonHero=True`) to
the complete native admission, combat carrier and continuation, then migrate the Discipline stat
package and Negate First Strike reader together. Reuse the group-15 store and the existing
`Units.RecalculateUnits` consumer. `F264.1.evidence.md` ends before the validator's
realm/immunity tail and records last-match behavior; establish whether that tail is required for
this spell rather than assuming it inert. If required binary extent is absent, leave this row open
and propose a bounded Method B reconstruction.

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

For both modern ports (CP 1.60 is done; CoM 1 is in F456), send the damage Create Undead colours into the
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

Verify both modern builds (CP 1.60 is done; CoM 1 is in F457) against their own gates when their ports run.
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

### M3 — The DOS Destruction damage distribution

*Category: faithfulness.* CP 1.60 and CoM 1 remain deferred until their hero progression
and the user's version-development instruction. Implement each build's distribution
against `Reference docs/DOS reconstructed/combat.c`, reusing its own rider admission
and elemental protection. CoM 1 adds a flat 100 where MoM 1.31 adds per-figure hits;
verify each remaining build's own path and fixtures against its game.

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
