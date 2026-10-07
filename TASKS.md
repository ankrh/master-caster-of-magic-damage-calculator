<!-- Tier: TASKS. Deferred work. Write authority is defined by the shared contracts and current conversation. -->

# Tasks

## Priority

Execution order, one row per subtask. Dependencies precede the work they unblock.

MoM 1.31 and shared work needed by it come first: correctness and missing click coverage,
then roster/effect questions, cleanup and optional evidence. Other-version work starts only
when the user instructs development on that version, unless it blocks or makes awkward
1.31 calculator code; name such a row to the user before starting it (user, 2026-09-30).
For a row spanning versions, only its 1.31 scope is active here; remaining builds wait for
their own ports. Completing optional evidence and cleanup is not a prerequisite for a
functioning 1.31 calculator.

| # | Subtask | Next outcome |
|---|---|---|
| 11.12 | **F669** | Run the matrix digest's full control sweep once and confirm the 16-bit pending-damage check never fires. Category: other. |
| 11.13 | **F670** | The base race select offers the selected version's own races. Category: other. |
| 11.14 | **F671** | The healing exchange keeps Life Steal drain groups per cached heal path and checks once per row. Category: other. |
| 11.15 | **F672** | The card run uses the strike cache, each entry carrying its rider captures. Category: other. |
| 11.16 | **F673** | Preparation keeps and freezes only what is read after it. Category: other. |
| 11.17 | **F674** | Delete the dead `g.unitPreparation` branches and the unread cost-grid writes. Category: other. |
| 11.18 | **F675** | Cheaper record writes in the port's recorder. Category: other. |
| 11.19 | **F676** | One fingerprint over every generated native declaration; the cell result, admission and routine area are generated too. Category: other. |
| 11.20 | **F677** | Named record words in the native module, and the sampler on the same record layout. Category: other. |
| 11.21 | **F678** | One attack description: the sampler reads the plan's phases directly. Needs F677. Category: other. |
| 11.22 | **F679** | One native routine books pending damage and tests the division by zero. Needs F669, F677. Category: other. |
| 11.23 | **F680** | The native module tags each resistance query with its rider; JavaScript attributes chains from the tags. Category: other. |
| 11.24 | **F681** | Card phase titles name every roll that is made, from the native rider presence; one rider vocabulary. Category: other. |
| 11.25 | **F682** | Delete the dead output and state the reviews found, `post_elimination` included. Category: other. |
| 11.26 | **F683** | Delete paused-version code the ports will not use. Category: other. |
| 11.27 | **F684** | MoM 1.31 roster cards are built from the binary `unit_types` rows. Category: other. |
| 11.28 | **F685** | One control table per version. Category: other. |
| 11.29 | **F686** | Saved state and share links carry card states, not DOM ids. Category: other. |
| 11.30 | **F687** | The final exchange runs as frontier steps, with sinks that only choose what a row keeps and what they record. Category: other. |
| 11.31 | **F647** | Measure what probability pruning would gain in matrix time and lose in accuracy. Category: other. |
| 11.32 | **F630** | Validate correctness and repeated full-matrix latency against the under-2.5-second MoM 1.31 target. Category: other. |
| 11.33 | **F688** | All of unit preparation in the native module. Deferred until the user starts it. Category: other. |
| 12 | **F448** | CP 1.60 and CoM 1 record layouts and combat-start schedule: F398, F399 and F424 extended to both builds. Method B. Category: binary reconstruction. |
| 13 | **F449** | CP 1.60 and CoM 1 battlefield builder, walls, click handler and player-zero reads: F425, F426, F442 and F444 extended to both builds. Method B. Category: binary reconstruction. |
| 14 | **F450** | `unit_types` build products for CP 1.60 and CoM 1 from their own `WIZARDS.EXE`. Needs F448. Category: other. |
| 15 | **F451** | Extend the 1.31 attack instrument to the CP 1.60 and CoM 1 executables. Category: other. |
| 16 | **F41.1** | CP 1.60 and CoM 1 hero records and ladders. Deferred until the user starts those versions. |
| 17 | **F41.2** | CP 1.60 and CoM 1 template-ability formulas through BU_Apply_Hero_Abilities. Deferred until the user starts those versions. |
| 18 | **F452** | CP 1.60 stat side: `CP160` branches on the modelled path, per-build constants and a 1.60 support table. Needs F448, F449, F450. Category: faithfulness. |
| 19 | **F453** | CP 1.60 click, attack calls and resolution as `BUILD` branches of the native port. Needs F452 and F451. Category: faithfulness. |
| 20 | **F454** | CP 1.60 requests, including the 1.60 halves of the absorbed DOS rows. Needs F453. Category: faithfulness. |
| 21 | **F455** | CoM 1 stat side, including the CoM-only routines. Needs F452. Category: faithfulness. |
| 22 | **F456** | CoM 1 click, attack calls and resolution as `BUILD` branches of the native port. Needs F455 and F451. Category: faithfulness. |
| 23 | **F457** | CoM 1 requests, including the CoM 1 halves of the absorbed DOS rows; decide where Guardian Spirit's node path belongs. Needs F456. Category: faithfulness. |
| 24 | **C07.d.D** | CP 1.60 and CoM 1 Immolation casts, native carriers and damage consumers, within F454 and F457. The 1.31 half is complete; the old cast/chain migration machinery is retired. Category: faithfulness. |
| 25 | **F330** | CP 1.60 and CoM 1 Vertigo admission, resistance and continuation, within F454 and F457. The 1.31 half is complete. Category: faithfulness. |
| 26 | **F331** | CP 1.60 and CoM 1 Mind Storm admission stages and continuation, within F454 and F457. The 1.31 half is complete. Category: faithfulness. |
| 27 | **F384** | CP 1.60 and CoM 1 Haste admission and continuation, within F454 and F457. The 1.31 half is complete. Category: faithfulness. |
| 28 | **C05.b.D** | CP 1.60 `enchantment:animated`, resolved within F454. The MoM 1.31 half is done (F468, `79679fb`). Category: faithfulness. |
| 29 | **C05.d.D** | CP 1.60 `enchantment:raiseDead`, resolved within F454. The MoM 1.31 half is done (F468, `6e622a6`). Category: faithfulness. |
| 30 | **C01.a.D** | DOS `enchantment:resistMagic` (160,C1). C01.M established that all five engines allocate `0x00040000` (`unitcalc.c`:47, written for all three DOS builds at `:1417`, read at `combat.c`:2100) and none reuses it. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast through the ported target screen and writer. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 31 | **C01.b.D** | DOS `enchantment:invisibility` (160,C1). Dual-source: the innate half is positioned by N02/F252.3. Carrier scoping must be derived, not inherited from either sibling - `UE_INVISIBILITY 0x00008000` needs its own write/read survey per build; `unitcalc.c`:2461-2463 is `#if BUILD == CP160`. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast onto the permanent record, which the 1.31 attack routines read. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 32 | **C01.c.D** | DOS `enchantment:magicImmunity` (160,C1). Dual-source, and the record field is read as an admission gate by the curses, so the carrier has to carry that gate with it. `UE_MAGIC_IMMUNITY 0x00080000` needs its own slot survey per build. Category: faithfulness. Split out of C01.D. The 1.31 half is ported: an overland cast, which `BU_Apply_Specials` turns into the battle record's Magic Immunity. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 33 | **F521** | Method B on the CoM2/Warlord routine that chooses ranged or melee for an adjacent click. Category: binary reconstruction. |
| 34 | **F270** | Finish source verification of control descriptions for the deferred versions, including modern Wall of Darkness's missing targeting evidence. Low priority, deliberately late. |
| 35 | **C04.c.D** | DOS `enchantment:ccDefense`, `ccFlight` and `ccFireBreath` (160,C1) as one row: they share one writer (`Apply_Chaos_Channels`, overlay 129 entry 7, `0xA4DEF..0xA4EEE`, `unitcalc.c`:404-480, reconstructed on all three builds), and one carrier, the `_UNITS[].mutations` byte. Each key states its drawn outcome under the CLAUDE.md random-outcome Ruling; the reroll's rejection tests refuse an outcome the draw cannot produce, and a second key is admitted or refused by the target screen. Category: faithfulness. Split out of C04.D. The 1.31 half is ported. Absorbed into the DOS ports: resolve within F454 (CP 1.60) and F457 (CoM 1). |
| 36 | **C07.c.D** | Eldritch Weapon (160) as a request. Its effect is ported for 1.31: `BU_Apply_Specials`, called from `BU_Construct`, sets the attack-attribute flag from `UE_ELDRITCH_WEAPON` (`unitcalc.c`:838-843, 131:0x8F675). The 1.31 cast is ported: an overland cast, SPELLDAT eligibility 0. Category: faithfulness. Split out of C07.D. Absorbed into the DOS ports: resolve within F454. |
| 37 | **F300** | CoM 1's Land Link ranged arm admits gaze; the calculator tests breath only. |
| 38 | **F301** | CoM 1's Land Link melee write is ungated where the calculator gates it. |
| 39 | **F458** | Spike: can `Caster.exe` run as a stat and attack oracle, as F391 and F397 ran `WIZARDS.EXE`? Category: other. |
| 40 | **F459** | The modern combat-start schedule from the loader to the click. Method B. Category: binary reconstruction. |
| 41 | **F469** | `Caster.exe` Animate Dead (`spells.ini` [195]): the compiled cast and where it sets `EncAnimated`. Method B. Category: binary reconstruction. |
| 42 | **F460** | Modern records, INI tables, translator and a CoM2 support table for a plain-unit click. Needs F459. Category: faithfulness. |
| 43 | **F415** | Modern city-build rule from `races.ini`, `buildings.ini` and `UNITS.INI` in the modern translator. Needs F460. Category: faithfulness. |
| 44 | **F461** | `RecalculateUnits` and its compiled callees on CoM2. Needs F460. Category: faithfulness. |
| 45 | **F462** | CoM2 base `.CAS` labels at `RecalculateUnits`' `RunScript` sites. Needs F461. Category: faithfulness. |
| 46 | **F463** | CoM2 click, attack calls and resolution (`ApplyAttack`, `PerformAttacks` and their helpers) in native code. Needs F462. Category: faithfulness. |
| 47 | **F464** | CoM2 requests through `ValidUnitSpellTarget`, `CombatSpellEffect` and the overland store, with the absorbed CoM2 rows. Needs F463. Category: faithfulness. |
| 48 | **F465** | Warlord INI data and script labels on the stat side. Needs F462. Category: faithfulness. |
| 49 | **F466** | Warlord requests with the absorbed Warlord rows; `wallOfFireBoost` goes. Needs F465, F463. Category: faithfulness. |
| 50 | **F467** | Warlord click, attack calls and resolution in native code. Needs F466. Category: faithfulness. |
| 51 | **C13.a** | Base CoM2 Discipline group-15 cast, native carrier and continuation. Category: faithfulness. Split out of C13. |
| 52 | **C13.b** | Warlord Tactical Drill / Discipline input semantics and native flag-layer mapping. Category: faithfulness. Split out of C13. |
| 53 | **C13.c** | Warlord Conjuring Pact admission, combat source, Creature Binding branch and continuation. Category: faithfulness. Split out of C13. |
| 54 | **C05.c.M** | Modern Animate Dead **cast admission**. **Blocked, source gap**: the only `SETCOMBATENCHANTMENTFLAG …EncAnimated` in any shipped script is `SpellMysticSurge.CAS:33`, a random grant. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 55 | **C05.d.M** | Modern `enchantment:animated` remaining migration parts. **Blocked, source gap**: `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`, so the cast admission has no located record and three of the five parts stay unwritten until it resolves. Category: faithfulness. Split out of C05.M. Absorbed into the modern port: resolve within or after F464 (CoM2) or F466 (Warlord). |
| 56 | **F372** | `applyUndeadImmunities` re-adds Death, Cold and Illusion Immunity, and Animated's grant Weapon Immunity, after the Warlord Hierophany strip. Low priority. Category: faithfulness. |
| 57 | **F375** | Warlord `OLSpell.CAS` `SChaosChannels` under the CLAUDE.md bracket ruling: Apotheosis beside a Chaos Channels mark goes native. Category: faithfulness. |
| 58 | **F376** | Re-check the calculator-modelled unbalanced `IF` lines against the CLAUDE.md bracket ruling. Category: faithfulness. |
| 59 | **F352** | The racial-building, generic-unit, type-id and Fantastic rulings are applied to Altar of the Sun and Alumni of Academy. Category: faithfulness. |
| 60 | **F353** | T03's "Wild game on a generic card" refusal narrows to type 37. Category: faithfulness. |
| 61 | **F354** | Pillar of Faith on a generic card runs native under the generic-unit ruling. Category: faithfulness. |
| 62 | **F355** | Great Unbinding's own-side exemption: `greatUnbindingActive` also skips when the enemy card marks Great Unbinding. Category: faithfulness. |
| 63 | **F357** | One named city-built predicate replaces the three spellings of the permanent Fantastic read in the creation-grant gates. Category: other. |
| 64 | **F358** | A Goblin Poxbearers card on either side implies Goblin Pox; the G07.c type-358 refusal goes. Low priority. Category: faithfulness. |
| 65 | **F359** | The Warlord heavy-unit block: types 189/260/261/331 with Flying lose it and gain Thrown +1. Low priority. Category: faithfulness. |
| 66 | **F360** | Establish what Explosive's +2 ranged does on a unit with no ranged attack. Low priority. Category: faithfulness. |
| 67 | **F361** | The Sapiens-label overwrite in T02's unique-building blocks. Low priority. Category: faithfulness. |
| 68 | **F362** | One helper for the engine-level conversion `levelRankOf + 1` (Soul Flay, Psycho Force). Low priority. Category: other. |
| 69 | **F364** | The Air Support Doctrine drone summon, so a drone reads non-Fantastic for the Pillar and Lava grants. Low priority. Category: faithfulness. |
| 70 | **F365** | A Warlord Water Walking enchantment control (`EncWaterWalking` to `U.waterwalking`). Low priority. Category: faithfulness. |
| 71 | **F366** | A Warlord Clairvoyance global control granting Forester. Low priority. Category: faithfulness. |
| 72 | **F367** | A Warlord Baray city control (type-219 creation and city-defender Water Walking). Low priority. Category: faithfulness. |
| 73 | **F373** | Warlord Midget Submarine's creation-time `EncInvisibility` is missing from its roster unit. Low priority. Category: faithfulness. |
| 74 | **F280** | Enforce modern Supernatural's effective-defense-below-80 gate and correct affected fixtures. |
| 75 | **F283** | Settle whether the base `EncTransmuteEquipment` grant refuses a Transmute Equipment cast. |
| 76 | **F285** | Warlord's stacked-Prayer arm makes its `SRanged`/`SRangedBuff` write. |
| 77 | **F286** | Poor Vision honours its own-wizard Eternal Night exclusion, with `ETERNALNIGHTCOUNT`'s population settled. |
| 78 | **F295** | Unmodelled script writes to `EncIronSkin` and `EncLandLink`. |
| 79 | **F296** | `LionheartoldHPBonus` is silently dropped. |
| 80 | **F299** | Wraith Form has no step in any engine. Split out of C09.c. |
| 81 | **F386** | `combatDisciplineEliteNegatesFirstStrikeCoM2` is retargeted to discriminate, or deleted. Low priority. Category: other. |
| 82 | **F230** | Supreme Light stops testing the compact type token, so a Life-race hero passes the gate the binary passes it on. |
| 83 | **F293** | The modern group-15 permanent-Fantastic refusal gets discriminating fixtures. |
| 84 | **F378** | Modern Blur moves from the unit card to the globals frame as the tactical defender's army Blur, with the CGADEnemy bug explained in its tooltip. Category: other. |
| 85 | **F380** | Bad Moon, Good Moon and Nature Conjunction move from the unit card to the globals frame. Category: other. |
| 86 | **F381** | Spell Ward (CoM2, Warlord) and Realm Ward (CoM 1) move from the unit card to the globals frame as one combat-city ward select. Category: other. |
| 87 | **F382** | Pillar of Faith's faith count is bounded to 0..11 and its floor covers all four unique buildings. Category: faithfulness. |
| 88 | **F215.1** | CoM2 gains a positive Black Sleep and a positive Shatter assertion. |
| 90 | **F115** | The 44 Warlord spell ids the roster renders as `Spell#N` get names. |
| 91 | **T15** | The Markdown roster tools' drift from the roster JSON is fixed. |
| 92 | **F238** | The Warlord source-order tables in `CoM2 binary - unit recalculation.md` are re-derived against 1.5.12.9 with label-bounded rows. |
| 93 | **Q6** | CoM High Prayer's +3-attack text versus the +2 used elsewhere. |
| 94 | **Q19** | CoM 1 Realm Ward helptext against the executed −2/−3/−3 writes. |
| 95 | **Q21** | CoM 1 helptext's retained powers against the manual's replacements. |
| 96 | **Q26** | The R9-G1a-R3 evidence-scope disagreement. |
| 97 | **H1** | Contact Seravy about the Blur bug. |
| 98 | **H2** | Contact Seravy about the Bless defense term's missing breath flag. |
| 99 | **F334** | Breakthrough's `melee`/`meleeDef` select becomes a checkbox, with a stated saved-state migration. Category: other. |
| 100 | **F335** | Destiny/Apotheosis step labels agree on Warlord, and the Rust tooltip stops calling permanent-enchantment loss unmodelled. Category: documentation. |
| 101 | **F41.3** | The modern nine-step hero table. |
| 102 | **F41.4** | Hero progression controls for the deferred versions, after their own ladders and the user starts them. |
| 103 | **M3** | CP 1.60 and CoM 1 Destruction distributions. Deferred until their hero progression and the user starts those versions. |
| 104 | **F290** | Resolve the `City_Best_Weapon` bound-versus-`>> 8` contradiction in the evidence. |
| 105 | **F292** | Record the modern `spells.ini` group/location table for the blade/wind records. |
| 106 | **F342** | A unique racial building together with a Lava Smelter grant follows `CreateUnit.CAS`'s `GOTO` past the Lava block. Low priority. Category: faithfulness. |
| 107 | **F344** | Locate the city resource range (`OREINRANGE`) in `CASTER.EXE` and bound the Nightshade and Power minerals counts. Low priority. Category: binary reconstruction. |
| 108 | **F345** | Evaluate whether the Warlord Obsolescence Rearmament end-of-turn upgrade pass should be modelled, and in what form. Low priority. Category: decision. |
| 109 | **F349** | Bind `$708914` to the `MysticSurgeScript` handle through the script loader. Low priority. Category: binary reconstruction. |
| 110 | **F363** | Method B: the CAS `%R` operator's tie rounding, which decides Beat of Swiftness at Defense 5, 15, 25. Low priority. Category: binary reconstruction. |
| 111 | **F385** | The `mislead:combatSource` provenance is verified against `CombatSpellEffect`'s store `$5CA1F0`. Low priority. Category: documentation. |
| 112 | **F387** | Method B: the script `GETSTAT`/`SETSTAT` handling of selectors 100-119 and the recalculation copy of `UnitT.custom`. Low priority. Category: binary reconstruction. |
| 113 | **F307** | Locate the Caster-line poison save modifier in the binaries before the Caster-line ports write it in native code (F456, F463, F467). The JavaScript port's `poisonFailProb` (`combat_special_attacks.js`, deleted by F658) applies a universal -1 to the target's resistance on every `com*` build - CoM 1 6.08, CoM2 and Warlord - so the fail probability is `(11 - res)/10` against the MoM line's `(10 - res)/10`. The rule is carried by a code comment with no `PROVENANCE` anchor and no located address, unlike the neighbouring Stoning and Death Gaze paths in the same file, and every existing fixture was authored to agree with it, so none would catch it being wrong. Note the split is MoM line versus Caster line, not DOS versus modern: CoM 1 is a DOS build and takes the -1. Category: binary reconstruction. |
| 114 | **F522** | Do CP 1.60 and CoM 1 have Lightning Resist? Low priority. Category: decision. |
| 115 | **F523** | `lightningResistKeepsAbilityAPBreathCoM2` against the modern path. Category: faithfulness. |
| 116 | **F495** | The other versions' distance-1 ranged fixtures, once each version's own distance-1 test is reconstructed (F449, F521). The MoM 1.31 half is done (`b8dad9e`). Category: other. |
| 117 | **F540** | The Warlord Blood Sucker fixture notes cite code that no longer exists. Low priority. Category: documentation. |
| 118 | **F560** | The CoM 1 and CP 1.60 halves of F516: the two `_SPELL_DATA` writers' order and header skip. Optional, low priority. Category: binary reconstruction. |
| 119 | **Q1** | Deferred versions Troll roster/manual discrepancies; MoM 1.31 is settled in the binary-analysis findings. Category: other. |
| 120 | **Q2** | Deferred versions' Draconian resistance question; MoM 1.31 is settled in the binary-analysis findings. Category: other. |
| 121 | **Q8** | Deferred versions: Wraith Life Steal magnitude; MoM 1.31 is settled in the binary-analysis findings. Category: other. |
| 122 | **Q12** | Deferred versions: attack-class terminology; MoM 1.31 is settled in the binary-analysis findings. Category: other. |
| 123 | **F229** | Deferred versions: verify the created-undead extra Dispel Evil / Exorcise penalty when their ports run. MoM 1.31 is complete. Category: faithfulness. |
| 124 | **F226.2** | Deferred versions: route Create Undead damage through each engine's native category gates and healing. MoM 1.31 is complete. Category: faithfulness. |

