# MoM 1.31 sampler interface and coverage

## Interface

The engine module includes the sampler (`native/sampler.c`) with its shipped variant
(`tools/build_native.js`): JSF32, 20 warm-up steps, high-nine-bit dice and 53-bit alias
uniforms for independent counts of at least eight dice. It feeds the sampler from the cell's
native plan (`native/plan_sample.c`). Matrix cells use 100,000 samples after cooperative exact
cancellation; their stable input-derived seed and `≈` marker also apply to CSV exports.
The per-cell exact time limit is saved with matrix settings. Detailed card results remain exact.

## Coverage audit

Admission remains owned by `DOS_SUPPORT_TABLES`, `dos_translate.js`, the click's admission
(`native/click_admission.c`) and the attack calls (`native/attack_calls.c`). Roster/custom
identity, numeric controls, hero talents, wizard/city effects, request admission/order and
spell modifiers all become these same records/calls. The sampler adds no roster-specific
exclusions or alternative admission.

The audit lowered the click into the sampler along these paths, retaining these distinctions:

| Path | Lowering and retained distinctions |
|---|---|
| Participation/selection/refusal | Consume the published refusal and ranged selection; retain both prepared sides |
| Ordinary/First Strike/Haste | Simultaneous pending categories; signed per-category First Strike division; Negate First Strike; stored versus projected figures; reused fear and source restoration |
| Fear/Black Sleep | Both native attacker/self-fear and defender-fear applications use the published target record count; sleep/automatic and repeat gates use the calls |
| Conventional damage | Native hit/block thresholds, repeated defense at figure boundaries, Invulnerability; ordered shrinking Blur loop; automatic damage |
| Touch/healing | Poison, Stoning, Dispel Evil, Death Touch, Life Steal, Destruction; three categories; sequential native heal and positive-surplus restoration; pending damage survives healing |
| Thrown/breath/gaze | Both gaze directions, independent kill loops, rolled/automatic strengths, touch riders, target HP and retained figures; Haste where published |
| Immolation/Wall of Fire | Area signed-word accumulation, front-figure debt, no-booking exits, retained target state at each call; immediate wall commit separate from pending attack damage |
| Physical/magic ranged | Published distance/wall/targeting modifiers, touch/Immolation, resource-qualified Haste repeat; raw volley total before signed category booking |

Initial damage is the port's regular starting damage. Healing's rebuild moves only `hits`
(`Reference docs/DOS reconstructed/F659.heal-rebuild.evidence.md`); its unread Gold_Hits
field is not part of a combat cell. Source gaps remain the port's gaps.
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
- First Strike's figure count (`native/frontier_steps.c`) is a signed word: a positive attacking count is at most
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
changing generator state.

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
validation of every combination.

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
