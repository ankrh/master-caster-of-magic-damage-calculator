# G07.a — Warlord army grants (Angelic Guardians, Beat of Swiftness, Rally)

Method C, no reviewer. Category: faithfulness. Commit `1d0fee9`. This file was saved by the
coordinator from the implementation agent's returned answer, because the agent's file tools
refused to create it; the content is the agent's.

## Outcome

**Finished.** All three keys qualify native, alone and combined; no refusals.

Angelic Guardians moved from a post-chain rewrite (`applyAngelicGuardiansEffects` in
`combat_effects.js`, called from `normalizeCombatUnit`) to a positioned step `d:angelicGuardians`
at its script rank, after combat Flame Blade and before the Night Goblin block. The old function
is deleted (no compatibility code; the hover chain must come from the ordered steps). The G07
group row names this move: "include Angelic Guardians post-chain mutation".

One number moves, towards the script: the block reads `BASEFANTASTIC(U)` from the permanent
record as it stands when the block runs, which Spirit Link's overland `SETSTAT(TU,AFantastic,1,0)`
has already cleared. A Spirit-Linked Fantastic Chaos unit therefore now gets Exorcise −0 (the old
code read the pre-cast Fantastic flag and gave nothing). New fixture
`angelicGuardiansSpiritLinkedChaosWarlord` pins 5.000; sibling
`angelicGuardiansFantasticChaosNotBuffedWarlord` (no Spirit Link) pins 0. No existing expectation
changed.

Corpus: 10 fixture sides state a G07.a key (including two new); 9 now run native (the 8 older ones
all ran flat at HEAD, measured on a HEAD worktree). `angelicGuardiansLifeHeroTierWarlord` stays
flat through the earlier hero refusal.

## Cells and dependencies

Plan execution row `F279.4.migration-plan.md:295`, appendix `:713`, `:717`, `:732`, Warlord only:
`enchantment:angelicGuardians`, `enchantment:beatOfSwiftness`, `enchantment:rally`. Siblings:
G07.b (`greatUnbinding`, `temporalTwist`), G07.c (`plague`, `global:hurricane`, `global:poxHost`).
Dependencies N01.a.M, N01.b.M, N02.a.M, N02.b.M, N02.c.M, N04.M, B02.M: no TASKS row each.
Audits naming G07: F279.5b19, c25, c27, c29. All three keys are `nonRecord` inputs; the only
producer row is `exorcise` regionD, changed from `postChain:applyAngelicGuardiansEffects` to
`step:d:angelicGuardians` with `admits: ['angelicGuardians']`.

## Claims re-derived (Warlord 1.5.12.9)

- Side read: `Scripts.TXT:387-391`, `HASCOMBATGLOBAL(W,CGE,I)` is the owner's global for I=1.
- Rally: `UnitCalcPre.CAS:1510-1515`, `SResist +2` under `HASCOMBATGLOBAL(W,CGRally,1)`, inside
  `INCOMBAT` (`:979`) after Prayer (`:1496`). Existing `b:rally` already in order; unchanged.
- Beat of Swiftness: `UnitCalc.CAS:1501-1515` in `!COMBATOVERRIDE!` after the tactical HALT
  (`:1471`); `RECKLESS=(%R(((GetStat(U,SDefense,0))/10))` subtracted from Defense; order Blaze of
  Glory, Beat of Swiftness, Hierophany matches the chain. Unchanged.
- Angelic Guardians: `UnitCalc.CAS:338-348`, gate `HASGLOBAL(W,GEAngelicGuardians)`, tests
  Exorcise = 100; grant arm when race is Life or `BASEFANTASTIC(U)=0`, sets `0 - (race=Life)`;
  improve arm otherwise sets `existing - (2 + (race=Life))`; record 1 is `AFGlobal=1`
  (`MASTER.CAS:1084`); inside `INCOMBAT` (`:173`), after `:320-333`, before `:351`.
