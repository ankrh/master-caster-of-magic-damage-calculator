**Outcome:** finished. The rule is written up as a proposal and is waiting for your decision.

**Commit:** `dd79255`. `PROPOSALS.md` is modified but not committed, as the brief requires.

**Validation** (the documentation rule in TESTS.md; no suite needed):
- `npm run citations`: PASS. Every in-scope citation resolves.
- `node tools/comment_quotation_check.js`: 524 exact, 23 reflowed, 46 prose, 0 missing.
- `node tools/test_list_audit.js`: "Every test is accounted for in both directions."
- `git diff --check`: clean.

**Proposal text** (appended to `PROPOSALS.md`):

```
Document: CLAUDE.md
Section: Damage calculator purpose and non-goals — new paragraph after "Doom Mastery is assumed absent: …"
Change: addition
Text:
A `.CAS` `IF` condition whose brackets do not balance is read as its author evidently intended:
each missing `)` is supplied at the end of the condition, immediately before `THEN`, and a surplus
`)` at the end of the condition is ignored. The rest of the line is evaluated as written. This is a
ruling, not a reconstruction of the script interpreter.
```

---

# REPORT F374: a rule for reading unbalanced `IF` brackets

Category: decision. Method C. No calculator code changed and no interpreter reconstruction was done, as the task instructs.

## What was done

1. **Where the bad bracket sits in each condition.** A throwaway script in the scratchpad (not committed) took each of the 42 listed lines, cut the text from `IF` to the next `THEN`, removed comments and counted brackets left to right.
   - **Extra `)` (19 lines):** in every one, the extra `)` is the last character before `THEN`. So "ignore the stray `)`" and "stop reading at the stray `)`" give the same result on every listed line.
   - **Missing `)` (23 lines):** in every one, the missing `)` belongs to a group still open when `THEN` is reached.
2. **The documented evaluation order.** `Reference docs/Script source/CAS reference/Scripts.TXT`:57-58 says: "Operator priority doesn't exist. Processing is from the left to right but does use recursion." Under that order, the author's evident closing point gives the same value as closing at `THEN` on every missing-`)` line.
3. **Candidate readings for each line.** I read the surrounding script for every line and compared five readings:
   - **A:** supply the missing `)` at the end; ignore the stray final `)`.
   - **F:** the condition counts as false.
   - **S:** the whole `IF` statement is skipped.
   - **H:** the script halts.
   - **T:** the condition counts as true (only where it changes the answer).

   The per-line table is now a "Readings (F374)" section in `C:\AI projects\master-caster-of-magic-damage-calculator\Reference docs\Script source\Unbalanced IF conditions.md` (reference tier).

## Findings

**Reading A gives the evident intent on 41 of 42 lines.**

**Readings F and S remove a named feature on most lines.** Sources are Warlord 1.5.12.9 unless marked:
- `UnitCalcPre.CAS`:1821: Tactician loses First Strike and +1/+1.
- `UnitCalc.CAS`:134: the Archmage's Mentorship +40 MP is never granted.
- `CombatEndTurn.CAS`:212: the Trapped flag never clears.
- `CombatEndTurn.CAS`:182: Night of Death never ends at this check.
- `ProdCost.CAS`:198: every unit, not just Crysx engines, enters the Crysx-engine cost block.
- `UnitCalcPre.CAS`:1567: under F, Goblin Pox gives goblins −3 and everyone else nothing, which inverts its intent. Under S, nobody is penalised.

**Reading H would halt a script every time it runs** (for example, the unit calculation of every Divine Protection unit). The developers would have seen that in testing.

**Only one line fits badly: `EndofCombat.CAS`:829** (Book Collectors scoring flag `SR`).
- Evaluated left to right, reading A gives `((Spec = 0) %AND sum) < 6`.
- The evident intent, "not a Specialist and fewer than 6 retorts", needs a missing `(` before `((RETORT`. It is not a case of a stray `)`.
- The misfit comes from the evaluation order, not the bracket rule. The calculator does not model this line.

**Two other lines rely on the left-to-right order in `Scripts.TXT`** for reading A to give the intent:
- `COSpell.CAS`:669
- `UnitCalcPre.CAS`:1611

**Out of scope, noted only:** some statements that are not `IF` conditions also have unbalanced brackets. Examples are `COSpell.CAS`:58-59, which also lack `;`, and `DisAbil.CAS`:413. The proposed rule does not cover them.

## Which branch the rule selects (for F375 and F376)

For F375:
- **`OLSpell.CAS`:802** reads as `HASGLOBAL(W,GEDoomMastery)`. CLAUDE.md takes Doom Mastery as absent, so the `ELSE` branch (:808-811) runs and copies the overland Chaos Channels flags to the base enchantment flags.
  - The `THEN` writes at :803-806 are not reached. That is consistent with the assumption in claim 5 of the F371 report.
  - The `ELSE` copy does run. Reading S would skip both branches, so under S the copy would not happen.

