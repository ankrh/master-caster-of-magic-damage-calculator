<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Priority

Execution order, one row per subtask (CLAUDE.md, *Working on tasks* — a row naming a range such as `T2.11`–`T2.13` is
malformed). Every subtask is sized for one agent prompt; the item bodies below are not a queue. A
subtask appears here before any subtask that depends on it.

The documentation and instrument rows come first. The engine port follows
([Engine port design](Reference%20docs/Engine%20port%20design.md)): the 1.31 routines,
requests and readers, and the oracle extension. Then come the DOS rows the 1.31 port absorbs. The ports of
CP 1.60 and CoM 1 (F448-F457) and of CoM2 and Warlord (F458-F467) follow every 1.31 row (user,
2026-09-28), each followed by the rows it absorbs; each body names the port row it is resolved within or after. The
remaining rows keep their earlier relative order. F318 and F321 sit with later UI work while
TESTS.md entries 5-12 remain paused; their placement does not lift that pause.

| # | Subtask | Next outcome |
|---|---|---|
| 1 | **F419** | 1.31 dice follow `Random(n)`'s 9-bit residue weighting. Postponed until after the 1.31 attack rows (F407, F403). Category: faithfulness. |
| 2 | **F473** | Stop offering the Doom control on MoM 1.31, and restate the 1.31 Doom fixtures as the engine's own Doom sources. Category: faithfulness. |
| 3 | **F474** | The matrix shows the Strategic defender row if and only if another selected control depends on it. Category: other. |
| 4 | **F475** | Chaos Channels' Armor outcome in 1.31: the fandom wiki's "+6 defense bug" against the reconstruction's +3; do the Gold/Grey fields reach any reader? Category: binary reconstruction. |
| 5 | **F476** | 1.31 ammunition stated on custom cards and the Haste repeat's slot-3 read, per the new Rulings; the port's "available shot" assumption goes. Category: faithfulness. |
| 6 | **F493** | The 1.31 post-click record carries the engine's uncapped per-kind damage in every combat state. Category: faithfulness. |
| 7 | **F494** | The 1.31 First Strike attacking-figure count follows the engine's per-kind floor without the front figure. Category: faithfulness. |
| 8 | **F477** | Make the paused Playwright specs that drive fixtures handle pending fixtures before the pause lifts. Category: other. |
| 9 | **F478** | Delete `distancePenalty` and `calcLifeStealDmgDist`, which no calculator path calls. Category: other. |
| 10 | **F479** | Delete the dead step-API patterns in `tools/provenance_audit.js` and their cases. Category: other. |
| 11 | **F480** | Rebuild Swap on `collectCardState`/`writeCardStateToControls` instead of a hand-kept field list. Category: other. |
| 12 | **F481** | Delete the legacy `cityWallBonus` path in `combat_effects.js`. Category: other. |
| 13 | **F482** | State in code that the card-to-record path assumes card A is player 0. Category: other. |
| 14 | **F483** | Re-read the CP 1.60 / CoM 1 fixture descriptions that contrast with 1.31 claims corrected in F410. Category: other. |
| 15 | **F484** | The DOS roster parse recognises "Caster 20 MP" / "Caster 40 MP". Category: faithfulness. |
| 16 | **F485** | City-enchantment controls for 1.31 (Cloud of Shadow, Heavenly Light and the other city bytes the engine reads). Category: faithfulness. |
| 17 | **F486** | Method B on 1.31 `Calc_Unit_Level` (0x9761F), then port Heroism's overland call. Category: binary reconstruction. |
| 18 | **F487** | Retire duplicated reconstructions and ledgers: F250.3's machine-notation Warp section, F413's copies of R6.2e/R6.2f ledgers. Category: documentation. |
| 19 | **F488** | One name for 0x84DF8 and the other doubly named DOS globals. Category: documentation. |
| 20 | **F489** | Trim the calculator-facing subsection left in the CoM2 unit-recalculation doc. Category: documentation. |
| 21 | **F490** | Replace line-number citations into calculator files in fixture prose with function names. Category: documentation. |
| 22 | **F491** | A 1.31 gaze on an attack that aborts on zero strength lands nothing. Category: faithfulness. |
| 23 | **F492** | The attack instrument publishes healing, so healing expectations come from the game. Category: other. |
| 24 | **F422** | Fix the oracle card mapping for Doom and zero-magnitude special attacks. Low priority. Category: other. |
| 25 | **F412** | G6: a 1.31 engine field for Lightning Resist. Method B. Low priority. Category: binary reconstruction. |
| 26 | **F423** | Reconstruct the 1.31 first-action routines. Method B. Low priority. Category: binary reconstruction. |
| 27 | **F430** | What the 1.31 word at far `[0x912C]+0x62C` holds and what the end-of-combat test's `0x9F7B8` arm decides, to confirm or replace the two F400 Rulings. Method B. Category: binary reconstruction. |
| 28 | **F468** | 1.31 Animate Dead and Raise Dead: the combat routines and what they write on the unit they return. Method B. Category: binary reconstruction. |
| 29 | **C07.d.D** | DOS Immolation (131,160,C1) onto native cast execution: four write paths (`unitcalc.c:835-836`/`:1065` enchantment, `:2357-2358` CP/CoM 1 type import, `:1280` CoM 1 Inner Fire), consumers at `combat.c:4356`/`:4365`/`:4383`. Not C09's shape — needs a new `UNIT_ENCHANTMENT_FIELDS` entry that reaches the closed C07.M half on all five builds, a new DOS region-`c` consumer with its own anchor, three chain rows, and expectation changes in `ability_origins`' positioned-write and record-field claims. Coverage must come from a roster side: `presetAbilityValues` addresses defs by key, so a custom side sets both halves and the claim goes blind (F268). Split out of C07.b.D. Install through F314's `installDosCast`/`installDosCasts` and the shared DOS admission helpers rather than a new loop. Absorbed into the 1.31 port: resolve within or after F437; the 1.31 cast runs through the ported overland writer, and the enchantment stays unsupported only for the Immolation spell-damage call. Re-scoped 2026-09-29 by the user: the MoM 1.31 half is done (F437, `ada970c`); what remains is the CP 1.60 and CoM 1 halves, resolved within F454 and F457. |
| 30 | **F330** | DOS Vertigo admission, resistance and continuation fidelity. Category: faithfulness. |
| 31 | **F331** | DOS Mind Storm admission-stage and continuation fidelity. Category: faithfulness. |
| 32 | **F384** | The DOS Haste admission follows the binary's single `Combat_Effects & 0x0800` test. Low priority. Category: faithfulness. |
| 33 | **C05.b.D** | MoM 131/160 `enchantment:animated`. **Blocked, source gap**: `unitcalc.c:32-33` makes bit `0x10` Black Channels, with `UE_ANIMATED` only a CoM 1 alias, and the two blocks differ (`131:0x8F3FA` vs `com1:0x8F4D0`). They must not be identified by label alone. If F468 finds no 1.31 state that tells an animated unit apart, the `animated` control is not offered on 1.31, as combatSummoned is not; the version-gating pass clears it from older saved states (user, 2026-09-28). Split out of C05.D. Needs F468. |
| 34 | **C05.d.D** | MoM 131/160 `enchantment:raiseDead`. **Blocked, source gap**: no located 131/160 writer or admission (CoM 1's is `CMB_Raise_Dead`, `combat.c`). If F468 finds no 1.31 state the click reads, the `raiseDead` control is not offered on 1.31, as combatSummoned is not; the version-gating pass clears it from older saved states (user, 2026-09-28). Split out of C05.D. Needs F468. |
| 35 | **F379** | MoM 1.31: the True Light and Darkness globals state the end state however it was reached; the Eternal Night card control goes. Category: other. |
| 36 | **F448** | CP 1.60 and CoM 1 record layouts and combat-start schedule: F398, F399 and F424 extended to both builds. Method B. Category: binary reconstruction. |
| 37 | **F449** | CP 1.60 and CoM 1 battlefield builder, walls, click handler and player-zero reads: F425, F426, F442 and F444 extended to both builds. Method B. Category: binary reconstruction. |
| 38 | **F450** | `unit_types` build products for CP 1.60 and CoM 1 from their own `WIZARDS.EXE`. Needs F448. Category: other. |
| 39 | **F451** | Extend the 1.31 attack instrument to the CP 1.60 and CoM 1 executables. Category: other. |
| 40 | **F452** | CP 1.60 stat side: `CP160` branches on the modelled path, per-build constants and a 1.60 support table. Needs F448, F449, F450. Category: faithfulness. |
| 41 | **F453** | CP 1.60 combat readers on the ported attack routines; the 1.60 step-runner readers go. Needs F452. Category: faithfulness. |
| 42 | **F454** | CP 1.60 requests, including the 1.60 halves of the absorbed DOS rows. Needs F453. Category: faithfulness. |
| 43 | **F455** | CoM 1 stat side, including the CoM-only routines. Needs F452. Category: faithfulness. |
| 44 | **F456** | CoM 1 combat readers on the ported attack routines. Needs F455. Category: faithfulness. |
| 45 | **F457** | CoM 1 requests, including the CoM 1 halves of the absorbed DOS rows; decide where Guardian Spirit's node path belongs. Needs F456. Category: faithfulness. |
| 46 | **C01.a.D** | DOS `enchantment:resistMagic` (160,C1). C01.M established that all five engines allocate `0x00040000` (`unitcalc.c`:47, written for all three DOS builds at `:1417`, read at `combat.c`:2100) and none reuses it. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast through the ported target screen and writer. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 47 | **C01.b.D** | DOS `enchantment:invisibility` (160,C1). Dual-source: the innate half is positioned by N02/F252.3. Carrier scoping must be derived, not inherited from either sibling - `UE_INVISIBILITY 0x00008000` needs its own write/read survey per build; `unitcalc.c`:2461-2463 is `#if BUILD == CP160`. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast onto the permanent record, which the 1.31 attack routines read. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 48 | **C01.c.D** | DOS `enchantment:magicImmunity` (160,C1). Dual-source, and the record field is read as an admission gate by the curses, so the carrier has to carry that gate with it. `UE_MAGIC_IMMUNITY 0x00080000` needs its own slot survey per build. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast, which `BU_Apply_Specials` turns into the battle record's Magic Immunity. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 49 | **C04.c.D** | DOS `enchantment:ccDefense`, `ccFlight` and `ccFireBreath` (160,C1) as one row: they share one writer (`Apply_Chaos_Channels`, overlay 129 entry 7, `0xA4DEF..0xA4EEE`, `unitcalc.c`:404-480, reconstructed on all three builds), and one carrier, the `_UNITS[].mutations` byte. Each key states its drawn outcome under the CLAUDE.md random-outcome Ruling; the reroll's rejection tests refuse an outcome the draw cannot produce, and a second key is admitted or refused by the target screen. Category: faithfulness. Split out of C04.D. The 1.31 half is ported. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 50 | **C07.c.D** | Eldritch Weapon (160) as a request. Its effect is ported for 1.31: `BU_Apply_Specials`, called from `BU_Construct`, sets the attack-attribute flag from `UE_ELDRITCH_WEAPON` (`unitcalc.c`:838-843, 131:0x8F675). The 1.31 cast is ported: an overland cast, SPELLDAT eligibility 0. Category: faithfulness. Split out of C07.D. Absorbed into the DOS ports: resolve within F454. |
| 51 | **F300** | CoM 1's Land Link ranged arm admits gaze; the calculator tests breath only. |
| 52 | **F301** | CoM 1's Land Link melee write is ungated where the calculator gates it. |
| 53 | **F458** | Spike: can `Caster.exe` run as a stat and attack oracle, as F391 and F397 ran `WIZARDS.EXE`? Category: other. |
| 54 | **F459** | The modern combat-start schedule from the loader to the click. Method B. Category: binary reconstruction. |
| 55 | **F469** | `Caster.exe` Animate Dead (`spells.ini` [195]): the compiled cast and where it sets `EncAnimated`. Method B. Category: binary reconstruction. |
| 56 | **F460** | Modern records, INI tables, translator and a CoM2 support table for a plain-unit click. Needs F459. Category: faithfulness. |
| 57 | **F415** | Modern city-build rule from `races.ini`, `buildings.ini` and `UNITS.INI` in the modern translator. Needs F460. Category: faithfulness. |
| 58 | **F461** | `RecalculateUnits` and its compiled callees on CoM2. Needs F460. Category: faithfulness. |
| 59 | **F462** | CoM2 base `.CAS` labels at `RecalculateUnits`' `RunScript` sites. Needs F461. Category: faithfulness. |
| 60 | **F463** | CoM2 combat readers on `ApplyAttack`, `PerformAttacks` and their helpers. Needs F462. Category: faithfulness. |
| 61 | **F464** | CoM2 requests through `ValidUnitSpellTarget`, `CombatSpellEffect` and the overland store, with the absorbed CoM2 rows. Needs F463. Category: faithfulness. |
| 62 | **F465** | Warlord INI data and script labels on the stat side. Needs F462. Category: faithfulness. |
| 63 | **F466** | Warlord requests with the absorbed Warlord rows; `wallOfFireBoost` goes. Needs F465, F463. Category: faithfulness. |
| 64 | **F467** | Warlord combat readers; the step runner is deleted. Needs F466. Category: faithfulness. |
| 65 | **C13.a** | Base CoM2 Discipline group-15 cast, native carrier and continuation. Category: faithfulness. Split out of C13. |
| 66 | **C13.b** | Warlord Tactical Drill / Discipline input semantics and native flag-layer mapping. Category: faithfulness. Split out of C13. |
| 67 | **C13.c** | Warlord Conjuring Pact admission, combat source, Creature Binding branch and continuation. Category: faithfulness. Split out of C13. |
| 68 | **C05.c.M** | Modern Animate Dead **cast admission**. **Blocked, source gap**: the only `SETCOMBATENCHANTMENTFLAG …EncAnimated` in any shipped script is `SpellMysticSurge.CAS:33`, a random grant. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 69 | **C05.d.M** | Modern `enchantment:animated` remaining migration parts. **Blocked, source gap**: `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`, so the cast admission has no located record and three of the five parts stay unwritten until it resolves. Category: faithfulness. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 70 | **F372** | `applyUndeadImmunities` re-adds Death, Cold and Illusion Immunity, and Animated's grant Weapon Immunity, after the Warlord Hierophany strip. Low priority. Category: faithfulness. |
| 71 | **F375** | Warlord `OLSpell.CAS` `SChaosChannels` under the CLAUDE.md bracket ruling: Apotheosis beside a Chaos Channels mark goes native. Category: faithfulness. |
| 72 | **F376** | Re-check the calculator-modelled unbalanced `IF` lines against the CLAUDE.md bracket ruling. Category: faithfulness. |
| 73 | **F352** | The racial-building, generic-unit, type-id and Fantastic rulings are applied to Altar of the Sun and Alumni of Academy. Category: faithfulness. |
| 74 | **F353** | T03's "Wild game on a generic card" refusal narrows to type 37. Category: faithfulness. |
| 75 | **F354** | Pillar of Faith on a generic card runs native under the generic-unit ruling. Category: faithfulness. |
| 76 | **F355** | Great Unbinding's own-side exemption: `greatUnbindingActive` also skips when the enemy card marks Great Unbinding. Category: faithfulness. |
| 77 | **F357** | One named city-built predicate replaces the three spellings of the permanent Fantastic read in the creation-grant gates. Category: other. |
| 78 | **F358** | A Goblin Poxbearers card on either side implies Goblin Pox; the G07.c type-358 refusal goes. Low priority. Category: faithfulness. |
| 79 | **F359** | The Warlord heavy-unit block: types 189/260/261/331 with Flying lose it and gain Thrown +1. Low priority. Category: faithfulness. |
| 80 | **F360** | Establish what Explosive's +2 ranged does on a unit with no ranged attack. Low priority. Category: faithfulness. |
| 81 | **F361** | The Sapiens-label overwrite in T02's unique-building blocks. Low priority. Category: faithfulness. |
| 82 | **F362** | One helper for the engine-level conversion `levelRankOf + 1` (Soul Flay, Psycho Force). Low priority. Category: other. |
| 83 | **F364** | The Air Support Doctrine drone summon, so a drone reads non-Fantastic for the Pillar and Lava grants. Low priority. Category: faithfulness. |
| 84 | **F365** | A Warlord Water Walking enchantment control (`EncWaterWalking` to `U.waterwalking`). Low priority. Category: faithfulness. |
| 85 | **F366** | A Warlord Clairvoyance global control granting Forester. Low priority. Category: faithfulness. |
| 86 | **F367** | A Warlord Baray city control (type-219 creation and city-defender Water Walking). Low priority. Category: faithfulness. |
| 87 | **F373** | Warlord Midget Submarine's creation-time `EncInvisibility` is missing from its roster unit. Low priority. Category: faithfulness. |
| 88 | **F280** | Enforce modern Supernatural's effective-defense-below-80 gate and correct affected fixtures. |
| 89 | **F283** | Settle whether the base `EncTransmuteEquipment` grant refuses a Transmute Equipment cast. |
| 90 | **F285** | Warlord's stacked-Prayer arm makes its `SRanged`/`SRangedBuff` write. |
| 91 | **F286** | Poor Vision honours its own-wizard Eternal Night exclusion, with `ETERNALNIGHTCOUNT`'s population settled. |
| 92 | **F295** | Unmodelled script writes to `EncIronSkin` and `EncLandLink`. |
| 93 | **F296** | `LionheartoldHPBonus` is silently dropped. |
| 94 | **F299** | Wraith Form has no step in any engine. Split out of C09.c. |
| 95 | **F386** | `combatDisciplineEliteNegatesFirstStrikeCoM2` is retargeted to discriminate, or deleted. Low priority. Category: other. |
| 96 | **F230** | Supreme Light stops testing the compact type token, so a Life-race hero passes the gate the binary passes it on. |
| 97 | **F293** | The modern group-15 permanent-Fantastic refusal gets discriminating fixtures. |
| 98 | **F378** | Modern Blur moves from the unit card to the globals frame as the tactical defender's army Blur, with the CGADEnemy bug explained in its tooltip. Category: other. |
| 99 | **F380** | Bad Moon, Good Moon and Nature Conjunction move from the unit card to the globals frame. Category: other. |
| 100 | **F381** | Spell Ward (CoM2, Warlord) and Realm Ward (CoM 1) move from the unit card to the globals frame as one combat-city ward select. Category: other. |
| 101 | **F382** | Pillar of Faith's faith count is bounded to 0..11 and its floor covers all four unique buildings. Category: faithfulness. |
| 102 | **F383** | The matrix restore halts on a saved value outside its control's set, and the number field stops accepting out-of-range integers. Category: other. |
| 103 | **F226.2** | Create Undead routes the damage it colours into the undead bucket, in both engine families. Uses completed F226.1. |
| 104 | **F233** | The post-combat composition states a normalisation rule for overkill cells, where uncapped riders sum past the capped published total. |
| 105 | **F229** | Exorcise's created-undead penalty loses the `fantastic_death` term no version's block tests. |
| 106 | **F215.1** | CoM2 gains a positive Black Sleep and a positive Shatter assertion. |
| 107 | **T8.1** | The unsourced engine claims in `combat.js` get a citation or an evidence home. |
| 108 | **T8.2** | The unsourced engine claims in `combat_special_attacks.js` get a citation or an evidence home. |
| 109 | **T8.3** | The unsourced engine claims in `combat_effects.js` get a citation or an evidence home. |
| 110 | **T8.4** | The unsourced engine claims in `combat_abilities.js` and `combat_phases.js` get a citation or an evidence home. |
| 111 | **T8.5** | The unsourced engine claims in the remaining sources get a citation or an evidence home. |
| 112 | **F153** | The modern gaze rider exclusion gets one home. |
| 113 | **F146** | The seven roster facts the card and matrix decode separately get one reader each. |
| 114 | **F147** | **PAUSED 2026-09-20** — its evidence no longer reproduces; see the item. Not to be picked up until the user lifts it. |
| 115 | **F140** | The matrix stops computing a row and column for the card that nothing renders. |
| 116 | **F151** | A version's default-state map is built without resetting the live page. |
| 117 | **F128** | The `Other` unit category no roster can fill goes. |
| 118 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 119 | **T15** | The Markdown roster tools' drift from the roster JSON is fixed. |
| 120 | **F238** | The Warlord source-order tables in `CoM2 binary - unit recalculation.md` are re-derived against 1.5.12.9 with label-bounded rows. |
| 121 | **Q1** | Troll Shaman/Magician roster values versus the manual. |
| 122 | **Q2** | The apparent Draconian common-unit +1 Resistance racial modifier. |
| 123 | **Q6** | CoM High Prayer's +3-attack text versus the +2 used elsewhere. |
| 124 | **Q8** | Whether Wraiths use Life Steal −4 or −3. |
| 125 | **Q12** | When "ranged" includes each attack kind, across versions and effects. |
| 126 | **Q19** | CoM 1 Realm Ward helptext against the executed −2/−3/−3 writes. |
| 127 | **Q21** | CoM 1 helptext's retained powers against the manual's replacements. |
| 128 | **Q26** | The R9-G1a-R3 evidence-scope disagreement. |
| 129 | **H1** | Contact Seravy about the Blur bug. |
| 130 | **H2** | Contact Seravy about the Bless defense term's missing breath flag. |
| 131 | **F265** | The ~60 `SPEC.md` references in `Calculator/*.js` name `CLAUDE.md`, the file that actually holds the content. |
| 132 | **F318** | The two UI specs red on clean `main` go green, so `npm run test:all` is a usable gate again. |
| 133 | **F321** | `formatTraceValue` stops rendering an absent value as the retired string `None / unaligned`. |
| 134 | **F334** | Breakthrough's `melee`/`meleeDef` select becomes a checkbox, with a stated saved-state migration. Category: other. |
| 135 | **F335** | Destiny/Apotheosis step labels agree on Warlord, and the Rust tooltip stops calling permanent-enchantment loss unmodelled. Category: documentation. |
| 136 | **F336** | `tools/preset_vacuity_sweep.js` loads again. Category: other. |
| 137 | **F269** | The post-combat panel stops showing `Bonus HP / figure` / `Extra Hits / figure`; the quantity stays internal. |
| 138 | **F270** | The tooltip system is overhauled. Low priority, deliberately late: nothing depends on it and the F268 pass left tooltip wording unasserted in the meantime. |
| 139 | **F278** | The cost of having the matrix worker import all 24 core sources instead of nine is measured, and the subset either goes or is kept with the number stated. |
| 140 | **F41.1** | The DOS eight-threshold hero ladders. |
| 141 | **F41.2** | The DOS template-ability formulas. |
| 142 | **F41.3** | The modern nine-step hero table. |
| 143 | **F41.4** | How the level control exposes them. Needs F41.1–F41.3. |
| 144 | **M3** | The DOS Destruction path. Needs F41. |
| 145 | **F290** | Resolve the `City_Best_Weapon` bound-versus-`>> 8` contradiction in the evidence. |
| 146 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. |
| 147 | **F342** | A unique racial building together with a Lava Smelter grant follows `CreateUnit.CAS`'s `GOTO` past the Lava block. Low priority. Category: faithfulness. |
| 148 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 149 | **F345** | Evaluate whether the Warlord Obsolescence Rearmament end-of-turn upgrade pass should be modelled, and in what form. Low priority. Category: decision. |
| 150 | **F349** | Bind `$708914` to the `MysticSurgeScript` handle through the script loader. Low priority. Category: binary reconstruction. |
| 151 | **F363** | Method B: the CAS `%R` operator's tie rounding, which decides Beat of Swiftness at Defense 5, 15, 25. Low priority. Category: binary reconstruction. |
| 152 | **F385** | The `mislead:combatSource` provenance is verified against `CombatSpellEffect`'s store `$5CA1F0`. Low priority. Category: documentation. |
| 153 | **F387** | Method B: the script `GETSTAT`/`SETSTAT` handling of selectors 100-119 and the recalculation copy of `UnitT.custom`. Low priority. Category: binary reconstruction. |
| 154 | **F443** | How to model water combat: a battlefield for naval units, which units can take part, and what the calculator offers. Low priority. Category: decision. |
| 155 | **F307** | Locate the Caster-line poison save modifier in the binaries. `poisonFailProb` (`combat_special_attacks.js`:55-62) applies a universal -1 to the target's resistance on every `com*` build - CoM 1 6.08, CoM2 and Warlord - so the fail probability is `(11 - res)/10` against the MoM line's `(10 - res)/10`. The rule is carried by a code comment with no `PROVENANCE` anchor and no located address, unlike the neighbouring Stoning and Death Gaze paths in the same file, and every existing fixture was authored to agree with it, so none would catch it being wrong. Note the split is MoM line versus Caster line, not DOS versus modern: CoM 1 is a DOS build and takes the -1. Category: binary reconstruction. |

## F419 — DOS dice weighting

Approved 2026-09-26 by the user in conversation, from the sequence 2026-09-26 closing block. Category: **faithfulness**. F397 found that 1.31 `Random(n)` returns a 9-bit LFSR value mod n, plus 1 (`0xFFC7..0x10029`), so faces are not uniform (d10: P(1) = P(2) = 52/512, the others 51/512). The user chose the faithful fork over a deviation. Replace the uniform die in the MoM 1.31 combat resolution with the residue weighting. CP 1.60 and CoM 1 are checked for the same `Random` shape in F452 and F455, and the modern `Caster.exe` generator in F460 (user, 2026-09-28). Check with `tools/mom131_attack_compare.js`. Postponed by the user on 2026-09-27 until after the 1.31 attack rows (F407, F403), so fixture expectations move once; until then the attack instrument's comparisons use uniform weighting.

## F443 — water combat

Approved 2026-09-28 by the user in conversation, from the F429 review. Category: **decision**. Low priority; moved near the bottom of the list by the user on 2026-09-28, to be investigated and decided later. How to model water combat: a battlefield for naval units, which units can take part, and what the calculator offers. Sailing units can only fight in water battles, where many other units cannot take part (user, 2026-09-28). Until this row lands, every sailing unit is unsupported, naming F443.
Also (user, 2026-09-29): decide here whether a click after a combat that has already ended (the 1.31 loader's city ship rule can empty a side) stays unsupported or becomes a refused click.

## F473 — no Doom control on 1.31

Approved 2026-09-29 by the user in conversation. Category: **faithfulness**. User: "Agree to remove the doom control from 1.31". In MoM 1.31 `BU_ProcessAttack` sets Doom damage (`ATT_DOOM_DAMAGE`) only for a multiple gaze (131:0x99B55) and against a defender in Black Sleep (131:0x99EBD); no 1.31 `unit_types` row carries the Doom attack bit (F397's scan of all 198 rows). Stop offering the card's Doom control on 1.31 (version gating, as F410 did for combatSummoned), with the saved-state consequence stated per `CLAUDE.md` (a true value on 1.31 either migrates or halts — choose and say which). Restate the 1.31 Doom fixtures (`doomDamage*`, `invisibilityDoomIgnores`, `invulnerabilityNotDoom` and any other; F403 and F410 list them) as Chaos Spawn's multiple gaze or a Black Sleep defender where the claim survives, or move them to a version with Doom units; expectations from the attack instrument.

## F474 — matrix Strategic defender row

Approved 2026-09-29 by the user in conversation. Category: **other**. User: "I would like for the strategic defender row to be shown automatically if and only if another enchantment depends on it". Show the matrix's Strategic defender global row exactly when another selected control depends on which side is the strategic defender (per version: in MoM 1.31 the city controls, whose city belongs to the strategic defender; F403 found the globals-frame combat enchantments' caster changes no 1.31 number); otherwise hide it and let it default. Keep INV-3 and INV-6: a hidden row carries no stored value, so a matrix swap cannot leave one behind (F447's open point).

## F475 — Chaos Channels' Armor outcome and the Gold/Grey fields

Approved 2026-09-29 by the user in conversation. Category: **binary reconstruction**. The fixture `ccDefense131`'s description claims a 1.31 "+6 def bug", as the Fandom wiki pages state; the reconstruction shows `Apply_Chaos_Channels`'s Armor outcome adding +3 to `defense` at 131:0x8F6E2 and +3 to `Gold_Defense`. The user asks: "Could it be that the gold or grey icons are read by something after all?" Census every read of the `Gold_*`/`Grey_*` battle-unit fields in 1.31 (F398's census found only read-modify-write accesses on the path it covered — extend to the whole binary, including the attack routines and any display-to-stat path), establish what the Armor outcome does to the defence the attack rolls (the attack instrument, run on a Chaos-Channelled Armor defender), and settle the fixture and the wiki claim with addresses. Method B for any routine the answer needs that is not reconstructed.

## F476 — ammunition and the Haste repeat gate

Approved 2026-09-29 by the user in conversation, with two Rulings merged into `CLAUDE.md` the same day ("A custom card's unit that has a ranged attack and no Caster flag is stated with 4 ammunition…" and "The MoM 1.31 Haste repeat's stale read of battle unit 3's ranged type (`131:0x9936C`) is taken as not magic…"). Category: **faithfulness**. State a custom card's ammunition per the first Ruling (roster rows keep their own; Caster-flagged units use mana, which the engine fills at load); port 1.31's Haste repeat gate (`combat.c`:4315-4333) as written, with slot 3 read as not magic; delete the "available shot" assumption and the hero special case in `Calculator/combat.js` (~1408-1429) that the engine now decides. Re-admit `hasteMagicRangedDoublesNoCaster` and the other Haste ranged fixtures, with expectations from the attack instrument given the same stated ammunition and slot-3 reading. The hero deviation in `CLAUDE.md` and the ammo deviation and scope line may no longer apply to the DOS port: establish where each is still used (modern versions) and propose their rewording or removal through `PROPOSALS.md`.

## F493 — The 1.31 post-click record carries the engine's uncapped per-kind damage in every combat state

Approved 2026-09-29 by the user in conversation. Category: **faithfulness**. F421 (`37ee50a`): 1.31 applies the click's damage to each record per kind, uncapped up to the 200 ceiling, through `BU_ApplyDamage` at 131:0x9B1E1 (defender) and 0x9B1ED (attacker), from the arrays `BU_AttackTarget` fills. The 1.31 cell states (`mom131CellApplied`) already do this, but when a joint tracks no healing paths `jointCombatHealingStateMeans` (`Calculator/combat_state.js` ~244-249) books the capped published mean, contrary to `CLAUDE.md` *Architecture* ("the per-category accumulators … carry the engine's uncapped figures"). Carry the per-kind 1.31 cell state on every 1.31 joint (the user chose the uncapped record, 2026-09-29), so the post-combat state summary (`renderCombatStateSummary`, `Calculator/ui.js`) and its fixture fields show the engine's record; phase and rider histograms do not change. The 17 "records disagree" fixtures of the attack instrument should then agree; re-expect their record fields from it.

## F494 — The 1.31 First Strike attacking-figure count follows the engine's per-kind floor without the front figure

Approved 2026-09-29 by the user in conversation. Category: **faithfulness**. F437 (`ada970c`): 1.31's First Strike block counts dead figures as the sum over damage kinds of floor(pending damage of that kind / hits) (131:0x996D2..0x996FF), ignoring the front figure's existing damage; the calculator counts from the record with the pending damage applied. Port the engine's count and add a fixture where it differs (front-figure damage plus pending damage, or damage split across kinds), expectation from the attack instrument.

## F477 — Make the paused Playwright specs that drive fixtures handle pending fixtures before the pause lifts

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F431's report: `preset-equivalence-gate` (`pageWalk` reads `panels[0]` on pending fixtures; the 4000-moment floor; the control-path total; the two `runTests` probes), `invariants.spec.js` (INV-1 on `com2_1.05.11`, unsupported), `rider-histograms.spec.js` and `layout.spec.js` (shipped presets that may be pending). Fix by inspection and syntax load; the specs stay paused and unvalidated until the user lifts the pause.

## F478 — Delete `distancePenalty` and `calcLifeStealDmgDist`, which no calculator path calls

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F440: `distancePenalty` has no caller in `Calculator/` since the cutover (only `tools/unit_checks/resolution_steps.js` calls it); delete it with those checks, its PROVENANCE entry and anchor. F433: `calcLifeStealDmgDist` in `Calculator/engine.js` has no caller.

## F479 — Delete the dead step-API patterns in `tools/provenance_audit.js` and their cases

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F433: `nativeStep`, `castRecordOperation`, `constructorBase`, `abilityStep` and their cases in `tools/provenance_audit_tests.js` serve only the deleted step API (compatibility-only code, `CLAUDE.md` *Architecture*).

## F480 — Rebuild Swap on `collectCardState`/`writeCardStateToControls` instead of a hand-kept field list

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F447: the hand-kept list in `swapAttackerDefender` (`Calculator/ui_state.js`) had already missed three controls. Carry the roster selection, `unitBaseStats` and lock state across the rebuild (`writeCardStateToControls` resets `unitBaseStats[prefix]` and clamps special units). Keep INV-3.

## F481 — Delete the legacy `cityWallBonus` path in `combat_effects.js`

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F429: only unit checks feed it; the port decides city walls through the engine's own tests.

## F482 — State in code that the card-to-record path assumes card A is player 0

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F446's scratch run: with card A not player 0, 11 ranged fixtures throw in `presetToCardState` ("side a's derived record carries no conventional ranged attack"). The player-0 Ruling makes card A player 0; make the path's reliance explicit (a stated convention or a fail-loud check naming the Ruling), not implicit.

## F483 — Re-read the CP 1.60 / CoM 1 fixture descriptions that contrast with 1.31 claims corrected in F410

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F410: the 1.31 Missile Immunity "overwrite", Black Sleep vs Missile Immunity and Chaos Surge on Chaos-Channelled units claims were wrong; CP 1.60 / CoM 1 counterparts (e.g. `missileImmunityWIOverwriteFixed`) still describe the old 1.31 behaviour. Correct the descriptions; do not change their expectations (F452/F455 check them).

## F484 — The DOS roster parse recognises "Caster 20 MP" / "Caster 40 MP"

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **faithfulness**. F435: `parseAbilitiesFromUnit` in `Calculator/card_state.js` matches only `Caster`/`Caster=`, so roster Caster units never mark the Caster control; fix in the parse or the roster generator (build products are fixed at their source), then make `dosTranslateCard`'s Caster check compare in both directions.

## F485 — City-enchantment controls for 1.31 (Cloud of Shadow, Heavenly Light and the other city bytes the engine reads)

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **faithfulness**. F429/F425/F427: the city record's enchantment bytes reach `city_enchantments[]` and `0x9E8C0`; only Wall of Fire and Wall of Darkness have controls. Add globals-frame controls for the bytes the ported readers use, stated on the city record.

## F486 — Method B on 1.31 `Calc_Unit_Level` (0x9761F), then port Heroism's overland call

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **binary reconstruction**. F410: the Heroism control is offered but unsupported because the writer's level call 0x9761F (131:0xB3725) is not reconstructed.

## F487 — Retire duplicated reconstructions and ledgers: F250.3's machine-notation Warp section, F413's copies of R6.2e/R6.2f ledgers

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **documentation**. F471: the resolver's class-5 case exists twice in `combat.c` (F471's section and F250.3's). F413: `Battle_Unit_In_City_Wall_Box`/`Combat_Grid_Cell_Has_City_Wall` carry ledgers in both F413's evidence and R6.2e/R6.2f. Keep one home each.

## F488 — One name for 0x84DF8 and the other doubly named DOS globals

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **documentation**. F470: `Spell_Resistance_Modifier` vs `FUN_0380_0020`; F442: DS 0xC524 (three names) and 0xC432/0xC8B0 (two each).

## F489 — Trim the calculator-facing subsection left in the CoM2 unit-recalculation doc

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **documentation**. F432: "Calculator-facing discrepancy found during the region-c pass" and a few sentences in `Reference docs/Caster binary/CoM2 binary - unit recalculation.md` describe deleted calculator code (`buildVertigoContext`, `rtbMod`).

## F490 — Replace line-number citations into calculator files in fixture prose with function names

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **documentation**. F433/F440: about 100 remain, many already stale.

## F491 — A 1.31 gaze on an attack that aborts on zero strength lands nothing

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **faithfulness**. F437: the engine flushes `local_damage` only inside the per-figure loop (0x9A544..0x9A566), so a gaze kill loop's damage on a call that aborts at 0x99ED4 is discarded; the calculator books it (probe: gaze_stoning card, rtb 0, against 2x10 HP, resistance 0 — engine 0, calculator 20). Expectations from the attack instrument.

## F492 — The attack instrument publishes healing, so healing expectations come from the game

Approved 2026-09-29 by the user in conversation, from the overnight and F437 closing blocks. Category: **other**. F437: `wallOfFireLifeStealHealMoM131`'s `healToA` 8.269 was generated from the port because the instrument publishes no healing; re-check it once the instrument does.

## F422 — oracle mapping for Doom and zero-magnitude attacks

Approved 2026-09-26 by the user in conversation, from the sequence 2026-09-26 closing block. Category: **other**. Low priority. `specFor` (`tools/mom131_oracle_compare.js`) puts Doom on the unit-type row, where the engine applies it at full rather than half strength, and drops the Stoning Touch and Life Steal flags when the magnitude is 0.

## F412 — 1.31 Lightning Resist field

Approved 2026-09-26 by the user in conversation. Category: **binary reconstruction** (Method B).
Low priority. Gap G6 of `Reference docs/Engine port design.md` §1: is there a 1.31 engine field for
Lightning Resist? If there is none, the `lightningResist` control is not offered on 1.31, as combatSummoned is not; the version-gating pass clears it from older saved states (user, 2026-09-28).

## F423 — 1.31 first-action routines

Approved 2026-09-26 by the user in conversation, from the sequence 2026-09-26 closing block. Category: **binary reconstruction** (Method B). Low priority. Open question 1 of `F399.combat-start.evidence.md`: reconstruct `0x831CB`, `0x886A0`, `0x89AED` and `0x889E4` (the turn run without player input) and the loop's command handlers, to settle which call is the first action.

## F430 — the two F400 Rulings' engine tests

Added 2026-09-27 by the main agent under the binary-reconstruction exception (CLAUDE.md, *Working on tasks*). Category: **binary reconstruction** (Method B). The F400 Rulings take the MoM 1.31 end-of-combat test's `0x9F7B8` arm as not firing before the click, and the word at far `[0x912C]+0x62C` (compared with each unit's type by the loader, F399 schedule row 2) as selecting no unit. Reconstruct `0x9F7B8` and establish the word's writer and value, so each Ruling is confirmed as a fact on the modelled path or replaced.

## F468 — 1.31 Animate Dead and Raise Dead

Approved 2026-09-28 by the user in conversation. Category: **binary reconstruction** (Method B). Unblocks C05.b.D and C05.d.D. In 1.31, `UE_*` bit `0x10` is Black Channels; `UE_ANIMATED` is only a CoM 1 alias and its block exists only in CoM 1 (`Reference docs/DOS reconstructed/unitcalc.c`:33, :1030). The only Raise Dead routine reconstructed is CoM 1's `CMB_Raise_Dead` (D35, `combat.c`:5766). Locate 1.31's Animate Dead and Raise Dead routines and establish what each writes on the unit it returns, and whether anything the click reads can tell such a unit apart. Where nothing can, C05.b.D and C05.d.D stop offering the control on 1.31. MoM 1.31 only; CP 1.60's counterparts belong to F454.

## F448 — CP 1.60 and CoM 1 records and combat start

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). The 1.31 click-path evidence is 1.31-only: `Reference docs/DOS reconstructed/F399.combat-start.evidence.md` and `F424.combat-entry.evidence.md` annotate no CP 1.60 or CoM 1 address, and `F398.records.evidence.md` settles the 1.31 record layouts. Establish each build's record layouts and combat-start schedule, as the reconstruction's per-build annotations (`160:=`, `com1:=`) or as stated divergences. The binaries and their hashes are in `Reference docs/MoM binary analysis.md`, *The binaries*.

## F449 — CP 1.60 and CoM 1 click path

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). As F448 for the rest of the 1.31 click path: the battlefield builder and walls (`F425`, `F426`), the click handler (`F442`) and the player-zero reads (`F444`), all under `Reference docs/DOS reconstructed/`, extended to CP 1.60 and CoM 1. Where a CLAUDE.md Ruling cites a 1.31 address, name the other builds' counterpart or its absence.

## F450 — CP 1.60 and CoM 1 unit types

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. `tools/generate_mom131_unit_types.py` builds `Calculator/unit_types_mom131.js` from the 1.31 executable. Produce the CP 1.60 and CoM 1 tables the same way. CLAUDE.md names `unit_types_mom131.js` as the one such build product, so propose the wording that covers the new ones. Needs F448.

## F451 — attack instrument for CP 1.60 and CoM 1

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. Run `tools/mom131_attack_oracle.py` and `tools/mom131_attack_compare.js` against the CP 1.60 and CoM 1 executables, so F453 and F456 are checked as the 1.31 readers were. F452 and F455 extend the stat oracle to their builds.

## F452 — CP 1.60 stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. `Reference docs/Engine port design.md` §3. Give the ported routines their `CP160` branches on the modelled path (D3), add the 1.60 constant aliases to `dos_records.js`, and add a `mom_1.60` support table in `dos_translate.js`, which today has one for 1.31 only. Extend the F391 stat oracle to CP 1.60 and check with it. Establish whether 1.60's `Random` has 1.31's residue shape (F419) and weight its dice to match. Needs F448, F449, F450.

## F453 — CP 1.60 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F408 for CP 1.60: the combat readers read the ported attack routines, and 1.60's step-runner readers go. Check with F451's instrument. Needs F452.

## F454 — CP 1.60 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CP 1.60 requests, following the 1.31 request rows (F403-F407). Includes the 1.60 halves of the absorbed DOS rows (C01, C04.c.D, C07, F330, F331, F384) and of C05.b.D, C05.d.D and F379 that remain open, with F468's question answered for CP 1.60. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F453.
Also (user, 2026-09-29, from F440): cite DOS sources for, or narrow, the PROVENANCE entries this version's pre-port readers use without a cited DOS source (`woundedTopFigureHp`, `damageSpellResolution`, `wallOfFireToHit`, `wallOfFireAreaShape`) when this row retires those readers.

## F455 — CoM 1 stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F452 for CoM 1, plus the CoM-only pieces `Reference docs/Engine port design.md` §3 lists (the level and mana tables, `Set_Mana_Max_From_Table`, `Eternal_Night_Penalty_0x90B11`, the all-slot rebuild, the summon conversions in `BU_UnitLoadToBattle`, the relocated Holy Weapon tail). Needs F452.

## F456 — CoM 1 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F453 for CoM 1. Check with F451's instrument. Needs F455.

## F457 — CoM 1 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM 1 requests, including the CoM 1 halves of the absorbed DOS rows, Focus Magic and Spell Lock (`Reference docs/DOS reconstructed/F326.evidence.md`, `F327.evidence.md`), and the absorbed CoM 1 rows F230, F300 and F301. Decision for the user, carried from F414: F429 moved the defending city's controls to the globals frame, and the `heavenlyLight` global states the city enchantment, so decide where Guardian Spirit's node path belongs (a Guardian Spirit melded with a node gives its defenders Heavenly Light's bonus, `Reference docs/CoM helptext.txt`:901). The modern rows apply the same decision. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F456.
Also (user, 2026-09-29, from F440): cite DOS sources for, or narrow, the PROVENANCE entries this version's pre-port readers use without a cited DOS source (`woundedTopFigureHp`, `damageSpellResolution`, `wallOfFireToHit`, `wallOfFireAreaShape`) when this row retires those readers.

## F458 — a `Caster.exe` oracle

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. Spike. F391 and F397 run `WIZARDS.EXE` under CPU emulation as a stat oracle and an attack instrument. Establish whether `Caster.exe` can be run the same way for CoM2 and Warlord, and at what cost, so the modern rows know what checks them. The outcome is a report, with any follow-up rows proposed for approval.

## F459 — modern combat-start schedule

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). As F399 for `Caster.exe`: what runs from the combat loader (`Reference docs/Caster binary/F250.2.loader.reconstruction.md`) to the click, which records it writes and in what order. Where a CLAUDE.md Ruling names a DOS routine, name its modern counterpart or its absence.

