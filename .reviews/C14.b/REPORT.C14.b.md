# C14.b — Warlord Zeal, Venom, Colossal Strength and Dishearten Prophesy

Method C, no reviewer. Category: faithfulness. Commit `171e481`. Saved by the coordinator from the
implementation agent's returned answer (the harness refuses subagent report writes); content is
the agent's, condensed.

## Outcome

**Finished.** All four cells run natively, alone, together or with C14.a keys; no refusals. No
existing fixture expectation changed; two new fixtures pin the Zeal order fix.

## Cells and dependencies

`enchantment:colossalStrength`, `enchantment:disheartenProphecy`, `enchantment:venom`,
`enchantment:zeal`, Warlord only (`| W | C14 |`). C14 acceptance: "each grant/strip and resulting
ability reader follows its script selector, with repeated calculation idempotence checked."
Dependencies N01.a.M, N01.b.M, N03.M, N04.M, B02.M have no TASKS row.

## Claims re-derived (Warlord 1.5.12.9)

| Key | `spells.ini` | Group | Location | Enchantment | Other |
|---|---|---|---|---|---|
| Zeal | [240] | 1 | 255 | 73 | `Disabled=True` |
| Venom | [244] | 1 | 0 | 74 | |
| Colossal Strength | [246] | 1 | 0 | 75 | |
| Dishearten Prophesy | [342] | 3 (city) | 1 | — | not a unit cast |

`MASTER.CAS:262/266/268/364`, `:747-749`. No spell-specific script arm; generic group-1 store
(F250.2); no Fantastic refusal for group 1 (F264.1). Other writers: Power of Nature
(`COSpell.CAS:577-578`), Power of Life (`:618`), neutral buffs (`EnterCombat.CAS:491,528,529`),
Mystic Surge (`SpellMysticSurge.CAS:37-39`), item powers 78/83 (`UnitCalcPre.CAS:622,660`). Zeal
reaches units via `Spellability=240` on Inquisitors/Grand Inquisitor (`UNITS.INI` [231] line 6662,
[276] line 8121).

Readers: Zeal `UnitCalc.CAS:320-323` (gate `GETENCHANTMENTFLAG(U,EncZeal,0)=0 %OR
GETITEMPOWER(U,78)>0`; sets First Strike, Negate First Strike; after Weakness `:311-317`, before
True Sight `:327`). Venom `UnitCalc.CAS:62-72` (Poison Immunity; `AFPoison` 100→1 else +1).
Colossal Strength `UnitCalc.CAS:1219-1235` (1 + 40% melee/physical ranged/thrown). Dishearten
Prophesy `UnitCalcPre.CAS:1641-1644`, `CITYENCHANT(C,CEDisheartenProphesy)>0`, Resistance −2,
behind `C<1` and `W=A`; `Scripts.TXT:305-309`: returns the caster's player id, 0 = human, so a
human-cast curse is ignored (other tests use `>=0`/`>-1`: `DisInfo.CAS:116`, `EcoUnrest.CAS:196`,
`UnitCalcPre.CAS:1648`). The mark is modelled as a computer wizard's curse; tooltip says so.

### Zeal and the strike-flag group

Confirmed: at HEAD Zeal + Blaze gave dmgToA 0 (First Strike survived Blaze's clear); also Zeal +
Hierophany gave dmgToA 5 (post-chain Zeal re-granted Negate First Strike after the Hierophany
strip). Script order: Zeal `:320`, Temporal Twist `:575`, Tactician `:644`, Blaze `:1497`,
Hierophany `:1565`/`:1572`. Zeal is earliest, so `d:zeal` at its rank fixes both without the group
move; `applyZealEffects` deleted; `zealStrippedByTemporalTwistWarlord` still passes. Tactician vs
Hierophany (G07.b 5b) left to F-a.

## What changed

- `stats_identity.js`: carriers `zeal:cast` (UNVERIFIED, charge route unread, F254.1 §7),
  `venom:cast`, `colossalStrength:cast` (UNVERIFIED, combat arm only); `negateFirstStrike` in
  `POSITIONED_GRANT_WRITES`.
- `stats_sequence.js`: `d:zeal` (reuses `zealAbilityDerivation`'s verified citations, anchor key
  renamed, same hash); `d:venom`/`d:colossalStrength` gate on `EnchantmentFlags`; native
  `d:venom` writes `attackflags.poison`/`poisonvalue`.
- `stats.js`: `venomActive`/`colossalStrength` pre-sequence gates removed.
- `combat_effects.js`, `combat_phases.js`, `tools/provenance_audit.js`: `applyZealEffects` deleted.
- `cast_execution.js`: C14.b spells/flags, combined C14 table shared with C14.a, domain term, skip,
  `castMarks` (Dishearten keeps its mark), templates, coverage, `excludedProducer` adds `d:zeal`.
- `stats_manifests.js`, `steps.js`, `stats_origins.js`, `enchantments.js` (Dishearten tooltip).
- Fixtures: `zealFirstStrikeClearedByBlazeOfGloryWarlord` dmgToA 5.000 / dmgToB 10.000 (HEAD 0);
  `zealNegateFirstStrikeClearedByHierophanyWarlord` dmgToA 0 / dmgToB 10.000 (HEAD 5).
- `derivation_stages.js` C14.b block; `step_traces.js` Vampirism/Colossal trace reads final pass.
- Migration plan, five census rows (plus stale Angelic Guardians entry in the
  `normalizeCombatUnit` order line), `JOURNAL.md`, TASKS row 46 deleted.
- Diagram: [C14.b-late-grants-flow.svg](C14.b-late-grants-flow.svg).

## Measured

16 fixture sides state a C14.b key; 0 native at HEAD, 15 now (`warpBeforeColossalStrengthWarlord.a`
flat on `warpAttack`). 40 hand-built cards: all native, native = flat on all stat, channel, poison,
immunity and strike fields. HEAD vs now on the same cards: only published strike flags differ.
Mutations: dropping Venom's native write fails the block and 3 Venom fixtures; dropping Zeal's
NFS write fails the block and `zealGrantsNegateFirstStrikeWarlord`; both new fixtures fail at HEAD.

## Unresolved

1. Zeal charge route (UNVERIFIED). 2. Venom/Colossal overland arm. 3. Zeal item-power-78 skip.
4. Dishearten caster id stated by the mark. 5. Heroes flat (H01/B02.Mh). 6. Tactician before the
Hierophany clear (G07.b 5b), left to F-a.

## Proposed new tasks

None new. G07.b's F-a narrows to Temporal Twist, Tactician and the Hierophany strip.

## Verification

First `npm test`: exit 1 on "Vampirism records one coordinated region-d melee transfer" (card now
native, multi-pass trace). After the fix: `npm test` exit 0 — citations PASS; provenance 538 (458
verified, 80 UNVERIFIED); quotations 504/24/46/0 missing; presets 1,370 fixtures, 5,448
comparisons; node unit checks 50,063 assertions. `test_list_audit`, `generate_preset_stdev
--check`, `git diff --check` clean. UI suites 5-12 not run (paused).

## To close C14.b

Deferred to the sequence's `To close the sequence` block.

1. Accept `d:zeal` in-chain with `applyZealEffects` deleted, instead of the full group move?
   Recommendation: yes.
2. Accept Zeal's charge route via the generic group-1 store, recorded UNVERIFIED? Recommendation: yes.
3. Keep the Dishearten Prophesy caster-id tooltip line? Recommendation: yes.
4. Narrow G07.b's F-a to Temporal Twist, Tactician and the Hierophany strip? Recommendation: yes.
