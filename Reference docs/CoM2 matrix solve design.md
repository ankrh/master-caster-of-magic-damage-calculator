# CoM2 matrix solve: design for a cheaper `ApplyAttack` kernel

Reference tier, not binding. Measured on 2026-11-18 at `90b64b16`, six cores, with scratch instruments
that are not kept. Nothing here changes an engine rule: every option computes the same
distributions, and only the arithmetic that builds them changes.

## Where the time goes

The default melee matrix with no enchantments, warm in the browser (workers reused), five workers:

| | Setup | Preparation (wall / summed) | Cells (wall / summed) | Total |
|---|---|---|---|---|
| CoM2 1.05.11, 159 rows | ~90 ms | 120 / 540 ms | 465 / ~2,300 ms | ~700 ms |
| MoM 1.31, 148 rows | ~80 ms | 30 / 135 ms | 135 / ~600 ms | ~250 ms |

The cells are two thirds of the CoM2 matrix, and cost ~3.8 times MoM 1.31's. A CPU profile of one
worker in Node, built without inlining, splits the CoM2 exact solve (1,964 ms serial):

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
45% of the lookups the run's cache missed were found in it, but mostly small lists. The kernel was
about a quarter of worker CPU in the digest's runs, so the CoM2 melee workloads changed by about
2%, within run noise. The digest's `elapsedMs` includes its trace hook and fresh workers per
workload, so it cannot show reuse across matrices, which the page's pooled workers would have.
Warm in the browser after Phase 1, the CoM2 cells sum to ~2,000 ms over five workers against
MoM 1.31's ~720 ms (~2,300 ms before Phase 1).

## Phase 3 (only if measured worth it): dense single-kind outcomes

A call with one damage kind and no heal has one outcome per TotalDamage value, yet each is hashed
into the call table (`call_add`, 8%) as a full `CallOutcome` of 13 words. Such calls could return a
dense array over the total, which the exchange's consumers (`damage_part_loss`, `outcomes_totals`)
already reduce to.

## Validation

- `npm test`: the fixture corpus at 0.002 and the families, for the card.
- Every phase: every cell of the CoM2 matrix compared against a pre-change baseline across the
  default, Haste and Bless workloads, melee and ranged: exact for Phase 2, relative 1e-9 for Phases 1
  and 3: `tools/matrix_native_digest.js --version com2_1.05.11`, with `--compare` and, for 1e-9,
  `--tolerance 1e-9`.

## Not part of this

- `tools/matrix_profile.js` no longer runs (`stats is not defined` in its patched worker, even on
  MoM 1.31), and it times only DOS exports.
- Preparation: CoM2's costs ~4 times MoM 1.31's (540 against 135 ms summed). It has not been
  profiled since `90b64b16`.

## Cost

About four subtasks: Phase 1 (one); the explicit kernel input with its cache and pinned region
(one); tiled batches (one); the CoM2 digest instrument, which Phases 1 and 2 both need, first (one).
Phase 3 is decided after Phase 2 is measured.