## F469 — `Caster.exe` Animate Dead

Approved 2026-09-28 by the user in conversation. Category: **binary reconstruction** (Method B). Unblocks C05.c.M and C05.d.M. The only shipped script that sets `EncAnimated` is `SpellMysticSurge.CAS`:33, a random grant, and `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`. Locate the compiled Animate Dead cast in `Caster.exe` and where it sets `EncAnimated`, starting from `CombatSpellEffect` (`Reference docs/Caster binary/F250.2.combat.reconstruction.md`) and `Spells.CombatSummonUnit.pas`.

## F460 — modern records and translator

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. `Reference docs/Engine port design.md` §3. The modern records (`unitT`, `BaseUnits`/`Units`, `WizardT`, `CombatdataT`; `Reference docs/Script source/CAS reference/Typedec.pas`), the INI constants as data tables, a modern translator and a CoM2 support table admitting a plain-unit click. The rosters stay on `UNITS.INI`. Establish whether `Caster.exe`'s random generator has a bias like 1.31's `Random` (F419) and weight the modern dice to match. Needs F459.

## F415 — modern city-build rule

Approved 2026-09-26 by the user in conversation. Category: **faithfulness**.
`Reference docs/Engine port design.md` §3. Load `races.ini` (`DisallowedBuildingN`),
`buildings.ini` (`Requirement1/2`) and `UNITS.INI` (`Race`, `Building1/2`) for both modern builds,
and enforce CLAUDE.md's city-build ruling in the modern translator. The DOS versions need nothing:
they have no race-specific training grants, and the card states outcomes, not buildings. Needs
F460.

