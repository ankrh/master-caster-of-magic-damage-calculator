# F333 — shared modern group-1 admission helper

Method C, no reviewer. Category: other. Commit `1eadeb2`. **Outcome: finished; no behaviour
change.** Saved by the coordinator from the implementation agent's returned answer (the harness
refuses subagent report writes); content is the agent's, condensed.
Diagram: [F333.diagram.svg](F333.diagram.svg).

## What changed

New module-level `modernGroup1Admission(read, current, permanent, flag, occupiedReason,
admittedReason = 'friendly group-1 target with an empty cast source')` after
`continueModernCombatCast`: halts on a non-string `flag`; refuses `'current owner is not the
caster'` if `current.owner !== read('external', 'caster')`; refuses `occupiedReason` if
`permanent.OverlandEnchantmentFlags[flag] || permanent.CombatEnchantmentFlags[flag]`; else admits
with `admittedReason`. Twelve sites call it; every reason string passes through unchanged.

Admission-read order is kept: `executeCastRequests` records reads in order (`admissionReads.push`)
and `derivation_stages` asserts it in places; callers still read `current`, `permanent` and the
runtime row themselves, and every caller already read `external.caster` last. On an owner refusal
the helper reads nothing more, as before.

Source: `Caster binary/F264.1.evidence.md` — `$0053DBEA`, `$0053DC67` read calculated `owner`;
`$0053E050`/`$0053E090` read permanent Overland/Combat flags; "`owner` reading calculated is not a
counter-example: combat can transfer control".

## Handler enumeration (36 `admit:` sites)

Uses the helper (12): fear/immolation dual-source loop; insulation (C11.M); C14 loop (shadowStrike,
blazeOfGlory, berserkWarlord, zeal, venom, colossalStrength); protection loop modern arm (trueSight,
bless, holyArmor, invulnerability); physical-skin modern arm (ironSkin); C09.b modern arm
(endurance, lionheart); C09.c modern arm (landLinking); C01.M (resistMagic); C10.a.M (haste);
Warlord bloodLust → Frenzy; Warlord revenant; Warlord focusMagic.

Left alone (different test): `installOverlandHandler` (groups 1 and 15 in one body with the
group-15 Fantastic term); sanctify (last-result ladder, different read order); resistElements /
elementalArmor modern arm (target read, slot-81 refusal); undead / teleporting (different
carriers); guardianWind / flameBlade / fieryFury (group-15 term); holyWeapon (literal owner 0,
group-15 term); divineProtection (group 15); rust (group 16); C02 Shatter/Rust curses (group 16 with
immunity test); all DOS arms.

The helper has no immunity term, and its comment says none is to be added; the C02 permanent-record
Magic Immunity read (C03.M finding) is untouched and not routed through it.

## Reviewer-equivalent statement

Measured: `npm test` over 1,372 presets and 50,107 unit assertions, no expectation edited. For each
site the old body and the helper make the same reads in the same order, take the same branches and
return the same `{admitted, reason}`; six sites were replaced by one regex requiring the exact old
text (6 matches). Added: the non-string `flag` guard. Unproven: no test checks read-order identity
directly at each site.

## Observations

- F264.1: "no early exits … The *last* matching arm wins". These 12 sites return the owner reason
  first; on a foreign and occupied target the engine's last arm gives the occupied reason. Refusal
  either way; only the reason text differs. Sanctify already models the last-result form.
- The runtime-row assertion (slot/group/enchantment/location) is inline in ~10 handlers; separate
  duplication, out of scope.

## Rewrite option (not taken)

Helper making all reads in one canonical order: simpler, but changes the recorded read order
(observable ledger change), outside "no behaviour change".

## Changed files

`Calculator/cast_execution.js`; `TASKS.md` (row 55 and body deleted); `.reviews/F333/STATUS.F333.md`;
`.reviews/F333/F333.diagram.svg`.

## Verification

`npm test` exit 0 (citations PASS; provenance 539, 458 verified; quotations 0 missing; presets
1,372; node unit checks 50,107). `test_list_audit`, `npm run citations`, `comment_quotation_check`
exit 0; `git diff --check` clean.

## Deferred / proposed filings

1. C02 permanent-vs-calculated Magic Immunity: already in C03.M's report.
2. Optional (other): shared runtime-row assertion helper. Low priority.

## To close F333

1. Keep each caller's admission-read order? Recommendation: yes.
2. File the runtime-row assertion helper now? Recommendation: no; revisit when more handlers land.
