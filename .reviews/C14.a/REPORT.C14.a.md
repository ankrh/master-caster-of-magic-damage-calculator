# C14.a — Warlord Shadow Strike, Blaze of Glory and Berserk

Method C, no reviewer. Category: faithfulness. Commit `0599475`. Saved by the coordinator from the
implementation agent's returned answer (the harness refuses subagent report writes); content is
the agent's, condensed.

## Outcome

**Finished.** The three cells run natively, alone or together, with no refusal inside the
qualified domain. No authored fixture expectation changed.

## Cells and dependencies

Plan C14.a row: `enchantment:berserkWarlord`, `enchantment:blazeOfGlory`,
`enchantment:shadowStrike`, Warlord only (appendix `| W | C14 |`). Dependencies N01.a.M, N01.b.M,
N03.M, N04.M, B02.M have no TASKS row. C14.b's cells untouched.

## Claims re-derived (Warlord 1.5.12.9)

| Key | `spells.ini` | Group | Location | EnchantmentID | Other |
|---|---|---|---|---|---|
| Blaze of Glory | [253] | 1 | 255 (combat) | 77 | `NonHero=True` |
| Shadow Strike | [255] | 1 | 0 (overland+combat) | 78 | |
| Berserk | [280] | 1 | 255 (combat) | 85 | `Disabled=True` |

`MASTER.CAS:275/277/302` (spell slots), `:751/752/759` (enchantment ids). No `.CAS` tests
`SP=SShadowStrike`/`SBlazeOfGlory`/`SBerserk`; other writers belong to other sources (Power of
Death `COSpell.CAS:629`, Power of Chaos `:601`, node/lair `EnterCombat.CAS:505`, `:520`, Mystic
Surge `SpellMysticSurge.CAS:41,42,45`, Death Ascension `UnitCalcPre.CAS:551`, Chaos Boon `:492`).
Each cast is the compiled generic group-1 combat store
`M8[UnitAddress(TargetIndex, $1AC1D68) + e] := 1` (`F250.2.combat.reconstruction.md`, $5C9FD3).

Admission per F264.1: owner = caster; duplicate test reads the permanent overland and combat layers
($0053E050, $0053E090). Blaze `NonHero` reads permanent `ishero` ($0053DF71); heroes are outside
the domain. Berserk reaches a unit through the Troll Medicineman charge (`UNITS.INI` [150]
`Spellability=280`, `Spellcharges=1`); whether a charge takes the same targeting ladder and store
is unread (same gap as F254.1 §7).

Readers (selector 0): `b:berserkWarlord` `UnitCalcPre.CAS:1121`; `d:shadowStrike:thrown`
`UnitCalc.CAS:1255`; `d:blazeOfGlory` `UnitCalc.CAS:1483`. No permanent writes; order Berserk (b),
Shadow Strike before Blaze (d) matches the chain, now checked.

## What changed

- `stats_identity.js` carriers (Insulation/C11.M pattern): `shadowStrike:cast` (UNVERIFIED, combat
  arm only), `blazeOfGlory:cast` (VERIFIED; flat path carries `!u.ishero`), `berserkWarlord:cast`
  (UNVERIFIED, charge route unread).
- `stats_sequence.js`: readers gate on the record aggregate, not the mark.
- `stats.js`: `shadowStrikeRequested`/`blazeOfGloryRequested` read `nativeMarkedAbilities` for
  seeds; `warlordBerserk` removed; stale "-10% To Block" comment fixed.
- `cast_execution.js`: C14.a spells/flags/scope/evidence, domain term, skip, `castMarks` clears,
  template rows, one handler per key (record → owner → duplicate → carrier →
  `continueModernCombatCast`), publication and coverage.
- `stats_manifests.js`, `steps.js`: carriers after `buffs:insulation:cast`; Warlord scope.
- `derivation_stages.js`: C14.a block (qualification, one request each, Fantastic qualifies, hero
  flat, order, admitted + duplicate refusal, single store not replayed, reader before/after,
  no accumulation, flat equality, publication). `step_traces.js`: Shadow Strike trace reads the
  final pass only.
- Fixtures: `blazeOfGloryReadsBerserkArmorWarlord` 7.0 (Armor-before-Berserk 8.0; no Berserk
  To Hit 6.8); `shadowStrikeReadsPreBlazeMeleeWarlord` 11.0 (Blaze-first 13.0).
- `provenance_verified_anchors.json` (`blazeOfGlory:cast` added), migration-plan row, three census
  rows, `JOURNAL.md`, TASKS row 45 deleted.
- Diagram: [C14.a-offensive-grants-flow.svg](C14.a-offensive-grants-flow.svg).

## Measured

25 fixture sides state a C14.a key; 0 native at HEAD `a66c845`; 22 native now; 3 flat on other
rows' inputs (hero; `colossalStrength`; `mindStorm`). Native vs flat on 8 hand-built cards: equal.
Mutations: empty write fails 24 comparisons; forced Blaze refusal fails admission check; uncleared
mark changes nothing (no reader consults it).

## Blaze of Glory and the strike-flag group (G07.b 5a)

Confirmed by probe: Zeal + Blaze derives First Strike false, then post-chain `applyZealEffects`
publishes true; the script clears it after Zeal's grant. The fault is Zeal's placement (C14.b), not
Blaze's; left to G07.b's F-a.

## Unresolved

1. Berserk charge route (UNVERIFIED gap on `berserkWarlord:cast`).
2. Shadow Strike overland arm not modelled.
3. Blaze `NonHero` unreachable natively (heroes refused; H01/B02.Mh).
4. Other producers of these flags unmodelled (unchanged).
5. Zeal after Blaze (above).

## Proposed new tasks

None beyond G07.b's F-a.

## Verification

First full `npm test`: exit 1 on one unit check ("Shadow Strike-created modern Thrown has one
applied grant entry: expected 1, got 2"); citations PASS, provenance 535 (458 verified),
quotations 500/24/46/0 missing, presets 1,368 fixtures / 5,440 comparisons passed. After fixing
the check, `node tools/node_unit_checks.js` alone: 49,929 assertions passed. `test_list_audit`,
`generate_preset_stdev --check`, `git diff --check` clean. UI suites 5-12 not run (paused). The
coordinator re-ran the full `npm test` after the commit; see the sequence report.

## To close C14.a

Deferred to the sequence's `To close the sequence` block.

1. Accept the qualified domain? Recommendation: yes.
2. Accept Berserk's charge modelled through the generic group-1 path with the unread route
   recorded as UNVERIFIED rather than filed as Method B? Recommendation: yes.
3. Leave Zeal-after-Blaze to G07.b's F-a? Recommendation: yes.
