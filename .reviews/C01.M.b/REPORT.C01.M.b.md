# REPORT.C01.M.b

**Outcome:** partially done. Everything with evidence behind it is built on CoM2 1.05.11 and Warlord 1.5.12.9. The admission for the [62] Invisibility cast is not qualified, because one compiled arm has never been reconstructed. The row stays open.

**Commit:** `a718c03`, on `main`, not pushed. The user's `CLAUDE.md` change was not staged.

**Validation:**
- `npm run citations` passes (543 formulas: 459 VERIFIED, 84 UNVERIFIED).
- `comment_quotation_check`: 0 missing.
- `preset_checks`: 1383/1383 fixtures pass (5500 comparisons, 203 per-category values stated).
- `node_unit_checks`: 50274 pass, exit 0, run once in the background after the last source edit. An earlier full `npm test` failed on one seed assertion; I fixed it (see "Changed files") and re-ran only `node_unit_checks`.
- `test_list_audit`: every test accounted for.
- `git diff --check`: clean.

## The finding that keeps this partial

`ValidUnitSpellTarget` has a check that applies only to spell 62, Invisibility. It is `cmp dword ptr [ebp-$C], $3E` at `$0053E4C6`, followed by `jne $0053E501`. Its body, `$0053E4CC..$0053E501` (13 instructions), is not reconstructed anywhere. F347's packet elided it as outside its four spells (`.reviews/F347/packet.md`, lines 644-646).

This arm sits before the tail, so it runs whatever `Immunitycheck` answers. Its sibling arms each set `Result` from a unit read, so it could refuse a target that the group-1 tests admit. I did not guess what it reads. So the cell `markedAbilities:invisibility` is marked unresolved, with the owner and the reason named, and a card with the Invisibility enchantment marked keeps the whole run flat. The flat path writes the same carrier that the handler would, so no number depends on the missing arm.

**The same gap affects handlers that are already qualified.** That packet elides 27 such single-spell arms, 402 instructions in total. The spell slots are 2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 93, 99, 125, 130, 131, 164, 168, 172, 173 and 229. I checked by running `selectUnitCastExecution` on base CoM2: marking Resist Magic [41], Resist Elements [2], Guardian Wind [44], Chaos Channels [93], Immolation [99], True Sight [131], Cloak of Fear [164] or Destiny [229] each selects the cast program today. So C01.M, C04.M and the earlier rows qualified those admissions without their own arm.

The pending `Immunitycheck` decision does not touch Invisibility. [62] is group 1, and the tail only runs for groups {4, 13, 14, 16} and slots {5, 68, 89} (F347.evidence.md, the tail ladder at `$0053E632..$0053E654`).

## Re-derived claims

- **Spell record:** [62] Invisibility is `SpellTypeGroup=1`, `CastingLocation=0`, `EnchantmentID=28` in both builds. Sources: `CoM2 1.05.11 base/spells.ini`:1348-1360 and `Warlord 1.5.12.9/spells.ini`:1652-1664. `EncInvisibility = 28` in both `MASTER.CAS` files (base :431, Warlord :702). The `ResearchCost` differs (3600 base, 3500 Warlord), but the admission does not read it.
- **Casting location:** location 0 is not 1, so `modernOverlandCastKey` routes the request to the combat arm. The derivation_stages check asserts `request.context === 'combat'`.
- **DOS carrier:** `UE_INVISIBILITY 0x00008000` (`unitcalc.c`:45) has no alias line beside it. The item accumulation writes it on all three DOS builds (`:1412-1413`). No DOS build reuses the slot, so the `UNIT_ENCHANTMENT_FIELDS` entry is unscoped, as Resist Magic's is.
- **Modern consumer:** `if U.EnchantmentFlags[EncInvisibility] then U.invisible := True` (`Units.RecalculateUnits.pas`:1484-1486, `$0059E7B6..$0059E810`). It sits after Wind Walking and before True Sight. It sets the field rather than assigning it, so the innate `invisible` bit from the template survives. `Combat.ApplyAttack.pas`:570 reads `Units[du].invisible` for the Blur/Invisibility damage reduction. The row's citation of `:1485` was unverified in the brief and is confirmed.
- **Layer choice:** the combat layer is a choice, made on the same grounds as `resistMagic:cast`, because location 0 admits either arm. Warlord's Power of Sorcery package writes this layer (`COSpell.CAS!POWEROFNATURE!+8`). That corroborates the layer but is not the ordinary cast.
- **Magnitudes:** `MODDING.INI`:462-464 gives Blur 20 and Invisibility 20 in both builds, and Blur plus Invisibility 30 in base CoM2 against 40 in Warlord.

## What was measured

- No existing fixture moved: all 1383 pass with unchanged expectations.
- Base CoM2 and Warlord (probe):
  - innate Invisibility alone runs in cast mode, as it did before;
  - marked alone, or marked together with innate, runs flat and names the one unresolved cell;
  - every case publishes `invisibility: true`.
