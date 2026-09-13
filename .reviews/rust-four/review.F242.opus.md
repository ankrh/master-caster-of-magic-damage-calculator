I found no correctness defects in the F242 code, its checks or the fixtures. There are two low-severity documentation defects and one optional suggestion.

## Defects

**1. Low: the control census still describes Rust's clears as unimplemented**
- **Where:** `Reference docs/Stat derivation control census.md:1460`, which ends: "`COSpell.CAS!NOTRUST!` supplies the clears; current permanentFantasticAt/weapon-only reset is a known implementation mismatch."
- **Impact:** After F276, F272.7 and F242 this is only true of the whole-run flat fallback. F279.4 and F279.5 work from this census, so the stale line could send an auditor after a gap that has already been closed.
- **Fix:** Say that the qualified path now runs F276 admission, F272.7 `EncRust` and F242's nine ordered clears (`rustPermanentClearSteps`). The marked-input, weapon-only approximation survives only in the F279.5 flat fallback.

**2. Low: TASKS.md still gives F242 as the owner of the Transmute Equipment clear**
- **Where:** `TASKS.md:495`, "F242 owns the clear".
- **Impact:** F242's section and queue row are gone, so this points at a closed item. `stats_origins.js:1355` was already changed in this diff to name `rustPermanentClearSteps`; TASKS.md was missed.
- **Fix:** Say the clear is implemented by `rustPermanentClearSteps` (F242, complete).

## Checks that passed
- **Source fidelity:** the nine clears match `COSpell.CAS:735-743`, in the same order, all on the permanent flags (`SETENCHANTMENTFLAG`).
- **Placement and ownership:**
  - `rust.write` (`cast_execution.js:1004-1007`) still writes only `CombatEnchantmentFlags.EncRust`.
  - The clears run inside `modern.cast.script`, called by `continueModernCombatCast` before `runModernRecalculation` (`:284-285`). They are wired up for Warlord only and do nothing unless the request key is `rust`.
  - The script routine's default record is the calculated unit, but each step's `BaseUnits[0]` destination overrides it (`:48-55`), so the writes do land on the permanent record.
- **No extra gate, prepass or recursion:** none was added. The legacy `rust:material` step is in the `debuffs` phase. Neither `pilot.prepare` (template/training phases only) nor the recalculation loops (phases a–e) select it, so it cannot clear early or repeat on the qualified path. It remains only in the fallback, with its old weapon-only behaviour, as required.
- **Material timing:** `weaponMaterial` clears at Magic, Mithril or Adamant, each only when the value matches. `armorMaterial` clears at Orihalcon. The structural check confirms that `adamantium` is untouched by the first two clears and changes at the third.
- **Carrier survival:** combat, item and overland flags are separate records, and recalculation merges them back into the aggregate. Innate Missile Immunity is checked as untouched. The Golem item flag is re-created during the first recalculation loop (`stats_sequence.js:655-665`) rather than replayed from creation.
- **Structural assertions are real tests:** they compare the exact order of all nine flags under the one script call. They also check destinations, before/after values of the material fields, flags that survive the merge, and that Transmute Equipment stays cleared when nothing restores it.
- **Fixture discrimination:** the Lava Smelter fixture gives 20.0 damage. Clearing only one of the two protections would leave defense 4 or 12, so a partial clear would fail. Rust's region-d block only changes physical ranged strength, so the magic attack is unaffected by Rust itself. The Golem fixture guards against a clear that wrongly removes item-granted protection.
- **Closure:** the F242 queue row and section are removed and F279.4's dependency is updated. JOURNAL, REPORT.F242 and STATUS.F242 exist, and the report lists the unchanged scope limits and the F279.5 dependencies. The diagram's order (admit, `rust.write`, script clears, recalculation, publish) and its carrier notes match the code.

## Optional suggestion
- The Golem fixture cannot tell "the clear left the item flag alone" apart from "the clear removed it but recalculation put it back", because the Golem step re-sets the item flag on every pass. The structural test already covers survival of manually set item flags, so no new test is needed. You could reword the fixture description so it doesn't suggest it proves more than that.

## What I couldn't verify
I only read files; I ran nothing. I relied on your reported results for `runDerivationStageChecks`, the 1,250 preset fixtures, the stdev check and the visual QA, and did not reproduce them. The full `npm test` run still hasn't happened against the final code.
