# C06.M.c — Warlord Revenant (Method C, 2026-09-22, no reviewer)

Report returned by the implementation agent as its final answer and saved unchanged by the
coordinator (the agent's file tools refused to create it). Implementation commit: `8fe8c44`.

## Outcome
A Warlord `revenant` mark is now a request for spell [256]. It runs natively whenever every other cell in the run qualifies.

1. **Admission** (`Calculator/cast_execution.js`, the Revenant handler):
   - The runtime record must be [256], group 1, enchantment 79, casting location 255, or the handler throws.
   - It refuses when the current owner is not the caster, or when the permanent Overland or Combat `EncRevenant` is already set.
   - There is no Undead or immunity refusal.
2. **Source write:** `buffs:revenant:combatSource` sets `BaseUnits[0].CombatEnchantmentFlags.EncRevenant`.
3. **Continuation:** `continueModernCombatCast` runs COSpell's Revenant arm, which reuses the existing `revenant:undeadCast` store to set permanent generic `EncUndead` on `BaseUnits[0]`. The recalculation follows.
4. **Calculated package:** a new step `b:revenant:deathTouch` sits after `b:godsPlayDices`.
   - Every pass rebuilds it from the retained `EncRevenant`: general and ranged Death Touch are cleared, and melee Death Touch is set to 0 on the native attack-flag records.
   - It exists in cast mode only.
   - The existing `c:undead` step and the other Undead readers use the retained `EncUndead` unchanged.
5. **Publication and combat:**
   - `abilities.revenant` is published from the finished `EncRevenant`.
   - Death Touch is published from the native general record, so a cleared flag drops the unit's intrinsic value.
   - Warlord touch placement seeds its melee and ranged records from the published native records.
   - `applyRevenantEffects` and the Revenant branch of the placement now run only on the flat path. F279.5 removes them.
6. **Great Unbinding** also reads the record's `EncRevenant`, as the script does. Great Unbinding is not a qualified cast cell, so a run combining it with Revenant stays flat.

## Cells and controls
- **Plan cell:** `F279.4.migration-plan.md:715`, `| enchantment:revenant | W | C06 |`, is the only Revenant cell. `enchantment:vampirism` (`:716`) belongs to C06.M.d.
- **UI control:** `Calculator/enchantments.js:195`, key `revenant`, a Warlord-only checkbox. It is the only control that expresses Revenant.

## Claims re-derived from source
- **Spell record:** `spells.ini:4600-4617` gives [256] Revenant as group 1, casting location 255, enchantment 79.
- **Constants:** Warlord `MASTER.CAS:278` has `SRevenant = 256` and `:753` has `EncRevenant = 79`. Base CoM2's `MASTER.CAS` has no `EncRevenant`, so the flag is seeded on Warlord records only.
- **Compiled path** (`F250.2.combat.reconstruction.md`):
  - The immunity rejection gate at `:291-329` covers only groups 4/12/13/14/16 and spells 5/68/89.
  - The group 15/1 store at `$5C9FD3` is at `:340-350`.
  - Group 1 then leaves through `Unsupplied_5CA369` at `:364-374`.
  - The common tail at `:455-462` runs the combat spell script and then the recalculation.
- **COSpell arm:** `COSpell.CAS:653-656` is `SETENCHANTMENTFLAG(TU,EncUndead,1,1)`. Selector 1 is the base record (F235).
- **Package:** `UnitCalcPre.CAS:1768-1777`, gated on `GetEnchantmentFlag(U,EncRevenant,0)`.
  - The attack-flag selector is 1 Global, 2 Melee, 3 Ranged (`Scripts.TXT:641-642`).
  - 100 means absent: `UnitCalc.CAS:508` tests `(GetStat(U,AFDeathTouch,0,1))<100`.
- **Tactical-combat gate:** the section only runs in tactical combat (`UnitCalcPre.CAS:1705`). That is already the calculator's standing assumption; `b:godsPlayDices`, in the same section, has no gate either.
- **Other `EncRevenant` readers:**
  - Great Unbinding, `:1373`: implemented.
  - Specialist Death Mastery, `:1594`: not modelled, since there is no Specialist input.
  - Death Ascension hero grant, `:561-563`: hero domain.
  - `DisAbil.CAS:355-360`: display only.

## Changed files
- `Calculator/cast_execution.js`: spell record, scope, domain, coverage, clearing the request mark, Warlord-only `EncRevenant` seeds, the handler, the COSpell step, publication.
- `Calculator/stats_sequence.js`: `b:revenant:deathTouch`.
- `Calculator/stats_manifests.js`: the region-b position and the request chain order `'undead', 'revenant'`.
- `Calculator/steps.js`: version scopes for the two new steps.
- `Calculator/stats.js`: native Death Touch publication; Great Unbinding's `EncRevenant` term.
- `Calculator/combat_effects.js`: native channel seeding; flat-only gates on the two Revenant approximations.
- `Calculator/stats_identity.js`: `revenant:undeadCast` is now VERIFIED against `COSpell.CAS`.
- `Calculator/stats_origins.js`: corrected producer text.
- `Calculator/presets_warlord_effects.js`, `Calculator/test_tree.js`: new fixture `revenantClearsIntrinsicRangedDeathTouchWarlord` (0.000, against its sibling `deathTouchRangedMagicWarlord` at 8.000); two vacuity notes rewritten for the native path.
- `tools/unit_checks/derivation_stages.js`: structural checks for admission and refusal of the occupied repeat; the three refusal cases, none of which invokes a writer; store layers and order; the pre-cast pass skipping the package and the post-cast pass applying it; melee-only Death Touch over an intrinsic -3; publication; a repeated recalculation with no replay of the cast or COSpell; Undead-plus-Revenant admission order; base CoM2 not qualifying.
- `tools/provenance_verified_anchors.json`: three reviewed bindings.
- `Reference docs/Caster binary/F235.undead-write-timing.md`: ownership sentence updated.
- `TASKS.md`: C06.M.c priority row and body removed.
- `.reviews/C06.M.c/STATUS.C06.M.c.md` and `.reviews/C06.M.c/C06.M.c-revenant-flow.svg`.

## Verification
`npm` was not on the agent's PATH, so the four `npm test` commands were run directly with Node v24.21.0.
- Citations: passed, 514 formulas (437 verified, 77 unverified).
- Comment quotations: 0 missing.
- Presets: 1,338 fixtures pass; 5,320 moment and 26,760 category comparisons.
- Node unit checks: 48,808 assertions pass.
- `node tools/test_list_audit.js` passes, `git diff --check` is clean, and the diagram parses as XML.
- Not run: the paused UI suites 5-12, so page behaviour is unvalidated.

## What was measured
- All six existing Revenant fixture sides and the new fixture now run in cast mode, with unchanged numbers.
- Mutations, each reverted afterwards:
  - Without the publication drop: `revenantOverwritesStrongerDeathTouchWarlord` goes from 5 to 8, and the new fixture from 0 to 8.
  - Without `b:revenant:deathTouch`: three Death Touch fixtures fail.
  - Without the COSpell step: the True Light fixture goes from 4 to 5, the Undead-immunity fixture from 0 to 8, and the stage check fails.

## Left unproven or not implemented
- **Regeneration writes** (`UnitCalcPre.CAS:1774-1775`) are not modelled. Regeneration is a declared non-goal, the roster import carries no Regeneration value, and the script's `<=-1` branch suggests, but does not establish, that -1 means absent. Writing it would mean inventing a starting value, and nothing modelled reads it.
- **Group-1 admission** stops at the owner and occupied-source checks, as in C06.M.b. F264.1's target-screen ladder is reconstructed only for groups 15 and 16.
- **Combined domain:** proven only where every other cell qualifies. Runs with Vampirism, Great Unbinding or any other unqualified cell stay flat.

## Deferred scope and possible filings (not written to TASKS.md)
- C06.M.d can reuse the native melee/ranged seeding in placement and the native Death Touch publication. Its own work remains: the repeated late `UnitCalc.CAS` `EncUndead` write, Blood Sucker and Create Undead.
- Possible filing (other, refactor): the group-1 admission check ("owner plus occupied Overland/Combat source") is now written inline in more than ten handlers. A shared helper would give it one home; recommended after C06.M.d.
- Minor observation: C06.M.b seeded `EncFrenzy:false` on base CoM2 records, although base CoM2's `MASTER.CAS` has no such flag. Harmless; `EncRevenant` is seeded on Warlord records only.

## Visualization
[C06.M.c Revenant flow](C06.M.c-revenant-flow.svg) shows the call path from selection through admission, the store, COSpell, the recalculated package, publication and combat placement. The temporary flat-path code that F279.5 removes is marked in red.

## To close C06.M.c
1. Accept closing C06.M.c with Revenant's Regeneration writes left unmodelled, since Regeneration is a declared non-goal and has no roster input? Recommendation: yes.
2. Keep the request-chain ruling that Undead is attempted before Revenant, so a card marking both admits both (the numbers are the same either way)? Recommendation: yes.
