# MoM 1.31 compact exact solver design

This began as the F624 prototype design for matrix `outputMode: 'means'`. The
native engine module (`native/engine.c`) implements the frontier
for MoM 1.31 matrix cells; `resolveCombat` remains the reference, and
`tools/matrix_native_parity.js` compares the two. The page's card still resolves through
the reference path. The module runs the same phase sequence once more into a card sink
(`native/card_sink.c`, `native_card_resolve`), which publishes the card's totals, phase
marginals, destroyed probabilities, categories, Life Steal, each phase's rider histograms, the
Cause Fear figures removed and the flags its labels are built from (`Calculator/card_labels.js`),
beside its click's `BU_AttackTarget` calls (`AttackTarget`) and their trace, from which
`dosNativeCardResolve` decodes the click's calls, refusal, exchange and the riders' hover chains;
`tools/native_card_parity.js` compares the whole result with `resolveCombat` and
`portResolvePrepared`. The study sections below measured a
JavaScript implementation, `Calculator/combat_compact_frontier.js`, since deleted;
they record their measured scopes, not current production coverage.
The native module keeps the solver's buffers in an arena emptied before each cell
(`native/arena.c`); it has no byte budget, and its capacity abort is linear memory
that cannot grow. Its statuses are `DOS_NATIVE_STATUS`
(`Calculator/dos_native.js`). A cell whose solve aborts is sampled from the same
plan in the same module (`native/plan_sample.c`).

## Boundary and combat plan

`portPrepareCards` / `portResolvePrepared` retain card translation, request order,
write traces, support checks and per-unit preparation in JavaScript. For a supported
pair, compile one numeric plan from `dosClickContext(a, b, dosClickIsRanged(a), false)`.
Reuse `prepareCombatSample`'s (`tools/sampler_projection.js`) extraction of side records, hit/block probabilities,
touch gates, area spells, Haste gates, Fear, First Strike and refusal. Do not use the
sampler's packed input as an opaque exact-solver ABI: the exact plan needs explicit
phase order, conditional source-state reads, and a reached-support-gap channel.

A plan has a version/schema word; two immutable side descriptors (initial ten-field
cells, maximum figures, initial remaining HP, prepared healing-source identity); six
fixed attack descriptors in sampler order (melee, counter, thrown, A gaze, B gaze,
ranged volley); a Wall of Fire descriptor; and flags for range, active phases,
First Strike, Haste, Fear and refusal. An attack descriptor carries integer strength,
defense, Invulnerability and category ids, probabilities as integer numerators over
512, touch/resistance/area parameters and native repeat/reread gates. Optional calls
have an explicit presence bit. Keep geometry, admission and explanation strings in
the JavaScript wrapper, not in the numeric kernel. Preparation of a plan must not
silently convert a refused or unsupported click to an active one. The intended
boundary is `compileMom131ExactPlan(preparedPair)` returning a tagged plan or the
existing prepared refusal/support gap, followed by
`solveMom131ExactMeans(plan, { deadline, shouldCancel, maxArenaBytes })`. F624's
ordinary-melee subset reports `notHandled` for any additional active mechanism;
the caller runs the reference exact solver for that case until later rows implement
it. The capability check is performed before any numeric result is published.

Each side cell is ten integer scalars, in this order: record `damage[0..2]`,
`front_figure_damage`, `Cur_Figures`, `Extra_Hits`, `hits`, then pending damage[0..2].
The healing-source descriptor is immutable plan data, referenced by side, rather
than copied into every state. Use exact integer values in both candidates: a JS
numeric arena may store safe integers in `Float64Array`; WASM may use signed 64-bit
slots. Assert conversion range and native field widths at the boundary. Perform
the port's explicit signed-word operations at their original sites. The approved
unwrapped `hits`, `Extra_Hits` and front-damage fields stay unwrapped. A packed hash
selects candidates only; equality compares every retained scalar.

## Sparse frontier and probability

Use two reusable frontier arenas, alternating at phase boundaries. A row holds both
ten-field side cells, probability mass as binary64, and a handle to a conditional
history of each side's click damage. Add a retained sampled figure count only for
the Haste/Fear continuation that rereads that count. Intern a row by all native cell
fields and any retained count; keep the probability and output histories conditional
on that identity. Merge identical histories by summing mass. Neither total pending
damage nor displayed remaining HP is an equality key. Figure counts otherwise come
from the native cell at the specific call entry.

For means, keep each side's conditional scalar damage history as sparse
`(signed accumulated damage, mass)` entries, or an equivalent conditional terminal
kernel. Each pending-category addition contributes the change in the three stored
pending words after native narrowing; immediate Wall of Fire contributes its own
damage. A row's history masses sum to its row mass. The published contribution is
`min(max(0, accumulated damage), initial remaining HP)` at the terminal boundary;
the uncapped mean is not a substitute. Phase distributions, rider labels, raw drain
and healed-HP output histories are omitted; the card run carries the raw drain and
healed-HP histories too, and tallies each strike's riders as its components are built. Native categories, pending words and
healed records remain. Branch probabilities multiply exactly as the current kernels
do; no pruning, quantization, sampling, or probability threshold is allowed.
Track total frontier mass and reject nonfinite/negative mass or a final mass outside
the current PMF tolerance (1e-9). Deterministic merge order and stable accumulation
should be used for JS/WASM comparison; small floating-point roundoff is acceptable,
lost branches are not.