## F461 — CoM2 `RecalculateUnits`

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Port `RecalculateUnits` and its compiled callees (`Reference docs/Caster binary/Units.RecalculateUnits.pas` and its R5.1a-c evidence) for CoM2, widening the support table as each lands. Split further if it does not fit one prompt. Needs F460.

## F462 — CoM2 recalculation scripts

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM2 base `.CAS` labels called at `RecalculateUnits`' `RunScript` sites, ported by hand one function per label (`Reference docs/Script source/CoM2 1.05.11 base/`). The bracket and Mystic Surge rulings apply. Needs F461.

## F463 — CoM2 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F408 for CoM2: the combat readers read the ported `ApplyAttack` and `PerformAttacks` routines and their helpers (`Reference docs/Caster binary/Combat.*.pas`), and CoM2's step-runner readers go. Needs F462.

## F464 — CoM2 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM2 requests through `ValidUnitSpellTarget` (`F264.1.evidence.md`), `CombatSpellEffect` (`F250.2.combat.reconstruction.md`) and the overland store (`F250.2.overland-store.reconstruction.md`), all under `Reference docs/Caster binary/`. Resolves the absorbed modern rows (`Reference docs/Engine port design.md` §6) that concern CoM2, applying F457's Guardian Spirit decision. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F463.

