# MoM 1.31 sampler interface and coverage

## Interface

`tools/solver_sampler_foundation.js:createPreparation()` loads the manifest in a disposable
realm. `prepareCards` consumes the production card pair and globals; `preparePreset` is its
preset adapter. It retains the prepared units, published click, context and native initial
states. Unsupported preparation remains unsupported; a supported refusal retains its reason.

`tools/solver_wasm_study.js:createStudy()` builds the shared C kernel (`native/sampler.c`) standalone
through its instrument root (`native/sampler_instrument.c`) and exposes
`prepareInput(input)` for that boundary, plus `prepare(presetOrStudyCase)`. Its default build
uses JSF32, 20 warm-up steps, high-nine-bit dice and 53-bit alias uniforms for independent
counts of at least eight dice. `defines` selects experimental builds; `defines:{}` selects
the Mulberry32 per-die scalar comparison. `WASM_CC` names Zig, as `tools/build_native.js` requires.
`tools/sampler_projection.js` owns the studies' input lowering from the JavaScript click, the Wasm
ABI and sampling adapter. The shipped matrix module includes the same kernel with the shipped
variant (`tools/build_native.js`) and feeds it from its native plan (`native/plan_sample.c`).
Matrix cells use 100,000 samples after cooperative exact
cancellation; their stable input-derived seed and `≈` marker also apply to CSV exports.
The per-cell exact time limit is saved with matrix settings. Detailed card results remain exact.

The complete fixed-budget interface is `study.createSession(prepared, options)`:

- Options: `samples`, `seed=1`, `histograms=false`, `traceSamples=0`, optional `checkpoint`.
  The session copies its kernel input. The budget is a positive safe integer, fixed before
  execution; `advance(chunkSize)` stops at that budget, only between complete clicks.
- `snapshot()` is JSON-serializable. It includes the Wasm binary hash, packed-input hash,
  options, completed count, RNG bytes, exact accumulators, histogram counts and traces.
  Restore using the same binary/input/options. Different identities or a changed checkpoint
  checksum halt. Sessions may interleave on one instance or resume on another instance.
- `result()` exposes paired means, unbiased sample variances/covariance, exact decimal-string
  sums/squared sums/cross-product, healing/drain means, destruction proportions, and logical
  dice count. Optional total-damage histogram counts remain integers; their PMFs and the
  reported moments are floating-point presentations of the exact accumulators.
- Optional traces cover the first `traceSamples` clicks: initial records, phase entries,
  each sequential heal (amount and pending-adjusted HP before/after), and final records.
  Each state is `[regular, undeath, irrecoverable, figures, frontDamage, extraHP,
  pendingRegular, pendingUndeath, pendingIrrecoverable]`, plus base HP. These are combat
  diagnostics, not the production page's complete rider output.
- `metrics()` separates session setup, end-to-end advancement including checkpoint creation,
  kernel time, distribution preparation and retained raw sample count. Mean-only sessions
  aggregate checked exact-safe chunks without allocating raw samples. Histograms use bounded
  raw buffers and sparse counts. Timing only the C export omits these real costs.

`sample()` is the low-level one-call instrument API: its floating-point aggregate moments
are useful for timing and comparison. Its per-call signed-int32 sample argument and Wasm32
output-address bounds are machine ABI limits; use sessions for a larger total budget.
`retain` exposes paired raw damage and 26-field per-click diagnostics; `traces` exposes the
16-field event rows decoded by sessions. Integer conversion is checked. The generic JavaScript
foundation's ABI is `mom131-sampler-2`; its moment accumulators are also exact decimal strings.

## Coverage audit

### Canonical study workload

`tools/solver_mechanism_workload.js` owns the roster/effect selection, finite cell definitions
and explicit `fit`/`held-out` membership for the statistical, crossover, selector and matrix
uncertainty studies. `fear` is Cloak of Fear; `ccFireBreath` and `ccFlight` are the named Chaos
Channels outcomes. `createWorkload()` returns `rows`, membership hashes and `prepareCell(row)`.
Pass its returned input to `study.prepareInput(input)` for sampling and `workload.exact(input,
'means'|'full')` for the production exact solver. Both consume the identical prepared click;
the full mode includes total distributions. Bound expensive exact calls in a worker.

