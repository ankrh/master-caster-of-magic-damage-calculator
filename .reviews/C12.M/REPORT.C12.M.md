# C12.M: identity and conversion casts (modern)

Method C, 2026-09-22. No reviewer was launched.

## Outcome

**Finished.** All five C12 cells now run natively where their own inputs are the only ones on the card:

- **Base CoM2 Destiny** and **Warlord Rebuild** (non-hero) are migrated in this row.
- **Warlord Apotheosis, Spirit Link and Sanctify** were already native from the W pilot. This row changes nothing about them except that Apotheosis's slot-229 code is now shared with CoM2.
- **Hero Rebuild** stays flat. The plan hands its identity and rejection gate to B01.Dh/Mh (`F279.4.migration-plan.md:380`), and the domain still refuses heroes ("hero constructor and equipment"). No hero work was done here.

Beyond switching these casts to the native path, the source join found two places where Rebuild's permanent writes were missing. Both are fixed on the native path:

1. **Rebuild ends Clergy.** `SCustomAttribute` is a single scalar (1 = Mechanical, 2 = Clergy, 3 = Tangling Root). Rebuild stores 1 into it, so a Clergy unit stops being Clergy. The flat path kept Clergy.
2. **A rebuilt non-hero skips Cause Fear.** Rebuild writes Death Immunity to the permanent record, and Cause Fear's immunity check reads the permanent record. The flat path treated the immunity as calculation-only, so Cause Fear still rolled. This reverses one assertion of the settled F23 backlog check; see *What changed*.

## Cells and dependencies

- **Full C12 list.** Grepping the whole plan for `| C12` finds five appendix rows, and nothing else assigns cells to C12:

  | Control | Build | Plan line |
  |---|---|---|
  | `enchantment:destiny` | C2 | `:634` |
  | `enchantment:apotheosis` | W | `:640` |
  | `enchantment:rebuild` | W | `:701` |
  | `enchantment:spiritLink` | W | `:702` |
  | `enchantment:sanctify` | W | `:710` |

- **The launch prompt's control list was correct.** Apotheosis has `calcKey: 'destiny'` (`Calculator/enchantments.js:102`), so the Warlord cell reaches the executor as `markedAbilities.destiny`.
- **Dependencies are closed.** B01.M, N06.a, N06.b and N06.c have no row in `TASKS.md`. The only B01/B02 rows left are the hero rows B01.Dh/Mh and B02.Dh/Mh (`TASKS.md` rows 56-59). G08's report records `14f63d9` as the commit that closed N06.a-c.

## Claims re-derived from source

**Same binary, different scripts.**
- The F276 evidence names a single `Caster.exe` for both modern builds: "Shared CoM2 1.05.11 / Warlord 1.5.12.9 `Caster.exe`" (`Reference docs/Caster binary/F276-source.evidence.md:19-24`).
- Slot 229's overland branch is part of that binary: "if M32[EBP-4] <> 229" ... `Call($5C4328)` ... `CallOpaque($599920)` (`:45-67`). So is `RemoveNormalUniteffects` (`F276-apotheosis.reconstruction.md:10-28`).
- The region-c block `if U.EnchantmentFlags[EncDestiny]` is also in the binary (`Units.RecalculateUnits.pas:849-869`, $0059A35E..$0059A633). It writes `B.race := 19`, `B.Fantastic`, `B.attackflags.supernatural`, `B.experience := 0` and `B.level := 1`, then doubles the calculated fields and adds +4 to Defense and Resistance.
- **The spell record is the same in both builds.** `[229]` in both `spells.ini` files has `SpellTypeGroup=15`, `CastingLocation=1`, `EnchantmentID=57` and `NonHero=True`. Only the name differs: CoM2 base `spells.ini:3790-3804`, Warlord `spells.ini [229]`.
- **Base CoM2 has no Destiny script arm.** Its scripts mention `EncDestiny` only in `MASTER.CAS:460`, confirmed by grepping `OLSpell`, `COSpell`, `UnitCalc` and `UnitCalcPre`. Warlord's only mentions are the COSpell transfer (`COSpell.CAS:137`) and two UnitCalc readers (`:1263`, `:1462`), all Warlord-only.
- **Conclusion.** Base CoM2 Destiny takes exactly the sequence Warlord's Apotheosis already took. The handler, the fourteen clears and the four region-c permanent steps are now built for both modern builds, and their PROVENANCE versions gained `com2_1.05.11`. The citations themselves did not change.