- Equivalence of the new position except Spirit Link: no later write of `SRace` or `AFExorcise`
  (`UnitCalc.CAS:97` and `:114-117` precede it); `OLSpell.CAS:489-497` clears permanent
  `AFantastic` under `IF BASEFANTASTIC(TU)`.
- Other producers of `CGBeatOfSwiftness`: `COSpell.CAS:538-542` (Conduit of Chaos),
  `UnitCalcPre.CAS:776-783` (item power 84, equipment, deferred).
- None of the three is a city-creation grant.

## Changed files

`Calculator/cast_execution.js` (G07.a evidence/keys/scope, domain, key skip, coverage, removed
`AngelicGuardiansEffects` exclusion), `Calculator/stats_sequence.js` (`angelicGuardiansExorciseAt`,
step `d:angelicGuardians`, native `attackflags` / flat scalar), `Calculator/stats.js`
(`unitRealmAt` exposed), `Calculator/stats_manifests.js`, `Calculator/steps.js`,
`Calculator/stats_origins.js`, `Calculator/combat_effects.js` (function deleted),
`Calculator/combat_phases.js` (call removed), `tools/provenance_audit.js`,
`tools/provenance_verified_anchors.json` (key renamed, same citation/hash),
`Calculator/presets_warlord_effects.js`, `Calculator/test_tree.js`,
`tools/unit_checks/derivation_stages.js` (G07.a structural block), migration plan, control
census rows, `Modern realm test inventory.md`, `JOURNAL.md`, `TASKS.md` (row 42 deleted).

New fixtures: `angelicGuardiansInquisitorsNativeWarlord` 9.919 (sd 0.896), improve arm reading
the native record left by the Sancta Basilica write; `angelicGuardiansSpiritLinkedChaosWarlord`
5.000 (sd 5.000).

## Measured

- Mutations: dropping the native `attackflags` write fails 3 fixtures; dropping the key skip fails
  the qualification check; breaking producer coverage fails.
- Native vs flat over 1,300 cards (1,100 native): 0 differences.
- New tree vs HEAD (flat): 10 of 1,300 differ, all Angelic Guardians + Spirit Link on a Fantastic
  Chaos card.

## Unresolved

1. Beat of Swiftness tie rounding: `Scripts.TXT:43` defines `%R` only as "Round the operand
   (3.75->4)"; `roundTiesToEven` is evidenced for compiled `@System@@ROUND`, not this operator.
   Decides Defense 5, 15, 25, …. Pre-existing, same on both paths. Needs Method B of the CAS
   expression evaluator in CASTER.EXE, range unknown.
2. Item power 84 and Conduit of Chaos are not controls.
3. Hero cards stay flat (B02.Mh/H01).
4. Movement and display writes out of scope.

## Notes for G07.b and G07.c

`postChain:applyHierophanyAbilityStrip` remains in `excludedProducer`;
`applyTemporalTwistEffects` is still a post-chain strip; `global:hurricane` and
`global:poxHost` are input roots needing their own selection term.

## Verification

`npm test` (background, exit 0): citations PASS; provenance 532 formulas (457 verified);
quotations 491 exact / 24 reflowed / 46 prose / 0 missing; presets 1,366 fixtures, 5,432
comparisons, all passed; node unit checks 49,764 assertions, all passed. `test_list_audit`: every
test accounted for. `generate_preset_stdev --check`: 0 lines. `git diff --check`: clean. UI suites
5-12 not run (paused).

Diagram: [G07.a-army-grants-flow.svg](G07.a-army-grants-flow.svg).

## To close G07.a

Deferred to the sequence's `To close the sequence` block; nothing later waits on them.

1. Accept the qualified G07.a domain (three keys native, no refusals)? Recommendation: yes.
2. Accept replacing the post-chain Angelic Guardians rewrite with `d:angelicGuardians`, including
   Exorcise −0 on Spirit-Linked Fantastic units? Recommendation: yes.
3. File the CAS `%R` tie-rule reconstruction (Method B, binary reconstruction)? Recommendation:
   yes, low priority.