## F465 — Warlord stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Warlord's INI data and its `.CAS` labels on the stat side (`Reference docs/Script source/Warlord 1.5.12.9/`), on the routines F461 ported. Needs F462.

## F466 — Warlord requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The Warlord requests. Resolves the absorbed modern rows that concern Warlord. Removes Warlord's per-unit `wallOfFireBoost` mark, which the Wall of Fire and Strategic defender globals then state, and proposes deleting CLAUDE.md's exception for it (*Input/output contract*). Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F465, F463.

## F467 — Warlord combat readers and the step runner

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F463 for Warlord. The step runner goes with this last reader family: `projectStatTrace` and `appendProjectedTraceEntry` (`Calculator/steps.js`) and whatever of `steps.js` nothing then reads. Needs F466.

## F318 — two UI specs red on clean `main`

Filed out of F308.1 on 2026-09-19, approved by the user in conversation. Category: other.

`tests/layout.spec.js`:154 and `tests/modifier-traces.spec.js`:248 fail on a clean checkout of
`main`, verified by stashing during F308.1's validation. Independent of the F308/F309 block. They
make `npm run test:all` non-green, so every later row's validation has to re-establish that its own
failures are not these.

## F321 — `formatTraceValue` renders an absent value as `None / unaligned`

Filed out of F308.2 on 2026-09-19, approved by the user in conversation. Category: documentation.

