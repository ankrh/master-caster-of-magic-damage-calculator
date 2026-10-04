# F629 WASM matrix workers and 60 ms exact deadline

Date: 2026-10-04. Each matrix worker imports `Calculator/combat_wasm_frontier.js`, fetches and instantiates the checked-in `Calculator/combat_wasm_frontier.wasm` once, and computes admitted MoM 1.31 exact means natively. The source is `tools/matrix_wasm_frontier_state.c`; `WASM_CC=<Zig 0.15.2 executable> node tools/build_matrix_wasm.js --check` reproduces the binary byte for byte. The page has no compiler or build dependency. Refused and unsupported cells retain their indicators; native deadline and resource aborts enter the existing **100,000-sample** fallback. Module load failure uses JS exact/deadline work with a console warning. Cancellation terminates workers.

The first instrumented acceptance pass accidentally dropped the deadline argument in its `wasmFrontierMeans` wrapper and therefore measured unlimited native exact work. It is superseded by the corrected 60 ms results below. A separate integrated test forces native deadline status 5 to prevent this profiling error from recurring.

Chrome 154.0.8037.93, Intel Core i5-9400F 2.90 GHz, six workers. `node tools/matrix_profile.js acceptance` ran each frozen full workload on a fresh page and again on the same page without completed-cell caching. Times are Calculate-to-usable-matrix milliseconds. Query, exact, and sample time are **summed worker time**, not elapsed time. Exact counts exclude deadline-aborted work; every sampled cell first made an exact attempt.

| Full workload | Fresh / same elapsed | Fresh prep | Fresh startup | Fresh query sum | Fresh exact / sample sum | Fresh exact / sampled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Melee default | 6,150 / 5,989 | 1,033 | 2,302 | 14,036 | 1,147 / 0 | 22,645 / 0 |
| Ranged default | 3,637 / 3,540 | 1,022 | 1,614 | 5,250 | 259 / 0 | 8,607 / 0 |
| Melee bilateral Haste | 10,658 / 10,617 | 1,048 | 2,285 | 14,110 | 15,210 / 12,656 | 22,492 / 153 |
| Ranged bilateral Haste | 3,629 / 3,564 | 1,024 | 1,656 | 5,102 | 281 / 0 | 8,607 / 0 |
| Melee mixed enchantments | 8,760 / 8,515 | 1,051 | 2,258 | 15,184 | 8,874 / 6,224 | 22,583 / 62 |
| Ranged mixed enchantments | 3,641 / 3,578 | 1,035 | 1,570 | 5,184 | 306 / 0 | 8,607 / 0 |

Every melee run had 33,856 cells: 8,256 unsupported and 2,955 refused, with all remaining cells either exact or sampled. Every ranged run had 15,088 cells: 5,808 unsupported and 673 refused. All deadline aborts successfully sampled; no resource abort or exact unsupported result occurred. Haste melee sampled 153 cells on both runs; mixed melee sampled 62 fresh and 63 on the same page. The variation near the 60 ms limit is expected from elapsed-time polling.

For a separate newly sampled cohort, `MATRIX_PROFILE_CELLS=1` captured 159 Haste and 65 mixed sampled cells and their 100,000-sample means. `tools/matrix_wasm_sampled_accuracy.js` recomputed those same cells exactly without a deadline in WASM, matching roster identities before comparison. Across 318 Haste means, maximum absolute error was 0.03583 HP, maximum error divided by the target cap was 0.1120%, and RMS absolute error was 0.00415 HP. The largest mean difference was Death Knights versus Earth Elemental, side A: 9.23803 sampled against 9.27386 exact. Across 130 mixed means, those figures were 0.01311 HP, 0.0410%, and 0.00122 HP; the largest was Death Knights versus Basilisk, side A: 6.78287 against 6.76976. Maximum difference in the matrix's clipped log10 ratio was 0.01671 for Haste and 0.001394 for mixed; none of these sampled cells changed winner direction. The Haste ratio outlier was Death Knights versus Angel: 48.0062 sampled versus 46.1940 exact. These are finite-sample errors on the measured cohorts, **not** full-matrix bounds. The exact WASM/JS parity study covered eight hard cells and 60 integrated mechanism cases; this acceptance pass did not compare every matrix cell to JS.

With 100,000 samples fixed, a one-run fresh-page melee deadline sweep gave bilateral Haste 11.207 seconds at 20 ms (252 sampled), 10.658 at 60 ms (153), 10.983 at 100 ms (104), and 11.495 at 200 ms (67). Mixed enchantments gave 8.818 seconds at 20 ms (124 sampled), 8.760 at 60 ms (62), 8.541 at 100 ms (38), and 7.870 at 200 ms (zero sampled). These runs justify retaining 60 ms while the structural bottlenecks are addressed; the target is not reachable through deadline tuning alone.

Peak retained WASM linear memory was 13,500,416 bytes per worker in default/Haste melee and 10,616,832 bytes in the other fresh workloads. The former had one 2,883,584-byte dynamic arena allocation and one memory grow in each full run; other fresh runs reported zero. The emitted module is 163,234 bytes after adding the clock import and diagnostic deadline exports.

The under-2.5-second target remains unmet. Default melee is constrained by about 1 second of preparation, 2.3 seconds of worker startup, and 14 worker-seconds of matchup query. Haste/mixed also spend substantial time in exact and fixed-budget sample work. The 60 ms deadline is a fidelity/performance operating point, not a successful target retune; reducing query/transport/startup and measuring alternative deadlines remain F629 work.
