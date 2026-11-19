# CoM2 matrix solve: design for a cheaper `ApplyAttack` kernel

Reference tier, not binding. Measured on 2026-11-18 at `90b64b16`, six cores, with scratch instruments
that are not kept. Nothing here changes an engine rule: every option computes the same
distributions, and only the arithmetic that builds them changes.

## Where the time goes

The matrix as a whole, after Phase 1, is under *Outside the kernel* below. Before Phase 1, a CPU
profile of one worker in Node, built without inlining, split the CoM2 exact solve of the default
melee matrix (1,964 ms serial):

| Part | ms | Share |
|---|---|---|
| Strike tables (`strike_table_reach`, mostly `strike_from`) | ~620 | 32% |
| `ApplyAttack_outcomes`' own loops: the front-figure chain and the outcome assembly | ~630 | 32% |
| Outcome hashing (`call_add`) | ~165 | 8% |
| The exchange's own loops and the closing recalculation | ~190 | 10% |

The exchange's per-melee-outcome loop (`exchange_row`, `native/caster/terminal.c`) is not the cost:
without First Strike or a heal, the counterattack's cache key is the same for every melee outcome,
and it is solved once per row. With Haste on both sides (Node, five workers), the CoM2 cells cost
~1.25 times MoM 1.31's.

Counts over the whole default melee matrix (25,281 cells):