## MoM 1.31 matrix performance sequence

Approved by the user, 2026-10-04. Target: calculate a complete MoM 1.31 matrix in
**under 2.5 seconds**, using exact resolution with a **100,000-sample fallback per
aborted cell**, preserving the supported combat rules and approximation indicators.
This sequence does not start other-version work or design around hypothetical modern rules.

Measure on the user's current machine, recording hardware, browser and worker count.
The acceptance workload includes full unenchanted, Haste-on-both-sides and fixed
mixed-enchantment matrices. The fixed inputs and matrix modes are in
`tools/matrix_profile.js`.
Elapsed time runs from Calculate until the complete matrix is usable, including
preparation and rendering. Repeat without reusing completed matrix results, report
variation and fresh-page startup separately, and distinguish unsupported/refused cells
from calculated cells. Missing intended combat coverage cannot count as completion.
Do not meet the target by silently reducing the sample budget or fidelity.

### F647 — Probability-pruning measurement

Approved 2026-10-06 by the user in conversation. *Category: other.* An instrument, changing no
calculator behaviour: measure, over the matrix workloads, how much matrix time pruning frontier
rows below a mass threshold would save and how far the means move, for a range of thresholds and
pruning sites. Report the trade-off; adopting pruning is a separate decision.

### F669 — Sweep check of the pending-damage bound

