# C01.M.b remainder report: the modern Invisibility admission is now qualified

**Outcome: finished.** I committed `5ec9fb6` on `main` and did not push. The commit deletes the C01.M.b priority row from `TASKS.md`; the row had no separate body. I did not stage or edit `PROPOSALS.md`, where your own uncommitted entry is still present.

**Category:** faithfulness. **Method:** C.

**For the coordinator:** save this text as `.reviews/C01.M.b/REPORT.C01.M.b.remainder.md`. The earlier `REPORT.C01.M.b.md` is unchanged.

**Diagram:** `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\C01.M.b\C01.M.b.remainder.flow.svg`. It shows the call path, the new arm row, the refused and admitted branches, and the checks. The flat fallback that F279.5 removes is shown in amber: a marked Invisibility on its own no longer reaches it, but a card with another unqualified cell still does.

## What the last run left open, and what closes it

The last run qualified everything except one compiled arm of `ValidUnitSpellTarget`, at `$0053E4CC..$0053E501`. F368 has now reconstructed that arm.

**What F368 says the arm does.** `Reference docs/Caster binary/F368.evidence.md`:118 gives it as:

> `if (sp = 62)  and BU.invisible        {+$D5} then Result := SPTAlreadyHasAbility; { C23 $0053E4F0; $0053E4FA }`

- `:242` adds that the arm's refusal is final: [62] is group 1, the tail is not selected, and A6's test on base flag [28] runs before it.
- `:200` confirms the arm's address range: "[62] is `$0053E4CC..$0053E501`".
- `:205-207` states the rule for combining refusals: the last refusal that fires, in address order, is the one returned.

**The `Immunitycheck`-gated tail does not run for [62].** Under LC, F368's table (`:209-212`) selects the tail only for slots 5, 68 and 89 and for groups 13 and 16. [62] is `SpellTypeGroup=1`: `CoM2 1.05.11 base/spells.ini`:1348-1360 and `Warlord 1.5.12.9/spells.ini`:1652-1664, confirmed in the previous run and unchanged.

**Offset +$D5 is the `invisible` byte** in both reconstructed record layouts: `Units.RecalculateUnits.pas`:225 (`$005A769C`) and `Combat.ApplyAttack.pas`:144.

**The calculator's permanent record carries that byte from the template.** `cast_execution.js` maps `invisibility` to `invisible` in `MODERN_CAST_NATIVE_ABILITY_FIELDS` and copies it into the persistent record at `prepare`. The marked half is a request, not a seed; the check below confirms that a marked-only card has `persistent.invisible === false`.

**No modelled script writes `BU.invisible` itself.** A search of the Warlord `.CAS` scripts finds only writes to the `EncInvisibility` enchantment flag:

- `CreateUnit.CAS`:235
- `UnitCalcPre.CAS`:288 (the Marionette Ascension Sorcery arm)
- `COSpell.CAS`:588

None of these is the ability byte. The Marionette grant is a recalculation write to the calculated record, so the arm never sees it.

## What changed

- **`Calculator/cast_execution.js`**
  - Added a new `invisibility` row to `MODERN_SINGLE_SPELL_ABILITY_ARMS`: slot 62, field `invisible`, code `SPTAlreadyHasAbility`, site `$0053E4F0`. This extends F369's table rather than adding a second mechanism. The C01 handler already routed any key in that table through `modernSingleSpellAbilityArm`, so the handler body did not change.
  - `markedAbilities:invisibility` is now qualified (`implemented: true`), and its evidence names F368 through `withSingleSpellArmEvidence`.
  - I updated three comments that had become stale.
- **`tools/unit_checks/derivation_stages.js`** (both modern builds):
  - The earlier assertion that a marked Invisibility forces a flat run now asserts that it runs on the cast path, with a qualified cell citing F368.
  - New: a card with both innate and marked Invisibility runs on the cast path. Its template seeds `BU.invisible`, and the [62] request is refused with the arm's reason (`spell 62 refuses permanent invisible (SPTAlreadyHasAbility, $0053E4F0)`). No `EncInvisibility` is written, and the unit is still invisible through its template field.
  - New: an `invisible` that is set only on the calculated record at admission time does not refuse the cast.
