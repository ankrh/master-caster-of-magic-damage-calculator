# F369 report: re-check the qualified modern admissions against their own `ValidUnitSpellTarget` arms

**Outcome: finished.** Five qualified modern cast admissions were missing their own arm, and all five now have it. The other three slots on the row match F368 or cannot refuse on any card the calculator can build. All tests pass. Commit `8ac3bd0` on `main`. It deletes the TASKS row and its body, and includes the status file and diagram (force-added, as the F368 report was, because `.reviews` is gitignored). The harness refuses subagent report writes, so the coordinator should save this text to `.reviews/F369/REPORT.F369.md`. I did not touch `PROPOSALS.md`.

## Which admissions lacked their own arm (enumeration re-derived)

**How I measured it.** For each modern build I listed every handler key in the cast program. I mapped each key to its `spells.ini` slot through `modernSpellTable` or the key's `ENCHANTMENT_DEFS` label. Then I ran `selectUnitCastExecution` on a plain unit with only that key marked. F368's census (`F368.evidence.md`:55-65) lists 21 gated slots: 2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 89, 93, 99, 125, 130, 131, 164, 168, 172, 173 and 229.

The same keys qualify in both builds, CoM2 1.05.11 and Warlord 1.5.12.9:

| Key | Slot | Mode | Arm before F369 |
|---|---|---|---|
| resistElements | 2 | cast | C11 already modelled |
| resistMagic | 41 | cast | **C13 missing** |
| guardianWind | 44 | cast | **C14 missing** |
| warpAttack / warpDefense / warpResist | 89 | cast | A8 (F347), already in C03.M |
| ccDefense / ccFireBreath / ccFlight | 93 | cast | C1 and C19 (F346) match |
| immolation | 99 | cast | **C20 missing** |
| trueSight | 131 | cast | **C21 missing** |
| fear (Cloak of Fear) | 164 | cast | **C22 missing** |
| destiny (Destiny in CoM2, Apotheosis in Warlord) | 229 | cast | C9 and A5 cannot fire |
| invisibility | 62 | flat | left to C01.M.b |
| magicImmunity | 69 | flat | left to C01.M.c |

- No other qualified handler key maps to a gated slot. For example, Warlord's `flameBlade` is slot 281, `fieryFury` is 86 and `bloodLust` is 237.
- C01.M.b's list of eight slots was correct. Adding the Warp keys (slot 89) makes nine gated slots that qualify.

## Arm by arm, against the handler

Every one of these arms reads the permanent `BaseUnits` record (`F368.evidence.md`:97-117). The routine never returns early: "the last refusal that fires, in address order, is returned" (`:205-207`).

- **[41] C13**, `BU.magicimmunity` (+$C6), refuses with −9 `SPTAlreadyHasMaxResistance` (`:101`). The handler only ran the group-1 test (owner and cast-source occupancy). **Fixed.**
- **[44] C14**, `BU.missileImmunity` (+$C3), refuses with −7 (`:102`). **Fixed.** Warlord's Lava Smelter grant is written into `BaseUnits` during training, so it now refuses too. Hillfort's grant is a calculated-record write, so it does not.
- **[99] C20** `BU.immolation` (+$CD) and **[164] C22** `BU.fear` (+$CE) each refuse with −7 (`:115`, `:117`). The C07 handler said "innate ability does not refuse the cast", which F368 contradicts. **Fixed:** an innate ability now refuses. One visible effect is that a refused Immolation no longer grants Cold Immunity.
- **[131] C21**, `BU.illusionimmunity` (+$C4), refuses with −7 (`:116`). **Fixed.** Undead's Illusion Immunity is a calculated-record write (`c:undead:immunities`), so it does not refuse True Sight.
- **[2] C11** refuses when the unit index `u = 81` (`:97`). The handler already had this test, citing F264.1's reconstruction. It cannot fire because the modelled target slot is `target: 1` (`cast_execution.js`, modern `prepare`, `external: {…, target: 1}`).
- **[93] C1 and C19** refuse on permanent Fantastic (−4) and on any calculated Chaos Channels flag (−6) (`:80`, `:113`). The handler matches, including which refusal takes precedence. [93] has no `NonHero` key in either build's `spells.ini`.
- **[229] C9** refuses on `BU.createoutpost` with −37 (`:90`). This cannot fire on any card the calculator builds: the roster generators drop every `CreateOutpost=Yes` unit (`tools/generate_com2_units_json.py`:476, `generate_warlord_units_json.py`:491), and no card control states Create Outpost.
- **[229] A5**, `NonHero` with `BU.ishero`, would refuse with −11. `spells.ini` [229] has `NonHero=True` in both builds (CoM2 :3804, Warlord :4158). It cannot fire either, because any hero card is kept out of the cast domain (`unitCastDomain`, `'hero constructor and equipment'`, `cast_execution.js`:3797). I did not model either refusal.

## What changed

