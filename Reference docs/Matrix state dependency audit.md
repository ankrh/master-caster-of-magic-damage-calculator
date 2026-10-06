# MoM 1.31 matrix state dependency audit

Scope: the `outputMode: 'means'` call made by `ui_matrix.js`. A matrix cell publishes only
mean capped damage to A and B, starting remaining HP, refusal or unsupported reason, and
an approximation mark if the exact deadline falls back to sampling. Full card output also
publishes phase and rider histograms, damage-category distributions, healing, destruction
and elimination. This audit applies to exact resolution after preparation; it does not
change the 100,000-sample fallback.

## Native state that survives a boundary

A frontier row's side record (`native/frontier_state.c`) has the battle record's three damage
categories, front-figure damage, `Cur_Figures`, `Extra_Hits`, `hits` and three signed pending
damage words; the healing side's `Max_Figures` is plan data. Keep the two sides together until
the last attack call that can read either record. `BU_ApplyDamage` (`native/shared_routines.c`)
sums the pending words with signed-word arithmetic,
checks `hits === 0` on reached positive damage, caps stored categories separately at
200, then updates figures and front damage. First Strike's figure count instead divides
each pending kind separately by `hits` (`native/frontier_steps.c`). Life Steal changes its own source record before
a later call and its restored figures can change a Haste repeat. Consequently neither
total pending damage nor remaining HP alone is a safe general identity. A stored category
can be dropped only after every later native application, figure calculation and healing
transition that could read it, and after any requested composition output has been taken.

The probability mass and the two capped total-damage histories are conditional on this
native identity. Two paths with the same record and pending words may merge, but their
output histories cannot be replaced by their uncapped means: the published total is capped
*after* later signed-word additions. A means solver may instead carry a conditional histogram
of the scalar needed for that eventual cap, or integrate a conditional terminal kernel
directly. An already integrated contribution can leave the frontier once no future
phase can change its capped value. The full card additionally needs conditional raw
drain, healed-HP, rider and phase histories until their respective outputs are booked.

## Phase and output reads

| Stage | Native reads and coupling that must remain | Matrix-only projection point |
|---|---|---|
| Admission and ranged selection | Prepared click calls, flags, resources, targeting and refusal from the click's admission and attack calls (`native/click_admission.c`, `native/attack_calls.c`); support gaps still propagate. | Refusal returns two zeros. Static call parameters can be compiled once per prepared pair. |
| Thrown or breath, including Haste | A's living figures and healing record; B's record figures for Immolation; attack and touch parameters. A's Life Steal can change later A figures. | After each call, discard rider labels and separate rider histories. Retain each damage kind and A's healed record; merge equal native state with conditional capped-total history. |
| Attacker gaze | A's living figures and healing record; B's applied HP, living count and record `Cur_Figures` for gaze kills and Immolation. | Same boundary projection. Its uncapped rider totals are unnecessary for matrix means. |
| Defender gaze | B's living figures and healing record; A's applied HP, living count and record figures. Its heals can affect the later counter. | Same boundary projection, with both sides still coupled. |
| Wall of Fire | A's target record and spell damage. Its application immediately changes A before melee; pending damage is not substituted for that write. | Its phase histogram is unnecessary, but the changed record and its contribution to A's final capped total remain. |
| First Strike without Haste | A's first-strike figure formula, B's record, fear count, and any A healing; then B's post-strike living count and counter. | Keep the post-FS joint through the counter. The fear and phase marginals are card-only. |
| First Strike with Haste | One pre-strike fear sample is reused by the second strike. FS damage changes B's pending words; A healing changes repeat figures. B's counter heal changes the second strike's target record. | Retain the sampled count until the repeat, then discard it. Group by post-FS native state *and* sampled count until that point. |
| Ordinary melee and counter | Counter is computed first. Its pending damage cannot affect A's simultaneous melee, while B's counter Life Steal can change B's record before A hits it. A's and B's pending categories remain separate through native validation. | After both conditional calls, integrate each side's capped expectation and eliminate the opposite side; no final two-sided PMF is needed. |
| Ranged volley | A's source record for Life Steal and Haste continuation; B's damage categories for final native application. No melee or counter follows. | The start-HP cap gives the published B mean. A terminal composition pass is irrelevant to matrix means, but reached support gaps must still be detected. |
| Matrix formatting | Two means and initial remaining HP; unsupported/refusal text and fallback marker. | No phase PMFs, standard deviations, category PMFs, rider histories, destruction probabilities or hover chains. |

Figure counts can be derived from a retained native cell at a phase entry; they need
not be stored as independent frontier dimensions. The exceptions are the retained
First Strike fear sample and the Haste call's first figure count: a later native call
reuses those exact samples even when healing changes the record. Damage-category
*output* histories can be removed in means mode, while native damage-category words
remain until their last native read. Opposing damage draws may be factored once the
counter's healed source record is known; the later strike is conditional on that record,
and each side's terminal cap can then be integrated separately.

| Requested full-card output | Distinction read; last necessary point |
|---|---|
| Each damage phase PMF and rider histogram | Per-phase uncapped attack/rider totals, capped phase damage, and path probability at that phase; book before projecting riders or advancing the frontier. |
| Fear row | Living and record figure counts at its specified pre- or post-First Strike point, plus the fear draw; the FS+Haste repeat must keep its particular draw. |
| Final total PMFs | Conditional per-side signed-word damage history through the final start-HP cap; the two sides can be marginalized after the final native call. |
| Life Steal raw and healed expectations | Raw drain and actual source-HP gain per call, accumulated per side; neither is derivable from final record damage alone. |
| Category PMFs and post-combat category means | The final applied native record's three categories and Extra Hits, plus healed-damage history for its separate PMF. |
| Destruction probability and summon transition | Final living figure count on each side; the summon predicate is static and its conditional write is reported separately. |
| Hover chains | Prepared call queries and write traces, requested only by the full page path. |

The matrix requests none of these full-card outputs. Its means still need the
conditional total-damage history until the final cap, and native calls still need
the underlying categories and records. Output-specific histories may be discarded
only after their own tally is complete; a later phase cannot reconstruct them from
an aggregate mean.
