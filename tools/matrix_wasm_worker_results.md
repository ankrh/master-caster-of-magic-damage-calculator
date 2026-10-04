# F629 exact WASM matrix worker integration, first end-to-end pass

Date: 2026-10-04. The matrix worker imports `Calculator/combat_wasm_frontier.js`, fetches and instantiates the checked-in `Calculator/combat_wasm_frontier.wasm` once per worker, then resolves admitted MoM 1.31 compact plans through native exact means. The C source is `tools/matrix_wasm_frontier_state.c`; `WASM_CC=<Zig 0.15.2 executable> node tools/build_matrix_wasm.js --check` reproduced the checked-in binary byte for byte with `-target wasm32-freestanding -O3 -nostdlib -Wl,--no-entry -Wl,--export-memory`. No compiler or build step is used by the page.

The existing refusal and unsupported reasons remain in the worker result. Native resource exhaustion enters the existing 100,000-sample fallback. A module load failure uses the existing JS exact/deadline route and reports a console warning. Cancelling the matrix terminates its workers. The native exact call currently has no mid-call time deadline; this limits the Haste/mixed end-to-end timing and remains F629 work.

Chrome 154.0.8037.93, Intel Core i5-9400F 2.90 GHz, six workers. `node tools/matrix_profile.js acceptance` ran each frozen full workload on a fresh page and again on the same page without completed-cell caching. Times are Calculate-to-usable-matrix milliseconds. Query and exact time are **summed worker time**, not elapsed time.

| Full workload | Fresh / same page elapsed | Fresh preparation | Fresh worker startup | Fresh query sum | Fresh exact sum | Exact / sampled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Melee default | 6,316 / 6,057 | 1,033 | 2,302 | 14,474 | 1,118 | 22,645 / 0 |
| Ranged default | 3,697 / 3,576 | 1,022 | 1,614 | 5,313 | 252 | 8,607 / 0 |
| Melee bilateral Haste | 11,962 / 11,769 | 1,048 | 2,285 | 14,231 | 35,590 | 22,645 / 0 |
| Ranged bilateral Haste | 3,706 / 3,648 | 1,024 | 1,656 | 5,320 | 249 | 8,607 / 0 |
| Melee mixed enchantments | 8,382 / 7,718 | 1,051 | 2,258 | 15,322 | 12,717 | 22,645 / 0 |
| Ranged mixed enchantments | 3,691 / 3,592 | 1,035 | 1,570 | 5,345 | 274 | 8,607 / 0 |

Every melee run had 33,856 cells: 8,256 unsupported, 2,955 refused, and 22,645 native exact. Every ranged run had 15,088 cells: 5,808 unsupported, 673 refused, and 8,607 native exact. No exact abort or sampling occurred in these runs, so finite-sample accuracy has no new cohort to assess. The earlier hard-case browser study and 60 integrated mechanism cases establish exact JS/WASM parity for tested cases; the acceptance pass did not independently compare all 31,252 distinct exact cells to JS. Worker linear memory peaked at 13,500,416 bytes per worker in default melee and Haste melee, and 10,616,832 bytes in the other reported workloads. Default and Haste melee each reported one 2,883,584-byte dynamic allocation and one memory grow across the six workers; the other fresh runs reported zero.

The under-2.5-second target is not met. Default melee is limited mainly by preparation (~1 second), worker startup (~2.3 seconds), and native matchup query (~14.5 worker-seconds), while Haste also has expensive terminal native exact work (~35.6 worker-seconds). The next work is to reduce native matchup construction without changing source semantics, and to implement a bounded native exact budget before retuning the 100,000-sample deadline and checking accuracy on the *newly* sampled cohort. These timings do not select a final solver policy.