`Calculator/ui_card.js`:540 still spells the retired option's label when a trace step has no value,
so the hover chain can show a string the control no longer offers. Re-derive the site and the reach
before changing it.

## F330 — DOS Vertigo admission, resistance and continuation fidelity

Absorbed into the 1.31 port: resolve within or after F407.

Approved 2026-09-21 from F324. Category: **faithfulness**. Make DOS Vertigo's cast handler
distinguish target-screen admission from Magic-Immunity resistance failure and follow the
evidenced version-specific continuation: MoM 1.31 and CP 1.60 run the constructor and battlefield
passes, while CoM 1 has no local rebuild. First determine whether F324's three common opaque calls
affect any calculator-modelled state; preserve only evidenced effects. Use
`Reference docs/DOS reconstructed/F324.evidence.md`.
Re-scoped 2026-09-29 by the user: the MoM 1.31 half is done by the port (F407, F405); what remains is the CP 1.60 and CoM 1 halves.

## F331 — DOS Mind Storm admission-stage and continuation fidelity

Absorbed into the 1.31 port: resolve within or after F407.

Approved 2026-09-21 from F325. Category: **faithfulness**. Preserve Mind Storm's two-stage
admission ledger: target-screen existing-effect/Illusions refusal, followed by resolver-local
Magic/Illusions guards. Retain the evidenced per-version continuation. First determine whether
F325's opaque calls affect any calculator-modelled state; preserve only evidenced effects. Use
`Reference docs/DOS reconstructed/F325.evidence.md`.
Re-scoped 2026-09-29 by the user: the MoM 1.31 half is done by the port (F407, F405); what remains is the CP 1.60 and CoM 1 halves.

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

