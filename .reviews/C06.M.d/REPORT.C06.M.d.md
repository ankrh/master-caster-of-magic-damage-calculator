# C06.M.d — Warlord Vampirism (Method C, 2026-09-22, no reviewer)

## Outcome

**Finished.** A Warlord `vampirism` mark is now a request for spell [257]. When every other cell in
the run qualifies, the request runs natively as an overland cast. Runs that combine it with an
unqualified cell stay on the flat path, under the F279.5 deviation.

1. **Admission.** The request uses the shared `installOverlandHandler`.
   - The runtime record must be [257], group 15, enchantment 80, location 1, or the handler throws.
   - It refuses a target whose calculated owner is not the caster.
   - It refuses a permanently Fantastic target (the group-15 arm).
   - It refuses a target whose overland or combat `EncVampirism` is already set.
2. **Source write.** `buffs:vampirism:overlandSource` sets `BaseUnits[0].OverlandEnchantmentFlags.EncVampirism`.
3. **Continuation.**
   - First comes the single local `$5C5032` recalculation. Through the merge it already sees the overland flag, so late `UnitCalc`'s Vampirism block runs in this pass.
   - Next comes OLSpell's arm (`vampirismOverlandScriptSteps`), in its own line order:
     - permanent `EncUndead` (this reuses the `vampirism:undeadCast` step);
     - clear the overland `EncVampirism`;
     - set the permanent generic `EncVampirism`.
   - After that come the checkForDrowning recalculation and the combat-entry recalculation.
4. **Region d, split into the script's order.** The five steps are `d:vampirism:transfer`, `d:vampirism:undead`, `d:vampirism:createUndead`, `d:vampirism:bloodSucker` and `d:vampirism:sourceReset`.
   - `transfer` now writes melee only.
   - `undead` is new and cast-only. It writes the permanent generic `EncUndead` on `BaseUnits[0]` on every pass.
   - `bloodSucker` is new and runs on both paths.
   - `sourceReset` was split out of `transfer`.
   - In cast mode the gate is the record's own `EncVampirism` aggregate. The flat path keeps the mark.
5. **Publication.**
   - `abilities.vampirism` comes from the finished aggregate `EncVampirism`.
   - Undead comes from the aggregate `EncUndead`, which was already the cast-mode read.
   - Blood Sucker and Create Undead come from the record fields.
   - Great Unbinding's eligibility test gains the record's `EncVampirism` term.
   - `applyVampirismEffects` now runs for non-native units only and grants Undead alone. Blood Sucker is now the positioned step. F279.5 removes this function.

## Cells and controls

- **Plan cell:** `Reference docs/F279.4.migration-plan.md:716`, `| enchantment:vampirism | W | C06 |`. It is the only Vampirism cell.
- **UI control:** `Calculator/enchantments.js:196`, key `vampirism`, a Warlord-only checkbox. No other control expresses Vampirism. `ABILITY_KEY_ORIGINS.vampirism` has a single `buffs` row.
- **F226.1**, already in place: the all-version innate Create Undead seed, copy and publication, and the positioned `d:vampirism:createUndead` step. It is reused unchanged apart from its gate. Its producer cell had been excluded when Vampirism was unmarked; it is now implemented when Vampirism is marked.
- **F235**, already in place: the `vampirism:undeadCast` store placed before `a:baseCopy` on the flat path, and the timing table. The store is reused as OLSpell's first write.

## Claims re-derived from source

- **Spell record:** `spells.ini:4618-4633` shows `[257]` with `Name=Vampirism`, `SpellTypeGroup=15`, `CastingLocation=1`, `EnchantmentID=80`, and no `NonHero` key.
- **Constants:** Warlord `MASTER.CAS:279` has `SVampirism = 257` and `:754` has `EncVampirism = 80`. Base CoM2 ships no [257]. The key is gated to Warlord, and a test confirms that base CoM2 does not qualify the cell.
- **Overland admission route:**
  - F254.1 §3.3 finds five callers of `ValidUnitSpellTarget`, three of them overland UI or AI, in the one executable both builds share.
  - `IsOverlandUnitTargetingSpell` admits groups {1, 15} to that route.
  - F264.1 gives the group-15 permanent-Fantastic arm (`$0053DCC5`), the calculated owner reads, and the duplicate reads of the permanent overland and combat layers (`$0053E050`/`$0053E090`).
  - I scanned every spell-id comparison in `P2.1.raw.md` over `$0053DB78..$0053E5FF`. None compares against `$101` (257), so no slot-specific arm applies.
  - P2.1 Extent 14 sends group 15 (outside {4, 13, 14, 16}) straight to the return.