- Disabling `c:invisibility:enchantment` fails all four new fixtures:
  - `invisibilityCastCoM2` goes from 8.000 to 10.000;
  - `invisibilityCastBlurWarlord` goes from 6.000 to 8.000;
  - `invisibilityCastRangedBlockedCoM2` goes from 0 to 0.900;
  - `marionetteAscensionInvisibilityWarlord` goes from 6.500 to 8.500.
- Before I fell back to leaving the cell unresolved, forcing the handler to refuse moved the first three fixtures by the same amounts.
- The handler is driven directly in `derivation_stages`, on both builds:
  - it admits the first request and refuses the repeat;
  - it writes only `CombatEnchantmentFlags`, never `OverlandEnchantmentFlags`;
  - the aggregate flag is set, and region c sets both `invisibility` and `invisible`;
  - the innate half is not a request and never writes the flag, but still carries the field.

## Left unproven

- What the [62] arm reads.
- The cast's own store in the binary. The `invisibility:cast` provenance stays UNVERIFIED, and its gap text still holds.
- The unmodelled Warlord writers of `EncInvisibility`:
  - Arcane Ward above 11 (`UnitCalcPre.CAS`:467-469);
  - the Midget Submarine at creation (`CreateUnit.CAS`:233-235), whose roster unit therefore shows no Invisibility;
  - its sea/Wraith Form arm (`UnitCalcPre.CAS`:1304) and Kraken's Echo of the Deep (`:1283`);
  - the Mass Invisibility global (`Units.RecalculateUnits.pas`:2127).
- The stealth grant at `UnitCalc.CAS`:48. Stealth is a movement ability and outside the calculator's scope.
- The carrier layer on the flat path. No number there can distinguish the carrier from the retired scalar; only `derivation_stages` asserts the layer, through the handler.

## Changed files

- `Calculator/stats_identity.js`:
  - new carrier entry;
  - the forked `invisibility:cast` step;
  - the new `invisibility:enchantment` step in `modernDualSourceConsumerSteps`, marked VERIFIED with its source span.
- `Calculator/cast_execution.js`:
  - `MODERN_C01_CONCEALMENT_CAST_KEYS` and the `C01_MODERN_SPELLS` entry for [62];
  - `modernC01Evidence(version, key)`;
  - the `castMarks` clear;
  - the unresolved coverage for `markedAbilities:invisibility`, and implemented coverage for the `c:invisibility:enchantment` producer.
- `Calculator/stats_manifests.js`: the chain position (both modern builds) and the request chain entries.
- `Calculator/steps.js`: the version scope, modern only.
- `Calculator/stats_origins.js`: the region-c origin row.
- `Calculator/presets_immunities_and_abilities.js` and `Calculator/test_tree.js`: four fixtures.
- `tools/provenance_verified_anchors.json`: one anchor added through `rebind_provenance_anchors --write`. The diff shows only that key.
- `tools/unit_checks/derivation_stages.js`: the structural check.
- `tools/unit_checks/ability_origins.js`: the seed check now allows the template half of a dual-source carrier key. This was the first `node_unit_checks` failure, "unexpected [invisibility]".
- `Reference docs/F279.4.migration-plan.md`: the C01.M row now records this state.
- `.reviews/C01.M.b/STATUS.C01.M.b.md`.

**Diagram:** [.reviews/C01.M.b/C01.M.b.flow.svg](.reviews/C01.M.b/C01.M.b.flow.svg). The flat `buffs:invisibility:cast` placement that F279.5 removes is highlighted amber.

## Filings to add (not written to TASKS.md)

1. **Method B reconstruction of the 27 single-spell arms that F347 elided** from `ValidUnitSpellTarget` (`$0053DD37..$0053E5FF`, 402 instructions, within the 1200 limit). Category: binary reconstruction. Recommended. It unblocks C01.M.b and settles whether the eight admissions already qualified are complete.
2. **After (1), re-check the qualified admissions for slots 2, 41, 44, 93, 99, 131, 164 and 229 against their own arms.** Category: faithfulness. Recommended.
3. **Warlord Midget Submarine's creation-time `EncInvisibility`** (`CreateUnit.CAS`:233-235) is missing from roster unit 361. Category: faithfulness. Recommended at low priority.

## To close C01.M.b

1. Keep C01.M.b open until the [62] arm is reconstructed, then qualify the cell in a one-line coverage change? Recommendation: yes.
2. The alternative is to follow C01.M's precedent and qualify the cast now, naming the unreconstructed arm as an open gap, as C02.M did for its tail. Take that instead? Recommendation: no. It asserts an admission nobody has derived.
3. File the Method B reconstruction of the 27 elided `ValidUnitSpellTarget` arms (filing 1)? Recommendation: yes.
4. File the re-check of the eight already-qualified admissions against their own arms (filing 2)? Recommendation: yes.
5. File the Midget Submarine creation-time Invisibility (filing 3)? Recommendation: yes, at low priority.