Approved 2026-10-07 by the user in conversation. *Category: other.* Run
`node tools/matrix_native_digest.js --sweep` once (about 12–15 minutes) and report whether any
cell returns the status F667's 16-bit pending-damage check gives (`SOLVE_INVALID_OUTCOME`), or
fails otherwise. A cell that trips the check is a defect to report, not to work around.

### F670 — Per-version race list

Approved 2026-10-07 by the user in conversation. *Category: other.* `index.html`'s base race select offers every
version's races; MoM 1.31 translates only the names in `DOS_RACE_BYTES`
(`Calculator/dos_translate.js`) and throws on the others (Dwarf, Goblin, Hawkmen, Rakhshasa,
Xuanyuan, Special). The DOS rosters spell Dwarven and Generic, the modern ones Dwarf and
Special, and Warlord adds four races (checked against `Calculator/units_*.js`, 2026-10-07).
Offer each version's own races from one source, and delete `ensureBaseRaceOption`
(`Calculator/ui_units.js`), which adds any string as an option.

### F671 — Drain groups per cached heal path

Approved 2026-10-07 by the user in conversation. *Category: other.* A review prototype (2026-10-07, not committed) kept
the means' Life Steal raw-drain groups per heal-cache entry where A's repeat figures cannot
vary, and ran `totals_check` once per row: bit-identical matrix digests on melee Haste, mixed,
default and ranged Haste; Haste solve sum 2.59 s → 1.39 s. Battle_Unit_Heal never lowers hits
and leaves the pending words alone, which the per-row check relies on; re-verify. The matrix
core digest and the card digest stay identical.