- **Store:** `F250.2.overland-store.reconstruction.md:47-71` ends in `M8[EAX+EDX+$01AC1D04] := $01`, the permanent `OverlandEnchantmentFlags`. F273.1a states that the store accepts groups 1 and 15.
- **Continuation:** the handler reuses the `localOverlandRecalculation` + `finishOverlandRequest` pair that Transmute Equipment (slot 264) uses. Slot 257 is not one of the continuation's special slots, 229 and 168.
- **OLSpell path:**
  - The preamble at `OLSpell.CAS:9-24` sets aliases and updates the Time Stop counters.
  - The Tattoo Magic arms (`:65-140`) do not name Vampirism.
  - `:832-839` is `SETENCHANTMENTFLAG(TU,EncUndead,1,1)`, `SETOLENCHANTMENTFLAG(TU,EncVampirism,1,0)`, `SETENCHANTMENTFLAG(TU,EncVampirism,1,1)`, then `GOTO "ENDOFOLSPELL"` and `HALT` at `:1171-1173`.
  - Selector 1 is the base unit, and the setters do not trigger a recalculation (`Scripts.TXT:57-66`, `:602-613`).
- **Late block:** `UnitCalc.CAS:1237-1252` sits after `!NOCOMBAT!` (`:1215`), so it runs on overland and combat passes alike. It is gated on `GetEnchantmentFlag(U,EncVampirism,0)`, the current aggregate.
  - Its order: attack and attack bonus += `%I(THROWNPOW+BREATHPOW)`; base `EncUndead`; `ACreateUndead` and `ABloodsucker` (selector 0); then each positive Thrown, Fire Breath and Lightning Breath set to 1.
- **Timing observed in the executed ledger:**
  - `c:undead` runs skipped, skipped, applied, applied across the initial, local, drowning and combat passes.
  - `vampirism:undead` runs skipped, applied, applied, applied.
  - The local pass's late write is the one that first sets permanent `EncUndead`; OLSpell's store then changes nothing. This refines F235's table, which lists OLSpell as the first writer.
- **Other `EncVampirism` readers:**
  - Great Unbinding (`UnitCalcPre.CAS:1374`): implemented. Great Unbinding is not a qualified cast cell, so a run combining it with Vampirism stays flat.
  - Death Mastery (`:1594`): not modelled, since there is no Specialist input.
  - `DisAbil.CAS:297`: display only.
  - `COSpell.CAS:134`: the Budding summon's copy of Vampirism onto a new unit, outside a single-unit calculation.
  - `SpellMysticSurge.CAS:75` (R=45) and `COSpell.CAS:632` (Power of Death): no calculator input.

## What was measured

- All five Vampirism fixtures now run in cast mode. The four existing ones keep their numbers.
- New fixture `vampirismRefusedOnFantasticWarlord` pins 5.000. Its sibling `vampirismGrantsBloodSuckerWarlord` pins 7.000.
- Mutations, each reverted afterwards:

| Mutation | Preset result | Unit-check result |
|---|---|---|
| M1: no group-15 Fantastic refusal | new fixture 5 → 7 | Fantastic refusal fails |
| M2: no OLSpell permanent `EncVampirism` | BloodSucker 7 → 5; Darkness 4 → 2 | fails |
| M3: late `EncUndead` step made a no-op | all pass | the landed-write check fails |
| M4: no OLSpell `EncUndead` | all pass (the late write covers it) | the ledger check fails |
| M5: no Blood Sucker step | BloodSucker 7 → 5; Darkness 4 → 2 | fails |
| M6: mark gate kept in cast mode | BloodSucker 7 → 5; Darkness 4 → 2 | fails |

- M3 and M4 show that the two permanent `EncUndead` stores are each redundant for results. Only the structural checks can see either one go missing.
- The structural checks were added to `tools/unit_checks/derivation_stages.js`:
  - qualification in Warlord, and no qualification in base CoM2;
  - the overland context and the runtime record;
  - admission, then the three OLSpell layer outcomes;
  - the order: store, the local pass's late `EncUndead`, then OLSpell's three writes;
  - the region-d order within the pass;
  - the `c:undead` and `vampirism:undead` ledgers;
  - publication of all four abilities, plus the transfer and reset values;
  - a repeated recalculation that re-makes the package without re-applying the cast or re-running OLSpell;
  - refusal on overland, combat, controller and Fantastic, each invoking no writer, and admission over a permanent-generic-only flag;
  - Vampirism with Undead: the order is `vampirism:true,undead:false`, and the unit is Undead either way.

## Left unproven or not implemented

- **The `UnitCalcPre.CAS:68-78` region-b overland-flag toggle is not modelled.** On every pass after OLSpell, it clears the base overland `EncVampirism` when `INCOMBAT(U) %OR (OVERLANDACTIVEPLAYER <> W)`, and sets it otherwise.
  - No calculator source exists for `OVERLANDACTIVEPLAYER`.
  - The flag's only modelled consumer is the duplicate test of a *later* Vampirism request, and the chain issues one request per key.
  - The final combat pass would clear the flag anyway, and OLSpell has already cleared it.
  - Consequence: a hypothetical second [257] request after the first would be admitted here. The game refuses it on the owner's overland turn.
  - Precedent: Spirit Link and Transmute Equipment have the same unmodelled toggle.
  - The tooltip now says "Not modeled: overland recast and dispel protection."
