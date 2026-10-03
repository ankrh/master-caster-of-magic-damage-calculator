# Isolated MoM 1.31 sampler interface and coverage

`tools/solver_sampler_foundation.js` is the study boundary. `createPreparation()` loads the
manifest in a disposable realm; `prepareCards` accepts the same card pair/globals as the
production preparation path. `preparePreset` is a convenience adapter. The result retains
the prepared units, full click, `dosClickContext`, and both native `mom131CellState`s.
Unsupported preparation returns its reasons without inventing a zero result. Supported
refusals retain the click and context for a zero-damage kernel result. Preparation does not
apply the scalar prototype's subset exclusions.

`createSession(input, kernel, {samples, seed, cutoff, checkpoint})` fixes the total budget
before execution. `kernel.id` identifies its implementation/ABI and `sampleOne(input, rng)`
returns paired integer `damage: [toA,toB]` for one whole click. Kernels clone initial state
before writing it. `advance(chunkSize)` advances at most the remaining budget; `snapshot()`
retains completed count, raw sums, squared sums, cross-product, histogram counts and RNG.
Chunks end between clicks. Restore with identical inputs, kernel identity and options;
pass the checkpoint to the next worker rather than deriving a new seed. The input hash is
of the cards, so a changed engine/kernel build must also change `kernel.id`. This boundary
does not itself implement a combat kernel or promise prototype coverage.

`solver_scalar_study.createStudy().prepareInput(input)` adapts that prepared input to
the shared scalar/Wasm study plan. `solver_wasm_study.createStudy()` exposes the same
adapter. Both execute ordinary melee, the two First Strike schedules, Negate First
Strike, both Haste directions, attacker self-fear, defender fear and Black Sleep.
Thrown/fire/lightning breath and melee touch riders retain native healing and category
booking. Both gaze directions include rolled and automatic damage, independent kill loops
and touch riders. Immolation reads the retained target record at every implemented call;
Wall of Fire commits its damage before melee and contributes separately to the click total.
Physical and magical ranged volleys use the published range/wall/targeting calls and Haste
resource gate, with touch riders and Immolation. Ranged totals read the raw volley
accumulator before category booking. Both adapters return the published refusal reason. The scalar copy is
a diagnostic comparison for the same C kernel, not a separate production solver.

The reference RNG is scalar JSF32 (20 warm-up steps), matching `solver_rng_study.h` RNG=3,
PACK=0, LANES=1, BUFFER=0. Native dice use its high nine bits. `count(n, threshold)` draws
binomial counts at threshold/512 with a default cutoff of eight, using the same 53-bit
alias uniform convention as the Wasm binomial experiment. Short batches use individual
dice. The bounded cache falls back to dice beyond 128 dice or 64 tables; cache contents/order
travel with the checkpoint because fallback changes stream consumption. These are not
support limits. Counts may replace independent equal-threshold dice only. Blur's shrinking
loop, sequential Life Steal and every state-dependent call keep ordered individual draws.
The cutoff is an experiment parameter, not an accuracy or stopping rule.

## Coverage assignments

This is a transition inventory, not another list of spell rules. `DOS_SUPPORT_TABLES` in
`Calculator/dos_translate.js` owns admission; its translation and `dos_run.js` own all
roster/custom inputs, requested buffs/curses, hero talents, city and wizard effects.
All of these reach the sampler through their prepared records and published calls.