`node tools/solver_mechanism_workload.js [samples=256]` reports a fixed-seed admission and
branch census. It compiles with `COVERAGE=1`; normal timing builds compile the counters out.
Request outcomes retain refused casts, and optional production write traces expose the
changed fields and their sites through `admission(input)`. The census emits write digests/sites,
prepared combat plans, initial health states, explicit geometry, refused requests/clicks and
executed sampler branches. These are observations, not assertions or an independent game oracle.
Use the plans and paired controls for effects that modify a shared branch rather than add one.

Unenchanted reverse matchups against flying units retain their native refusal; separate
CC Flight controls reach those defenders. Both healing directions have reachable full,
front-injured and missing-figure cases. City controls distinguish crossing, same-side placement,
flight and True Sight; flight alone does not bypass Wall of Darkness. Immunity controls keep
an admitted protection separate from its suppressed rider. Native numeric and poison count
boundaries include both sides of the eight-die cutoff and 128-die table limit.

Held-out cells are preselected in source before selector fitting. Admission/branch checks may
inspect them; their timings and statistical errors must remain excluded from selector tuning.
Record both membership hashes with every later result. The workload's coverage census does not
establish statistical accuracy or exact tractability; those are measured by the later studies.

`node tools/solver_validation_study.js [samples=20000] [exactMilliseconds=3000]` measures
total-damage means, unbiased variances and marginal CDF/TV discrepancies at three fixed
seeds. Its family-wise DKW allocation covers both sides, all seeds and original/reduced
cells; moment Z scores are descriptive. The inference assumes independent ideal draws;
fixed pseudorandom replicates do not establish RNG independence. Native healing traces,
per-die scalar/Wasm comparison, replay/chunk restoration and exact binomial-table/grid
errors are reported separately. Every canonical cell is sampled, including censored cells.
The `tables` argument separately measures edge thresholds and the eight-/128-die boundaries
against the BigInt binomial law; it reports which cases use no table.

Exact calls run in interruptible workers. A censored full cell gets a custom counterpart
with smaller figures, strength, HP and special magnitude, retaining its card's flags,
requests and geometry; this cannot establish the original cell's full distribution.
Output and exact caches live in the OS temporary directory printed by the instrument.
Completed caches are reusable only with matching calculation-source, prepared-input and
output-mode identities; censored results are never cached as exact values. These diagnostic
runs provide no crossover timings and must not tune the selector on held-out errors.

Admission remains owned by `DOS_SUPPORT_TABLES`, `dos_translate.js`, `dos_run.js` and the
published calls. Roster/custom identity, numeric controls, hero talents, wizard/city effects,
request admission/order and spell modifiers all become these same records/calls. The sampler
adds no roster-specific exclusions or alternative admission. The scalar implementation is a
comparison for the C translation, not an independent game oracle.

| Path | Lowering and retained distinctions | Source to inspect |
|---|---|---|
| Participation/selection/refusal | Consume the published refusal and ranged selection; retain both prepared sides | `dos_run.js`, `dosClickContext` in `combat_phases.js` |
| Ordinary/First Strike/Haste | Simultaneous pending categories; signed per-category First Strike division; Negate First Strike; stored versus projected figures; reused fear and source restoration | `combat_state.js`, `combat.js`, `engine.js` |
| Fear/Black Sleep | Both native attacker/self-fear and defender-fear applications use the published target record count; sleep/automatic and repeat gates use the calls | `combat_fear_and_touch.js`, `combat_phases.js` |
| Conventional damage | Native hit/block thresholds, repeated defense at figure boundaries, Invulnerability; ordered shrinking Blur loop; automatic damage | `engine.js`, `dos_attack.js:BU_ProcessAttack` |
| Touch/healing | Poison, Stoning, Dispel Evil, Death Touch, Life Steal, Destruction; three categories; sequential native heal and positive-surplus restoration; pending damage survives healing | `combat_fear_and_touch.js`, `dos_attack.js:Battle_Unit_Heal`, `dos_run.js:dosRunLifeStealHeal` |
| Thrown/breath/gaze | Both gaze directions, independent kill loops, rolled/automatic strengths, touch riders, target HP and retained figures; Haste where published | `combat_special_attacks.js`, `combat_phases.js`, `combat.js` |
| Immolation/Wall of Fire | Area signed-word accumulation, front-figure debt, no-booking exits, retained target state at each call; immediate wall commit separate from pending attack damage | `dosSpellDamageDist`, `mom131CellApplyDamage` |
| Physical/magic ranged | Published distance/wall/targeting modifiers, touch/Immolation, resource-qualified Haste repeat; raw volley total before signed category booking | `dos_run.js:dosHasteRangedRepeat`, `combat_phases.js`, `combat.js` |

