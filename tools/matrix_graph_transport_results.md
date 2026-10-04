# F629 prepared-graph sharing and melee critical path

Date: 2026-10-04. Chrome 154.0.8037.93, Intel Core i5-9400F 2.90 GHz. All runs use the frozen full MoM 1.31 matrices, a 60 ms exact deadline, and 100,000 samples per fallback. Workers and fresh/same-page protocol are described in `matrix_query_results.md`. All times below are milliseconds; query, exact, and sample figures are summed across workers. These measurements preceded F632's removal of the full unit-type tables from worker transport.

## F632 selected-row transport follow-up (2026-10-05)

On the same host, one paired fresh run per default full matrix compared an unshared full-table payload (`MATRIX_PROFILE_DEDUP=0`) with selected-row transport. Melee (4 workers, 33,856 cells) took 4,108/3,148 ms total, 1,023/1,121 ms preparation, 1,646/578 ms worker-ready span and 1,031/303 ms posting. Ranged (3 workers, 15,088 cells) took 2,327/2,118 ms total, 982/977 ms preparation, 627/424 ms worker-ready span and 265/141 ms posting. Every ratio, unsupported reason, note and sampled flag matched in both matrices. The counterfactual disables all graph sharing, so its time gap is an upper bound on removing the tables from the previously shared payload. These single runs do not establish a latency distribution.

`node tools/f632_transport_parity.js` compared full-table and selected-row matchup facts over both 184×184 roster matrices and three custom pairs: 51,203 supported and 16,512 unsupported queries, with zero differences in square selection, attack parameters and entry refusal. Native preparation still owns the full table; each worker receives the selected rows it needs for matchup and healing rebuilds.

## Targeted immutable sharing

Among 320 supported preparations in the default full roster, the following `g` fields had identical serialized values across every row: `unit_types` (about 74 KB per row), `unit_types_bytes` (7,164 array entries), `battlefield` (about 8.7 KB), and `combat_grid` (about 2.6 KB). `BATTLE_UNIT` was unique in 318 of 320 rows. At the time of this study, the matrix transport reused the first immutable graph object for each field only after a full structural equality check, including nonenumerable native layout identity. It also remapped `prepared.row` when that row aliased an entry in `g.unit_types`. Ranged transport shared only `unit_types_bytes`, because comparing the larger fields cost more preparation time than it saved for those already fast matrices. No native preparation or matchup object was mutated.

Paired full melee runs before sharing versus byte-array-only sharing took 4,081/3,538 ms default, 9,004/8,249 Haste, and 6,668/6,048 mixed. The byte-array change reduced main worker posting from 966/1,452/1,441 to 542/807/813 ms respectively. Adding the other three shared fields to melee reduced startup further but added about 0.2 seconds of structural comparison during preparation. Paired byte-array-only versus all-field elapsed was 3,538/3,406 ms default, 8,249/7,991 Haste, and 6,048/5,744 mixed. The exact outputs matched over all 33,856 default cells and the 33,695 Haste and 33,788 mixed cells that were exact in both runs. Different deadline timing changed which few cells sampled.

Final six-workload acceptance after the ranged/melee sharing split:

| Workload | Fresh / same elapsed | Fresh prep / startup | Fresh query sum | Fresh exact / sample sum | Fresh exact / sampled | Peak worker WASM memory |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Default melee, 4 workers | 3,399 / 3,294 | 1,372 / 574 | 3,580 | 812 / 0 | 22,645 / 0 | 13.5 MB |
| Default ranged, 3 workers | 2,293 / 2,274 | 1,213 / 310 | 1,354 | 168 / 0 | 8,607 / 0 | 10.6 MB |
| Haste melee, 6 workers | 7,872 / 7,796 | 1,351 / 841 | 4,176 | 15,238 / 12,436 | 22,493 / 152 | 13.5 MB |
| Haste ranged, 3 workers | 2,327 / 2,266 | 1,235 / 317 | 1,363 | 190 / 0 | 8,607 / 0 | 10.6 MB |
| Mixed melee, 6 workers | 5,821 / 5,876 | 1,358 / 878 | 4,362 | 8,429 / 6,497 | 22,580 / 65 | 10.6 MB |
| Mixed ranged, 3 workers | 2,304 / 2,239 | 1,217 / 307 | 1,359 | 193 / 0 | 8,607 / 0 | 10.6 MB |

The immediately subsequent full acceptance showed host variance: default ranged took 2,508/2,541 ms and the melee fresh runs took 4,122 default, 8,484 Haste, and 6,061 mixed. The ranged target is therefore reached in most measured runs, not guaranteed. The all-six under-2.5-second target remains unmet.

In the final retained sampled cohorts, Haste had 157 and mixed had 67 fallback cells, all with exactly 100,000 samples. Recomputed uncapped exact means gave Haste maximum absolute error 0.0358304 HP, RMS 0.00419066 HP, maximum cap-normalized error 0.00111970, and maximum clipped log10 ratio error 0.0167119. Mixed figures were 0.0182065 HP, 0.00198941 HP, 0.000568952, and 0.00213122. Neither cohort changed a winner. These are sampled-cohort measurements, not a full-matrix error bound.

## Remaining critical path

Before graph sharing, six-worker Haste began cell batches at about 3.1 seconds and finished at 8.8 seconds. Its successful exact, aborted exact, and fallback sampling consumed 5.69, 9.26, and 12.41 summed worker-seconds; the 154 sampled cells were balanced across workers. Mixed began at about 3.1 seconds and finished at 6.5, with 4.70, 3.53, and 5.71 summed worker-seconds in those categories. Plain attacker-row sharding reduced startup but concentrated 123 of 154 Haste fallback cells on one worker and increased elapsed to 20.7 seconds. A hybrid that replicated Life Steal rows balanced sampling but was still slower in its trial. Both prototypes were reverted; melee retains dynamic cell stealing.

The current shared-graph Haste run begins batches at about 2.2 seconds and still spends about 5.7 seconds computing. Even eliminating worker startup entirely while leaving preparation and computation unchanged yields roughly 7.0 seconds. The remaining 17.8 million `terminal_add_mean` calls in the hardest uncapped Life Steal/Haste case warrant a focused exact-kernel experiment, but removing that cost alone cannot meet the matrix target because 100,000-sample fallback and per-cell query work still dominate the tail. A full compact numeric matchup pipeline and hard-healing/sampler redesign would need cross-mechanism native parity proof, custom-card admission checks, and new end-to-end measurements before choosing it. F629 remains open.

Gates after final sharing: `npm test` passed 8,977 checks; MoM 1.31 matrix Playwright passed 13 with one skip; the direct-click native fixtures passed; `git diff --check` was clean.