**The Rebuild record.** Warlord `spells.ini [338]` (`:6013-6031`) has `SpellTypeGroup=1`, `CastingLocation=1`, `Custom=True`, `EnchantmentID=70`, `CustomPriority=17`, `CustomPrioritySpecial=100` and `ACBuff=5`. That is field for field the same shape as `[344]` Spirit Link. So Rebuild takes Spirit Link's sequence:
- the generic group-1 overland store (F250.2);
- the single local `$5C5032` pass, since slot 338 is neither 229 nor 168;
- the OLSpell arm, then the shared tail.

**Rebuild's OLSpell arm** (`OLSpell.CAS:581-593`, cited as `@span:13:cd5b9567...`):
- `SETOLENCHANTMENTFLAG(TU,EncRebuild,1,0)`, then `SETENCHANTMENTFLAG(TU,EncRebuild,1,1)`.
- Then, inside `IF (ISHERO(TU)=0)`:
  - `SCustomAttribute` := 1;
  - `SAttack` +2 and `SDefense` +2;
  - `AFArmorPiercing` (fifth argument 1 = the global attack-flag record, `Scripts.TXT:636-643`);
  - `AIllusionImmunity`;
  - `ADeathImmunity`.
- Every write uses selector 1: "When B=1, this sets the base stat" (`Scripts.TXT:636-640`).
- The row became eight steps, one per engine write, in line order.

**Custom19 is one scalar.** Warlord `MASTER.CAS:1132` reads "SCustomAttribute=118; : Custom19, ... 1=Mechanical ; 2 = Clergy ; 3 = Tangling Root". Sanctify's clergy arm reads the same permanent scalar: `IF (GETSTAT(U,SCustomAttribute,1)=2)` (`UnitCalcPre.CAS:1262`).

**Cause Fear's gate** is described in `Reference docs/Caster binary/CoM2 binary - combat flow.md:97-102`: "The direct immunity test at `0x5B1D1C` reads displacement `0x1AC185F = BaseUnits + 0xC7`, not calculated `Units.deathimmunity`". The deathimmunity field is a `UnitT` boolean (`Typedec.pas:194`).

**The hero half of Rebuild** is `UnitCalcPre.CAS:682-690`. It is a selector-0, per-pass re-application, so it is calculated-only. It stays flat and belongs to the hero row.

**Other Rebuild readers, none of which is a unit-stat reader in this domain:**
- `UnitCalcPre.CAS:56-65` re-toggles the overland flag each pass. Only the duplicate-source admission of a second cast reads that flag, and no run makes a second request.
- `:373` is the strayed-Marionette grant, which is hero-only.
- `SpellMysticSurge.CAS:64` belongs to C10.d.M/E02.b.
- `DisAbil.CAS:650` is display only.

## What changed

- **`Calculator/cast_execution.js`**
  - Adds `C12_MODERN_SPELLS`, `modernC12KeyInScope` and `modernC12Evidence`.
  - `modernOverlandCastKey` now reads C12's location from the record.
  - Selection: `modernC12Domain`. Destiny was taken out of `warlordRustSequence` so each key has one home.
  - `unitCastDomain` skip clause, and the Warlord clause no longer names `destiny`.
  - `castMarks` clears `destiny` (both modern builds) and `rebuild` (Warlord).
  - `overlandRequested` includes both keys.
  - Adds `EncRebuild` to the Warlord record's flags.
  - The template spells use `C12_MODERN_SPELLS`.
  - The slot-229 handler and `apotheosis.removeNormalUnitEffects` are hoisted out of the Warlord branch. Their steps take the label `destinyLabel`: "Destiny" on CoM2, "Apotheosis" on Warlord.
  - The region-c `destiny:permanent:*` expansion now applies to both modern builds.
  - New `rebuildOverlandScriptSteps` (eight steps), the Rebuild handler and `rebuild:overlandSource`.
  - Publication:
    - `abilities.destiny` on both modern builds;
    - on Warlord, `abilities.rebuild` and `abilities.clergy` from the record;
    - on both modern builds, `baseDeathImmunity` from `BaseUnits[0]`.
  - Coverage: `markedAbilities:destiny/rebuild`.
