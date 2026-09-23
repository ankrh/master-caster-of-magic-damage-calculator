# C03.M — mental/Warp curses, modern

Category: faithfulness. Method C. Commit `3d8897d`. **Outcome: blocked; row left open; no
calculator change.** Saved by the coordinator from the implementation agent's returned answer (the
harness refuses subagent report writes); content is the agent's, condensed.
Diagram: [C03.M.flow.svg](C03.M.flow.svg).

## Cells

Appendix (`F279.4.migration-plan.md`), each `131,160,C1,C2,W | C03`: `warpAttack` (604),
`warpDefense` (605), `warpResist` (606), `vertigo` (614), `mindStorm` (615). DOS half handled by
C03.D/.b/.c (line 332). C03.M owns 10 cells: five keys × CoM2 1.05.11, Warlord 1.5.12.9.
Dependencies F272.2c, C01.M, C04.M (line 277); requirements at 161 and 332.

## Claims re-derived

1. `spells.ini` (both builds): [53] Vertigo group 13, `EnchantmentID=25`, `Illusion=True`,
   `CastingLocation=255` (base 1214–1229, W 1516–1531); [67] Mind Storm group 14,
   `EnchantmentID=14`, `Illusion=True` (base 1419–1433, W 1726–1740); [89] Warp Creature group 5,
   `Realm=3`, no `EnchantmentID` (base 1749–1762, W 2062–2075).
2. Writers reconstructed: generic combat store `$5CA1F0` (`F250.2.combat.evidence.md`);
   `WarpCreatureEffect` (`F250.2.combat.reconstruction.md`:153-189) exits if all three flags set,
   else draws `$40495C(EAX=3)` and retries to an unset index among 6/7/8.
3. Admission reads calculated `Units`: Illusion refusal `$5C9C43` (:301, +0xC4); Magic Immunity
   refusal `$5C9D2D` (:312, +0xC6); group 14 skips that gate and the resistance call (:307). Before
   this `ValidUnitSpellTarget` reaches an unreconstructed tail at `$0053E65A` for groups
   {4,13,14,16}, slots {5,68,89} (`P2.1.reconstruction.md`:222-229, :243).
4. Consumers: compiled Vertigo/Warp blocks (`CoM2 binary - unit recalculation.md` ~:1058-1063);
   Warlord `UnitCalcPre.CAS` blocks gated on opponent Doom Mastery / Domain of the Enchanter (no
   controls).
5. F272.2c closed 2026-09-15 (`14f63d9`); C01.M.b (row 212), C01.M.c (row 213) open; C04.M blocked.
6. Probes: all five keys select `flat` on both builds; `trueSight` (both) and `eyeOfHeaven` (W)
   select `cast`; marked `magicImmunity`, `invisibility`, `ccDefense` select `flat`.
7. Native Undead gives `EncUndead` but `illusionImmunity=false` (engine sets it in recalculation,
   `Units.RecalculateUnits.pas`:1645-1653; calculator at combat time, `combat_effects.js`:64);
   native Warlord Hierophany leaves both immunities set (script clears them,
   `UnitCalc.CAS!NOEPIPHANY!-17..-11`; calculator strips post-chain, `stats_identity.js`:3745).

## Why no cell qualifies

- vertigo: admission reads calculated Magic Immunity, owned by C01.M.c ("must be re-cut rather than
  added to"); Illusion read wrong on the native record in item 7's cases.
- mindStorm: no reconstructed refusal on Magic Immunity; the calculator's refusal is right only if
  the `$0053E65A` tail refuses it — unresolved predicate. Item 7 applies.
- warp*: Magic Immunity gate applies (slot 89, group 5) → waits on C01.M.c; outcome reachability
  rests only on the `System.Random` symbol name (F250.2 declines to infer); slot-89 tail
  unreconstructed, so independence from C04.M's Chaos Channels state (`IsChaosUnit`,
  `Q31.evidence.md`) cannot be shown.

A partial excluding known-bad combinations was rejected: the set of native producers/clearers of
the two immunity bytes cannot be shown complete.

## Findings on already-migrated rows (measured, not fixed)

1. Warlord Weakness [162] is group 14 on Warlord, but the native handler refuses a Magic-Immune
   target (probe: mode `cast`, `weakness=false`); group 14 skips that gate in the reconstructed
   code, so the refusal rests only on the `$0053E65A` tail (C02.M.b).
2. The modern C02 handler checks Magic Immunity on the permanent record (`cast_execution.js`:6007);
   the engine reads the calculated record. Warlord Hierophany then Black Sleep/Shatter on an
   innately Magic-Immune target is refused (probe); the engine would admit it.

## Changed files

`Reference docs/Engine verification evidence.md` (D40), `.reviews/C03.M/STATUS.C03.M.md`,
`.reviews/C03.M/C03.M.flow.svg`. TASKS.md, PROPOSALS.md unchanged.

## Verification

`npm run citations` PASS (539, 458 verified); quotations 507/24/46/0 missing; `test_list_audit`
clean; `git diff --check` clean; `npm test` not run (no calculator source changed).

Unproven: the `$0053E65A` tail; `$40495C`'s range; six other guard bytes' INI bindings;
completeness of the calculated record for other native immunity producers.

## Proposed filings (not written to TASKS.md)

1. Binary reconstruction (Method B): `ValidUnitSpellTarget` tail from `$0053E65A` for groups
   {13,14,16} and slots {5,68,89}, plus the output range of `$40495C`; before C03.M (C02.M.b needs
   it too).
2. Faithfulness: modern curse admission reads Magic/Illusion Immunity from the calculated record,
   which carries the Undead illusion immunity and the Warlord Hierophany strip. Fold into C01.M.c.
3. Faithfulness: keep Warlord Weakness on a Magic-Immune target out of C02.M.b's qualified domain
   until filing 1 lands.

## To close C03.M

C03.M is not finished; these are the decisions it defers.

1. Move C03.M below C01.M.c and C04.M (T-3)? Recommendation: yes.
2. File filing 1 (Method B) before C03.M? Recommendation: yes.
3. File filing 2, folded into C01.M.c? Recommendation: yes.
4. File filing 3? Recommendation: yes.
5. Keep C03.M open and blocked until C01.M.c, filing 1 and C04.M land? Recommendation: yes.