## F336 — vacuity sweep load failure

Approved 2026-09-22 from T01. Category: other. `tools/preset_vacuity_sweep.js` (an instrument)
fails to load with `MODULE_NOT_FOUND` (reported by the T01 agent); find the moved or deleted module
and repair the import, or report why the instrument should be retired.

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

Approved 2026-09-24 by the user in conversation ("we choose to make it a global in the current modern versions, explaining the bug in the tooltip"), from F338 filing 3 (`Reference docs/Globals-frame control census.md`, BLUR). Category: **other**. On CoM2 and Warlord, `ApplyAttack` reads Blur from the turn-relative `CGADEnemy` side, so only the tactical defender's army Blur is read, in both directions of the exchange, including the counterattack (the H1 bug). Replace the per-card `blur` control on those two versions with one globals-frame control and a matrix global, with a saved-state, share-link and matrix-state migration from the old per-card ticks. The tooltip states the bug. The DOS versions keep the per-card control. Re-derive every claim.

## F379 — MoM light/dark end states

Approved 2026-09-24 by the user in conversation, resolving F338 filing 4. Category: **other**. User ruling, 2026-09-28, replacing the single dropdown of 2026-09-24: on MoM, True Light and Darkness stay two separate globals-frame controls, each stating whether that end state holds in the combat however it was reached, so both may be on. Both on may give the same stats as neither; that is accepted and is not a deviation. Eternal Night is one way of reaching Darkness, so the per-card `eternalNight` control goes on MoM, with a saved-state, share-link and matrix-state migration that maps a marked Eternal Night to Darkness. First establish that 1.31 reads `OE_ETERNAL_NIGHT` only to set the Darkness slots (CB:3692-3712); if anything else reads it, report it before removing the control. It is up to the user to be aware of the Eternal Night / Heavenly Light interaction (user, 2026-09-24). The tooltips name the sources of each end state, including the city sources (Heavenly Light, Cloud of Shadow), and say Heavenly Light suppresses Eternal Night (`combat.c` `Calc_Battlefield_Bonuses`, R6.5d). The globals state the attacker and defender slots (`Reference docs/Engine port design.md` §7), which F403 makes executable. MoM 1.31 here; CP 1.60 in F454. The other versions keep their controls. Re-derive every claim.

## F380 — Moon and Conjunction globals to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 1 (`Reference docs/Globals-frame control census.md`). `badMoon` (CoM 1, CoM2, Warlord), `goodMoon` (CoM2, Warlord) and `natureConjunction` (CoM 1, CoM2, Warlord) apply to every unit of the matching realm with no owner test. Move them off the unit card into the globals frame and the matrix's global inputs, following F339's shape (`c2a4325`) and U02's shared version gate (`7e168ef`), with a saved-state, share-link and matrix-state migration. Re-derive every claim.

## F381 — spell wards to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 2. Spell Ward (CoM2, Warlord) and Realm Ward (CoM 1) apply their penalties to every unit of the warded realm fighting in the city, with no owner test. Replace the per-card controls with one globals-frame combat-city ward select and matrix global, with a saved-state, share-link and matrix-state migration. The ward's counter of combat spells stays unmodelled (CLAUDE.md, Deliberate deviations); the tooltip says so. Re-derive every claim.

## F382 — Pillar of Faith range and floor

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. F338 filing 5. `CreateUnit.CAS`'s Pillar block sums eleven `FAITH=FAITH+1` terms, so the count is 0..11, and a Pillar city holding k of Altar of Storm, Altar of the Sun, Altar of the Moon and Basilica has faith of at least k. Set the control's maximum to 11, correct the tooltip (only the resulting Resistance is uncapped), extend the T02 faith-floor refusal (`Calculator/cast_execution.js`) from Moon and Basilica to all four, and retire or rewrite `pillarOfFaithResistanceUncappedWarlord`. User decision: saved states above 11 halt on restore, with no migration. Re-derive every claim.

## F383 — matrix restore checks saved values

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. From U02. The matrix restore does not check saved values, e.g. a Node aura value outside its options or a number outside its min/max, and the number field's commit path accepts out-of-range integers. Make the restore halt on a value outside its control's set, per the Input/output contract, and fix the entry path first.

## F384 — DOS Haste admission