Run calls in `resolveCombat` order. Apply Wall of Fire to A's record immediately.
For First Strike, use the per-category pending division and retain its Fear sample
through the repeat. For ordinary melee, compute the counter first; its pending damage
does not alter A's simultaneous strike, while counter healing can alter B's target
record. After the last native cross-side read, evaluate the two terminal expectations
separately. Validate each reached native application on both sides, including paths
whose opposite-side damage product was factored away; a reached division by zero must
still become unsupported. A ranged volley may project to B's capped mean only after
its final native validation.

## Storage and bounds

Start F624 with a per-worker reusable **64 MiB** exact arena budget, including both
frontiers, conditional histories, hash tables and temporary attack rows. Count bytes
before growing any buffer; double capacities only within the budget and reject a
growth that crosses it. This is a resource bound for the prototype, to be measured
and retuned with peak bytes and fallback counts, not a correctness cutoff. Keep
plan buffers separate and bounded by validated descriptor lengths. Reuse arenas
between cells but clear generation tables so no earlier cell's mass or source
identity can survive. Never truncate a frontier, probability distribution, native
integer or history to fit. If integer magnitude exceeds the chosen JS/WASM exact
representation, treat that candidate as unable to execute the cell and route it
through the reference/fallback path; do not clamp or wrap beyond native arithmetic.

The kernel returns one tagged result:

| Tag | Payload and handling |
|---|---|
| `exact` | Two capped means and the two initial remaining-HP caps. Publish only after final mass and support validation. |
| `refused` | Engine refusal reason and two zero means, matching the prepared click. |
| `unsupported` | The reached engine/support-gap reason; no numeric result and no sampling substitution. |
| `notHandled` | The prototype does not yet cover an active mechanism; run the reference exact solver, without publishing the prototype's partial work. |
| `aborted` | `deadline`, `cancelled` or `arenaLimit`, with no partial means. Deadline and arena exhaustion can trigger the fixed 100,000-sample fallback; cancellation discards the cell and batch. |

Programming faults, invalid numeric plans and unexpected native arithmetic are
errors, not `unsupported` or `aborted`. Check deadline/cancel before execution,
periodically inside every branch expansion and native heal loop, and before
publication. F624 can use a synchronous checked prototype; F628 must make worker
cancel observable during long execution (bounded chunks/yields or termination with
clean worker replacement). On any abort, discard both working frontiers and reset
the arena generation before the next cell. The fallback reuses the same prepared
pair and preserves its deterministic seed and approximation indicator.

## Shared deterministic transitions

`Calculator/engine.js` is the canonical JavaScript home for MoM 1.31 cell
application, first-strike figures and signed-word helpers; `Calculator/dos_run.js`
owns the native Life Steal record transition. `Calculator/combat_state.js` owns
pending category booking and click-damage history. The sampler's
`native/sampler.c` is a separate numeric port. Before sharing transition
logic, isolate the pure operations and compare their complete record outputs and
support gaps with the existing port and sampler. A WASM prototype may translate
those operations, with the JavaScript port as its behavior reference. Keep
the plan compiler and explanations in JavaScript; place a selected compact solver
beside combat resolution, with the script manifest as its sole source list. The
F624 comparison must measure ordinary melee parity, allocation and cold/warm
browser cost before choosing JavaScript or WASM.

## F624 measured direction

The retired F624 compiler accepted ordinary MoM 1.31
melee with no preceding active phase, Haste, First Strike, Fear or touch/area rider.
It returns `notHandled` for those mechanisms. Both candidate terminals use separate
damage PMFs, native pending-word arithmetic, starting-HP caps and reached native
application validation. The full solver remains the reference. The JavaScript
prototype was selected for extension; the WASM terminal provides no measured end-to-end benefit
at this boundary and adds a separate binary and instance.

On 2026-10-04, Chrome 154 on the i5-9400F, the complete unenchanted 184×184 melee
matrix had 8,428 eligible cells, 14,217 `notHandled`, 2,955 refused and 8,256
unsupported. Both terminals matched current exact means on all 8,428 eligible
cells within 1.1e-14. Single-page, single-thread sums over those eligible cells:
reference 1.99 s, plan compilation 0.56 s, JS terminal 0.015 s, WASM terminal
0.014 s; WASM instantiation took 15 ms and its linear memory was 1.06 MiB.
This is a kernel comparison, not a new six-worker full-matrix latency measurement;
the comparable production baseline is in `Sampler coverage.md` and
`Matrix performance baseline.json`. First eligible call after page load took about
0.2 ms to compile, 0.1 ms in JS and 0.3 ms in WASM at Chrome's 0.1 ms clock
resolution; immediate repeat took about 0.1 ms to compile and less than one clock
tick in either terminal. Node heap sampling over 1,000 repeated single-figure
clicks measured 99.2 MB of reference allocation, 29.9 MB for compile+JS and
28.2 MB for compile+WASM. These are sampled cumulative bytes, not retained heap.