**`Calculator/cast_execution.js`**
- New table `MODERN_SINGLE_SPELL_ABILITY_ARMS` (slot, field, refusal code and address for each of the five arms).
- New helper `modernSingleSpellAbilityArm(key, permanent, admission)`. It runs on top of the unchanged `modernGroup1Admission` result. When the arm fires, its refusal replaces the group result, because the arm comes later in address order.
- Four handler loops now call it: C07 (fear, immolation), F272.2b protection (trueSight), C08.M (guardianWind) and C01.M (resistMagic).
- New helper `withSingleSpellArmEvidence` adds F368 to those five cells' coverage evidence.
- Comments that had become stale were updated.

**Fixtures** (all Warlord; the Hierophany clear and Warlord's region-d To Hit bonus are the only things that let a number show the admission):

| Fixture | File | Result | If the arm were missing |
|---|---|---|---|
| `resistMagicRefusedByInnateMagicImmunityWarlord` | `presets_protections_and_weapons.js` | 8.200 / sd 3.600 | 3.700 / 4.124 |
| `trueSightRefusedByInnateIllusionImmunityWarlord` | `presets_immunities_and_abilities.js` | 0.300 / 0.458 | 0.350 |
| `trueSightAdmittedBesideCalculatedUndeadWarlord` | `presets_immunities_and_abilities.js` | 0.350 / 0.477 | 0.300 if the arm read the calculated record |

All three are registered in `test_tree.js`.

**`tools/unit_checks/derivation_stages.js`**
- The C07 block now asserts that an innate Fear or Immolation refuses the cast and that the refused Immolation grants no Cold Immunity. The admitted, repeat and carrier checks now use a card with no innate ability.
- A new F369 block, for both builds:
  - An innate ability refuses [41], [44] and [131], with the arm's reason; a clear byte admits.
  - Undead admits True Sight, and the check confirms Illusion Immunity is standing on the calculated snapshot at admission.
  - On Warlord, Lava Smelter refuses Guardian Wind and Hillfort admits it, again confirming the calculated Missile Immunity is standing at admission.

**Other files**
- `Reference docs/F279.4.migration-plan.md`: the C01.M cell now records F369's outcome.
- `TASKS.md`: row 2 and the F369 body deleted.

**Deliverables:** status `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F369\STATUS.F369.md`; diagram `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F369\F369.flow.svg`. The diagram shows the call path, the new helper and its callers, the unchanged slots, and the F279.5-owned flat fallback for [62] and [69].

## What a reviewer would have been given

**Measured**
- Two mutations, each run over the three new fixtures and the derivation-stage checks:
  - **Arm removed:** the Resist Magic fixture moves 8.2 → 3.7 and the first True Sight fixture 0.30 → 0.35. derivation_stages fails at `com2_1.05.11/fear`.
  - **Arm reads the calculated record:** the Undead fixture moves 0.35 → 0.30. derivation_stages fails at the Undead check.
- Before the fix, the same candidate cards gave the admitted numbers: 3.7 and 0.35.

**No preset can show these, so they are structural checks only**
- CoM2 Resist Magic on a Magic-Immune unit: a calculated Magic Immunity stops every realm resistance roll I probed, with or without Resist Magic.
- Guardian Wind in both builds: Hierophany strips the Missile Immunity either way.
- CoM2 True Sight.
- Fear, and Immolation: the only thing Immolation's Cold Immunity feeds is a cold-spell check, and no preset triggers one.

**Left unproven**
- F368's own open loader conditions (`:264-270`).
- The refusal reason text is picked so the arm's code wins over group-1 refusals, not by replaying every lower-precedence code. Only the admit/refuse outcome is asserted.

## Verification
- `npm test`: exit 0. Citations PASS; comment quotations 0 missing; preset-checks 1399/1399 passed; node-unit-checks 50560 assertions, 0 failures.
- `node tools/test_list_audit.js`: every test accounted for.
- `git diff --check` on my files: clean.

## Deferred scope and filings
- **C04.M:** the reason that keeps Destiny/Apotheosis beside Chaos Channels flat (`modernC04Refusals`) is still in place. Removing it is row 3's work. F368 and F369 now show that the slot-229 arm reads only `BU.createoutpost`.
- **C01.M.b and C01.M.c:** they can add [62] (C23) and [69] (C18) to `MODERN_SINGLE_SPELL_ABILITY_ARMS`.
- **When heroes enter the cast domain,** [229]'s A5 hero refusal becomes reachable and has to be modelled then.
- No new filings.

## To close F369
1. Do you want a structural rewrite: one table-driven model of the whole modern `ValidUnitSpellTarget` pre-tail (group arms A1-A7 plus all 28 per-spell arms, with last-refusal-wins codes), shared by every modern handler? It would replace the per-handler admissions, including F369's composition. Estimated cost: rewriting about 30 handler admissions and their reason checks; the win is one source of truth and exact refusal codes. Recommendation: no, not now. The local composition is faithful on admit/refuse, and the rewrite fits better once C01.M.b and C01.M.c have added their arms.
2. Should Resist Elements' `u = 81` refusal, which can only fire on the unit at index 81, stay unreachable under the existing target-slot-1 convention? Recommendation: yes.