Absorbed into the 1.31 port: resolve within or after F407.

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. Low priority. F313 filing 1 (`Reference docs/DOS reconstructed/F313.D.evidence.md`). The player's Haste target check tests only `Combat_Effects & 0x0800` (`0x86403`); the calculator's C10.a.D admission uses an inherited convention. Align it and refresh the stale "store unlocated" comments in `Calculator/cast_execution.js` (C10.a.D, C10.a.M) and `PROVENANCE[haste:cast]` in `Calculator/stats_identity.js`. Confirm that CP 1.60's `+0x07` doubling moves no number. Re-derive every claim.
Re-scoped 2026-09-29 by the user: the MoM 1.31 half is done by the port (F407, F405); what remains is the CP 1.60 and CoM 1 halves.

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

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-23b closing block. Category: **faithfulness**. Takes over the remainder of C04.M and F371. Model the `OLSpell.CAS`:800-813 arm (condition line `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, Doom Mastery absent) on the branch the CLAUDE.md bracket ruling selects (per F374's readings, accepted by the user on 2026-09-24: the ELSE copy at :808-811; re-derive), then remove the Warlord branch of `modernC04Refusals` (`Calculator/cast_execution.js`) so Warlord Apotheosis beside a Chaos Channels mark runs native, and confirm or correct the Warlord Chaos Channels single-outcome qualification (F371 claim 5).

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

**F226.2 — route the damage.** Uses completed F226.1. Send the damage Create Undead colours into the undead
bucket in both families, to the extent each engine does it: the whole conventional roll on Caster,
and each DOS site that tests the flag. Add the `createUndead` row to `nonNormalRiders` in
`runRiderHistogramChecks`. Expect preset movement wherever an affected unit already appears, and
expect DOS combat healing to move with it, since undead damage is healed after regular damage
rather than alongside it.

### F233 — The post-combat composition has no rule for overkill cells

Category: **decision**. Filed 2026-09-01 on the user's approval, out of the F225.1 adjudication.

The project CLAUDE.md's damage-phase rule says what a phase publishes is capped at the HP its target
had entering it, while "a rider histogram is not capped, so in an overkill cell the riders bound
their phase total rather than summing to it". The post-combat block displays a damage-type
composition built from those uncapped riders against that capped total, and nothing states how the
two are reconciled: in an overkill cell the buckets sum past 100% of the published figure.

This is a display and normalisation decision, not a faithfulness one — the engine's own buckets are
uncapped and the calculator is right to carry them that way. What is missing is a stated rule for
what the composition shows when they exceed the published total: normalise to the buckets' own sum,
clip proportionally to the published total, or show the overflow.

It affects every non-normal rider, not only the gaze, which is why it is not folded into F225.2.
F225.2 and F226.2 both push more cells into the regime by routing damage into the irreversible and
undead buckets, so settling it before those land avoids re-reading the display twice.

### F229 — Exorcise's created-undead penalty carries a realm term no version tests

Category: **faithfulness**. Filed 2026-09-01 on the user's approval, out of the F224.1 sweep.

`isCreatedUndeadTarget` ([combat_special_attacks.js:110](Calculator/combat_special_attacks.js:110),
used at `:120` and `:174`) requires `defUnitType === 'fantastic_death'` before the extra
Exorcise / Dispel Evil penalty applies. No block in any version puts a realm term on that clause:
the modern gate is `EncUndead` alone (`Combat.ApplyAttack.pas:482-484`, `$005B2A85`), and all three
DOS builds test `mutations & 0x20` alone (`com1:0x99FB7`, `131:0x99FA9`). So a created-undead unit
whose realm is not Death loses a penalty every engine applies.

Unsupported in all five versions, so this is not a modern-only correction and F224.2 does not touch
it — it is a realm term to delete, not a predicate to collapse.

### F230 — Supreme Light tests the compact type token, so Life-race heroes fail its gate

Absorbed into the CoM 1 port: resolve within or after F457.

Category: **faithfulness**. Filed 2026-09-01 on the user's approval, out of the F224.1 sweep.

`supremeLightActiveForUnit` ([combat_abilities.js:301](Calculator/combat_abilities.js:301), called
at [stats.js:1788](Calculator/stats.js:1788)) reads the compact type token, but the block at
`$005A6FDF..$005A744B` compares `U.race = RCLife`. A hero whose race is Life — Torin, any Sanctified
hero — passes the binary's test and fails the calculator's.

The same F195 shape as F224, but in a **scalar-form** consumer: the block compares `U.race`, so it
must not gain the recovery clause and no F224.2 subtask picks it up. The fix is the Fantastic term
alone.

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

### F290 — `City_Best_Weapon`'s bound contradicts a branch that tests above it

Category: **documentation**.

`City_Best_Weapon` is bounded to `{0,1,2,3}` (`B9.evidence.md:41`, `unitcalc.c:644`), yet
`com1:0x97DF2` tests `best_weapon >> 8`, which is dead under that bound. T07.D's provenance cites
that site. Resolve which reading is right and correct the losing one.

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
`DOS_SPECIALS_FLAGS` entry, no `steps.js` scope row, no manifest position and no PROVENANCE anchor.
Its effects are read straight off the finished ability map by two combat helpers —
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

### F300 — CoM 1's Land Link ranged arm admits gaze, the calculator tests breath only

Absorbed into the CoM 1 port: resolve within or after F457.

Category: **faithfulness**. Filed 2026-09-16 on the user's approval, out of C09.c's review.

`unitcalc.c:1109` gates the CoM 1 Land Link ranged write on `if (bu->ranged_type > RAT_THROWN)`,
annotated *"breath/gaze only"* — every ranged type above Thrown, which includes gaze. The calculator
models it as `slotHasBreath` (`combat_abilities.js:265-267`), which is
`isBreathThrownType(u[channel.thrownTypeField])` — breath alone. A CoM 1 gaze unit therefore loses a
`+2` the binary grants.

Modern is a different shape and is not in scope: `Units.RecalculateUnits.pas` `$005A09FB..$005A0D03`
tests `U.firebreath > 0` and `U.lightningbreath > 0` as two independent positive fields and has no
gaze arm at all. F153 is the modern gaze *rider* exclusion, a different subject.

### F301 — CoM 1's Land Link melee write is ungated where the calculator gates it

Absorbed into the CoM 1 port: resolve within or after F457.

Category: **faithfulness**. Filed 2026-09-16 on the user's approval, out of C09.c's review.

`com1:0x8F76C` does `bu->melee += 2` inside only `if (bu->race >= RACE_FIRST_FANTASTIC)`
(`unitcalc.c:1106-1108`), with no attack-positivity test. All three sibling melee writers in the same
preprocessor branch carry one — `com1:0x8F4DE`, `com1:0x8F56F`, and Lionheart at `com1:0x8F676` — so
the absence is evidence rather than a transcription omission, and
that branch's own tests are the Land Link bit at `com1:0x8F75C` plus the race test at `0x8F765`
(`unitcalc.c:1104-1106`), with no melee test.

The calculator applies `hasMeleeAttackAt` (`stats.js:1374`, `runCtx.base.atk > 0`) on every version,
so a Fantastic CoM 1 unit at attack 0 is denied the `+2`. Reachable from the UI with a custom unit:
`landLinkingRangedCoM` is exactly that card, and its rationale states the calculator's gate as though
it were the binary's.

Modern genuinely does gate — `Units.RecalculateUnits.pas` `$005A09FB..$005A0D03` has `if B.attack > 0`
and its header says so — so the fix is a version split, not a change to the shared helper, which 19
sites across four files depend on and which four preset `vacuity` texts quote.

Confirm against the binary before moving a number: reconstructions are reference tier, and the run
`com1:0x8F765` → `0x8F76C` is wide enough to have held a compare-and-branch.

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

### F153 — Give the modern gaze rider exclusion one home

`gazeTouchParams` (`combat_phases.js`) zeroes the six rider probabilities under
`modernGazeSkipsRiders`, and `buildAttackerGazePhase` / `buildDefenderGazePhase` separately hardcode
`poisonStr`, `poisonFail`, `stoningFail`, `deathTouchFail`, `exorciseFail` and `destructionFail` to
0 and `lifeStealMod` to null in their `isCoM2` `commonSpec`. Ablating either copy alone moves
nothing; only both together do. The phase builder is the site that binds. CoM2 and Warlord, no
number moves.

### F146 — Give the seven roster facts the card and matrix decode separately one reader each

`hp`, `melee`, `defense`, `resist`, `to_hit`, `category` and `name` are each read by both
`setRosterUnitRecords` (`ui_units.js`) and `buildMatrixUnitStats` (`ui_matrix.js`). 14 of the 23
roster fields the sources read have more than one reader, from a 29-field record; that count is a
floor, since a decode through a local is invisible to the sweep. The argument-record axis is clean
and needs no work. Reproduce with `node tools/drift_class_sweep.js readers`.

### F147 — Five derivation values are read by nothing

> **PAUSED 2026-09-20, by the user.** Re-measured on that date and the item's own evidence no
> longer reproduces: `node tools/drift_class_sweep.js writeonly`, the command below that produced
> these findings, now reports **0** write-only names out of 99. **An agent does not pick this row
> up, and does not treat that 0 as the item being done.** What the re-measurement found:
>
> - **`liveRace` is genuinely closed.** It has a real reader now: `combat_effects.js:344` reads
>   `(unit.abilities || {}).liveRace` and passes it to `realmOfUnitType`.
> - **The four Marionette grants went invisible, not away.** `sage`, `mechanicalMaster`,
>   `ritualMaster` and `arcaneWard` are now named in `stats_sequence.js`'s `writes: [...]` metadata
>   array (:978) and in `stats_origins.js`'s origin table (:1200), and the sweep is lexical, so it
>   counts those as "named elsewhere" and stops flagging them. The code itself is unchanged:
>   `stats_sequence.js`:983 is still `if (!u.sage) u.sage = 2`, a write guarded by a read of
>   itself, which is what write-only looks like. The sweep's own header states this limit — "a
>   count of 0 means '0 on this axis', never 'none exist'" — so the zero is blindness, not absence.
> - **`REALM_PANEL_CLASSES` still holds**: `panel-realm-normal` has no rule in `style.css`.
> - **`package.grantedAbilities` was not re-checked.** The claim is about the *published* copy on
>   the package, and separating that from `stats.js`'s heavily-used local of the same name needs
>   reading rather than grepping.
>
> Resuming this row means confirming the four grants by reading the code, not by re-running the
> sweep, and re-scoping the item to what survives.

`liveRace` (`stats.js:1134`), written beside `liveFantastic` which 13 sites read; and four of the
five Marionette strayed-branch grants (`stats_identity.js:495-501`) — `sage`, `mechanicalMaster`,
`ritualMaster`, `arcaneWard` — written in the same object literal as `rebuild` (36 reads),
`charmed` (24) and `spellLock` (17).

**`transmuteEquipment` is excluded and must not be deleted (F256.1, 2026-09-08).** The premise this
item used to carry — that the flag "is implemented as `b:transmuteEquipment:heroAugment`, so the flag
is a redundant second home" — is wrong twice over. Since F244.3f that step's gate is
`u.transmuteEquipment` rather than the branch constant, so the flag is the step's **only** input,
not a second home for it; and the engine grants the same permanent flag from seven further paths
outside the Marionette package, one of them a live cast, while Rust's cast clears it from an
eighth. Those sites are recorded with citations on the `transmuteEquipment` entry in
`Calculator/stats_origins.js`. F256 closed over them — the cast is a control (F256.2) and the six
equip-rule sites are out of scope (F256.3) — and `rustPermanentClearSteps` implements the clear
(F242, complete); the key is not write-only,
and this item leaves it alone.

`package.grantedAbilities` publishes the same eight grants as display labels and nothing reads that
either. Also `REALM_PANEL_CLASSES` (`ui.js:206`) names `panel-realm-normal`, the one of its seven
with no rule in `style.css`.

Reproduce with
`node tools/drift_class_sweep.js writeonly`.

### F140 — The matrix computes a row and column for the card that nothing renders

`buildMatrixCache` (`ui_matrix.js`) appends `selectedMatrixUnitRow('a')` and `('b')` to `attackers`
and `defenders`, then publishes `allAttackerIndexes`/`allDefenderIndexes` from the lists *before* the
append, so the appended row and column reach no cell. Two consequences: the extra combat resolution
is discarded, and the `info.unitId != null` guard in `applyMatrixCellToMain` has an unreachable false
branch. Settle which was intended — render the selected unit as its own row and column (the append
already builds the labels), or drop the append and the guard branch with it.

### F151 — Build a version's default-state map without resetting the live page

`getDefaultIds` (`ui_state.js`) sets `_restoring`, calls `resetCalculatorState(version)` — which ends
in `recalculate()` against foreign state — snapshots the result, then `applyFullState(saved)`. Its
comment claims the dance never disturbs what the user sees; it does disturb it transiently, and an
observer that latches the transient keeps the wrong state after the restore. F134 fixed the one latch
found, at the observer. Derive the defaults from the same definitions `resetCalculatorState` reads, or
in a detached document. The cost is that path's breadth: unit-dropdown population, per-version control
visibility and default-unit selection exist only as live-DOM mutations today.

### F128 — Delete the `Other` unit category no roster can fill

`populateUnitDropdown`'s `categoryOrder` (`ui_units.js`) names it. Across all four rosters the
categories emitted are the 18 race names, `Generic`, `Special` and the six realms, and neither
generator family can produce `Other`. Since F116 the loop throws on an unnamed bucket, so the list is
an enumeration and a member nothing can satisfy is a claim without a referent. Either delete the
entry or record what would produce it.

### F278 — Measure what the matrix worker's nine-source subset buys

*Category: other.* Approved 2026-09-09 as low priority, out of the F269.1 removal.

`matrixWorkerSource()` (`Calculator/ui_matrix.js`) builds the worker blob from `index.html`'s
`data-worker` script tags — **nine of the 24 `data-scope="core"` sources**. Nothing in a core source
says whether the worker loads it, so moving a function between two core files leaves `npm test`
green and the page working while the worker throws `ReferenceError` and the matrix renders nothing.
F268.6 demonstrated it with `convolveDists`.

F269.1 guarded that with a Node check; the check was **removed 2026-09-09 on the user's ruling** that
`tests/matrix.spec.js` already fails the class and discovery at the next `test:all` is acceptable.
Do not reintroduce it. The subset itself is untouched, and importing all 24 core sources would
delete the failure class rather than detect it.

What is unknown is the price. Measure, with numbers rather than estimates:

- blob size and per-worker parse/startup time, nine sources against all 24;
- how many workers a matrix run spawns, and whether the sources are parsed once per worker;
- the wall-clock change for a representative matrix, against the ~7.6 ms/cell realm figure F260.9
  measured.

Then either widen the worker to all core sources and delete the `data-worker` attribute along with
the distinction it encodes, or keep the subset and record the measured cost as the reason. One
subtask; the close block puts the choice to the user with the numbers attached. Moves no number
either way — the worker runs the same sources the page does, and F269.2 already gave the matrix the
card's own input path.

### F269 — The post-combat panel shows Bonus HP / figure, which is out of scope

*Category: decision.* Approved 2026-09-06.

`renderCombatStateSummary` (`Calculator/ui.js:513-544`) closes the *Post-combat damage by type*
panel with a `Bonus HP / figure` row, labelled `Extra Hits / figure` on the DOS versions
(`ui.js:521`). The user has ruled the quantity out of the calculator's output: it is battle-scratch
state in the DOS engines (`Extra_Hits` is a battle-unit field, zeroed by the battle-unit
constructor at `unitcalc.c:2026` and again for survivors at `combat.c:1443`), and on the modern
side `Combatheal` writes `BaseUnits[u].bonushp` (`Combat.DamageHandling.pas:103-106`) with no
reconstructed clear path, so what the number means past the click is unsettled.

Remove the display only. The quantity stays in the model: it raises HP per figure inside the
attack (`HpPerFigure = hp + bonushp`, `Units.RecalculateUnits.pas:2924`;
`combatHealTransition` and `combatHealLivingFigures` in `Calculator/engine.js`), so deleting it
from the engine would move damage numbers. Nothing binding mandates the row — `CLAUDE.md`'s
*Input/output contract* does not name the panel, and its *Deliberate deviations* entry covers
Bonus HP as an **input**, which this does not touch.

Touches: the `bonusLabel` line and the final `<div>` of the panel's `innerHTML`; the
`extraHits` entry in `COMBAT_CATEGORY_PANEL_ATTRIBUTES` (`ui.js:498`) and its `data-bonus` /
`data-sdBonus` writes; the `['bonusHpTo', 'sdBonusHpTo', 'extraHits']` column in
`tools/preset_checks.js:433` with its per-preset expectations; and the `bonusHp` row in
`tools/generate_preset_stdev.js:79`. `tests/life-steal-healing.spec.js` asserts the engine-level
`state.extraHits` and is unaffected.

One subtask, last in the queue on the user's 2026-09-06 ruling. F268.7 lands the
`bonusHpTo` corpus column before this pulls it; that is the order, not a blocker.

To decide in the subtask: whether the `data-bonus` / `data-sdBonus` attributes and the preset
corpus column go with the visible row, or stay as a headless regression channel on a quantity that
still moves numbers. Recommend they go — the panel is the display, and a data attribute nothing
renders is a second home for a number the engine already publishes to the Node checks.

### F265 — `SPEC.md` does not exist

*Category: documentation.* Approved 2026-09-05 out of the F244.3h close. Low priority.

Roughly 60 comments across `Calculator/*.js` cite `SPEC.md` as the home of the fail-loud rule, the
out-of-range rule and the UI contract. There is no such file; the content is in `CLAUDE.md`.
Mechanical rename, no behaviour. Each agent that meets one currently rediscovers this.

### T8 — Give the code's unsourced engine claims a citation or an evidence home

163 unsourced multi-line blocks remain, concentrated in `steps.js`, `combat_special_attacks.js` and
`combat_effects.js`. `tools/comment_citation_census.js` is the measurement; re-run it first.
`tools/comment_quotation_check.js` is the companion check on quotations — run it on each source
triaged and read every `MISSING` it reports, since it cannot tell an attributed quotation from the
author's own scare-quote.

Two things a round must know. The count is an upper bound and the margin is per-file: reading is the
only thing that separates a block documenting the code from an unsupported engine claim, and the
ratio has measured 77% code-doc in `steps.js` and 25% in `stats.js`. And a pointer closes the
evidence-home half but not the audit half — `npm run provenance` still cannot see a claim without an
anchor beside it.

SPEC requires citations for stat-derivation steps; the `combat_*.js` blocks are not steps, so that
half is quality work rather than a SPEC requirement.

Subtasks: **T8.1** `combat.js`; **T8.2** `combat_special_attacks.js`; **T8.3** `combat_effects.js`;
**T8.4** `combat_abilities.js` and `combat_phases.js`; **T8.5** the rest.

### F270 — The tooltip system is overhauled

*Category: other.* Approved 2026-09-07 on the user's ruling, filed **low priority and deliberately
late**: nothing depends on it, and it is a rewrite rather than a repair.

Every ability and enchantment control carries a tooltip describing its modelled effect
(`CLAUDE.md`, *Input/output contract*), and the hover chain on a calculated value is a separate
mechanism again (R7.3/R7.4). The two have grown independently and the wording is authored
per-control with no shared shape.

**What the F268 pass changed for this item.** F268.4 and F268.5 deleted the tooltip *content*
assertions for eight controls — `mechanicalExpert` (its eight named roster units, its Mechanical
Master disjunct and its "not modeled" disclosure), `exorcise` (literal-modifier and blocker lines),
`supernatural` (two lines, the only place a user learns CoM 1's trait is inert), the six touch
riders' "never on Gaze" line, the three gaze abilities' level line, and `#rangedDistLabel`'s hero
note. **Nothing now fails if one of those tooltips is deleted or reworded.** Tooltip content is
still asserted for Cause Fear, Cloak of Fear and Death Immunity in
`tools/unit_checks/backlog_checks.js`, and by the two modifier-trace tooltip suites.

Both disposition passes recommended the same interim measure, which this item should either absorb
or supersede: **one shared presence-and-type check over every ability and enchantment tooltip**,
which serves the contract's requirement better than per-control wording snapshots and costs one
assertion per def. If the overhaul is far enough away, that check is worth doing on its own first.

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

### F41 — Engine-specific hero progression

*Categories: faithfulness (F41.1–F41.3), decision (F41.4).* Start from existing source and
implement its supported behavior using Method A. A new binary reconstruction is required only
for a specific necessary fact absent from the existing coverage, using Method B for that extent.

The DOS eight-threshold ladders and template-ability formulas (including CoM's Blademaster divisors,
mana table and Lucky rewrite), plus the modern nine-step hero table. Decide how the current
six-entry level control exposes them. Evidence: R6.1f hero ladders and abilities; CoM2 level-bonus
tables; `combat_abilities.js:43-78`.

Hero *equipment* is deferred by SPEC until everything else works; this is progression, not equipment.

Subtasks: **F41.1** apply the DOS ladders from the existing `BU_Apply_Level_Bonus` reconstruction;
**F41.2** apply DOS template-ability formulas from `BU_Apply_Hero_Abilities`. Both bodies and
their three-build coverage are in `unitcalc.c` and
[R6.1f](Reference%20docs/DOS%20reconstructed/R6.1f.evidence.md); do not rederive them wholesale.
**F41.3** reconcile the modern nine-step table with existing level-bonus evidence before
implementation, identifying any actual missing extent rather than assuming DOS coverage applies.
**F41.4** decide how the level control exposes the evidenced progression.

### M3 — The older-engine Destruction path

Present in all three DOS builds but hero-only, so unreachable until F41 lands. 1.31 adds the
defender's per-figure hits where CoM 1 adds a flat 100. Include elemental protection. **Blocked by
F41**, and it is what makes F180's `destruction` control correct-but-inert in the DOS versions today.

## Open evidence questions

Each is one prompt: read the named sources, answer, record the answer where the subject lives.

| id | Question |
|---|---|
| Q1 | Troll Shaman/Magician roster values versus the manual, including the possible Troll +1 melee rule. |
| Q2 | The apparent Draconian common-unit +1 Resistance racial modifier. |
| Q6 | CoM High Prayer's +3-attack text versus the +2 used elsewhere. |
| Q8 | Whether Wraiths use Life Steal −4 or −3. |
| Q12 | When "ranged" includes missile, boulder, magical, Thrown, breath or gaze, across versions and effects. |
| Q19 | CoM 1 Realm Ward helptext's −2 To Hit / −4 Defense / −4 Resistance against the executed `0x90A87..0x90A9B` writes of −2/−3/−3. |
| Q21 | CoM 1 helptext's retained Endurance/Giant Strength powers against the manual's Teleportation/Inner Fire/Divine Protection replacements. The executed binary matches the manual's package. |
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