### F672 — Card strike cache

Approved 2026-10-07 by the user in conversation. *Category: other.* The card run bypasses F665's strike cache because its
builds capture riders. A review measured (2026-10-07) 13,946 matrix-sampled cards at a 0.018 ms
median, with the ten slowest at 134–359 ms. Cache each entry's rider captures with it and use
the cache on the card. The card digest stays identical.

### F673 — Preparation keeps what is read

Approved 2026-10-07 by the user in conversation. *Category: other.* A review measured (2026-10-07) untraced preparation at
2.6 ms per unit, of which `dosFreezePrepared` (`Calculator/dos_run.js`) took about a third,
mostly re-walking the already frozen `unit_types` rows of every unit's engine state, and
`Array.from(g.unit_types_bytes)` another 0.18 ms. Keep and freeze only what is read after
preparation (the battle and persistent records, the row, the entry snapshot, requests, the
fields the native packing reads, and the log). Adjust the frozen-output assertion in
`tools/unit_checks/card_state_projection.js` to what is kept. Both digests stay identical.

### F674 — Dead preparation branches and cost grids

Approved 2026-10-07 by the user in conversation. *Category: other.* `g.unitPreparation` is set true at its only store
(`Calculator/dos_translate.js`) and never cleared, so the `!g.unitPreparation` branches in
`Calculator/dos_combat.js` and the routines reached only through them never run; their live
counterparts are in `native/click_admission.c`. Delete them. `FUN_DB3C8` fills the battlefield
cost grids (`grid_0738`, `grid_0906`, `grid_0AD4`, `grid_0CA2`) and `FUN_D8FC8` writes their
inputs; nothing reads them (verified by grep, 2026-10-07), and a review measured them at about
90% of the write log. Delete those writes, as the port already omits other unread stores; the
record layout rows stay. Both digests stay identical.

### F675 — Cheaper record writes