## F625 measured direction

The retired F625 study handled First Strike, Haste and Fear when no
touch/healing, earlier active phase or other special attack is present. It keeps
native pending categories and conditional figure counts through First Strike and
reuses its Fear sample for the Haste repeat. The counter and later strike have
separate terminal expectations only after their last cross-side read. Other active
mechanisms still return `notHandled`.

The F625 comparison covered 34 selected
fixture and bounded generated cases. All final means matched within 2.7e-15;
12 First Strike cases also matched post-strike native cell probabilities exactly.
In Chrome 154 on the i5-9400F, the complete 184×184 melee matrices matched the
reference on every compact-eligible cell. Default settings had 8,428 ordinary and
837 sequence cells; Haste on both sides had 9,265 sequence cells; mixed settings
had 9,678. The maximum mean difference across the three matrices was 9.3e-14.
The single-page compact resolution sums versus reference sums were 0.21 versus
2.95 s (default), 1.73 versus 9.21 s (Haste), and 2.02 versus 9.53 s (mixed).
These measurements exclude preparation, query, rendering and worker dispatch;
they do not establish end-to-end latency. Unsupported/refused cells remained
8,256/2,955 per matrix, and `notHandled` remained 13,380/13,380/12,967.

## F626 unified non-healing frontier

The compact solver compiled the prepared native calls into
one non-healing frontier. It retains both native cells, including three pending
damage categories per side, and conditional signed click-damage histories.
Thrown/breath, both gaze directions and Wall of Fire run in native order.
First Strike retains its Fear sample through Haste; counter and melee keep
their simultaneous source reads. After the last cross-side read, each terminal
mean is integrated separately. A placed Life Steal rider returns `notHandled`.
The earlier branch-specific studies were retired after this path matched them.

The selected fixture/profile and generated comparison covered 512 plans with
zero final-mean differences above 1e-9, 35 `notHandled` Life Steal plans and
13 refusals. Twelve combined-opening cases matched the reference at every
opening boundary in native paired-cell mass and both conditional signed
damage histories. In Chrome 154 on the i5-9400F, three 184×184 melee matrices
matched the reference in every compact-eligible cell: 22,099 default, 22,099
Haste and 22,090 mixed. Maximum mean differences were 3.55e-14, 1.12e-12
and 1.57e-12. Single-page compact resolution sums versus reference sums were
12.02/12.32 s, 33.67/37.45 s and 35.08/44.97 s respectively. Preparation,
query, rendering and worker dispatch are excluded. Peak logical frontier
accounting was below 0.75 MiB in all three matrices; it is not a measurement
or guarantee of actual JavaScript heap consumption. A separate default-matrix
browser sweep sampled Chrome's whole-page `usedJSHeapSize` at 40.8 MB before
the matchup loop and up to 224.0 MB during the interleaved compact/reference
loop. That measures both solvers, retained caches and page state together;
it cannot establish a per-worker 64 MiB physical heap bound.

## F627 healing continuations

The unified frontier now carries each Life Steal outcome's source record before
booking target damage. Its equality key includes both complete native cells and,
until a First Strike Haste repeat, the original figure count and Fear sample.
The terminal counter groups outcomes by its healed B record; A's later strike
reads that record, while its damage to B and the counter's pending damage to A
remain separate. Reached native applications are checked on both sides,
including the case where A's strike heals its record before counter damage is
validated. The phase builders continue to call the port's native heal transition,
so the approved unwrapped HP fields and native widths come from that single
implementation.

The headless comparison covered 555 frontier plans and 13 refusals, including
the MoM 1.31 executable-backed Life Steal fixtures and eight generated healing
combinations. Every completed final mean matched the current JS port within
4.9e-13. Twelve opening-boundary comparisons matched the paired native cell
and conditional damage-history masses at each common boundary, including two
Life Steal cases. Deadline, cancellation and arena limits return tagged aborts
without partial means. The 64 MiB arena accounting remains a logical estimate,
not a physical JavaScript heap limit.

## F628 worker integration

The matrix worker calls the compact solver for supported MoM 1.31 cells and
samples exactly 100,000 complete clicks on a deadline or arena abort. It keeps
the prepared pair for both paths, derives the same deterministic sample seed,
and marks sampled cells in the table and CSV. A new matrix calculation
terminates the previous workers; only a complete run publishes the cache.

Chrome completed the full default, Haste and mixed melee and ranged matrices,
each on a fresh page and a same-page repeat (12 runs). A 60 ms bounded
reference comparison of the three melee matrices matched 22,545 / 22,436 /
22,484 compact exact cells; its maximum mean differences were 1.5e-14 /
1.5e-12 / 8.5e-13. It skipped 100 / 209 / 161 cells where the compact attempt
aborted, so it does not establish all-exact full-matrix parity. The production
workloads completed those cells with the fixed-count fallback. The scoped page
suite passed 66 checks with six other-version cases paused.
