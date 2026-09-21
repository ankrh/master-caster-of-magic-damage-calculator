# C02.D.b implementation report

## Outcome

C02.D.b is complete under Method C. DOS Weakness now uses the reconstructed native cast path on MoM 1.31, CP 1.60 and CoM 1: a request is admitted by the build-correct gates, writes `BUE_WEAKNESS` `0x0020` to `BATTLE_UNIT.Combat_Effects`, follows the evidenced post-cast continuation, and is consumed and published from that carrier. The finished priority row was removed from `TASKS.md`.

No review agent was launched. Method C assigns implementation and verification to this agent.

## Re-derived evidence

- Cell and binding: DOS `SPELLDAT.LBX` record 162 (`0xA2`) is Weakness on all three builds, class 13, Death realm, effect mask `0x0020`.
- Caller and target: the class-13 human cast reaches enemy-unit target type 10; the opposing-controller term is satisfied by the calculator's curse-target construction.
- Admission: an existing `Combat_Effects & 0x0020` refuses a repeat. Magic Immunity remains a refusal under the calculator's established landed-curse convention. MoM 1.31 and CP 1.60 additionally refuse native `Attribs_1 & 0x0040` (Death Immunity); CoM 1's spell-`0xA2` branch skips that realm-immunity block.
- Writer and carrier: the generic resolver ORs the spell effect mask into `BATTLE_UNIT.Combat_Effects`; Weakness therefore does not belong in the DOS unit-enchantment word or a scalar record field.
- Consumer: `unitcalc.c:3777-3806` reads `BUE_WEAKNESS` on all three builds. Its existing calculator arithmetic remains unchanged: MoM applies the evidenced `-2` shape and CoM 1 the evidenced `-3` shape, including the already-modelled channel distinctions.
- Continuation: MoM 1.31 and CP 1.60 continue through constructor and battlefield recomputation; CoM 1 takes its aggregation call and then the broader constructor/battlefield join established by `P1.1.evidence.md`. Opaque calls remain opaque.
- Ordering: Weakness was placed directly after Shatter in each DOS request chain. No source ranks those two debuffs; the choice follows source-step order and is behaviorally inert because the requests OR disjoint bits.

Primary evidence consulted: `Reference docs/DOS reconstructed/F322.evidence.md`, `Reference docs/DOS reconstructed/F250.3.reconciliation.md`, `Reference docs/DOS reconstructed/P1.1.evidence.md`, `Reference docs/DOS reconstructed/unitcalc.c`, and `Reference docs/F279.4.migration-plan.md`.

## Implementation

- Added `weakness: 0x0020` to `DOS_COMBAT_EFFECT_FIELDS` and a DOS Weakness cast body with the native write and build-specific Death Immunity rule.
- Expanded the C02 DOS cast scope, all three request chains, and the request-mark clear to include Weakness.
- Added admission for shared immunity, versioned Death Immunity, and repeat occupancy; retained the existing versioned DOS continuation.
- Replaced the DOS scalar consumer and publication reads with `dosCombatEffectPresent(..., 'weakness')`. Modern Weakness remains on `EncWeakness`.
- Added five preset fixtures inside the existing curse group and structural checks inside the existing cast-execution suite; no suite was added.
- Added `C02.D.b.flow.svg`, which visualizes the request, gates, carrier, continuation, consumer, and measurement boundary.

## Verification

`npm test` was run in the foreground to completion. The first run stopped in the provenance audit because the newly edited UNVERIFIED line contained internal semicolons; the line was repaired. The complete rerun passed:

- citation audit: all in-scope citations resolved; zero deprecated in-scope line citations;
- provenance audit: 507 formulas (430 verified, 77 UNVERIFIED);
- quotation check: 539 source files searched, zero missing quotations;
- preset checks: 1,332 presets, 5,296 direct comparisons and 26,640 category comparisons, zero failures;
- node unit checks: 48,462 checks, zero failures.

The paused UI suites 5-12 were not run, as required by `TESTS.md`. `git diff --check` passed. The SVG was kept as a standalone review artifact rather than adding a runtime dependency.

## Reviewer packet that Method B would have received

A reviewer would have received the exact C02.D.b diff, the five source documents named above, the three-build cell/caller/writer/consumer trace, the explicit 1.31/1.60 versus CoM 1 Death Immunity divergence, the all-build request-chain and clear changes, the five numeric presets, the structural cast-execution additions, the visualization, both `npm test` outcomes, and the statement of unproven boundaries below.

## Measured domain

The measurements cover all three requested DOS cells. Numeric presets cover admitted Weakness on 1.31, 1.60 and CoM 1, plus the refused MoM Death-Immunity case and admitted CoM 1 bypass case. Structural checks cover the literal `0x0020` carrier write, repeat refusal, one-write behavior, Magic Immunity refusal on every DOS build, the Death-Immunity split on every DOS build, and continuation into the versioned consumer. Existing full-corpus tests cover interactions with the broader stat model.

## Remaining unproven or deliberately unmodelled

- A marked curse is still treated as evidence that the resistance roll landed. This is the shared deliberate calculator deviation, so `weakness:cast` remains UNVERIFIED rather than being promoted.
- The opaque calls identified by the reconstruction remain opaque; this change does not infer effects for them.
- Movement and other out-of-calculator consumers of the post-cast record remain outside this task.
- The temporary flat execution path retains a logical Death-Immunity fallback because it lacks a native cast record; qualified cast execution reads `Attribs_1` directly, and F279.5 owns removal of the flat path.
- The shared memory file declared by the global contract was not present at `C:\Users\ander\.claude\projects\c--CoM2-damage-calculator\memory\MEMORY.md`; no memory instructions were assumed.

## To close C02.D.b

No user decision is required.
