# C02.M.b — modern Weakness

## Evidence and scope

- Re-read the two shipped `spells.ini` [162] records: both name Weakness, `EnchantmentID=13`, `CastingLocation=255`; base CoM2 uses `SpellTypeGroup=13`, Warlord uses 14. Both `MASTER.CAS` files assign `EncWeakness=13`.
- `Units.RecalculateUnits.pas:2273` reads the merged `EncWeakness` flag for the compiled strength penalty. Warlord `UnitCalc.CAS` reads the same flag for its later breath penalty. `F250.2.combat.evidence.md` locates the combat flag store and recalculation merge. The record difference is preserved rather than flattened.
- Audited the modern control in `markedAbilities`, the two `CAST_REQUEST_CHAINS`, source writer, `castMarks` clear, handler admission, calculated flag consumer, and published ability projection. The added fixtures cover both offered modern cells. DOS remains with C02.D.b.

## Change

The modern Weakness request now uses its version's [162] spell record and writes `BaseUnits[].CombatEnchantmentFlags.EncWeakness`. Recalculation merges it into `EnchantmentFlags`; both stat steps read that aggregate. A second cast is refused by the occupied source. Added two preset witnesses and a structural assertion within `derivation_stages`. [Flow diagram](C02.M.b.flow.svg).

## Verification and limits

- `node tools/preset_checks.js`: 1,317 fixtures, 5,236 moment comparisons, all passed.
- `npm test`: passed, including citations, comment quotations, all 1,317 fixtures and 48,248 Node unit assertions.
- UI suites 5–12 remain paused by `TESTS.md` and were not run.
- The modern `ValidUnitSpellTarget` ladder's realm/immunity tail and last-arm-wins interaction remain outside F264.1's reconstructed extent. In particular F250.2 shows group 14 bypassing one Magic Immunity check, but explicitly does not establish universal admission; this implementation keeps the existing shared immunity predicate. The handler's record comparison is tautological while the runtime table is built from the same constant. The card mark still stands for a landed cast under the temporary deviation in `CLAUDE.md`. These are limits on engine fidelity, not additional assertions claimed by the tests.

## Reviewer packet that Method C would have supplied

The per-build [162] record fields, both constant declarations, the compiled and script consumers, and the F250.2 store/merge were re-derived from their source files. The measured domain is the two modern Weakness controls, both numeric fixtures, repeat admission and flag merge. The full engine target ladder, arbitrary cast ordering, and UI rendering remain unproven.

## To close C02.M.b

No user decision required. The row can close with the implementation and validation in this change.
