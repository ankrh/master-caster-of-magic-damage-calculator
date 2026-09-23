# REPORT.C01.M.c

**Outcome:** partially done. The second half of the row (the calculated-record reads for modern curse admission) is built. The first half (the Magic Immunity cast) is built but not qualified. One compiled check for spell 69 has never been reconstructed. The row stays open.

**Commit:** `17df578`, on `main`, not pushed. The user's `CLAUDE.md` change was not staged. No `PROPOSALS.md` entry. Because the harness blocks subagent report writes, the coordinator saves this report as `.reviews/C01.M.c/REPORT.C01.M.c.md`.

**Validation (after the last source edit):**
- `npm test`, which ran in the foreground inside the time limit, exited 0:
  - citations pass (546 formulas: 462 verified, 84 unverified);
  - quotations: 517 exact, 22 reflowed, 46 prose, 0 missing;
  - `preset_checks`: 1386/1386 fixtures pass (5512 comparisons);
  - `node_unit_checks`: 50379 pass.
- `test_list_audit`: every test accounted for.
- `git diff --check`: clean.
- Three earlier `npm test` runs failed. I fixed each failure (see "Test edits"), then ran the full suite again.

## The finding that keeps this partial

Spell [69] Magic Immunity has its own check inside `ValidUnitSpellTarget`, the routine that decides whether a spell may target a unit:
- It is `cmp [ebp-$C],$45` at `$0053E29E`, then `jne $0053E2D9`.
- Its body, `$0053E2A4..$0053E2D9` (13 instructions), is not reconstructed anywhere. F347's packet elided it (`.reviews/F347/packet.md`:499-501).
- It sits before the tail, so it runs whatever the pending `Immunitycheck` decision turns out to be.

I followed the brief's rule and C01.M.b's precedent. The cell `markedAbilities:magicImmunity` is unresolved on the modern builds, with that address range as the reason, so a marked Magic Immunity keeps the whole run on the flat path. The flat path writes the same carrier the handler would, so no number depends on the missing check.

The pending `Immunitycheck` decision does not affect [69] itself. It is group 1, and the tail only runs for groups {4,13,14,16} and slots {5,68,89} (`F347.evidence.md`).

## Re-derived claims

- **Spell record:** [69] is `SpellTypeGroup=1`, `EnchantmentID=30` in both builds. `CastingLocation` differs: 2 in base CoM2 and 6 in Warlord (`CoM2 1.05.11 base/spells.ini`:1450-1468, `Warlord 1.5.12.9/spells.ini`:1757-1775). The legend says 6 means "Overland and combat" (Warlord `spells.ini`:240) and 2 means "same as 0" (:236). Both allow the combat arm, which is the one modelled. Because the location differs, the table has one row per build (`C01C_MODERN_SPELLS`).
- **Enchantment ids:** `EncMagicImmunity = 30` in both `MASTER.CAS` files (base :433, Warlord :704). The DOS equivalent is `UE_MAGIC_IMMUNITY 0x00080000` (`unitcalc.c`:48) with no alias line, so the map entry covers all builds, as Invisibility's does.
- **Modern consumer:** `if U.EnchantmentFlags[EncMagicImmunity] then U.magicimmunity := True` (`Units.RecalculateUnits.pas`:1666-1668, `$0059FDED`). It sits right after Guardian Wind (`$0059FD93`) and before Flame Blade (`$0059FE47`).
- **Undead normalization:** at `$0059FBD0` (`Units.RecalculateUnits.pas`:1647-1660) the engine sets Illusion, Death and Cold Immunity on the calculated record. The calculator previously set these only at combat time (`applyUndeadImmunities`), which confirms C03.M item 7.
- **Hierophany strip:** `SETSTAT(U,AIllusionImmunity,0,0)` and `SETSTAT(U,AMagicImmunity,0,0)` are in `UnitCalc.CAS`:1547-1563, the `NOEPIPHANY` block. Before this row the calculator applied them only after the chain.
- **The engine's curse refusal** (`F250.2.combat.reconstruction.md`:288-312):
  - Both guards sit inside a gate: group in [4,12,13,14,16] or slot in [5,68,89].
  - The Illusion guard at `$5C9C43` reads calculated `+$C4` and is skipped for group 4.
  - The Magic Immunity guard at `$5C9D2D` reads calculated `+$C6` and is skipped for group 14 and for NonMagic spells.
