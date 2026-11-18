# Modern solver design (F848 spike)

Reference tier, not binding. This spike informs the F848 decision and does not make it. Addresses are in
`Caster.exe` unless they are prefixed. "The logs" means `tools/caster_attack_oracle.py --mode log`
runs on CoM2 1.05.11 and Warlord 1.5.12.9, seed `0x12345678`, with adjacent units and no city. The
matchups were melee, ranged and melee with Haste, First Strike with and without Haste, Giant
Spiders' Poison, Wraiths' Life Steal with and without Haste, fire and lightning breath, Gorgons'
attacking gaze, Night Stalker's defending gaze, Chaos Spawn with Haste, a breath kill, and a
defender with Fear.

## 1. The click

### Call sequence

`PerformMeleeAttack` (`Combat.PerformAttacks.pas`:126-339) is a straight-line sequence of
`ApplyAttack(au, du, at, figs, counter, simul)` calls. `j` is 2 under Haste and 1 otherwise. "Dealt"
means `Dealdamage` on the target directly after the call.

| # | Call | Repeats | figs | Dealt |
|---|---|---|---|---|
| 0 | `FirewallEffect(A)`: `ApplyDamageSpell(A, Wall of Fire)` when the city, wall and square tests pass | 1 | — | at once |
| 1-3 | A's Stoning, Death and Doom gaze on B | `j` each | `LivingFigures(A)`; Doom passes 1 | after each call |
| 4-6 | B's Stoning, Death and Doom gaze on A | 1 each | `LivingFigures(B)`; Doom passes 1 | after each call |
| 7-9 | A's Lightning breath, Fire breath and Thrown on B | `j` each | `LivingFigures(A)` | after each call |
| 10 | A's First Strike melee on B, when the gate passes | 1 | `LivingFigures(A)` | at once; `dam` := 0 |
| 11 | A's melee `dam` on B (the else branch of 10) | 1 | `LivingFigures(A)` | held |
| 12 | A's Haste melee `dam3` on B | if `j > 1` | `LivingFigures(A)` | held |
| 13 | B's counterattack `dam2` on A (`counter` = True) | 1 | `LivingFigures(B)` | held |
| 14 | deal `dam` to B, then `dam2` to A, then `dam3` to B | — | — | `Dealdamage` skips a target already `dead` |

`PerformRangedAttack` (:83-124) runs `j` volleys. Each volley is gated on `BaseUnits.ammo > 0`, dealt at
once, and decrements the ammunition.

### Simultaneity

Only the exchange (11-14) holds damage. The counter reads B's record without A's held melee, and
the logs show B's counter `figs` 4 after A's melee computed 31 (lifesteal_haste). Every earlier call
is dealt before the next call reads the records. In melee_haste, the thrown deals killed the
Spearmen and B's counter ran with `figs` 0. In fs, First Strike's 4 left B 2 figures. In gaze_def,
B's Death Gaze killed A, and A's thrown and melee then ran with `figs` 0. Heals are not held.
`Combatheal` writes the healer's record inside the call (`Combat.ApplyAttack.pas`:515, :637). So A's
Life Steal in `dam` restores figures that `dam3` counts, and A's healed record is the one B's
counter reads. In the DOS click the order is reversed: the counter's heal of B precedes A's melee
(`native/terminal.c`:300-306).

### Damage categories and record

`ApplyAttack` returns `field_00` (irrecoverable), `field_04` (undead) and `field_08` (normal).
`Dealdamage` (`Combat.DamageHandling.pas`:132-205) adds them to the SmallInt fields
`Totaldamage`, `Irrecoverabledamage` and `Undeaddamage` of `BaseUnits`. It sets `dead` at
`figures × HpPerFigure` and is skipped for a unit already `dead`. In ranged_haste a 7th point was
kept past the Spearmen's 6 HP, and in melee_haste the deals after the kill were dropped.

The record reads are derived:

| Read | Formula | Source |
|---|---|---|
| `LivingFigures` | `figures − Totaldamage div HpPerFigure` | `Combat.DamageHandling.pas`:117-123 |
| `TopFigureDamage` | the damage on the front figure | :125-130 |
| `HpPerFigure` | `Units.hp + Units.bonushp` | `Units.RecalculateUnits.pas`:2921-2925 |