Approved 2026-10-07 by the user in conversation. *Category: other.* A review profiled (2026-10-07) `put`'s per-write work at
about 19% of preparation: `portCheckSite` on every write, a diagnostic closure and an
HP-deviation string test per store, a copy of the routine stack and call serials per logged
entry, and `dosStatChains` filtering the whole log once per stat (`Calculator/port_trace.js`,
`Calculator/dos_run.js`). Check sites only while tracing (`tools/port_site_audit.js` checks
them over the traced corpus), precompile each field's store, share immutable call frames in
the log, and build the chains in one pass. Both digests stay identical.

### F676 — One fingerprint over the generated declarations

Approved 2026-10-07 by the user in conversation. *Category: other.* Only `NativeUnit` and `NativeContext` are
fingerprinted (`DOS_NATIVE_INPUT_LAYOUT`); an enum reordered without a rebuild passes the size
checks. The cell result (`NativeCellResult`, `ClickAdmission`, `CombatClick`), the routine area
and `TraceEntry` are hand-kept twins of `DOS_NATIVE_CELL_RESULT` and the area's size formula
(`Calculator/dos_native.js`). Generate them from the JavaScript declarations, read them with the
generic struct reader, and fingerprint every table `tools/build_native.js` emits. Both digests
stay identical.

### F677 — Named record words; one record layout

Approved 2026-10-07 by the user in conversation. *Category: other.* The solver indexes the battle record and its pending
words by bare numbers (`[3]`, `[4]`, `[6]`, `[7..9]`, `[10]`), and the sampler uses another order
(`FIGS`, `FRONT`, `PENDING` in `native/sampler.c`), translated in `native/plan_sample.c`. Name
every word, pending included, through the generated header, and move the sampler to the same
layout; its own arithmetic stays (user, 2026-10-06). Sampler seeds hash the input bytes, so
sampled estimates may change once: report how. The exact paths' digests stay identical.

### F678 — One attack description

Approved 2026-10-07 by the user in conversation. *Category: other.* An attack call becomes a `FrontierPhase` of double
probabilities (`native/plan.c`), then the sampler's `Plan` of integer thresholds converted back
by `plan_words` (`native/plan_sample.c`). Carry the integer word counts in the plan and have
the sampler read the plan's phases directly, deleting its own `Plan`, `Area` and `Input` copies.
Exact digests stay identical; report sampled changes.

### F679 — One pending-damage booking

Approved 2026-10-07 by the user in conversation. *Category: other.* Pending damage is narrowed to a word in `record_book`,
in `terminal_add` and in the sampler's `book`, and the division-by-zero test exists in several
forms (`native/frontier_state.c`, `native/terminal.c`). Under the 16-bit ruling (CLAUDE.md,
*Architecture*), one routine books pending damage, fails loud at the bound and tests the
division. Start after F669 reports. The card digest stays identical; matrix means within the
tolerance compare.

### F680 — Native rider tags on resistance queries

Approved 2026-10-07 by the user in conversation. *Category: other.* `dosNativeRowChains` and the click decoding
(`Calculator/dos_native.js`) work out again in JavaScript which resistance and defense chain
belongs to which rider, and pair the attack's resistance queries by position
(`DOS_NATIVE_ATTACK_ROLLS`). Have the native trace tag each query with its slot and rider where
BU_ProcessAttack makes it, and attribute the chains from the tags. The card digest, hover text
included, stays identical.

### F681 — Titles name every roll made

Approved 2026-10-07 by the user in conversation. *Category: other.* A card phase title names every effect whose roll the
engine makes, so a title always names the rider panels beneath it (user, 2026-10-07): today
the plain melee row keys Poison on the roll being reached and every other title keys on whether
it can fail (`dosNativeCardRowLabels`, `Calculator/dos_native.js`). Derive the titles from the
native rider presence and retire the `*_FAILS` slot flags if nothing else reads them. One rider
vocabulary replaces the four spellings (`DOS_NATIVE_CARD_RIDERS`, `RIDER_LABELS`, the label
parameters in `Calculator/card_labels.js`, and the `touch()` mapping). Check the ranged Haste
title's extra living-figure condition against the native repeat gate, and report it.

### F682 — Dead output and state

Approved 2026-10-07 by the user in conversation. *Category: other.* Delete: the card's summon test end to end
(`Battle_Unit_Is_Summoned_Creature`, `post_elimination`, `DOS_NATIVE_SUMMON_TYPES` and the
`aPostElimination`/`bPostElimination` keys; user, 2026-10-07); the card's `generic` field; the
stat view's unread fields (`isHero`, `baseBonusHp`, `irrecoverableDamage`, `totalDamage`,
`thrownType`, re-verify each); the unread sign element of `DOS_SPECIAL_CONSUMERS`; the alias
functions `realmLinear` and `dosSpecialIsActive`; comments that narrate history. Memoize
`abilityUiDefs`. Each claim came from a review (2026-10-07); re-verify that nothing reads it.

### F683 — Paused-version code the ports will not use

Approved 2026-10-07 by the user in conversation. *Category: other.* Delete code that turns inputs into engine stats
through a model the ports will replace: the modern card-state mirror (`modernSpecial`,
`cardStateModernSpecialMirror`), `predefinedModernAttacks`, the modern branch of
`sharedSlotTypeForToken`, the unreachable `unstatableInputs` path, the `enchLightDark` fixture
field and the modern-only saved-state migrations. Keep control definitions, fixtures, rosters,
generators, `BUILD` branches, reference docs, tooling, the special-unit vocabulary, the unit-name
aliases and `wallOfFireBoost`. The report lists every deletion.

### F684 — MoM 1.31 roster cards from the binary rows

Approved 2026-10-07 by the user in conversation. *Category: other.* A 1.31 roster card is built from the Tweaker text
(`parseAbilitiesFromUnit`, `applyRosterUnit` in `Calculator/card_state.js`) and then checked
against the binary row the translation uses (`Calculator/dos_translate.js`); a review found all
184 units agree. Project the card from the decoded `unit_types` row instead, and delete the
1.31 use of the text parsing; the comparison stays only as a guard on restored custom states.
Both digests and the fixture corpus stay unchanged.

### F685 — One control table per version

Approved 2026-10-07 by the user in conversation. *Category: other.* A 1.31 control is described in up to five places: its
definition (`Calculator/enchantments.js`, `Calculator/abilities.js`), a per-version tooltip map,
gating by subgroup and `exceptVersions`/`alsoVersions` (`Calculator/ability_gating.js`), the
support table and `DOS_REQUEST_ORDER` (`Calculator/dos_translate.js`). Gating also works two ways
(clearing, and a CSS class for the special consumers). Replace them with one table per version:
key, label, tooltip, kind (innate bit, request with spell, beneficial, draw and group, wizard
global, retort, received bonus), with gating as membership and the request order as table
order. Keys stay stable: saved state and the matrix use them. Size it into steps first if it
does not fit one prompt; both digests stay identical.

