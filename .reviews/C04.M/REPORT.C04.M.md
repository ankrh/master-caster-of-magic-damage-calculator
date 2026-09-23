# C04.M: modern Chaos Channels and granted flags (second attempt)

Category: faithfulness. Method C. Commit `2ac8965`. **Outcome: partially done. The row is left open.** The three modern cells (`ccDefense`, `ccFireBreath`, `ccFlight` on CoM2 1.05.11 and Warlord 1.5.12.9) now run natively in most combinations. Two combinations stay on the flat path, blocked by a compiled-evidence gap and a record gap. Two rulings in this run depend on E02.a, which the user has not answered yet.

(The first, blocked attempt's report is in git history at commit `321f300`.)

## Cells and dependencies (re-read from `Reference docs/F279.4.migration-plan.md`)

- **Cells:**
  - C04.M owns `enchantment:ccDefense` / `ccFireBreath` / `ccFlight` for C2 and W (ownership appendix, lines 598-600).
  - `enchantment:blackChannels` is 131/160 only, so it has no modern cell.
- **Dependencies:** B04.M, N02.a.M, N02.b.M, N02.c.M, E02.a. None of them is still in `TASKS.md`. E02.a's closing questions are unanswered.

## Claims re-derived

1. **Spell record.** Both builds' `spells.ini` [93] (CoM2 :1806-1818, Warlord :2121-2133):
   - `SpellTypeGroup=5`, `CastingLocation=1`, no `EnchantmentID`, no `NonHero` key.
   - Both builds' `MODDING.INI`:439 set `CCRangedFBAllowed=0`, and :1107 sets `OverlandSpellEffect=OLSpell`.
2. **Writer, admission and hook order** (`Caster binary/F346.evidence.md`, read, not re-derived):
   - The helper writes exactly one of `BaseUnits.OverlandEnchantmentFlags[EncCCArmor / Flight / Breath]`: `$005C42BE`, `$005C42EC`, `$005C431A`.
   - It does nothing if any base overland CC byte is already set.
   - Its exclusions:
     - Flight: base `flying` (`$005C41C7`).
     - Breath: base `firebreath > 0` (`$005C4234`).
     - Breath: base `ranged > 0` while `CCRangedFBAllowed=0` (`$005C4266` / `$005C4275`).
   - Spell-93 admission can refuse in two ways. The later one wins:
     - permanent Fantastic → `SPTMustBeNormal` (`$0053DD65`);
     - any calculated `EncCC*` flag → `SPTAlreadyHasBuff` (`$0053E408`).
   - Group 5 has no owner test.
   - Hook order: helper (`$005C5049`) → `RecalculateUnit` (`$005C5055`) → common overland tail (`$005C84B5`) → OLSpell (`$005C856C`).
3. **Consumers read the merged aggregate:** `Units.RecalculateUnits.pas`:777 (Breath), :1575 (Flight), :1587 (Armor), :2256 (Flight movement).
4. **New finding that corrects E02.a's "Position" claim.** E02.a said Chaos Channels then Destiny is the order in which the two coexist. In base CoM2 they never coexist:
   - Slot 229's continuation calls `RemoveNormalUniteffects`, which clears all three **overland** CC flags (`F276-source.evidence.md`, stores `$5C4403` / `$5C442F` / `$5C445B`). That is the layer the helper writes.
   - So Chaos Channels then Destiny loses the mutation if Destiny is admitted.
   - Destiny then Chaos Channels is refused by `SPTMustBeNormal`.
   - The existing `cc*OverridesDestinyCoM2` fixtures therefore state a record neither order reaches. They stay on the flat path.
   - On Warlord the pair can coexist, but only if OLSpell copies the flags into the generic layer (item 6).
5. **E02.a question 3, as far as existing reconstructions can settle it:**
   - `ValidUnitSpellTarget` compares `sp` against these constants (from `.reviews/F346/packet.md`): 2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 89, 93, 99, 125, 130, 131, 164, 168, 172, 173, 229.
   - The overland neighbours are slots 16, 54, 123, 138, 179, 257, 264, 338 and 344. None of them has a slot-specific arm, so Chaos Channels' position is inert against them.
   - **Slot 229 does have one.** At `$0053DF82 cmp sp,$E5` there is a 13-instruction body, `$0053DF8B..$0053DFC0`. F346 and F347 skipped it, and no reconstruction covers it. Whether Destiny admits a Chaos-Channelled unit is therefore unknown. **This is a Method B gap.**
   - Six migrated combat requests also have slot arms whose bodies are not reconstructed (2, 41, 44, 99, 131, 164). Their handlers already leave the arm out for every identity, including innately Fantastic or Chaos ones. That assumption predates this row.
6. **Warlord's OLSpell arm is unresolved.**
   - The arm is the `SChaosChannels` block that ends at `NOTCHAOSCHANNELS`. Its condition line is `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, which is missing a closing parenthesis.
   - One branch sets all three permanent generic CC flags; the other copies each overland flag into the generic layer.
   - How the script interpreter handles the malformed line is unknown, and no calculator input states Doom Mastery. So no step is made for it.
   - Over the qualified domain the arm has no effect. The only reader that tells the two layers apart is Apotheosis's overland clear, and that pair is excluded. Base CoM2's OLSpell has no Chaos Channels arm.
7. **The base CoM2 record has no `flying` field**; the Flying control is Warlord-only. 34 roster rows in `units_com2.js` list "Flight". For those templates the helper's Flight exclusion depends on an input the calculator does not carry.
8. **Warlord's Doom Mastery blocks are not modelled.** These are the `UnitCalcPre.CAS` block that sets all three flags every pass and the creation hook. No Doom Mastery input exists anywhere in the calculator, so the native path, like the flat path, assumes Doom Mastery is absent.

## What was implemented

- **Carriers** (`stats_identity.js`, `permanentCastFlagSteps`):
  - `buffs:ccDefense:cast`, `buffs:ccFireBreath:cast`, `buffs:ccFlight:cast` write the overland flag. They are modern-only and marked UNVERIFIED, pointing to F346.
  - They carry no stand-ins, so flat results are unchanged.
  - Added to both modern chain manifests and to `steps.js` scopes.
- **Consumers** now read the merged `EnchantmentFlags` on modern builds; DOS still reads the marks (C04.D):
  - `a:chaosChannels:fireBreath:race`, `c:chaosChannels:flight`, `c:chaosChannels:armor:race`.
  - `c:chaosChannels:armor` is emitted whenever the request was attempted and gated on the flag.
  - `ccGrantsThisSlot`, `chaosChannelFlagAt` (used by the IsChaosUnit/IsDeathUnit arm and `greatUnbindingActive`).
  - The Fire Breath channel is still created from the attempted request (`nativeMarkedAbilities`).
- **Native program** (`cast_execution.js`):
  - Domain and selection helpers: `modernC04KeyInScope`, `modernC04Refusals`, `modernC04Domain`.
  - The marks are cleared from the source-step environment; [93] is added to both spell tables.
  - One handler per key:
    - admission in order: calculated-flag refusal, permanent-Fantastic refusal, helper no-op, helper exclusions;
    - write: the carrier;
    - continuation: `localOverlandRecalculation`, then `finishOverlandRequest(…, 93)`.
  - Publication: `abilities.cc*` comes from the aggregate flag.
  - Coverage evidence per cell.
- **Request order** (`CAST_REQUEST_CHAINS`): **this moves requests relative to others.**
  - Base CoM2: `ccDefense, ccFireBreath, ccFlight` now **lead** the chain, ahead of `destiny`. This rests on E02.a's pending decision (question 2).
  - Warlord: they are placed **after `spiritLink`** and before `destiny`. This departs from E02.a's "ahead of every other request". Spirit Link's OLSpell arm clears the permanent Fantastic that `SPTMustBeNormal` reads, and this order is the one in which a Fantastic card marking both gets both. E02.a's creation-first argument applies to base CoM2 only.
  - Among the three outcomes the order is a ruling. Only the first admitted outcome lands; the others are refused.
- **Kept off the native path** (`modernC04Refusals`):
  - Destiny/Apotheosis marked beside any CC mark (the slot-229 arm gap).
  - A Flight request on a base CoM2 roster template whose `UNITS.INI` row flies.
  - Custom base CoM2 cards state no flight, so they qualify.
- **Tooltips**: the three `enchantments.js` tooltips now state the modern refusals.

## What was measured, and over what

- Every modern fixture carrying a cc mark (29 at the start) was evaluated before re-expecting anything. Three changed:
  - `ccFireBreathAddsToExistingCoM2` and `…Warlord`: a base-fire-breather is now refused (8 → 4). **Retired claim:** "the modern Breath block adds rather than assigns". The cast cannot reach it, because the helper never draws Breath for a unit with base firebreath > 0. The pair was renamed `ccFireBreathRefusedOnFireBreather{CoM2,Warlord}` and now carries the refusal. The add-vs-assign distinction is no longer checked anywhere; it matters only for non-cast origins the calculator does not model.
  - `eternalNightPoorVisionReadsRealmAtItsOwnBlockWarlord`: its Fantastic Death card is now refused (4 → 6). I restated it on a non-Fantastic Death card. It is 4 again and still tests the same claim; the ablation still gives 2 (measured).
- **New fixtures**, with the flat value each one departs from:
  - `ccFireBreathRefusedOnRangedCoM2`: 1 (flat 5).
  - `ccFlightRefusedOnFlyerWarlord`: 0.1 (admitted would be 0.3).
  - `ccDefenseRefusedFantasticCoM2` and `ccDefenseRefusedFantasticWarlord`: 3 each.
  - `ccDefenseAdmittedNormalCoM2`: 0.
  - `ccDefenseBeforeFireBreathCoM2`: 1 (flat 5).
  - `ccDefenseAfterSpiritLinkFantasticWarlord`: 0. This is the order case; without Spirit Link the same card measures 3.
- **Structural checks** folded into `derivation_stages.js`, for both builds:
  - qualification and request context/order;
  - store layer and destination; no generic, combat or permanent-Fantastic write;
  - reader skipped before the store and applied after it; no replay on a later pass;
  - parity of published Defense and identity with the flat path;
  - four refusal reasons;
  - a recalculation follows the store;
  - the Destiny domain refusal names `$0053DF8B..$0053DFC0`;
  - roster-flyer Flight stays flat while Armor and custom-card Flight qualify.
- **Existing checks adjusted.** Each asserted a state the native path now refuses, or a trace-level equality between flat and cast runs:
  - Two uses of Chaos Channels as the example of an "uncovered" key now use modern Animate Dead (blocked on C05.c.M).
  - `step_traces` Fire Breath attribution probe now uses empty Ranged/Fire Breath fields.
  - `derive_unit_stats` now puts Chaos Channels beside Thrown instead of Ranged.
  - The `ability_origins` Eye-of-Heaven digest now compares values without traces.

## Left unproven

- The slot-229 arm body.
- The interpreter's handling of Warlord OLSpell's malformed `IF`.
- Doom Mastery on Warlord (no input exists).
- Whether `ValidUnitSpellTarget` is the overland admission at all (F346 found `SpellEffect` does not call it).
- The slot arms of the six combat requests (pre-existing assumption).
- Warlord's `UnitCalc.CAS` `NOTCCBREATH` top-up block is not modelled. The cast cannot reach it; only unmodelled origins can.

## Changed files

- `Calculator/`: `cast_execution.js`, `stats_identity.js`, `stats.js`, `combat_abilities.js`, `stats_manifests.js`, `steps.js`, `enchantments.js`, `test_tree.js`, `presets_protections_and_weapons.js`, `presets_ranged_and_haste.js`.
- `tools/unit_checks/`: `derivation_stages.js`, `step_traces.js`, `derive_unit_stats.js`, `ability_origins.js`.
- `Reference docs/`:
  - `Engine verification evidence.md`: D39 gains a "C04.M implementation" block.
  - `F279.4.migration-plan.md`: new row for the migrated domain.
- `.reviews/C04.M/`: `STATUS.C04.M.md`, and the diagram [C04.M.native.flow.svg](C04.M.native.flow.svg). It shows the call flow, highlights the F279.5-owned flat fallback, and marks the gaps.
- `TASKS.md` and `PROPOSALS.md` are unchanged. The user's `CLAUDE.md` edit was not staged.
- `.reviews/` is gitignored, so the diagram was force-added.

## Verification

- `npm test`: PASS.
  - Citations PASS: 542 formulas, 458 verified, 84 UNVERIFIED.
  - Quotations: 509 exact, 22 reflowed, 46 prose, 0 missing.
  - Presets: 1379 of 1379.
  - Node unit checks: 50,223 assertions, all passed.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --check`: clean.

## Proposed filings (not written to TASKS.md)

1. **Binary reconstruction (Method B).**
   - What: `ValidUnitSpellTarget` slot-229 arm `$0053DF8B..$0053DFC0` (13 instructions), CoM2 1.05.11 `Caster.exe`.
   - Why: it decides whether Destiny/Apotheosis admits a Chaos-Channelled unit, which is the last C04.M combination.
   - Recommendation: file it, placed before C04.M's remainder. It may also be worth putting the six combat slot arms in the same packet.
2. **Decision.** How should a base CoM2 roster template that flies be represented for the helper's Flight exclusion? Options: give the base CoM2 record a template-only `flying` field, or keep refusing. Recommendation: file it as a decision.
3. **Decision.** Warlord's input boundary for Doom Mastery and Chaos' Blessing (E02.a covered base CoM2 only), including how OLSpell's malformed line behaves. Recommendation: file it; low priority.

Outcome: partially done (row C04.M left open); commit `2ac8965`; npm test PASS (citations, quotations 0 missing, presets 1379/1379, unit checks 50,223), test_list_audit clean, git diff --check clean.

## To close C04.M

C04.M is not finished. What remains is the Destiny/Apotheosis combination (Method B gap `$0053DF8B..$0053DFC0`) and base CoM2 flying roster templates. Most decisions are deferred to the sequence closing block.

1. Keep base CoM2's Chaos Channels requests ahead of Destiny and every other request, as E02.a's pending question 2 recommended? This run relies on it. Recommendation: **yes**.
2. On Warlord, place Chaos Channels after Spirit Link rather than first, so a Fantastic card marking both receives both? Recommendation: **yes**.
3. Rank the three outcomes Defense, then Fire Breath, then Flight, so only the first admitted one lands? Recommendation: **yes**.
4. Refuse a marked outcome the helper excludes (fire-breather or ranged unit for Breath, flyer for Flight), rather than substituting the outcome the helper's redraw would produce? Recommendation: **yes**.
5. Accept E02.a's question 3 as settled for the overland neighbours (no slot arms), with the Destiny pair excluded? Recommendation: **yes**.
6. File the Method B row for the slot-229 arm (filing 1)? Recommendation: **yes**.
7. File the base CoM2 flying-template decision (filing 2)? Recommendation: **yes**.
8. File the Warlord Doom Mastery / OLSpell input-boundary decision (filing 3)? Recommendation: **yes**, low priority.
9. Accept retiring the "Breath adds rather than assigns" fixture claim as unreachable from the modelled origins? Recommendation: **yes**.
