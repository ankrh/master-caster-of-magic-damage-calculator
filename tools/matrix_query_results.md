# F629 matrix query reduction

Date: 2026-10-04. Chrome 154.0.8037.93 on an Intel Core i5-9400F 2.90 GHz, six workers, full frozen MoM 1.31 matrices. All sampled cells use the fixed 100,000-sample fallback after a 60 ms exact deadline. Each workload ran on a fresh page and again on the same page without completed-cell caching. Query, exact, and sample times below are **summed worker time**; elapsed is Calculate-to-usable-matrix wall time.

`dosFinishClick` occupied 10.36 of 14.25 worker-seconds of default melee query in a temporary timing probe, while prepared-state copying occupied 3.45. Within the click, `FUN_6D3EE` occupied about 10.02 worker-seconds. Its pathfinder `FUN_DC12F` was about 5.41, movement-map setup 1.97, and grid setup 1.68. Temporary timing probes were removed after measurement.

The shipped matrix worker now requests a **means-only query**. It still runs `FUN_774FB`; when a visible active defender occupies a distinct clicked square in open geometry, it writes that derived clicked grid cell directly and calls the ordinary attack handler. `Combat_Click_Grid_Square` reads only that cell. `FUN_6D3EE` places the defender there, blocks occupied movement cells, and cannot replace it with a path marker. Ordinary, traced, city, overlapping, invisible, and vortex cases retain the full redraw. A bounded path-result memo also improved the older query, but the direct path subsumed its measured melee benefit, so it was not retained.

| Full workload | Fresh / same elapsed ms | Fresh prep ms | Fresh startup ms | Fresh query sum ms | Fresh exact / sample sum ms | Fresh exact / sampled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Melee default | 4,382 / 4,343 | 1,043 | 2,193 | 4,156 | 991 / 0 | 22,645 / 0 |
| Ranged default | 3,156 / 2,940 | 1,018 | 1,591 | 1,980 | 297 / 0 | 8,607 / 0 |
| Melee bilateral Haste | 8,978 / 8,779 | 1,031 | 2,143 | 4,141 | 15,107 / 13,132 | 22,488 / 157 |
| Ranged bilateral Haste | 3,086 / 2,974 | 1,011 | 1,557 | 1,881 | 293 / 0 | 8,607 / 0 |
| Melee mixed enchantments | 6,893 / 6,630 | 1,036 | 2,285 | 4,646 | 8,536 / 6,128 | 22,586 / 59 |
| Ranged mixed enchantments | 3,065 / 3,038 | 1,015 | 1,579 | 1,720 | 282 / 0 | 8,607 / 0 |

These are one fresh/same pair per workload; elapsed times vary with scheduling near the deadline. The directly comparable earlier production baseline was 6,150/5,989 ms default melee, 10,658/10,617 Haste melee, 8,760/8,515 mixed melee, and 3,637/3,540 ranged default. Retained WASM memory remains at most 13,500,416 bytes per worker; no native resource abort occurred.

Full-cell output comparison against the uncached native redraw found **zero mismatches** in all 33,856 default melee cells, all 33,856 bilateral Haste cells with exact deadline disabled, and all 15,088 default ranged cells. It compared ratios, unsupported reasons, notes, and sampled flags. The Haste parity comparison disabled the deadline on both sides so it included every exact cell and no Monte Carlo variance. `tools/matrix_query_fast_path_check.js` also matched the published combat facts for named Chimera/Gorgons and Death Knights/Gorgons cases, and verified that intact and damaged city-wall cases and a distant hidden Night Stalker take the full-redraw fallback with identical grid and path records.

Freshly retained post-change fallback cohorts had 155 Haste and 60 mixed sampled cells, all at 100,000 samples. Recomputing those same cells exactly in WASM gave maximum absolute mean error 0.05492 HP (0.1716% of the target cap), RMS 0.00536 HP, and maximum clipped log10 ratio error 0.01671 for Haste. The largest mean outlier was Wraiths versus Basilisk, side A: 17.73678 sampled versus 17.79170 exact. Mixed maxima were 0.01311 HP (0.0410% cap), RMS 0.00127 HP, and clipped log10 ratio error 0.001394. Neither cohort changed any winner direction. These figures describe the newly sampled cohorts, not a full-matrix error bound.

The under-2.5-second target is still unmet. Fresh default melee is 4.38 seconds, ranged default 3.16, Haste melee 8.98, and mixed melee 6.89. Preparation and worker startup remain a serial 2.6–3.3 seconds, before query/exact/sample work. Further F629 work should address startup/transport and the hard exact/sample tail while keeping the fallback budget fixed.