### F686 — Saved state as card states

Approved 2026-10-07 by the user in conversation. *Category: other.* Saved state is a map of DOM ids restored by an
order-sensitive replay through about ten migrations (`Calculator/ui_state.js`). Persist and
share `{version, a, b, globals, matrix}` as card states, restored through
`writeCardStateToControls`. Older saved states and share links may stop loading (user,
2026-10-07); the contract's halt-or-discard rules apply. INV-6 must hold.

### F687 — The final exchange as frontier steps

Approved 2026-10-07 by the user in conversation. *Category: other.* Today `native/terminal.c` resolves the counterattack,
A's melee and A's Haste repeat with Life Steal in one terminal pass whose loops differ per sink.
Run them as ordinary frontier steps in BU_AttackTarget's order, with the same transition code
for both sinks; a sink only chooses what a row keeps (the means may fold a side's capped damage
into its mean once nothing later changes it) and what it records. The last strike stays a fused
expectation against the rows. Prototype first: the exact Haste melee matrix may be at most 20%
slower than before the row (user, 2026-10-07). The card digest stays identical; matrix means
within the tolerance compare.

### F688 — Unit preparation in the native module

Approved 2026-10-07 by the user in conversation as the eventual direction; deferred until the
user starts it. *Category: other.* Port unit preparation (translation's engine state, the
records and recorder, `dos_unitcalc.js`, `dos_combat.js`, `dos_overland.js`, `dos_heroes.js`) into
the native module, so one language holds the whole port and the routine replay seam goes. A
review (2026-10-07) sized it at 12–15 prompts; size and order it before starting.

### F630 — Final correctness and performance acceptance

*Category: other.* Validate the complete supported MoM 1.31 workload against
the fixture corpus and the MoM 1.31 attack instrument (user, 2026-10-06), using existing suites and fixtures under
TESTS.md. Run repeated full matrices against the target above, retaining input/source
identities and reporting variation, startup and exact/sample coverage. If the target is
missed, identify and address the measured remaining bottleneck; do not declare completion
from a microbenchmark, cached result, omitted cells or reduced accuracy. Remove obsolete
experimental implementations and task-scoped scaffolding when their comparisons close.
Also measure (user, 2026-10-07) the share of matrix time spent by `frontier_begin` clearing the
whole row hash before every step, and by `dosPrepareUnit` deep-freezing each prepared unit in
the preparing worker although the matrix only packs it.

## F560 — CoM 1 and CP 1.60 spell-data writers

Approved 2026-10-01 by the user in conversation, from the sequence closing block. Category: **binary reconstruction**. Optional, low priority. From F516: the CoM 1 order of the two `_SPELL_DATA` writers and its header skip, and CP 1.60's `jmp 0xD58DA` over writer A at `0xD58C2`; `F470.spell-adjustment.evidence.md` still lists the CoM 1 half open.

## F540 — Warlord Blood Sucker notes

Approved 2026-09-30 by the user in conversation, from the second parallel run. Category: **documentation**. Low priority; waits for the Warlord port. From F525: `bloodsuckerBasicMeleeWarlord`, `bloodsuckerRangedWarlord` and siblings (`Calculator/presets_warlord_effects.js`) cite a Blood Sucker block in `combat_fear_and_touch.js` and a ranged flag in `combat.js` that are gone; `renderLifeStealSummary`'s "(including Bloodsucker)" label and `RIDER_LABELS.bloodsucker` are dead until then.

## F521 — modern adjacent ranged/melee choice

Approved 2026-09-30 by the user in conversation, from the parallel-sequence closing block. Category: **binary reconstruction** (Method B). From F495: the caller of `@Combat@PerformRangedAttack` ($005B3338) and `@Combat@PerformMeleeAttack` ($005B35A4) in `Caster.exe`. F495's modern half follows it.

## F522 — Lightning Resist on CP 1.60 and CoM 1

Approved 2026-09-30 by the user in conversation, from the parallel-sequence closing block. Category: **decision**. Low priority. From F412: a string search of both installs finds no Lightning Resist; their binaries were not examined. The control's tooltip claims both only because the gating hides it on 1.31 alone.

## F523 — lightningResistKeepsAbilityAPBreathCoM2

Approved 2026-09-30 by the user in conversation, from the parallel-sequence closing block. Category: **faithfulness**. From F490: the fixture expects the ability's Armor Piercing to survive Lightning Resist (1), but the modern path (`computeCasterDefenseForAttack`'s thrown descriptor and the gate on `effectiveDefense:armorPiercing`) would give 0. It is pending; settle it against `Caster.exe` when CoM2 is ported.

## F495 — Ranged fixtures at distance 1 move to distance 2 unless the ranged/melee switch is their claim

Approved 2026-09-29 by the user in conversation. Category: **other**. At distance 1, 1.31's `Battle_Unit_Attack` makes the click ranged only when the attacker's ranged strength exceeds half its melee, it has a ranged attack, and the defender is not immune to that ranged class (Missile Immunity against missiles, Magic Immunity against magic); otherwise it melees (`Reference docs/DOS reconstructed/combat.c`, 131:0x9AE55..0x9AED6). F410's corrections to the Weapon-over-Missile-Immunity overwrite and to Black Sleep against Missile Immunity rested on distance-1 fixtures that melee'd, and were reversed on 2026-09-29 by restating them at distance 2. Review every fixture with `rangedDist: 1` on every version: move it to distance 2 unless the fixture exists to test the switch itself. Take each 1.31 expectation from the attack instrument. For the other versions, confirm that version's own distance-1 test before relying on it.
Re-scoped 2026-09-30 by the user: the MoM 1.31 half is done (`b8dad9e`); about 170 fixtures of the other versions remain at distance 1, all pending.

## F448 — CP 1.60 and CoM 1 records and combat start

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). The 1.31 click-path evidence is 1.31-only: `Reference docs/DOS reconstructed/F399.combat-start.evidence.md` and `F424.combat-entry.evidence.md` annotate no CP 1.60 or CoM 1 address, and `F398.records.evidence.md` settles the 1.31 record layouts. Establish each build's record layouts and combat-start schedule, as the reconstruction's per-build annotations (`160:=`, `com1:=`) or as stated divergences. The binaries and their hashes are in `Reference docs/MoM binary analysis.md`, *The binaries*.

## F449 — CP 1.60 and CoM 1 click path

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). As F448 for the rest of the 1.31 click path: the battlefield builder and walls (`F425`, `F426`), the click handler (`F442`) and the player-zero reads (`F444`), all under `Reference docs/DOS reconstructed/`, extended to CP 1.60 and CoM 1. Where a CLAUDE.md Ruling cites a 1.31 address, name the other builds' counterpart or its absence.