For F376. I did not check which of these lines the calculator models; that is F376's job. For each, the condition the rule selects:

| Line | Condition read under the rule |
|---|---|
| `UnitCalc.CAS`:134 | Archmage **and** Archmage's Mentorship known → +40 max MP |
| `UnitCalc.CAS`:626 | Tactician **or** (Khan scoring **and** neutral player) → `GOTO "TACTICIANEFFECT"` |
| `UnitCalcPre.CAS`:881 | Lucky = 0 → set Lucky (inside Divine Protection's `ELSE`) |
| `UnitCalcPre.CAS`:1197 | any of the three Warp Creature flags → all three. Unreachable with Doom Mastery absent: the `GOTO` at :1195 skips it |
| `UnitCalcPre.CAS`:1567 | race = Goblin → the −1 branch; otherwise the −3 `ELSE` |
| `UnitCalcPre.CAS`:1611 | (C = 0 **or** (C > 0 **and** city race ≠ home race)) **and** unit race = home race |
| `UnitCalcPre.CAS`:1821 | Tactician **or** (Khan scoring **and** neutral player) → First Strike, +1 attack, +1 defense |
| `COSpell.CAS`:56 | original unit's `SMultiLabel` = 12 → copy Children of the Mother |
| `COSpell.CAS`:669 | (caster = W **and** Charismatic) **or** (caster < 0 **and** Charmed > 0) → penalty 2 |
| `CombatEndTurn.CAS`:182 | Night of Death present → check whether it expires |
| `CombatEndTurn.CAS`:212 | `SEnabler` < 1 → clear Trapped |
| `DisAbil.CAS`:418, :584, :862, :863, :1399, :1406 | display lines only; each condition as written, minus the final `)` or plus the closing `)` |
| `EcoPower.CAS`:104 | fortress plane ≠ city plane → `GOTO "DIFFERENTPLANE"` |

## What a reviewer would have been given

- **Re-derived from source:** every bracket position and every intent comes from the shipped Warlord 1.5.12.9 and CoM2 1.05.11 `.CAS` files at the lines cited in the table. The evaluation order comes from `Scripts.TXT`:57-58.
- **Measured:** the bracket count of all 42 listed conditions.
- **Not proven:**
  - How `@Scripts@Run` and `@Scripts@EvaluateExpression` actually behave. That is ruled out of scope by your instruction.
  - Whether `%AND` accepts inputs other than 0 and 1, which matters for `EndofCombat.CAS`:829.
  - Which listed lines the calculator models (F376's job).

## Changed files

- `C:\AI projects\master-caster-of-magic-damage-calculator\Reference docs\Script source\Unbalanced IF conditions.md`: new "Readings (F374)" section.
- `C:\AI projects\master-caster-of-magic-damage-calculator\Reference docs\Engine verification evidence.md`: the OLSpell bullet now points to the proposed ruling and the readings section.
- `C:\AI projects\master-caster-of-magic-damage-calculator\TASKS.md`: F374's priority row and body deleted.
- `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F374\STATUS.F374.md`: status file.
- `C:\AI projects\master-caster-of-magic-damage-calculator\PROPOSALS.md`: proposal appended; not committed.

There is no visualization: nothing in the calculator changed.

## Deferred scope and possible filings (for the closing block)

- **Documentation:** scan statements other than `IF` conditions (`SETSTAT`, `AddAbilityLine` and so on) for unbalanced brackets and missing `;`, and decide whether the rule should cover them. Recommendation: file it at low priority, only if F376 finds a modelled statement of that kind.
- **Stale TASKS references:** the F375 and F376 bodies still say "Needs F374". Their real dependency is now "Needs the F374 proposal merged". The wording is yours to update when you merge.

## To close F374

1. Merge the proposed CLAUDE.md ruling (missing `)` supplied at the end of the condition, stray final `)` ignored)? **Recommendation: yes.** It gives the evident intent on 41 of 42 lines. The one misfit, `EndofCombat.CAS`:829, is not a calculator line and fails because of evaluation order, not brackets. Once merged, F375 and F376 are unblocked. The decision is yours; this run only proposes it.
2. Accept that under the ruling Warlord `OLSpell.CAS`:802 takes the `ELSE` copy (:808-811) when Doom Mastery is absent, as F375's starting point? **Recommendation: yes.**
3. File a documentation row to scan non-`IF` statements for unbalanced brackets? **Recommendation: no for now.** Revisit only if F376 finds a modelled statement of that kind.