- **`Calculator/stats_manifests.js`**: `destiny` leads CoM2's overland group. `rebuild` follows `transmuteEquipment` in Warlord's, which is the order UnitCalcPre visits the two flags in. Both placements are the manifest's own ruling and inert against their neighbours; the comments give the reasons.
- **`Calculator/steps.js`**: the 19 slot-229 and region-c step scopes go from `SCOPE_WARLORD` to `SCOPE_MODERN`, and 9 new Rebuild scopes are added.
- **`Calculator/combat_effects.js`**: `applyRebuildEffects` returns early on a native unit (`modernRiderRecords`), the same way Revenant and Vampirism do.
- **`Calculator/stats_origins.js`**: adds Rebuild script producer rows (`admits: ['rebuild']`) to `armorPiercing`, `deathImmunity`, `illusionImmunity` and `clergy`, and adds the script step to `mechanical`.
- **`Calculator/enchantments.js`**: the Rebuild tooltip now states the Clergy end and the Cause Fear skip.
- **`Calculator/presets_*.js`** and **`test_tree.js`**: three fixtures.
- **`tools/provenance_verified_anchors.json`**: `rebind_provenance_anchors.js --write` added 9 new keys and moved 19 (the version extension). The moved keys are the 4 `destiny:permanent:*`, the 14 `apotheosis:*` and `destiny:overlandSource`. No citation changed.
- **`tools/unit_checks/derivation_stages.js`**: the C12.M structural block.
- **`tools/unit_checks/step_traces.js`**: the CoM2 Destiny trace check now asserts native mode and reads the final pass, the one after the last `baseCopy` boundary. This is the same method the G01.M `finalPass` check uses.
- **`tools/unit_checks/backlog_checks.js`**: F23's Rebuild case now asserts that a non-hero is **not** feared (chance 0, `baseDeathImmunity` true). It adds a hero case that still rolls (0.8). The old assertion encoded the calculation-only reading that the OLSpell selector-1 write contradicts.
- **`Reference docs/Stat derivation control census.md`** (destiny and rebuild rows) and **`F279.4.migration-plan.md`** (the completed-work row): describe the current readers.
- **`TASKS.md`**: priority row 32 (C12.M) deleted. The row had no body.

## What was measured

**The corpus census** covers every fixture side that states `destiny`, `rebuild`, `spiritLink` or `sanctify`. The scratch script lives outside the repository. There are 76 sides: 41 run in cast mode and 35 stay flat.

**No side falls back because of a C12 key.** Every flat side states an input owned by another row:
- **C2 Destiny:**
  - `badMoon`, `goodMoon` and `natureConjunction` (G05);
  - `ccDefense`, `ccFireBreath` and `ccFlight` (C04.M);
  - `discipline` (C13).
- **W Apotheosis, Spirit Link and Sanctify:**
  - `heavenlyLight` (F236.2);
  - Outlander `explosive`, `radio`, `energyBeamWeapons`, `militaryDrilling`, `xenoveterinary` and `armorcladReform` (T04/T06);
  - `angelicGuardians`, `greatUnbinding` and `survivalInstinct`;
  - `nausea` (C03.M);
  - `mysticSurge` (C10.d.M);
  - `sanctaBasilica` (T02);
  - `ccDefense`;
  - `badMoon` and `explosive`.
- **W Rebuild:**
  - the two hero cards;
  - `mechanicalExpert` and `artificer`;
  - `explosive`.

**G08's CoM2 Destiny side now runs natively.** `breakthroughRefusedByDestinyPermanentFantasticCoM2` is one of the five fixture sides G08 left flat. Of the other four, three still fall back through `ccDefense` (C04.M). `breakthroughLiveFantasticStillNormal` was not in this census, which filtered on the four C12 keys.

**Now native:** 9 existing CoM2 Destiny sides and 5 existing Warlord Rebuild sides, beside the three new fixtures. All authored results are unchanged.

**New fixtures** (all native):

| Fixture | Result | Discriminates |
|---|---|---|
| `destinyRefusedOnPermanentFantasticCoM2` | 1.000 | Group 15 refuses a permanently Fantastic unit. |
| `rebuildBaseDeathImmunitySkipsCauseFearWarlord` | A 0.600, B 2.400 | Permanent Death Immunity. The flat reading gave A 0. |
| `rebuildEndsClergyForSanctifyWarlord` | 0 | Custom19 = 1 ends Clergy. Keeping Clergy gives 7.0; the sibling without Rebuild gives 5.0. |

**Mutations.** Each was applied, run over the preset corpus, and reverted.

| Mutation | Fixtures that fail |
|---|---|
| Clergy clear removed | `rebuildEndsClergyForSanctifyWarlord` |
| `baseDeathImmunity` publication removed | `rebuildBaseDeathImmunitySkipsCauseFearWarlord` |
| Group-15 Fantastic refusal removed | `destinyRefusedOnPermanentFantasticCoM2`, plus the existing `vampirismRefusedOnFantasticWarlord` |
| Rebuild +2 melee removed | 5 Rebuild fixtures |
| Illusion Immunity write removed | `rebuildIllusionImmunityWarlord` |
| Armor Piercing write removed | `rebuildArmorPiercingWarlord` |
| `removeNormalUnitEffects` call removed | none |

The last mutation fails no preset because the region-c block repeats the level and experience writes. It is caught only structurally, by the 14-write and single-call assertions in `derivation_stages`.