`HpPerFigure` reads the calculated record, which nothing recalculates within the click.
`Combatheal(overheal)` writes `BaseUnits.bonushp` and adds `i × deadfigures` to `Totaldamage`
(`Combat.DamageHandling.pas`:97-114). So an overheal can lower `LivingFigures` until the closing
`RecalculateUnits` (`Combat.PerformAttacks.pas`:123, 330), whose record the net HP loss reads
(user, 2026-10-27).

Per side, a row needs:
- `Totaldamage`, `Irrecoverabledamage` and `Undeaddamage`;
- `bonushp` and `dead`;
- `ammo`, for the ranged path only.

The exchange adds the held results.

### One `ApplyAttack` call

`Combat.ApplyAttack.pas` performs these steps in order.

1. **Start.** `topfdam := TopFigureDamage(du)` (:204). Black Sleep on the attacker sets `figs` to 0.
2. **Melee Fear.** If B has Fear, each of the attacker's `figs` rolls
   `ResistanceRoll(au, Death, −3)` with its own resistance, and each failure removes a figure
   (:251-266). Every call rolls afresh. Nothing is retained between calls, unlike DOS First
   Strike's reuse of its draw.
3. **Gates.** The flier gate is tested (:372-376). Then Immolation, once per melee call:
   `DamageSpell(du, Immolation)` (:378-384).
4. **Gaze kill loops.** Each kill loop runs over `LivingFigures(du)`, the damage already dealt
   included, and adds `HpPerFigure` per failure. Death Gaze adds to normal and Stoning Gaze to
   irrecoverable (:386-422). A gaze call has strength 0: its figure loop rolls defence dice that
   cannot change the result. In gaze_att, 9 `DefenseRoll` draws made 0 damage.
5. **Per attacking figure, riders.** These are skipped for a gaze call. Exorcise and Stoning Touch
   add `HpPerFigure` to irrecoverable, and Death Touch adds it to normal. Life Steal adds the margin
   `Random(10)+1 − res` to undead and heals the attacker at once. **Destruction assigns
   `field_00 := 150`** (:523), which discards the irrecoverable accumulated so far. Poison makes
   `poisonvalue` resistance rolls, each adding 1 to `TotalDamage` (:477-540).