Initial damage is the port's regular starting damage. Healing's rebuilt non-HP fields are
stationary under the published own-unit context, as checked by `dosRunLifeStealHeal`; its
unread Gold_Hits field is not part of a combat cell. Source gaps remain the port's gaps.
For example, the all-special Multiple Gaze magnitude-127 audit input on either side halted
in preparation at the existing unresolved `Gold_Resist=-2` store (F398), before sampling.

## Arithmetic and allocation

The packed ABI, record state, HP, outcomes and intermediate damage use signed 64-bit integers.
Packing accepts safe whole numbers without the former 1,000,000-state/9,000,000-cap/16-bit-plan
restrictions. Native word stores and signed-byte figure stores are explicit. HP follows the
project's existing deviation; there is no sampler clamp of HP or uncapped rider damage.

The safety bounds come from executable port paths, not just the editable controls:

- `dos_translate.js` checks native row widths; record figures/strength/Poison_Strength are
  signed bytes. Current card figures are positive, at most nine; using 127 is conservative.
  `dosPrepareNativeUnit` rejects Damage Taken that leaves nonpositive remaining HP.
  Initial Extra_Hits is zero. `BU_Recompute_Hit_Points` applies fixed base modifiers before
  adding Extra_Hits. With current ranks and controls its base is below 512.
- `Combat_Effective_Resistance` starts at a signed byte and only adds bonuses;
  `BU_ProcessAttack`'s Life Steal modifier is minus the absolute signed special byte.
  One drain is consequently at most `10 + 128 + 128 = 266`.
- `mom131FirstStrikeFigures` returns a signed word: a positive attacking count is at most
  32767, even when pending categories wrapped. Its Haste repeat adds at most 127 restored
  figures. Including thrown and gaze, A makes at most `65534 + 4*127 = 66042` heal calls;
  B makes at most `3*127 = 381`. A Poison count is at most `32894*127`, within signed int32.
- Stored figures can be restored at most twice their maximum: once from the initial injury,
  and once after the only immediate commit, Wall of Fire. Every restoration episode raises
  HP by less than `HP/Max_Figures`; full-unit surplus adds at most the drain divided by that
  maximum. Thus HP is below `8*(baseHP + totalDrain/Max_Figures)`, conservatively below
  2^28 for supported cards. This also bounds conventional loops, kill products and raw
  category sums safely within int64 and exact integer-to-Number conversion.
- For mean-only chunks, the implementation checks a wider initial-state envelope and a
  damage cap of 1,000,000. At most 4096 samples keep total-damage squared sums below 2^53.
  Healing telescopes within each strike; at most five source strikes, 127 stored figures
  and the conservative HP bound keep its linear sums below 2^53 too. Other states use raw
  checked integers and BigInt accumulation instead. Final sums/products use BigInt; variances
  subtract exact integers before conversion, avoiding cancellation and diagnostic clamping.

The binomial directory holds up to 64 tables of at most 128 dice. Larger counts, an exhausted
cache, and counts not prebuilt for an unusual First Strike count use ordinary dice. Neither
limit restricts supported combat. Tables are reused for an unchanged packed plan and cache generation. A different plan or
external table reset rebuilds them deterministically; a fresh instance rebuilds the same
tables, so restoring RNG bytes preserves consumption without serializing tables.
Logical dice are accumulated exactly across chunks; the per-chunk C counter is reset without
changing generator state. The generic JavaScript RNG retains its dynamically populated cache
in its own checkpoints because that cache's insertion order can affect fallback selection.

Trace buffers account for the signed-word First Strike bound. Sessions limit traced batches
to four clicks and ordinary batches to 4096; total-budget size does not size a Wasm buffer.
Requested diagnostics can still exhaust host memory; allocation failure is explicit.

