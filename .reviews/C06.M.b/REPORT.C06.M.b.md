# C06.M.b — Warlord Frenzy and Blood Lust

Completed under Method C on 2026-09-22.

## Outcome

Warlord's `bloodLust` UI control now requests spell [237], whose shipped record is group 1,
`CastingLocation=3`, and `EnchantmentID=71` (`EncFrenzy`). Disabled Warlord spell [179] is not
used. Admission requires the friendly target and refuses an existing overland or combat
`EncFrenzy` source. The admitted combat route writes `BaseUnits[0].CombatEnchantmentFlags.EncFrenzy`
and takes the existing modern combat continuation.

The later `UnitCalc.CAS` block is represented as two distinct positioned writes after Rust:

- aggregate `EncFrenzy` writes calculated `EncBloodLust`;
- combat-source `EncFrenzy` writes retained combat `EncNoHeal` on the permanent record.

Neither flag is treated as an alias in storage. The immediate result publishes Blood Lust and No
Healing but not Undead, and its race is not retroactively rewritten because the compiled region-c
No Heal conversion ran earlier. A subsequent recalculation merges retained `EncNoHeal`, produces
the No Heal race, and does not replay the cast. This preserves the task's required source order.

The existing five Warlord Blood Lust presets now exercise native cast execution while retaining
their authored combat results. Structural coverage distinguishes [237] from [179], admitted and
three refused cases, the combat source layer, calculated Blood Lust, absence of Undead, combat
No Heal publication, the first-pass order boundary, and repeated recalculation.

## Changed files

- `Calculator/cast_execution.js` — runtime record, domain qualification, admission, native store,
  positioned script writes, publication, and repeated-recalculation behavior.
- `Calculator/stats_manifests.js` — Warlord request-chain placement.
- `Calculator/steps.js` — canonical version scopes for the three new positioned formulae.
- `tools/unit_checks/derivation_stages.js` — admitted/refused/order/persistence coverage.
- `tools/provenance_verified_anchors.json` — three reviewed formula bindings.
- `TASKS.md` — removed only the completed C06.M.b priority row and body.

## Verification

- `npm test` — passed: citations, comment quotations, 1,337 presets / 5,316 moment comparisons /
  26,740 category comparisons, and 48,764 Node assertions.
- `node tools/test_list_audit.js` — passed; all tests accounted for in both directions.
- `npm run citations` — passed; 512 formula records, 434 VERIFIED and 78 UNVERIFIED.
- `node tools/comment_quotation_check.js` — passed; 0 missing quotations.
- `git diff --check` — passed.
- SVG parsed successfully as XML. Paused UI suites 5–12 were not run.

## Visualization

[C06.M.b Frenzy flow](C06.M.b-frenzy-flow.svg) shows the distinct carriers, late write boundary,
publication, and retained-state recalculation. It also highlights the still-scheduled C06.M.c
Revenant and C06.M.d Vampirism slices.

## Deferred scope

C06.M.c and C06.M.d retain ownership of Revenant and Vampirism. The later F279.5b13 family audit
and bounded modern C06 interaction audits remain scheduled. No new decision or evidence gap was
found in this slice.

## To close C06.M.b

No user decisions are required.