6. **Per attacking figure, the strike.**
   - Doom: `DoomDamagePercentage × atk div 100`, or `atk` under full doom (Doom Gaze, or the
     target's Black Sleep).
   - Otherwise `AttackRoll`, each die `Random(100) < max(tohit, 10)`.
   - Blur and Invisibility remove each hit when `Random(100) < redper`.
   - Then `DefenseRoll`, with dice past `ToDefendCap` at `ToDefendCappedValue`.
   - Then Invulnerability and a floor at 0.
   - Then the Supernatural floor, banker's `Round`, when `def < 80` (:543-602).
7. **Spill.** `while dam2 + topfdam > HpPerFigure` books the rest of the front figure and rolls a
   further `DefenseRoll`. Then `TotalDamage += dam2` and **`topfdam := dam2`** (:604-618). The
   store is a `mov` at `$005B3158..$005B315B`, which the disassembly confirms. So the front figure's
   damage carries from one attacking figure to the next as the last figure's remainder, not as a
   running sum. `DamageSpell`'s loop uses `Inc` instead (`Spells.DamageSpells.pas`:215-224).
8. **Routing and Blood Sucker.** `TotalDamage` goes to undead under Create Undead, and to normal
   otherwise. Blood Sucker adds a flat amount when the result is positive, and heals (:624-640).

### Draws and their weights

| Die | Weight |
|---|---|
| `Random(100)` | each face `(⌈(v+1)·2³²/n⌉ − ⌈v·2³²/n⌉)/2³²` (`F347.evidence.md`:195-202; `caster_attack_oracle.py` `face_weight`) |
| `Random(10)+1` | the same formula, for `ResistanceRoll` |

`ResistanceRoll` is used by Fear, the touches, Poison's dice, the kill loops and Life Steal's
margin. A count of up to 2³² words does not fit the DOS solver's 32-bit `words` fields, which hold
at most `RANDOM_WORDS` = 2⁹ or 2¹³.

### Warlord

Warlord runs the same compiled path, and its logs show the same call sequence. It differs in data:
the INI constants, and stats left by its scripts. The closing `RecalculateUnits` can deal Tactical
Retreat's 1000 damage through `UnitCalc.CAS` (oracle docstring, step 4). That is one more,
Warlord-only step after the exchange.

### Mapping onto the DOS solver's steps

| Caster element | DOS step or kernel | Fit |
|---|---|---|
| Wall of Fire, at once | `STEP_AREA` immediate | Step shape fits. The kernel is `DamageSpell`'s, with `Inc` carry and Amplified +1, not `area_build`. |
| Gaze calls, each type a separate call, Haste on A, dealt each | `STEP_GAZE`: Stoning and Death in one call over record figures with damage pending | Does not fit: separate dealt calls, and the loops read `LivingFigures` after the earlier deals. |
| Breath, thrown and ranged volleys, `j` dealt calls | `STEP_ATTACK`: both calls booked together as pending | Does not fit. The repeat reads the target after the first deal, and the ranged repeat is gated on ammunition. |
| First Strike | `STEP_FIRST_STRIKE` with its retained Fear draw and `record_first_figures` | Does not fit. The gate is a row read; with `FirstStrikeCap` = 999 in both tables (`CoM2 data tables.md`:164) it is constant below 1000 HP per figure. The call is dealt at once, and the Haste repeat is the ordinary `dam3` with fresh Fear. |
| Exchange: `dam` and `dam3` held, then the counter, then three gated deals | `STEP_COUNTER` (keeps B's healed rows) then `STEP_MELEE` (the last strike, taken in expectation) | Does not fit. The order is reversed, so A's heals must be kept and the counter is the last strike. Deals are skipped once the target is `dead`. |
| Per-figure strike | `attack_build`: i.i.d. figures convolved, each overflowing into fresh HP | Does not fit. It is a Markov chain over `topfdam` from `TopFigureDamage(du)`, with a strict `>` and a defence roll per spill. |
| Exorcise and Stoning or Death Touch | `touch_component` binomial × hits | Fits, with the stride `HpPerFigure`. |
| Poison | `touch_component` | Fits, with stride 1 and the category set by Create Undead. |
| Destruction | `touch_component` additive | Does not fit. The assignment needs a state over the last figure that failed. |
| Life Steal | `heal_build` paths | The shape fits. The routine is `Combatheal(overheal)`: `bonushp` and dead-figure damage. |
| Blood Sucker | — | New: a flat rider conditional on a positive result, with a heal. |
| Fear | `fear_weight` over the target record's figures | Does not fit. The attacker's own figures roll inside every call. |
| Record ops | `record_apply` / `BU_ApplyDamage`, `record_book` with pending kinds | Data and routine: `Dealdamage` on the row, with its `dead` gate. There is no click-long pending damage outside the exchange. |
| Dice | `words` of `RANDOM_WORDS` | Data: the counts need a type of at least 33 bits. |

What carries over unchanged:
- the frontier's banks, hash, `keep`, `finish` and mass checks;
- the means' net HP loss, read from each side's final record;
- the histories and deferred bookings as mechanisms;
- the build caches;
- `strike_totals` and `totals_expectation`;
- the card's distribution, capture and destroyed accumulation;
- the deadline polling, arena, recorder, JSF32 and the binomial alias tables.

What does not carry over: no DOS step kind, and none of the DOS strike kernels except the touch
binomial, describes a Caster call correctly.

## 2. Classification of the DOS solver

The files are `native/frontier_state.c`, `frontier_steps.c`, `frontier_run.c`, `terminal.c`,
`plan.c`, `plan_sample.c`, `sampler.c`, `card_sink.c` and the headers. They total about 3,560
lines with `arena.c`, `boundary.c` and `recorder.c`.

| Class | Functions |
|---|---|
| **Generic** | `cache_hash/find/add`, `frontier_deadline_hit`, `frontier_key_hash/same/slot`, `frontier_hash_take/fit`, `frontier_add_hist`, `frontier_add_booking`, `frontier_begin`, `frontier_keep`, `frontier_shift_histories`, `frontier_finish`, `binomial`, `outcome_add`, `strike_kept`, `strike_totals`, `totals_expectation`, `exchange_work`, `direct_row`, `card_add`, `card_*_dist`, `card_shown`, `card_phase`, `card_fear_phase`, `capture_*`, `card_history`, `card_heal_histories`, `card_row`, `card_transition`, `card_destroyed`, `card_terminal`, `card_mix`, the driver loop of `frontier_run`, `plan_sample.c`, `sampler_rng.h`, `sampler_binomial.h`, `arena.c`, `boundary.c`, and `recorder.c` apart from `AT` |
| **DOS by data only** (record words, the die model, routine hooks) | `record_apply`, `record_zero_hits`, `record_divides_by_zero`, `pending_fits`, `record_book`, `remaining_hp`, `card_final`, `card_publish`, `words_valid/probability`, `frontier_start` (the `SIDE_WORDS` seed), `FrontierRow`'s `fear_k/origin_figs`, `heal_build/entry/paths` (the hook is `Battle_Unit_Heal` with d10 faces), `strike_entry`'s key, `means_add/pair`, `totals_check` |
| **DOS in control flow** | `record_first_figures`, `attack_target_returned`, `defense_pmf`, `destruction_floor`, `attack_build`, `touch_build`, `area_build`, `touch_add_area`, `strike_build`, `strike_phase_same`, `repeat_heals`, `fear_weight`, `attack_row`, `area_row`, `first_strike_row`, `gaze_row`, `counter_row`, `counter_keep`, `melee_heal_row`, `melee_row`, `card_melee_finals`, `drain_groups`, `terminal_raw_add`, `card_present`, `card_*riders*`, `step_check`, the `StepKind` set, all of `plan.c`, `sampler.c`'s `alive/remaining/heal/area_damage/strike/phase/sample_run/sample_prepare` |

The descriptor structs `FrontierAttack`, `FrontierTouch`, `FrontierArea`, `FrontierHeal` and
`FrontierKill` have the shape of `BU_ProcessAttack`.

### Sites behind an interface

`#if BUILD` sites in the solver and its infrastructure:

| File | Sites |
|---|---|
| `frontier_state.c` | 1 |
| `frontier_steps.c` | 4 |
| `plan.c` | 12 |
| `sampler.c` | 8 |
| `card_sink.c` | 1 |
| `recorder.c` | 1 |
| **Total** | **27** |

Direct DOS references in the same files:

| Reference | Count | Where |
|---|---|---|
| `BU_ApplyDamage` call | 1 | `record_apply` |
| `Battle_Unit_Heal` call | 1 | `heal_build` |
| Sampler copies of `alive`, `remaining` and `heal` | 3 | `sampler.c` |
| `REC_*` | 167 | — |
| `RANDOM_WORDS` / `D10_SIDES` | 31 | — |
| `SLOT_*` / `ATTACK_SLOTS` | 43 | `plan.c`, `sampler.c`, `card_sink.c` |

`attack_calls.c` (52 sites) and `click_admission.c` (11 sites) are ports of the engine and stay per
engine under every option.

## 3. Options

All three options share the Caster-specific work below, about 6 subtasks, which is F463's
substance whichever option is chosen:
- the die model and the row record hooks (`Dealdamage`, `Combatheal`, `LivingFigures`,
  `TopFigureDamage` on a row);
- the `ApplyAttack` figure kernel: the `topfdam` chain, doom, Supernatural, Blur, the riders with
  Destruction's assignment, and Fear;
- the call steps and the exchange;
- the means terminal;
- the card metrics;
- the exact-face sampler.

### (a) The DOS solver made engine-neutral

**Sketch.** The DOS solver files stay as they are. Each engine defines before inclusion:
- the row record (`SIDE_WORDS`, field macros);
- the record operations (apply, book, remaining HP, final metrics, heal, first-figure read);
- the die model (word type, face weights).

**Cost.** About 3 subtasks for the interface and its DOS proof, plus the shared 6. Each later Caster
subtask edits files the DOS builds compile, so it re-runs the DOS proof. Total about 9 to 12.

**Performance.** Neutral: the interface is fixed at compile time, so it is inlined.

**Faithfulness.** The record interface does not make the DOS step kinds right for `Caster.exe`
(§1 mapping). Reusing them imposes `BU_AttackTarget`'s sequence on CoM2, against :418. Adding
Caster step kinds beside them mixes two engines' control flow in one set of files. That is (c)
without the separation.

**Warlord.** The same as (c).

### (b) A parallel solver for `Caster.exe`

**Sketch.** New files hold the frontier, steps, terminal, plan, sampler and card sink, with the
generic machinery copied in.

**Cost.** No DOS proof. The shared 6, plus 1 to copy and adapt the core: about 7.

**Performance.** No risk to DOS. The Caster kernels cost the same as under (c).

**Faithfulness.** Clean.

**Debts.**
- About 1,500 lines of engine-free machinery exist twice, so a fix to `frontier_keep`, the
  histories or the card accumulation must be made in both copies. This is against the
  single-source rule.
- F849 already asks for a shared home for the arena, recorder, sampler RNG and card accumulation,
  and (b) splits half of that.

**Warlord.** Shares the Caster copy.

### (c) A shared core with a step driver per engine

**Sketch.**
- `native/solver_core/` holds the frontier rows (an engine-sized record and row extension), the
  hash, keep and finish, the histories and bookings, the caches, the outcome lists, the totals and
  expectation, the card accumulation and captures, `binomial`, and the driver loop. The driver
  calls `engine_step_row(s, row, src, dst)` and `engine_step_check(s)`.
- Each engine's unity build (F849) includes the core after its hooks: the record operations, the
  die model, and the row extension (DOS: `fear_k`, `origin_figs`).
- Each engine then supplies its own step kinds, kernels, plan, `plan_run` and sampler: DOS
  `frontier_steps.c`, `terminal.c`, `frontier_run.c`, `plan.c` and `sampler.c`, its hooks in
  `frontier_state.c` and its riders and final records in `card_sink.c`; Caster `caster_steps.c`
  and so on.

**Cost.** About 8 in all:
- C1: split the DOS files into core and DOS driver. These are moves only.
- C2: make the row extension, the outcome type and the word type engine parameters.
- Each of C1 and C2 carries the DOS proof:
  - byte-identical `.wasm` per build where the change only moves code;
  - otherwise `preset-checks` for the three builds, plus `matrix_native_digest.js` and
    `native_card_digest.js` against a baseline. Of the DOS builds both instruments cover MoM 1.31
    only, so CP 1.60 and CoM 1 rest on their fixtures.
- After C1 and C2, the shared 6 touch only Caster files.

**Performance.** No dispatch cost: one engine per wasm module, and the step call is a direct
static call in each unity build. The risk lies in the Caster kernels, not in the structure:
- The `topfdam` chain is a dynamic program of size `figs × (HpPerFigure+1) × width` per strike,
  where DOS convolves i.i.d. figures.
- Its cache key adds the target's front-figure damage.
- Every dealt call is a frontier step, so a hasted attacker with gazes, breath and thrown makes
  about 10 steps.

None of this is measured. The DOS hot loops are unchanged.

**Faithfulness.** Each engine's sequence is its own (:418, :420). The core holds no game rule.

**Warlord.** It takes the Caster driver and its own data. The Tactical Retreat closing deal is one
Warlord-only step in that driver.

## 4. Recommendation

**(c).**
- **The DOS step kinds are DOS rules.** The step kinds and strike kernels are `BU_AttackTarget` and
  `BU_ProcessAttack` written as transitions. `Caster.exe`'s click differs in almost every step:
  dealt calls, a reversed exchange with gated deals, the `topfdam` chain, Fear inside each call,
  and Destruction by assignment. So (a)'s interface buys nothing a Caster driver could use.
- **The generic half is truly engine-free.** Frontier, histories, caches, totals and card
  accumulation are engine-free, and F849 already plans their shared home. (b) would duplicate that
  half.
- **The cost is close to (b)'s, and paid once.** (c) costs about one subtask more than (b), spent
  in C1 and C2. It removes the drift risk and keeps the DOS proof to those two subtasks.

**What would overturn it.** A measured CoM2 matrix in which the core's generic row (record words
plus extension) costs DOS time. Under compile-time sizing that is not expected; C1's byte-identical
build check would show it at once.