## Validation evidence and limits

The completion audit exercised 527 MoM 1.31 corpus fixtures and 276 generated custom cases:
all supported request/innate/wizard/bonus groups on both sides, shared-slot types, special
magnitudes 0/1/127/128/255, and numeric boundaries. Sixteen per-die samples per case produced
no scalar/Wasm differences in paired damage, histograms, moments, healing, drain or dice
counts. There were 35,994 native scalar-heal comparisons and 4,499 native Wasm trace-heal
comparisons without differences. Repeating with the default hybrid completed every case;
4,496 traced heals matched the native transition. Observed HP reached 597 and Extra_Hits 498;
Poison batches reached 1143. One oversized starting-damage input was unsupported; 1004
other-version fixtures were skipped; the two F398 preparation halts above were kept separate.

Four cases at 8193 samples matched exactly across uninterrupted execution, interleaved
sessions, JSON checkpoint restoration into a fresh instance, and mean-only versus raw
accumulation. Identity/checksum rejection, budgets above signed int32, 1143-die fallback,
and a saturated 64-table directory were exercised. JSF32 matched independent word/die
references for four seeds of 4096 draws each. Across 21 inspected tables, maximum measured
total-variation error was 7.68e-16 for table probabilities and 9.16e-15 after the 53-bit grid.

Eight is an implementation starting cutoff. A three-repeat, 10,000-sample smoke sweep at
cutoffs 0/8/16 showed mixed rankings across ordinary and Life Steal cells; it does not select
an optimum. These checks establish implementation/transition coverage, not statistical
validation of every combination. The canonical workload and statistical instrument above
provide mechanism coverage and finite-sample diagnostics; controlled crossover measurements
remain separate.

## Crossover timing instrument

`node tools/solver_crossover_study.js [repeats=2] [exactMilliseconds=1500]
[node|browser|all]` measures the canonical workload at 1,000, 10,000, 100,000 and
1,000,000 fixed samples. Node rotates method/count order and reverses cell order on the
second repeat. Exact calls use the production `resolveCombat(..., {outputMode:'means'})`
in a native worker realm, with a fresh realm for each cold cell and an immediate same-input
warm call. Its internal setup remains inside solve time because the production API does not
expose a separate lowering step. Worker source loading and shared card preparation are
reported separately. The optional workload foundation argument supplies that native realm;
it does not change cell definitions or membership.

Sampling times include lowering, session construction, bounded advancement/checkpoint work
and result extraction. Fresh Wasm instances measure cold tables; immediate same-plan calls
measure table reuse. Compilation/instantiation, kernel time and distribution preparation are
separate fields. Warm results are conditional on a completed cold exact call. A solve-start
message arms the interruptible exact bound; a timeout is recorded as a lower bound, never a
completed timing. No exact-result cache is consulted.

The browser companion runs the same CommonJS sampling/session implementations in two
persistent Chrome workers. Its synchronous SHA-256 adapter supplies the session checkpoint
API; source/membership and binary-hash checks precede timing. Each pass dynamically schedules
all canonical cells, reusing real exact caches across cells and rebuilding sampler tables
when the packed plan changes. Wall time includes worker startup, input preparation,
serialization and dispatch, but excludes writing observations. This is a matrix-like queue
of the canonical cells, not a rectangular roster Cartesian product or UI-render timing.

JSONL observations go to the OS temporary path printed on launch, with calculation-source,
instrument-source, input, kernel, environment and workload identities. Repeats always measure
anew; cached observations are for later analysis. `fit` and `held-out` labels remain explicit;
held-out timings must not tune a selector. Per-cell distributions and summed workload lower
bounds are emitted separately from browser matrix wall times. The instrument makes no
shipping change and uses no uncertainty-based stopping.

## Frozen experimental selector

`tools/solver_selector.js:select(model, prepared, samples)` consumes the sampler's
`prepareInput` result and the frozen `tools/solver_selector_model.json`. It returns the
method and leaf cost estimates for the four crossover counts. Those estimates summarize
fit observations; they are not timing bounds for a new cell. Names, IDs and sampled
outcomes are absent from the feature vector. Unsupported input still fails in preparation.
Refused clicks and conservatively recognized deterministic plans always use exact.