- **The overland caller's own argument preparation, between the UI and `ValidUnitSpellTarget`, is not reconstructed.** F273.1a treats that seam as outside what is needed. The Fantastic, owner and duplicate arms rest on F264.1/P2.1, as Holy Weapon, Apotheosis and Transmute Equipment do.
- **`SAttackBonus` is not modelled.** The transfer writes `atk` only, as `colossalStrength` does. This is unchanged.
- **Heroes stay outside the domain** (`unitCastDomain`, "hero constructor and equipment"). The [257] `NonHero` default is therefore unused.

## Duplication noticed (not fixed)

`Calculator/cast_execution.js` states the Warlord overland keys twice:
- the `overlandRequested` list in the modern `prepare` (`['sanctify', 'spiritLink', 'destiny', 'transmuteEquipment', 'vampirism']`, which gained `vampirism` here);
- `modernOverlandCastKey`.

The first list is a second home for the same fact, and this change hit it: the fixtures threw until it was updated. Recommendation: derive the list from `modernOverlandCastKey` once that function is version-exact for the Warlord-only keys. It is not version-exact today (it answers `true` for `sanctify` on base CoM2), which is why the list was left as it is.

## Changed files

- `Calculator/cast_execution.js`: the [257] record and scope helper, `modernOverlandCastKey`, domain selection, the domain skip, the cleared mark, `EncVampirism` seeds, the overland start list, the runtime spell table, publication, `vampirismOverlandScriptSteps`, the OLSpell arm hook, the overland handler and source step, and coverage for the mark and the two region-d producer cells.
- `Calculator/stats_sequence.js`: `vampirismAt`; the transfer split; `d:vampirism:undead`, `d:vampirism:bloodSucker` and `d:vampirism:sourceReset`.
- `Calculator/stats.js`: Great Unbinding's `EncVampirism` term, and a comment.
- `Calculator/stats_identity.js`: `vampirism:undeadCast` is now VERIFIED against `OLSpell.CAS`.
- `Calculator/stats_manifests.js`: the region-d chain order, and the request position in the overland group.
- `Calculator/steps.js`: six version scopes.
- `Calculator/stats_origins.js`: the Blood Sucker region-d row, and the Vampirism producer text.
- `Calculator/combat_effects.js`: `applyVampirismEffects` limited to the flat path, Undead only.
- `Calculator/enchantments.js`: the tooltip.
- `Calculator/presets_warlord_effects.js`, `Calculator/test_tree.js`: the new fixture.
- `tools/unit_checks/derivation_stages.js`, `tools/unit_checks/step_traces.js`: the structural checks, plus the two existing checks adapted to cast mode, where the trace shows every pass.
- `tools/provenance_verified_anchors.json`: seven new bindings; no existing binding moved.
- `Reference docs/Caster binary/F235.undead-write-timing.md`, `Reference docs/F226.1.create-undead.md`, `Reference docs/F279.4.migration-plan.md:25`, `Reference docs/Stat derivation control census.md`: synced.
- `TASKS.md`: the C06.M.d priority row and body are removed.

## Verification

Node v24.19.0.

- `npm test`:
  - citations pass, 520 formulas (444 verified, 76 unverified);
  - comment quotations: 0 missing;
  - presets: 1,339 fixtures pass, with 5,324 moment and 26,780 category comparisons;
  - node unit checks: 48,909 assertions pass.
- `node tools/test_list_audit.js` passes.
- `git diff --check` is clean.
- The diagram parses as XML.
- **Not run:** the paused UI suites 5-12, so page behaviour, including the tooltip, is unvalidated.

## Deferred scope and possible filings (not written to TASKS.md)

- **Possible filing (faithfulness):** model the `UnitCalcPre` region-b overland-flag toggle for Vampirism, Spirit Link and Transmute Equipment together. This first needs a source for `OVERLANDACTIVEPLAYER` during an overland cast. Recommendation: file it only if repeat-cast admission ever becomes a modelled claim; nothing reads the flag today.
- **Possible filing (other, refactor):** the single home for the overland-key list described under *Duplication noticed*. Recommendation: file it together with the group-1 admission helper that C06.M.c proposed.

## Visualization

[C06.M.d Vampirism flow](C06.M.d-vampirism-flow.svg) shows the call path from selection through admission, the overland store, the local pass's region-d block, OLSpell, the later passes, publication and the combat readers. The temporary flat path that F279.5 removes is marked in red.

## To close C06.M.d

1. Accept closing C06.M.d with the `UnitCalcPre.CAS:68-78` overland-flag toggle left unmodelled? Its predicate `OVERLANDACTIVEPLAYER` has no source, and only a later recast reads it. Spirit Link and Transmute Equipment already leave it the same way. Recommendation: yes.
2. Keep the request-chain ruling that places overland Vampirism last in the leading overland group, ahead of the combat Undead request? With both marked, Undead is refused as already present, and the numbers are the same either way. Recommendation: yes.