| | Built | Distinct |
|---|---|---|
| Strike tables | 44,414 | 4,314 |
| Call-outcome lists (`ApplyAttack_outcomes` on the means' run) | 102,852 | 30,689 |
| Strike transitions, over all tables | 16,569,447 | 3,029,319 distinct (inc, top') pairs per front figure |

The tables average 4.3 defence dice, an `HpPerFigure` of 7.2 and a first-strike `dmax` of 6.3.

## Cause: duplicate transitions

`strike_from` (`native/caster/frontier_steps.c`) appends one transition per (block count `b`, spill
count `s`, remainder `r`) for each spilling `dam2` `d`. For one front figure `t`, the damage a spill
transition adds is `offset + hp − t + s·hp + r`, and it leaves `topfdam` `r`; neither depends on `d`
or `b`. So each distinct transition is appended once per (d, b) that reaches it, 5.5 times on average.
The chain (`ApplyAttack_outcomes`' figure loop) applies every copy to every live (front figure,
TotalDamage) state, for every figure.

## Phase 1: merged transitions, built from the spill excess

For front figure `t` and `dam2` `d` with `d + t > hp`, write the excess `e = d + t − hp` (1..dmax).
After the first spill, the strike continues as the spill grid `g` from `max(0, e − b − inv)`, so:

- `X_e(s, r) = Σ_b block[b] · g[max(0, e − b − inv)](s, r)`, for e in 1..dmax, built once per table
  in O(dmax · def_dice · (spills+1)(hp+1)).
- From `t`: the no-spill transitions `d ≤ hp − t` (inc `offset + d`, top' `d`, probability
  `first[d]`), and the spill transitions `Z_t(s, r) = Σ_{d > hp−t} first[d] · X_{d+t−hp}(s, r)`
  (inc `offset + hp − t + s·hp + r`, top' `r`). A no-spill pair has `inc − top' = offset` and a
  spill pair `offset + hp − t + s·hp`, so the two meet only at `t = hp`, where `d = 0` and
  `(s, r) = (0, 0)` merge.
- A row whose front figure lies outside 0..hp (`kernel.row_trans`) takes the same form, with `X`
  built for its larger excesses.

This builds the merged table directly, so both its construction and every chain step shrink. The
chain and its outcomes are unchanged in shape; only the order of floating-point additions changes,
so results agree to rounding, not bit for bit.

A quicker alternative merges duplicates after `strike_from` builds them. It cuts the chain the same
way but keeps the table's build cost. The excess form is about as small a change and removes both.

Implemented (F911) in `excess_build` and `strike_from`. The spill grid `g` is kept per table
(`StrikeTable.spill`), since the row's `X` is built from its own table's `g`. An excess the old
loop refused (a nonzero block leaving more than `dmax`) is refused from the smallest nonzero block
count, `block_min`. Measured with `tools/matrix_native_digest.js`, CoM2 melee workloads fell by
15–20% (default ~1,410 to ~1,170 ms, Bless ~820 to ~670, Haste ~1,420 to ~1,190); ranged by ~10%.
Every cell is within 2.5e-15 relative of the F910 baseline.

## Phase 2: a kernel cache that outlives the cell

Every strike table and call-outcome list is a function of the call's descriptor (`ApplyAttackCall`)
and a few row reads. They are rebuilt in every cell because the arena (`native/common/arena.c`) is
emptied before each one.

- **Explicit kernel input.** `ApplyAttack_outcomes` reads, besides its descriptor: the target's
  `HpPerFigure` (`row_side`), `figs`, `TopFigureDamage` of the target, `LivingFigures` where a gaze or
  Immolation reads it, Immolation's outcomes, the part, and for a healing call the attacker's row
  words and the row constants `Combatheal` reads. Gather them into one struct that the kernel reads
  and nothing else, so that the cache key is that struct, whole. An input left out of the key is
  then a compile error, not a silent wrong cell.
- **A pinned region.** It is a fixed budget per module instance, kept across arena resets as the
  trace's block already is (`arena_pinned_end`). An entry keyed by its whole input stays valid
  across matrices, so the region is emptied only when full, or when a larger input reservation
  reaches it. The card's run does not use it.
- **Tiled batches.** The page deals 16-cell batches by linear index (`MATRIX_CELL_BATCH_SIZE`,
  `Calculator/ui_matrix.js`). 4 × 4 tiles (four attackers by four defenders) keep more of each worker's
  keys warm.

Simulated on the measured keys, with five workers and output size as the measure of work (before
Phase 1):

| Melee | Strike-table work saved | Call-outcome work saved |
|---|---|---|
| Linear 16, no cache bound | 47% | 26% |
| Tile 4 × 4, 16 MB per worker | 40% | 24% |
| Tile 4 × 4, 8 MB per worker | 35% | 21% |

Ranged, tile 4 × 4 at 16 MB: 39% and 51%. The builds that repeat are mostly the small ones. After
Phase 1 the tables are cheaper, so the cache's value is to be measured again before it is built.
Phase 2's results are bit-identical to the uncached solve.

Tried after Phase 1 (F912, not committed). The cache was built with the explicit input split into a
per-step and a per-row struct, held padding-free by `-Wpadded` as an error, in a 16 MB kept arena
block with linear batches. It was bit-identical. It cut the kernel's own time by about 12%: about
45% of the lookups the run's cache missed were found in it, but mostly small lists. The CoM2
melee workloads changed by about 2%, within run noise. The digest's `elapsedMs` includes its trace
hook and fresh workers per workload, so it cannot show reuse across matrices, which the page's
pooled workers would have. Warm, the kernel is ~45% of worker CPU (*Outside the kernel*), so a 12%
cut of it is ~5% of the matrix's worker CPU.

## Phase 3 (only if measured worth it): dense single-kind outcomes

A call with one damage kind and no heal has one outcome per TotalDamage value, yet each is hashed
into the call table (`call_add`, 8%) as a full `CallOutcome` of 13 words. Such calls could return a
dense array over the total, which the exchange's consumers (`damage_part_loss`, `outcomes_totals`)
already reduce to.

## Outside the kernel

Measured 2026-11-19 at `7d4ca38a` with the user's uncommitted edits to six page and translation
sources, default melee matrix, five workers, warm (pooled workers, second and later matrices).

On the page (Chrome, `tools/matrix_profile.js <version> melee default warm`, run 2, two runs for
CoM2), in ms; summed is over workers:

| | Total | Preparation wall / summed | Cells wall / summed | Solve | Plan or pair | Keep |
|---|---|---|---|---|---|---|
| CoM2 1.05.11 | 931–986 | 125–132 / 581–600 | 512–571 / 1,713–1,925 | 1,469–1,653 | 71–80 | 16–17 |
| MoM 1.31 | 642 | 83 / 174 | 314 / 654 | 447 | 27 | — |

Worker CPU per matrix in Node (`node --cpu-prof` over `runMatrixWorkload`, which profiles the
`worker_threads`; samples of three warm matrices, divided by three; shipped `-O3` build). The
kernel is `click_call_part` inclusive: the call cache lookup, `ApplyAttack_outcomes`, its strike
tables and `call_add`.

| CoM2, ms summed | | MoM 1.31, ms summed | |
|---|---|---|---|
| **Preparation** | **574** | **Preparation** | **137** |
| translation (`casterPreparationInput`) | 213 | translation (`dosPreparationInput`) | 53 |
| of it `casterRequestMarked` | 102 | | |
| input packing (`nativePack`) | 77 | input packing | 17 |
| `native_prepare_unit` | 167 | `native_prepare_unit` | 4 |
| key re-pack (`casterPackedUnit`) | 64 | state readback | 52 |
| reads, outcomes, wrappers | 53 | records, wrappers | 11 |
| **Cells** | **1,404** | **Cells** | **676** |
| kernel | 941 | solve (`native_plan_solve`) | 404 |
| of it `call_add` / strike tables | 168 / 169 | | |
| exchange's counter cache lookup (`cache_find`) | 79 | | |
| closing `closing_hp`: own (hash, compare, copy) | 78 | | |
| closing `RecalculateUnits` (of it `record_put_origin`) | 32 (16) | | |
| `Dealdamage` | 32 | | |
| exchange loops and the rest of the solve | 132 | | |
| plan (`native_click_plan`) | 60 | pair (native 23, JS reads 157) | 180 |
| keep (inside the JS per cell) | ~1 | | |
| JS per cell (`casterNativeMatrixCell`, `nativeCall`) | 50 | JS per cell | 92 |
| **Handler and messaging** | **69** | **Handler and messaging** | **83** |
| **Worker CPU** | **2,076** | **Worker CPU** | **932** |

- The closing recalculation is cached (`closing_hp`, `native/caster/terminal.c`): its
  `RecalculateUnits` is 2% of worker CPU, less than the cache's own hashing and compare. A build
  without inlining puts `call_clear`, which zeroes the whole call table per kernel call, at 3.5%.
- Node and Chrome agree on preparation (each part within ~10%). Chrome's solve is 15–25% above
  Node's, and its keep (16 ms for 50,562 calls) is mostly the profiler's per-call timing, which
  Node's sampled 1 ms does not carry.
- Since F917 a CoM2 cells request runs its cells in one export (`native_click_matrix_cells`,
  `native/caster/matrix.c`). Measured 2026-11-19 on the page (run 2, three runs each, alternated,
  under unrelated background load): cells handler less its native calls, summed, 168–188 ms
  before and 86–105 after; cells handler 1,883–2,043 before and 1,931–2,281 after, wall 472–525
  and 486–623, both dominated by the solve's noise under the load.
- Since F918 a DOS cells request does the same (`native_plan_matrix_cells`, `native/plan_matrix.c`).
  Measured 2026-11-19 on the page, MoM 1.31 default melee warm (run 2, three runs each,
  alternated, under unrelated background load): cells handler less its native calls, summed,
  190–242 ms before and 100–103 after; cells handler 770–925 before and 664–848 after, wall
  322–418 and 285–370.
- CoM2's preparation is mostly JS: its native run is 29%. Since F916, `casterRequestMarked`
  (`Calculator/caster_translate.js`) finds a key's def through a map, and `casterPackedUnit`
  hashes the input bytes `casterNativeRun` packed. Measured 2026-11-19 on the page (run 2,
  three runs each, alternated, under unrelated background load): prepare handler 728–746 ms summed
  before, 490–538 after; preparation wall 174–187 before, 121–135 after.

**Next change:** the largest remaining part is the kernel, where Phase 3 removes `call_add` and
`call_clear` (~11% of worker CPU, estimated).

## Validation

- `npm test`: the fixture corpus at 0.002 and the families, for the card.
- Every phase: every cell of the CoM2 matrix compared against a pre-change baseline across the
  default, Haste and Bless workloads, melee and ranged: exact for Phase 2, relative 1e-9 for Phases 1
  and 3: `tools/matrix_native_digest.js --version com2_1.05.11`, with `--compare` and, for 1e-9,
  `--tolerance 1e-9`.

## Cost

About four subtasks: Phase 1 (one); the explicit kernel input with its cache and pinned region
(one); tiled batches (one); the CoM2 digest instrument, which Phases 1 and 2 both need, first (one).
Phase 3 is decided after Phase 2 is measured.