`node tools/solver_selector_study.js fit <browser-crossover.jsonl> <new-model.json>`
fits cost-sensitive trees using only the canonical fit partition, with fixed maximum depth
four and minimum leaf size four. Exact-censored leaves choose sampling; their exact cost
estimate averages completed costs and censoring lower bounds. The fit refuses to overwrite
a model. `evaluate` with the same arguments reads the frozen model and reports both
partitions without changing it. Source, workload, kernel and prepared-input identities
are checked. Replacing the model requires a new evaluation; the held-out timings cannot
be used to choose that replacement. Training means are not cross-validation results.

`node tools/solver_selector_browser.js [model.json] [repeats=2] [exactMilliseconds=1500]`
measures the frozen rule alongside all-exact and all-sampled baselines using the crossover
worker queue. Per-cell records separate selector lowering and decision time; lowering is
reused by sampling, and both costs enter the selected total and matrix wall time. Exact
internal setup remains inside solve time. Worker startup, shared card preparation and
dispatch are included in matrix latency. Compilation is reported outside that latency.
The all-sampled baseline also samples deterministic cells; the selected path preserves
them exactly. The fixed count applies only to cells assigned sampling.

There is no runtime exact-work fallback. The fit rule routes every observed censored
exact case to sampling, so a fallback was not needed to bound those selections. The
external exact timeout remains a measurement watchdog: a timeout marks incomplete work,
including a failed selection if one occurs, without silently switching solvers. A
previously unseen difficult cell can still defeat the predictor. Shallow leaves can
also unnecessarily sample cheap cells: at one million samples the fit's First Strike
leaf does this for Paladins. Sampling those cells remains an accuracy cost as well as
a latency cost, measured by `tools/solver_matrix_uncertainty.js`.

The frozen model was fitted on 142 cells, then evaluated unchanged on the 16 held-out
cells. Chrome 154 on the recorded i5-9400F, two workers, two repeats over all 158 cells:

| Fixed samples | Selected queue seconds | All-sampled seconds | Held-out observed regret, summed ms |
|---|---:|---:|---:|
| 1,000 | 1.401–1.429 | 1.413–1.468 | 0.45 |
| 10,000 | 1.597–1.620 | 1.766–1.780 | 58.35 |
| 100,000 | 2.283–2.335 | 4.526–4.912 | 4.95 |
| 1,000,000 | 4.261–4.569 | 31.984–32.326 | 0 |

Regret uses the original crossover's mean per-cell costs versus its faster observed
method, not a second tuning pass or a wall-time oracle. At 10,000, held-out Gorgon/Fear
and Hydra/Blur chose exact and lost 28.45 and 16.5 ms respectively. Fit-partition regret
was 9.8/19.35/132.65/772 ms across the four counts; the million-sample tree unnecessarily
sampled three completed exact cases. All selected queue runs completed, preserving ten
deterministic cells. The 1,264 selected outputs exactly matched their corresponding
baseline method/seed outputs. All-exact instead censored five cells per repeat: its
6.635–7.165 seconds is bounded-attempt latency, not an all-exact completion result.

Mean decision overhead was 3.65–4.50 ms per queue, plus 9.65–11.25 ms selector lowering;
shared card preparation consumed 2.29–2.35 seconds summed across workers. Startup took
about 150–194 ms. Preparation dominates the low-count queue; two repeats do not establish
a useful speed advantage at 1,000. These are finite canonical queue results, not arbitrary
roster matrices, UI timings or guarantees on unfamiliar feature combinations.

The model stores training provenance and membership hashes. Frozen model SHA-256 is
`121f720ad59036157b2e669cf02601b3e056e88ccb97c27c057b9abb1b9dc3a0` (canonical compact JSON).
Raw observations are OS-temp `solver-selector-browser-1791061661169.jsonl`; the training
observations are named and hashed in the model. The JSONL retains per-cell setup/selection
times, measured method, means, seeds through repeat protocol, and matrix wall times.

## Matrix deadline measurements

`node tools/matrix_deadline_study.js 20,30,60 2` measured complete 184×184 MoM 1.31
melee matrices in Chrome 154 on an i5-9400F with six fresh workers per pass. The second
repeat reversed deadline order. Mean elapsed seconds, including preparation and rendering:

| Exact deadline | No enchantments | Haste on both sides | Combined |
|---|---:|---:|---:|
| 20 ms | 14.06 | 27.96 | 42.02 |
| 30 ms | 13.38 | 26.40 | 39.79 |
| 60 ms | 14.25 | 24.29 | 38.54 |

The 60 ms default minimizes the measured combined time. A preceding one-pass sweep tested
10, 20, 50 and 100 ms; its combined times were 49.25, 37.00, 40.35 and 40.01 seconds,
respectively. The disagreement at 20 ms illustrates run-to-run variation; these measurements
do not establish a universal optimum. The 60 ms runs sampled 156–157 unenchanted and
262–274 Haste cells, out of 25,600 supported cells per pass. Unsupported cells stayed unsupported.
The exact-only reference was 16.37 seconds unenchanted and 503.83 seconds with Haste.

Cancellation is cooperative, not a hard real-time bound: checkpoints, scheduling and garbage
collection can overshoot the deadline. The instrument logs attempted exact time and sampling
time separately, including every fallback. Raw logs are the OS-temp JSONL files
`matrix-deadlines-1791068747672.jsonl` and `matrix-deadlines-1791068999716.jsonl`; their rows
identify the full per-cell JSON files. Sampling uses its fixed budget, not an uncertainty cutoff.

## Full-matrix production baseline (F621)

`node tools/matrix_profile.js acceptance` freezes six MoM 1.31 workloads on production
source `e6a8b8de82a916ade590e7a83432df9e4517da2c`: unenchanted; Haste on both sides;
and attacker Haste + Flame Blade against defender Bless + Stone Skin. Each runs melee and
ranged (distance 2), with the complete roster and selected custom-card rows. Each case
uses a fresh page, then closes and recalculates the matrix in that page with new workers;
neither run reuses completed matrix cells. The default 60 ms exact deadline and 100,000
samples per aborted cell are unchanged. Inputs and coverage are in each profile's
`properties` and `cellCoverage` fields.

Measured 2026-10-04 on an Intel i5-9400F, Chrome 154.0.8037.93, six workers. Time is
from Calculate until the full table is rendered and two animation frames have passed.
Fresh-page navigation, measured separately, was 599–676 ms. The cold and same-page
times below are independent complete calculations, not cached renders.

| Matrix | Cells | Fresh / same-page (s) | Exact / sampled | Unsupported / refused |
|---|---:|---:|---:|---:|
| Melee, unenchanted | 184×184 | 14.08 / 13.05 | 25,449 / 151 | 8,256 / 2,955 |
| Melee, Haste | 184×184 | 23.68 / 21.93 | 25,342–25,358 / 242–258 | 8,256 / 2,955 |
| Melee, mixed | 184×184 | 23.90 / 22.56 | 25,301–25,331 / 269–299 | 8,256 / 2,955 |
| Ranged, unenchanted | 82×184 | 4.74 / 4.67 | 9,280 / 0 | 5,808 / 673 |
| Ranged, Haste | 82×184 | 4.90 / 4.84 | 9,280 / 0 | 5,808 / 673 |
| Ranged, mixed | 82×184 | 5.18 / 5.05 | 9,280 / 0 | 5,808 / 673 |

Refused cells are a subset of calculated cells, not additional omitted cells. The
unsupported count is unchanged by the enchantments. The comparable profiles, including
all timing categories and case properties, are in `Reference docs/Matrix performance baseline.json`.

For the fresh melee runs, main-thread preparation took 1.13–1.18 s, worker-startup
elapsed time 2.26–2.52 s, and table rendering 0.17–0.19 s. Summed across six workers,
successful exact work took 21.1 / 54.9 / 53.8 s (unenchanted / Haste / mixed), aborted
exact work 9.3 / 15.8 / 18.5 s, and fallback sampling 9.6 / 26.5 / 28.7 s. Worker
import and prepared-state restore were 0.92–1.07 s and 2.25–3.49 s summed. Main-thread
`postMessage` calls cost 1.05–1.61 s summed across workers; time between posting and
receiving outside worker handlers cost 0.65–2.24 s summed. Lazy sampler WASM initialization was
9–32 ms summed when fallback ran. These summed categories overlap across workers and
must not be added to the elapsed time.