**Structural checks** (`derivation_stages`):
- For both modern builds and `[229]`:
  - the runtime record and the overland arm;
  - admission for friendly / overland-occupied / combat-occupied / controller / permanent-Fantastic / generic-flag targets;
  - the permanent B-record result;
  - exactly one `RemoveNormalUniteffects` call, carrying 14 writes with the build's own label;
  - three first-loop recalculations tied to the request;
  - publication;
  - a further recalculation that neither replays the cast nor re-doubles melee.
- For `[338]`:
  - the same admission matrix (group 1: Fantastic and the generic flag both admit);
  - the store precedes the eight OLSpell writes, which run in line order;
  - two first-loop passes;
  - the package on the permanent record, with Clergy ended;
  - publication, including `baseDeathImmunity`;
  - no replay and no re-add on recalculation;
  - a hero target takes only the clear-then-set pair;
  - Apotheosis precedes Rebuild, both admit, and melee is (1 + 2) x 2 = 6.

## Left unproven or unresolved (not filled with defaults)

- **The flat path still has the two old readings.** When a C12 input shares a card with an unmigrated input, the run falls back to the flat path, which keeps Clergy beside Rebuild and treats Rebuild's Death Immunity as calculation-only. That path is the F279.5-owned temporary fallback. It is not a claim of fidelity, and it was not patched.
- **Hero Rebuild** stays flat (B01.Mh/H01).
- **Warlord's two UnitCalc Destiny readers** (`UnitCalc.CAS:1263`, "Apotheosis removed no healing from enchanted undead units", and `:1462`) are unchanged. The first is still the tooltip's "Not modeled: No Healing removal". Neither is in base CoM2.
- **The overland-flag re-toggle** in `UnitCalcPre.CAS:56-65` (`OVERLANDACTIVEPLAYER`) is not modelled. Its only reader is a duplicate-cast admission that no single-request run reaches. Spirit Link, Transmute Equipment and Vampirism already leave the same toggle unmodelled.
- **The group-15 refusal on the overland path.** Destiny's refusal of a permanently Fantastic unit is the same assumption Apotheosis, Transmute Equipment and Vampirism already carry: F264.1 enumerates the combat targeting callers, not the overland routine (see `PROVENANCE[transmuteEquipment:overlandSource]`). It is precedent, not new evidence.
- **The handler's record re-assertion is tautological**, as in C01.M/C02.M. The runtime table is built from the same frozen `C12_MODERN_SPELLS`.
- **Cross-group combinations.** Only the single-group domain and Destiny + Rebuild are claimed. F279.5c9 (C12 -> C13), c14 (N06 -> C12), c22 (C12 -> H01) and c23 (C12 -> T04) remain the audits of record.

## Noticed, not fixed (possible filings, not written to TASKS.md)

1. **Warlord step labels are inconsistent (other, low).** On Warlord, the region-c steps `c:destiny` and `destiny:permanent:*` (other than experience) carry the flat step's label "Destiny", while the slot-229 clears say "Apotheosis". Recommendation: file with the next trace-label pass. It moves no number.
2. **Flat Rebuild is unfaithful (faithfulness).** The flat `buffs:rebuild` step keeps Clergy, and the flat `baseDeathImmunity` ignores Rebuild. This matters only while F279.5's fallback exists. Recommendation: do not file; F279.5 retires the path.

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations: 530 formulas (454 verified, 76 unverified);
  - comment quotations: 0 missing (475 exact, 22 reflowed, 46 prose);
  - presets: 1,345 fixtures, 5,348 moment and 26,900 category comparisons;
  - node unit checks: 49,214 assertions.
- **`npm run citations`**: pass.
- **`node tools/comment_quotation_check.js`**: pass.
- **`node tools/test_list_audit.js`**: pass, every test accounted for in both directions.
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change. The spreads of the new fixtures were generated by that tool.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12. The Rebuild tooltip change is therefore unvalidated on the page.

## Visualization

[C12.M identity-cast flow](C12.M-identity-casts-flow.svg) shows selection, the request chains, both handlers, the recalculation, publication and the combat early-return. The temporary flat path that F279.5 removes is marked in red.

## To close C12.M

1. Accept the reversal of F23's Rebuild assertion? A rebuilt non-hero now skips Cause Fear, because OLSpell writes Death Immunity with selector 1 to the BaseUnits record that the 0x5B1D1C gate reads. A hero still rolls. Recommendation: yes. This is the faithful fork, and the source lines are quoted above.
2. Accept that a Rebuilt Clergy unit loses Clergy on the native path, reading the Custom19 scalar as `MASTER.CAS:1132` states it? Recommendation: yes.