- **Script writers of `EncMagicImmunity` I left unmodelled:**
  - Warlord hero wards: `UnitCalcPre.CAS`:431-433 and 472-474 (hero work comes late);
  - Warlord Power of Sorcery: `COSpell.CAS!POWEROFNATURE!+9`, which also confirms the combat layer;
  - Mystic Surge draws: excluded by the deliberate deviation.
- **Three details of the row text were stale:**
  - The fixture count: the eight `magicImmunityGates*` fixtures use the *innate* control. The corpus had **no** marked-Magic-Immunity fixture at all.
  - The line numbers: none of the three sites still names Missile Immunity.
  - The Missile Immunity split: T01 (`d5aade4`) had already split it out of the three sites.
  - I re-cut the three remaining clauses instead of extending them:
    - the old clauses now cover the DOS builds only, owned by C01.D;
    - the modern builds go through the new scope `modernC01cKeyInScope`.

## What was built

**Magic Immunity cast (modern):**
- The map entry `magicImmunity: { modern: 'EncMagicImmunity', dos: 0x00080000 }`.
- `immunities:magicImmunity:marked` now writes `CombatEnchantmentFlags` on the modern builds. DOS keeps its scalar.
- The new region-c step `c:magicImmunity:enchantment`.
- The handler, reusing `modernGroup1Admission`.
- Clearing of the cast mark, and both request-chain entries (it leads the combat group because its origin rank is `immunities`).

**Flat-path curse gate:** `curseRefusedByImmunity` gains a modern term that reads the carrier, in the same way it already reads True Sight. On the flat path every curse is checked before region c runs, so without this term a marked Magic Immunity would no longer refuse curses. This term is a temporary stand-in; F279.5 removes the flat path.

**Calculated-record reads:**
- `undeadImmunitySteps`: the new modern step `c:undead:immunities`. It shares `undeadConversionGate` with `c:undead`, and lives in its own factory because the identity conversions may write only race and Fantastic.
- The new Warlord step `d:hierophany:immunities`. Illusion and Magic Immunity were removed from the post-chain strip, so each clear has one home.
- `modernCombatSpellEffectImmunityRefusal(current, spell)`: the `$5C9C43`/`$5C9D2D` guards over the calculated record. It halts if a spell row does not state `illusion` or `nonmagic`.
  - **No handler calls it yet.** F348 and C03.M wire it in; I made neither of their changes.
  - Its comment names the cases a consumer must keep out of its qualified domain: a group-14 spell on a Magic-Immune target, and any refusal that only the tail makes, which waits on the `Immunitycheck` decision.

## What was measured

- Probe results for both builds:
  - A marked Magic Immunity runs flat, with exactly one unresolved cell.
  - The handler admits the first request and refuses the repeat, and writes only the combat layer; region c then sets the field.
  - A native Undead now has Illusion, Death and Cold Immunity on the calculated record (D40 question 3 found none before).
  - On Warlord, a native Hierophany over an innate Magic and Illusion Immunity clears both calculated bytes, and the new reader then admits Black Sleep.
- Three new fixtures; each fails under its own ablation:

| Fixture | Expected | Ablation | Result under ablation |
|---|---|---|---|
| `magicImmunityCastMagicRangedCoM2` | 0 | region-c step off | 3.000 |
| `magicImmunityCastGatesWeaknessCoM2` | 10 | carrier term removed | 7.000 |
| `hierophanyStripsCastMagicImmunityWarlord` | 3.000 | `d:hierophany:immunities` off | 0 (the existing `hierophanyStripsMagicImmunityWarlord` also fails) |

- `derivation_stages` has a structural block covering the handler, the carrier layer, the Undead writes, the Hierophany clear and the reader's branches. Removing the Undead writes fails it.
- No existing fixture moved.

## Test edits