| Owner | Paths and distinctions to execute | Authoritative implementation to inspect |
|---|---|---|
| Melee kernel | Ordinary simultaneous counter/melee; First Strike and Negate First Strike; each side's Haste; thrown/fire/lightning breath before melee; Black Sleep; attacker self-fear, defender fear, stored versus living figure counts and reused feared counts | `combat.js`, `combat_state.js` simultaneous/First Strike blocks, `combat_phases.js` melee/counter/thrown builders, `combat_fear_and_touch.js` |
| Melee kernel | Conventional rolls, repeated defense at figure boundaries, Invulnerability, shrinking Blur loop; Poison, Stoning Touch, Dispel Evil, Death Touch, sequential Life Steal, Destruction; regular/undeath/irrecoverable categories; Life Steal restoration and positive-surplus healing, pending damage surviving healing | `engine.js` cell-state helpers, `combat_fear_and_touch.js` touch assembly, `dos_attack.js` and `dos_run.js` published calls |
| Gaze/area kernel | Both gazes: rolled gaze, Stoning/Death figure kills, Doom/automatic damage, gaze touch riders; target HP versus retained figures; Immolation at thrown, gaze, melee/counter sites (ranged uses the same area plan), including no-booking exits; Wall of Fire crossing and immediate record commit; Haste interactions | `combat_special_attacks.js`, `combat_phases.js` gaze/area/wall builders, `combat.js` ordering |
| Ranged/click kernel | Physical missile/boulder and magical ranged; ranges and walls; ranged touch/Immolation; Haste repeat based on published resource gate, including hero mana without Caster flags, custom default ammunition, Caster mana and stale-read ruling | `dos_run.js` `dosHasteRangedRepeat`/unit views, `combat_phases.js` `aHasteRangedRepeat`, `combat.js` ranged arm |
| Ranged/click kernel | Refused clicks, absent participants, zero strength, sleep, invisibility/visibility, flight/targeting, terrain/water/Sailing-city refusal, city geometry/Wall/Inner/gates, strategic side, attack selection and immunity exits | `dos_run.js` preparation/matchup resolution and published refusal; consume these outputs, do not repeat admission |
| F614 | Exhaustive supported-input audit beyond roster examples; automatic/special branches without roster examples; custom numeric limits and effective values after requests; native widths, nonwrapping HP, output/memory/batch safety; Wasm ABI, resumability and diagnostics | `dos_translate.js`, `dos_records.js`, `card_state.js`, `engine.js`; existing prototype restriction sites below |

No starting-state input is added for bonus HP or the two nonregular damage categories.
The initial native record is kept together with three separate pending categories and the
healing source. Stored figures, projected living figures and HP at call entry must remain
distinct. Immediate damage application, delayed simultaneous booking and recalculation
read their own state. Native category/word wrapping remains; `hits`, `Extra_Hits` and
`front_figure_damage` follow the existing nonwrapping HP deviation. Published cumulative
damage uses final accumulated damage and the original cap, not a sum of phase caps.

## Prototype restrictions and numeric closure

`solver_sampled_study.js` patches distribution primitives in its own realm and excludes
ranged, gaze, Wall of Fire, Immolation and active attacker Fear. Its distribution-array
allocation is not a suitable general numeric representation. It uses Mulberry32 and
reseeds every call. `solver_scalar_study.js` requires
positive base HP, and retains nine numeric state fields plus the prepared phase plan.
It preserves stored figures separately from pending damage and projects living figures
at each call; First Strike uses its per-category division instead. Numeric closure and
the remaining phase families are still assigned above. Neither prototype
is a complete validation reference merely because a result is returned.

`solver_wasm_study.js:pack` restricts figures to 1..9, base/initial state to magnitude
1,000,000, caps to 9,000,000, and plan fields to signed-16-bit magnitude; it narrows to
Int32Array. Its run caps sample count at signed int32, histogram bins at uint32 and output
memory at signed int32. C arithmetic/products/healing are int32. Every call reseeds and
resets moments. `solver_binomial_study.h` traps above 128 dice or 64 tables; F614 must use
safe allocation or a per-die fallback rather than claim those cases unsupported.

The card's current numeric bounds in `index.html` include figures 1..9, attack/shared
strength/defense/resistance 0..50, HP 1..99, damage taken 0..999, hit/block modifiers
-20..70, and distance 1..99. These are input bounds, not bounds on derived records:
requests, level and healing change them. `card_state.js` also admits native special
magnitudes as bytes and signed special modifiers up to magnitude 255. F614 must derive
reachable post-preparation and post-healing ranges from the native layouts and transitions,
including products of figures and special strength; check conversions before narrowing.
Do not infer an int32 safety proof from the editable controls. The foundation uses JS
numbers, checks damage is a safe integer and rejects nonfinite moments; integer sums above
2^53 have floating-point rounding, so F614 must address diagnostic precision and batch limits.

Validation closure: F614 closes
this inventory and exposes means, paired moments, total histograms and healing/state traces.
F615 owns the common workload; F616 owns statistical validation. Production remains exact.