## F450 — CP 1.60 and CoM 1 unit types

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. `tools/generate_mom131_unit_types.py` builds `Calculator/unit_types_mom131.js` from the 1.31 executable. Produce the CP 1.60 and CoM 1 tables the same way. CLAUDE.md names `unit_types_mom131.js` as the one such build product, so propose the wording that covers the new ones. Needs F448.

## F451 — attack instrument for CP 1.60 and CoM 1

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. Run `tools/mom131_attack_oracle.py` and `tools/mom131_attack_compare.js` against the CP 1.60 and CoM 1 executables, so F453 and F456 are checked as the 1.31 readers were. F452 and F455 extend the stat oracle to their builds.

## F452 — CP 1.60 stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Give the ported routines their `CP160` branches on the modelled path, following `Reference docs/DOS reconstructed/unitcalc.c` and `combat.c`. Include the relocated Holy Weapon tail in `BU_Apply_Specials`. Add the per-build constant aliases to `dos_records.js` from those reconstructions' constant tables, and a `mom_1.60` support table in `dos_translate.js`, which today has one for 1.31 only. Extend the F391 stat oracle to CP 1.60 and check with it. Establish whether 1.60's `Random` has 1.31's residue shape (`MOM131_RANDOM_WORDS`, `Calculator/engine.js`; `random10_words`, `native/plan.c`) and weight its dice to match. Needs F448, F449, F450.
Also (user, 2026-09-29, from F473): decide whether the Doom control is offered on CP 1.60, from whether F450's 1.60 table carries `ATT_DOOM_DAMAGE` (0x10) on any row, as F473 decided for 1.31. And (from F483): `chaosSurgeChaosChannelsArmorCP` expects 5 on a reading that `WIZARDS.EXE` contradicts at the same 1.31 addresses; check it against the CP executable.

## F453 — CP 1.60 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Re-scoped 2026-10-06 by the user: CP 1.60's click, attack calls and resolution are `BUILD` branches at the reconstruction's sites in the native port (F648–F658), not JavaScript. The version currently returns unsupported. Check with F451's instrument. Needs F452 and F451.
Also (user, 2026-09-30, from F490): sweep the CP 1.60 fixture prose that cites the old DOS readers (`dosDefenseForAttack`, `getBlurChance`, `applyPairToHitModifiers`).

## F454 — CP 1.60 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CP 1.60 requests, following the 1.31 request rows (F403-F407). Includes the 1.60 halves of the absorbed DOS rows (C01, C04.c.D, C07, F330, F331, F384) and of C05.b.D, C05.d.D and F379 that remain open, with F468's question answered for CP 1.60. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F453.
Also (user, 2026-09-29, from F440): cite DOS sources for, or narrow, the PROVENANCE entries this version's pre-port readers use without a cited DOS source (`woundedTopFigureHp`, `damageSpellResolution`, `wallOfFireToHit`, `wallOfFireAreaShape`) when this row retires those readers.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` and `heavenlyLight` globals on CP 1.60 once its readers of city enchantment bytes 6 and 0x15 are confirmed; F485 offered them on 1.31 only.
Also (user, 2026-09-30, from F468): CoM 1's `CMB_Raise_Dead` (D35) and `F468_Raise_Dead` both start at `0xAB04D`; merge them into one source with `BUILD` branches when CP 1.60 is derived.

## F455 — CoM 1 stat side

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F452 for CoM 1, including that build's constant aliases (such as `UE_BLOOD_LUST` for the reused `UE_BERSERK` bit). In `Reference docs/DOS reconstructed/unitcalc.c`, include `com1_level_bonus_table`, `com1_hero_mana_table`, `Set_Mana_Max_From_Table`, `Eternal_Night_Penalty_0x90B11` and the CoM 1 Holy Weapon tail in `BU_Apply_Specials`. In `combat.c`, include the all-slot rebuild (the cast-exit bridge in `P1.1.evidence.md`) and the summon conversions in `BU_UnitLoadToBattle`. Needs F452.

## F456 — CoM 1 combat readers

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. As F453 for CoM 1. Check with F451's instrument. Needs F455 and F451.
Also (user, 2026-09-30, from F490): sweep the CoM 1 fixture prose that cites the old DOS readers (`dosDefenseForAttack`, `getBlurChance`, `applyPairToHitModifiers`).