- **`identity.js`:** the modern case now expects an unresolved admission cell instead of a missing request.
- **`backlog_checks.js` (F23):** the direct-caller Blood Lust case now drops `deathImmunity` along with the marker.
  - Why: base CoM2 Blood Lust sets `EncUndead` in the engine, so the published record now carries the calculated Death Immunity. An unmarked caller would read that as innate.
  - What it still pins: normalization captures the base record before `applyBloodLustEffects`.
- **`stats_origins.js`:** the Illusion Immunity region-c row now names both `c:trueSight` and `c:undead:immunities`. The suite requires a row's versions to equal the union of its steps' versions.

## Left unproven

- What the [69] check reads.
- Where the Magic Immunity cast itself stores its flag in the binary. `magicImmunity:marked` stays unverified.
- The other clears in Hierophany's block (F350 owns them).
- `applyUndeadImmunities` still grants the same immunities at combat time. It has to, because it also serves the flat-only Blood Lust, Vampirism and Revenant grants. As a result it re-adds Illusion Immunity after the Hierophany strip on a Warlord Undead unit, which is behaviour that already existed.
- The unmodelled script writers listed above.

## Changed files

- `Calculator/stats_identity.js`:
  - the map entry and the forked `magicImmunity:marked` step;
  - `magicImmunity:enchantment`;
  - `undeadConversionGate` and `undeadImmunitySteps`;
  - the carrier term in `curseRefusedByImmunity`;
  - the narrowed strip;
  - updated comments on the record-field lists.
- `Calculator/stats_sequence.js`: `hierophanyStandsAt` and `d:hierophany:immunities`.
- `Calculator/stats.js`: wiring for `undeadImmunities`, and a comment.
- `Calculator/cast_execution.js`:
  - `C01C_MODERN_SPELLS`, `modernC01cKeyInScope` and `modernC01cEvidence`;
  - `modernCombatSpellEffectImmunityRefusal`;
  - the spell table, domain selection and the re-cut clauses;
  - clearing of the cast mark, the handler, and coverage for the new steps.
- `Calculator/stats_manifests.js`, `Calculator/steps.js`, `Calculator/stats_origins.js`.
- Fixtures and test tree: `Calculator/presets_immunities_and_abilities.js`, `Calculator/test_tree.js`, and `Calculator/presets_warlord_effects.js` (a stale explanatory note corrected).
- `tools/provenance_verified_anchors.json`: three anchors added through `rebind_provenance_anchors --write`.
- Tests: `tools/unit_checks/derivation_stages.js`, `identity.js`, `backlog_checks.js`.
- Docs: `Reference docs/F279.4.migration-plan.md` (the C01.M row) and `Reference docs/Engine verification evidence.md` (D40 question 3).
- `.reviews/C01.M.c/STATUS.C01.M.c.md`.

**Diagram:** [C01.M.c.flow.svg](C01.M.c.flow.svg). The pieces later rows remove are highlighted amber: the flat fallback and the carrier term (F279.5), the rest of the post-chain strip (F350), and the combat-time Undead grant.

## Filings to add (not written to TASKS.md)

1. **Add the [69] check (`$0053E2A4..$0053E2D9`) to C01.M.b's proposed Method B reconstruction of the elided single-spell checks.** Category: binary reconstruction. Recommended. This unblocks C01.M.b and C01.M.c.
2. **Stop `applyUndeadImmunities` re-adding Illusion Immunity after Warlord Hierophany's strip.** Category: faithfulness. Recommended at low priority; it probably belongs with F279.5 or F350.

## To close C01.M.c

1. Keep C01.M.c open until the [69] check is reconstructed, then qualify the cell with a one-line coverage change? Recommendation: yes.
2. Fold the [69] check into the Method B filing proposed by C01.M.b (filing 1)? Recommendation: yes.
3. F350 now owns only 11 of the Hierophany strip's clears; Illusion and Magic Immunity have moved to `d:hierophany:immunities`. Amend F350's text to say so? Recommendation: yes.
4. File filing 2 (the combat-time Undead grant re-adding Illusion Immunity after the Hierophany strip)? Recommendation: yes, at low priority.
5. The pending `Immunitycheck` decision is unchanged. The new reader leaves group-14 and tail-only refusals out, for F348 and C03.M to exclude. No decision is needed for this row.