- **`Calculator/presets_immunities_and_abilities.js`:** I updated the section comment and the `invisibilityCastCoM2` description, which described the old flat mode. Expected values are unchanged.
- **`Reference docs/F279.4.migration-plan.md`:** the C01.M cell now says "2 of 3 migrated" and records the qualification.
- **`TASKS.md`:** the finished C01.M.b row is deleted.
- **`.reviews/C01.M.b/STATUS.C01.M.b.md`** has new status lines, and the new diagram is committed. Both were force-added because `.reviews` is gitignored.

## What was measured

**Fixture modes, probed through `preset_evaluation`:**
- `invisibilityCastCoM2` (8.000 / 1.265), `invisibilityCastBlurWarlord` (6.000 / 1.549) and `invisibilityCastRangedBlockedCoM2` (0 / 0) now run on the **cast** path, with unchanged values.
- `marionetteAscensionInvisibilityWarlord` stays flat (6.500 / 1.628), because Marionette Ascension is not a migrated domain.

**Mutations, each run over `runDerivationStageChecks` and then reverted:**
- **Arm row removed:** the check fails at "the Invisibility cell is qualified on evidence naming F368".
- **The arm skipped only for Invisibility:** the check fails at "permanent BU.invisible refuses the [62] cast with its own arm's reason".
- **The arm reads the calculated record:** the check fails at "a calculated-only invisible does not refuse the [62] cast".

**No preset can show the admission.** A refused cast on an innately invisible unit leaves the ability set either way. The only readers of `EncInvisibility` other than region c are outside the model: Warlord's Arcane Ward (`UnitCalcPre.CAS`:467) and stealth (`UnitCalc.CAS`:48). So the admission is checked structurally only.

## Verification

- `npm test`: exit 0.
  - Citations PASS; provenance 548 formulas (462 verified, 86 UNVERIFIED).
  - Comment quotations: 522 exact, 23 reflowed, 46 prose, 0 missing.
  - preset_checks: 1400/1400.
  - node_unit_checks: 50,584 assertions, 0 failures.
  - The first run failed because an apostrophe I added closed the string in a fixture description early (a SyntaxError). I fixed the wording and re-ran; the green run is the one above.
- `node tools/test_list_audit.js`: every test is accounted for in both directions.
- `git diff --check`: clean.

## Left unproven

- **F368's own open loader conditions** (LC, `:264-270`).
- **The cast's own store in the binary.** The `invisibility:cast` provenance stays UNVERIFIED, as before.
- **The refusal code.** The reason text matches the arm's code, but the check asserts only whether the cast is admitted or refused. It does not replay the lower-precedence codes.
- **Warlord writers of `EncInvisibility` that are still not modelled:**
  - Arcane Ward (`UnitCalcPre.CAS`:467-469).
  - The Midget Submarine at creation (`CreateUnit.CAS`:233-235). This is already a filed low-priority TASKS item.
  - The sea/Wraith Form and Kraken arms (`UnitCalcPre.CAS`:1304, :1283).
  - Mass Invisibility (`Units.RecalculateUnits.pas`:2127).

## Deferred scope and notes

- **Stale comment belonging to C01.M.c.** The comment above C01.M.c's coverage clause in `cast_execution.js` (around line 7510) still says the [69] arm is one "no reconstruction covers", and justifies itself with "for C01.M.b's reason". F368 now covers [69] (C18). I left it for the C01.M.c row, which runs next, rewrites that clause, and can add [69] to the same table.
- No new filings.

## To close C01.M.b

No decision is needed to close this row.

1. Accept that [62]'s admission is checked structurally only, with no preset? The outcome cannot move any number the calculator models. Recommendation: **yes**.
