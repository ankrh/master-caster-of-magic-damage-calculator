# F629 post-review exact WASM optimization

Date: 2026-10-04. The independent review in `.reviews/f629-wasm-speed/review-1.md` supplied unmeasured source hypotheses. We verified the terminal mode-2 zero-figure continuation and applied these exact changes to the isolated C candidate:

- A zero-figure attack returns its unit mass immediately; the zero second strike also skips touch and heal reconstruction.
- Attack/Area convolution initialization writes only the live first element, and conventional touch outcomes append in damage order without duplicate scans.
- Branches that use `cell_apply` only to test division status use the equivalent signed-word test. `terminal_add_mean` computes booked categories and shift directly from the immutable state.
- Exported counters measure `attack_build`, `cell_apply`, and `terminal_add_mean` calls.

On Death Knights → Gorgons with bilateral Haste, the same Chrome harness recorded:

| Stage | Attack builds | Cell applies | Mean additions | Cold WASM ms | Warm WASM ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before optimization | 535,541 | 31,192,427 | 17,766,590 | 1,370 | 1,195 |
| Zero-figure/status changes | 27,976 | 27,952 | 17,766,590 | 565 | 422 |
| Direct mean shift | 27,976 | 27,952 | 17,766,590 | 522 | 388 |

The first two rows were separate cold/warm page runs, so their timing difference is indicative, not a controlled paired estimate. The final harness alternated execution order (`JS→WASM`, `WASM→JS`) for four exact runs per fresh page. Results below are the median and range of all four runs, including first-call compilation effects. JavaScript and WASM returned matching means on every run; the largest absolute difference was 2.94e-12.

| Hard case | JS median (range) ms | WASM median (range) ms |
| --- | ---: | ---: |
| Chimera → Gorgons | 44.2 (40.3–57.5) | 1.9 (1.1–4.7) |
| Death Knights → Pegasai | 52.6 (49.8–69.6) | 1.0 (0.7–3.0) |
| Death Knights → Orc Swordsmen | 97.8 (82.0–113.1) | 1.3 (0.8–3.7) |
| Barbarian Swordsmen → Death Knights | 53.1 (47.7–98.4) | 2.1 (1.5–5.2) |
| Death Knights → War Trolls | 65.0 (60.1–96.5) | 1.5 (1.0–4.1) |
| Chimera → Gorgons, bilateral Haste | 96.7 (93.2–127.3) | 3.5 (3.5–9.3) |
| Death Knights → Gorgons, bilateral Haste | 23,634 (22,492–23,676) | 388 (386–520) |
| Generated bilateral Life Steal/Haste/riders | 4.0 (3.5–12.7) | 0.3 (0.2–2.5) |

The generated bilateral case still exercises native restored figures, pending damage, Fear, and both healing sides. Integrated mechanism parity and the project test suite are separate gates. The remaining 17.8 million terminal mean calls in the hardest case are the clearest opportunity for a more structural aggregation change. Preparation/query/plan time and full-matrix scheduling still dominate the end-to-end question; these selected exact-cell timings alone do not establish the under-2.5-second matrix target. The candidate remains isolated from the shipped worker.
