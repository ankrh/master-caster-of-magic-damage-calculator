# C04.M — Chaos Channels / Black Channels and granted flags, modern

Category: faithfulness. Method C. Commit `d645394`. **Outcome: blocked on compiled evidence; row
left open; no calculator change.** Saved by the coordinator from the implementation agent's
returned answer (the harness refuses subagent report writes); content is the agent's, condensed.

## Cells (ownership appendix, `F279.4.migration-plan.md`)

`enchantment:ccDefense` (line 598), `enchantment:ccFireBreath` (599), `enchantment:ccFlight` (600),
each 131,160,C1,C2,W; `enchantment:blackChannels` 131,160 only (618), no modern cell. C04.M owns six
cells: the three `cc*` keys on CoM2 1.05.11 and Warlord 1.5.12.9.

## Claims re-derived

1. `spells.ini` [93] in both builds: `SpellTypeGroup=5`, `CastingLocation=1`, no `EnchantmentID`;
   overland-only, no generic store; the only writer is the special call.
2. Writer `@Spells@ChaosChannelsEffect` `$5C4070..$5C4326` (181 instructions, `@System@Random`),
   reached from `@Spells@SpellEffect` at `$5C5049`; unreconstructed. Unknown: layer, single
   mutation and draw domain, exclusions, extra writes.
3. Admission partly reconstructed: `$0053DD31..$0053DD6C` compares to `0x5d` and tests permanent
   `Fantastic` (`+0x1ac1867`) → `SPTMustBeNormal` (-4) (`Caster binary/P2.1.raw.md`; F264.1 lists
   `$0053DD5B`). The gate at `$0053E374` falls into `$0053E37E..$0053E40F` (145 bytes) for spell 93;
   `P2.1.reconstruction.md:82-90` records it as "external fall-through", unreconstructed.
4. Warlord `OLSpell.CAS` lines 800–815 (`!NOTCHAOSCHANNELS!`): with Doom Mastery sets all three
   generic flags; without, copies each from the overland layer (`IF
   GETOLENCHANTMENTFLAG(TU,EncCCArmor,1) THEN { SETENCHANTMENTFLAG(TU,EncCCArmor,1,1); }` etc.).
   Depends on the helper's overland writes and on the hook's order relative to `$5C5049`
   (unreconstructed).
5. Consumers reconstructed: `Units.RecalculateUnits.pas`:777 (`EncCCBreath`), :1575/:2256
   (`EncCCFlight`), :1587 (`EncCCArmor`); Q31 `ChaosChannel` (`Q31.evidence.md:27-31`).
6. Probe: a `haste` card selects `cast` on both builds; the same card with one `cc*` mark selects
   `flat`. All six cells run flat today under the F279.5-owned selection.

## Why nothing was implemented

Admission body and writer are both open (plus Warlord hook order). Choosing a layer, treating the
three marks as admitted requests, or assuming no refusals would fill unresolved predicates with
defaults. No in-contract implementation exists before the Method B reconstruction.

## Effect on other rows

- E02.a: same helper; one Method B packet serves both. E02.a's question 3 (C04.M proceeds with its
  cast-request part) does not hold: the cast request's writer and admission tail are the gap.
- C04.b.D / C04.c.D: unaffected (DOS writer `Apply_Chaos_Channels` `0xA4DEF..0xA4EEE` is
  reconstructed). If the modern helper also draws exactly one, the modern row will need the same
  kind of deviation C04.c.D plans for DOS.
- C03.M: dependency on C04.M (plan line 277; F279.5c9 "modern: C04 → C03") unmet; C03.M may proceed
  only for cells shown not to read CC flags or the Chaos realm they produce.

## Changed files

`Reference docs/Engine verification evidence.md` (D39 extended with the cast-path gaps and packet
contents); `.reviews/C04.M/STATUS.C04.M.md`; diagram [C04.M.flow.svg](C04.M.flow.svg). TASKS.md and
PROPOSALS.md unchanged.

## Verification

`npm run citations` PASS (provenance 539, 458 verified); quotations 507/24/46/0 missing;
`test_list_audit` clean; `git diff --check` clean. `npm test` not run (no calculator source changed).

## Proposed filing (not written to TASKS.md)

Binary reconstruction (Method B), widening E02.a's: `@Spells@ChaosChannelsEffect`
`$5C4070..$5C4326` + `ValidUnitSpellTarget` spell-93 body `$0053E37E..$0053E40F` + the
`@Spells@SpellEffect` span from `$5C5049` to the `OverlandSpellEffect` hook call, CoM2 1.05.11
`Caster.exe`; before E02.a, C04.M and C03.M.

## To close C04.M

C04.M is not finished; these are the decisions it defers.

1. Widen E02.a's Method B filing to this one packet? Recommendation: yes.
2. Keep C04.M open and blocked until it lands, and withdraw E02.a's question 3? Recommendation: yes.
3. Treat C03.M's dependency on C04.M as unmet, so C03.M runs only cells shown not to read CC state?
   Recommendation: yes.
