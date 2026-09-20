# C02.M.c — modern Black Sleep

Category: faithfulness. Method C. Scope: `enchantment:blackSleep` in CoM2 1.05.11 and Warlord 1.5.12.9.

## Source and implementation

Both shipped `spells.ini` files carry Black Sleep at [165], `SpellTypeGroup=13`, `CastingLocation=255`, `EnchantmentID=46` (base lines 2868–2883, Warlord 3201–3216). `F250.2.combat.evidence.md` locates the generic store into `BaseUnits[].CombatEnchantmentFlags`; `Units.RecalculateUnits.pas` merges that layer into `Units[].EnchantmentFlags`. The cast request is now in both modern manifests; admission checks immunity and permanent source occupancy; the write sets native `EncBlackSleep`; the normal combat continuation calls the script hook and full recalculation. The per-build records happen to agree on these four fields, but stay in the per-build table.

The five located source reads are `Combat.ApplyAttack.pas`:206 and :424 (attacker suppression and defender Doom), `Spells.DamageSpells.pas`:188 (Doom), `Units.RecalculateUnits.pas`:2362 (clear Flying) and :2892 (`Immobile`). The first three have calculator damage readers that now receive the calculated aggregate through the published `blackSleep` ability. Movement is outside the calculator's stated scope. The immediate post-write permanent flag and later calculated aggregate are distinct: the executor publishes only after `continueModernCombatCast` runs recalculation. The Warlord `UnitCalcPre.CAS`:1241–1243 additionally projects the combat flag into the aggregate during its early hook; the model's full recalculation reaches the same reader state. No separate immediate attack or spell resolution is launched between the write and that continuation in the modeled cast sequence.

## Validation and limits

The existing `derivation_stages` family now checks request creation, first admission, occupied-source refusal, permanent write and calculated aggregate on both versions. Two positive presets check exact incoming Doom damage and suppressed counterattack. The existing immunity and rider checks still cover refusal and defense-chain behavior. Full `npm test` result is recorded in `STATUS.C02.M.c.md`; UI suites 5–12 remained paused by `TESTS.md`. Code flow: [C02.M.c-flow.html](C02.M.c-flow.html).

What a reviewer would receive: these exact source locations, the changed files and diff, both fixture versions and values, the structural assertions and the `npm test` output. The remaining `ValidUnitSpellTarget` realm/immunity tail after `$0053E216` is outside F264.1's reconstruction; this implementation applies the established modeled immunity gate and does not claim that unreconstructed tail absent. The card's mark-as-landed convention is the existing deliberate deviation. The temporary flat path reads its native combat flag directly because its one-pass sequence does not merge after the debuff write; this is a compatibility projection pending F279.5 removal, not an engine sequence claim.

## To close C02.M.c

No user decision is required.