## F457 — CoM 1 requests

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. The CoM 1 requests, including the CoM 1 halves of the absorbed DOS rows, Focus Magic and Spell Lock (`Reference docs/DOS reconstructed/F326.evidence.md`, `F327.evidence.md`), and the absorbed CoM 1 rows F230, F300 and F301. Decision for the user, carried from F414: F429 moved the defending city's controls to the globals frame, and the `heavenlyLight` global states the city enchantment, so decide where Guardian Spirit's node path belongs (a Guardian Spirit melded with a node gives its defenders Heavenly Light's bonus, `Reference docs/CoM helptext.txt`:901). The modern rows apply the same decision. Re-check whether the caster of the globals frame's combat enchantments matters in this version, and bring it to the user if it does (user condition, 2026-09-29). Needs F456.
Also (user, 2026-09-29, from F440): cite DOS sources for, or narrow, the PROVENANCE entries this version's pre-port readers use without a cited DOS source (`woundedTopFigureHp`, `damageSpellResolution`, `wallOfFireToHit`, `wallOfFireAreaShape`) when this row retires those readers.
Also (user, 2026-09-29, from F485): offer the `cloudOfShadow` global on CoM 1 once its reader is confirmed.

## F458 — a `Caster.exe` oracle

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **other**. Spike. F391 and F397 run `WIZARDS.EXE` under CPU emulation as a stat oracle and an attack instrument. Establish whether `Caster.exe` can be run the same way for CoM2 and Warlord, and at what cost, so the modern rows know what checks them. The outcome is a report, with any follow-up rows proposed for approval.

## F459 — modern combat-start schedule

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **binary reconstruction** (Method B). As F399 for `Caster.exe`: what runs from the combat loader (`Reference docs/Caster binary/F250.2.loader.reconstruction.md`) to the click, which records it writes and in what order. Where a CLAUDE.md Ruling names a DOS routine, name its modern counterpart or its absence.

## F469 — `Caster.exe` Animate Dead

Approved 2026-09-28 by the user in conversation. Category: **binary reconstruction** (Method B). Unblocks C05.c.M and C05.d.M. The only shipped script that sets `EncAnimated` is `SpellMysticSurge.CAS`:33, a random grant, and `spells.ini` [195] is `SpellTypeGroup=5` with no `EnchantmentID`. Locate the compiled Animate Dead cast in `Caster.exe` and where it sets `EncAnimated`, starting from `CombatSpellEffect` (`Reference docs/Caster binary/F250.2.combat.reconstruction.md`) and `Spells.CombatSummonUnit.pas`.

## F460 — modern records and translator

Approved 2026-09-28 by the user in conversation, from the F414 split. Category: **faithfulness**. Implement the modern records (`unitT`, `BaseUnits`/`Units`, `WizardT`, `CombatdataT`; `Reference docs/Script source/CAS reference/Typedec.pas`), the INI constants as data tables (`Reference docs/CoM2 data tables.md`), a modern translator and a CoM2 support table admitting a plain-unit click. Use `modern_*.js` files for the compiled routines shared by CoM2 and Warlord, whose common executable is identified in `Reference docs/Caster binary/README.md`; their INI data and scripts remain version-specific as CLAUDE.md's *Architecture* requires. The rosters stay on `UNITS.INI`. Establish whether `Caster.exe`'s random generator has a bias like 1.31's `Random` (`MOM131_RANDOM_WORDS`, `Calculator/engine.js`; `random10_words`, `native/plan.c`) and weight the modern dice to match. Needs F459.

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

## F330 — DOS Vertigo admission, resistance and continuation fidelity

Remaining scope: CP 1.60 within F454 and CoM 1 within F457. The 1.31 half is complete.

Approved 2026-09-21 from F324. Category: **faithfulness**. Make DOS Vertigo's cast handler
distinguish target-screen admission from Magic-Immunity resistance failure and follow the
evidenced version-specific continuation: MoM 1.31 and CP 1.60 run the constructor and battlefield
passes, while CoM 1 has no local rebuild. First determine whether F324's three common opaque calls
affect any calculator-modelled state; preserve only evidenced effects. Use
`Reference docs/DOS reconstructed/F324.evidence.md`.
Re-scoped 2026-09-29 by the user: the MoM 1.31 half is done by the port (F407, F405); what remains is the CP 1.60 and CoM 1 halves.

## F331 — DOS Mind Storm admission-stage and continuation fidelity

Remaining scope: CP 1.60 within F454 and CoM 1 within F457. The 1.31 half is complete.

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

## F380 — Moon and Conjunction globals to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 1 (`Reference docs/Globals-frame control census.md`). `badMoon` (CoM 1, CoM2, Warlord), `goodMoon` (CoM2, Warlord) and `natureConjunction` (CoM 1, CoM2, Warlord) apply to every unit of the matching realm with no owner test. Move them off the unit card into the globals frame and the matrix's global inputs, following F339's shape (`c2a4325`) and U02's shared version gate (`7e168ef`), with a saved-state, share-link and matrix-state migration. Re-derive every claim.

## F381 — spell wards to the globals frame

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **other**. F338 filing 2. Spell Ward (CoM2, Warlord) and Realm Ward (CoM 1) apply their penalties to every unit of the warded realm fighting in the city, with no owner test. Replace the per-card controls with one globals-frame combat-city ward select and matrix global, with a saved-state, share-link and matrix-state migration. The ward's counter of combat spells stays unmodelled (CLAUDE.md, Deliberate deviations); the tooltip says so. Re-derive every claim.

## F382 — Pillar of Faith range and floor

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. F338 filing 5. `CreateUnit.CAS`'s Pillar block sums eleven `FAITH=FAITH+1` terms, so the count is 0..11, and a Pillar city holding k of Altar of Storm, Altar of the Sun, Altar of the Moon and Basilica has faith of at least k. Set the control's maximum to 11, correct the tooltip (only the resulting Resistance is uncapped), extend the T02 faith-floor refusal (`Calculator/cast_execution.js`) from Moon and Basilica to all four, and retire or rewrite `pillarOfFaithResistanceUncappedWarlord`. User decision: saved states above 11 halt on restore, with no migration. Re-derive every claim.

## F384 — DOS Haste admission

Remaining scope: CP 1.60 within F454 and CoM 1 within F457. The 1.31 half is complete.

Approved 2026-09-24 by the user in conversation, from the sequence 2026-09-24 closing block. Category: **faithfulness**. Low priority. F313 filing 1 (`Reference docs/DOS reconstructed/F313.D.evidence.md`). Port each remaining build's Haste target check and continuation from its own source; the reconstructed target test is `Combat_Effects & 0x0800` (`0x86403`). Confirm whether CP 1.60's `+0x07` doubling reaches any modelled click or admission test. The former cast-execution and stat-identity files are gone; no migration through them remains. Re-derive every claim.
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

**F226.2 — route the damage in the remaining versions.** MoM 1.31 routes conventional and
Poison damage through its native category gates and retains Death Gaze's regular category.
Five native-enumerated fixtures cover the gates, and `runRiderHistogramChecks` includes
Create Undead in its DOS non-normal composition family. Native healing consumes these
categories in its existing regular-then-undeath order.

For CP 1.60, CoM 1 and both modern ports, send the damage Create Undead colours into the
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

Verify CP 1.60, CoM 1 and both modern builds against their own gates when their ports run.
The legacy `isCreatedUndeadTarget` predicate requires `fantastic_death`; the modern
additional penalty gate is `EncUndead` alone (`Combat.ApplyAttack.pas`, `$005B2A85`),
and the DOS builds test `mutations & 0x20`. Remove any additional realm requirement
from the extra-penalty clause in those ports.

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
gaze arm at all. The modern gaze *rider* exclusion (F463) is a different subject.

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

Finish source verification of the authored control descriptions for CP 1.60, CoM 1, CoM2
and Warlord in `ABILITY_DEFS`, `ENCHANTMENT_DEFS` and the page against each version's sources.
The modern Wall of Darkness description remains unsupported: the retained reconstructions
do not establish its targeting/visibility tests or which abilities see through it. Establish
that source before replacing the unsupported description with a precise mechanic.
Keep calculated-output and rider
chains sourced from the port's write logs through `formatWriteChainTooltip` (`Calculator/ui_card.js`).
Use `Reference docs/Tooltip style guide.md` as the wording reference, re-checking claims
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
| Q1 | Deferred versions: Troll Shaman/Magician roster values versus the manual and possible racial melee modifiers. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Troll roster*. |
| Q2 | Deferred versions: apparent Draconian common-unit +1 Resistance. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Draconian resistance*. |
| Q6 | CoM High Prayer's +3-attack text versus the +2 used elsewhere. |
| Q8 | Deferred versions: Wraith Life Steal magnitude. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *MoM 1.31 Wraith Life Steal magnitude*. |
| Q12 | Deferred versions: attack-class terminology. MoM 1.31 is resolved in `Reference docs/MoM binary analysis.md`, *Attack-type classification*. |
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
