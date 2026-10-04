# F629 isolated exact WASM frontier benchmark

Date: 2026-10-04. Chrome 154.0.8037.93 headless on Intel Core i5-9400F 2.90 GHz, Windows. `tools/matrix_wasm_hard_browser_benchmark.js` created a fresh page for each matchup. The first exact calculation in that page is **cold**; the second uses the same plan and page, with no completed-cell cache. Each JS and WASM run independently computes exact means. No sampling or deadline is used. The wrapper sends only phase descriptors; all outcome expansion, healing, coupled-state aggregation, and terminal factorization execute in WASM.

The C source was compiled by Zig 0.15.2 (`zig cc -target wasm32-freestanding -O3 -nostdlib -Wl,--no-entry -Wl,--export-memory`). The emitted module was 160,482 bytes. Browser fetch took 2.4–21.6 ms; module compilation took 0.5–0.6 ms and instantiation 0.1–0.2 ms per fresh page. These startup costs are separate from execution below. Roster row construction on a fresh page took about 157–159 ms per request in this diagnostic harness; it is separate from per-cell preparation and is normally shared across matrix cells.

| Case | Cold JS / WASM ms | Warm JS / WASM ms | Prepare + query + plan ms | Max mean delta |
| --- | ---: | ---: | ---: | ---: |
| Chimera → Gorgons | 59.3 / 5.7 | 50.3 / 2.1 | 6.3 + 1.0 + 0.2 | 3.55e-15 |
| Death Knights → Pegasai | 74.6 / 5.9 | 54.2 / 2.5 | 6.2 + 1.3 + 0.2 | 7.11e-15 |
| Death Knights → Orc Swordsmen | 116.8 / 8.0 | 82.0 / 3.1 | 6.7 + 1.1 + 0.3 | 8.88e-15 |
| Barbarian Swordsmen → Death Knights | 104.1 / 7.5 | 57.1 / 3.4 | 6.4 + 1.1 + 0.2 | 4.44e-15 |
| Death Knights → War Trolls | 105.4 / 6.9 | 71.7 / 2.5 | 6.1 + 1.1 + 0.2 | 3.55e-15 |
| Chimera → Gorgons, bilateral Haste | 136.9 / 11.5 | 103.3 / 5.6 | 7.0 + 0.9 + 0.1 | 2.13e-14 |
| Death Knights → Gorgons, bilateral Haste | 23,213 / 1,385 | 24,559 / 1,182 | 6.8 + 1.6 + 0.2 | 2.94e-12 |
| Generated bilateral Life Steal/Haste/riders | 12.6 / 2.7 | 4.2 / 0.5 | 17.1 + 1.1 + 0.3 | 2.22e-15 |

The default Death Knights → Pegasai and Chimera → Gorgons cases came from the earlier deadline-aborted cohort; the three other unenchanted roster cells came from the frozen baseline's slow exact list. The Haste cases stress multi-phase continuation and Life Steal with gaze. The generated case has bilateral Life Steal, Haste, poison, Immolation, Blur, Fear, and First Strike. These are selected hard cases, not a random full-matrix performance sample.

Fresh WASM instances retained 10,616,832 bytes of linear memory before solving. Seven cases stayed at that size with zero dynamic native allocations or memory grows. Death Knights → Gorgons with Haste needed one 2,883,584-byte arena allocation and one memory grow, bringing retained linear memory to 13,500,416 bytes. Corresponding JS solver arena reports ranged from 5,776 to 4,248,400 bytes. Browser `usedJSHeapSize` before/after was recorded by the instrument, but garbage collection made its delta unsuitable as an allocation count; the full raw measurements are reproducible from the script. The C getters expose native allocated bytes, allocation calls, and memory grows per run; retained WASM linear memory does not shrink when `frontier_reset` reuses the instance.

The separate default admission census reproduced the 184×184 MoM 1.31 matrix: 25,600 supported cells yielded 22,645 valid numeric frontier plans and 2,955 deliberate refused combats, with no descriptor errors or unhandled plans. Refused combats have no exact combat distribution to calculate. This establishes admission, not exact resolution of every matrix cell. Exact native/JS mean parity was checked on the eight benchmark cases and 60 integrated mechanism cases; the wider default matrix has not been solved exactly with this candidate. The candidate remains isolated, with no page runtime or build dependency. The full matrix under-2.5-second goal, 100,000-sample fallback retuning, and implementation selection remain open pending end-to-end measurement and independent generated-WASM optimization review.
