# C04.M report: modern Chaos Channels, the rest of the row

Category: faithfulness. Method C. Commit `9e2c3dd` on `main`. **Outcome: partially done, row left open.** Both parts you asked for are done:

- **Destiny pair on base CoM2:** it now runs on the native path.
- **Flying roster templates on base CoM2:** your ruling is implemented.

What stays flat is Warlord Apotheosis marked beside a Chaos Channels outcome. It depends on the Warlord `OLSpell.CAS` `SChaosChannels` arm, which F371 already owns. The C04.M priority row in `TASKS.md` is unchanged. I did not touch `PROPOSALS.md` (your own uncommitted edit is still there).

Flow diagram: `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\C04.M\C04.M.remainder.flow.svg`. It shows where the flat fallback (removed later by F279.5) is still reached.

## Claims checked against their sources

1. **Destiny/Apotheosis admission.**
   - `F368.evidence.md`:90 and :244-250: the slot-229 arm refuses only on `BU.createoutpost` (C9, −37).
   - Slot 229's other refusals read the owner (A1), permanent Fantastic (A3), hero (A5) and its own base flag [57] (A6).
   - Chaos Channels writes only one base overland byte (F346). So Destiny admits a Chaos-Channelled unit.
   - The calculator's admission (`installOverlandHandler`) tests the owner, group-15 permanent Fantastic and the A6 occupancy. C9 cannot fire, because the roster generators drop `CreateOutpost` units. A5 cannot fire, because heroes are outside the cast domain (F369).
2. **What Destiny clears.**
   - `F276-source.evidence.md`:93-95: `RemoveNormalUniteffects` clears overland `EncCCBreath` (`$5C4403`), `EncCCFlight` (`$5C442F`) and `EncCCArmor` (`$5C445B`).
   - `CoM2 1.05.11 base/OLSpell.CAS` is 8 lines of header comment with no arms. So on base CoM2 nothing copies the flag elsewhere, and the pair ends as Destiny alone.
3. **The other order gives the same result.** If Destiny comes first, it writes permanent Fantastic. Spell 93 then refuses with "permanent Fantastic", which I checked structurally. So the assumed cast order makes no difference for this pair.
4. **Warlord.**
   - `OLSpell.CAS!NOTCHAOSCHANNELS!` (lines 800-815) branches on `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, a line with a missing closing parenthesis.
   - The non-Doom-Mastery branch copies each overland CC flag into the permanent generic layer, which Apotheosis's clear does not touch.
   - F371's text names this arm and the malformed line, so Warlord stays flat with a reason that names F371.
5. **Flying templates.**
   - `F273.1e.reconstruction.md`:463: the unit loader reads `UNITS.INI`'s `Flying` into the base record's flying byte (offset `+$BC`).
   - `tools/generate_com2_units_json.py`:49 maps `Flying` to "Flight".
   - There are 35 `Flying=Yes` rows in the CoM2 `UNITS.INI`; the roster has 34 "Flight" rows, one of them a hero.
   - Base CoM2's prepared record had `flying: false` even for Draconian Spearmen, because there is no Flying control on CoM2.

## What changed

**`Calculator/cast_execution.js`**
- New `baseCoM2TemplateFlies`. It looks up the roster row by template id and fails loudly if the id is unknown. A custom card counts as not flying.
- The base CoM2 cast setup now carries `template.unitsIniFlying`, and the Flight check reads it. So a flying template's Flight mark is refused with "base flying", which is the helper's own exclusion (`$005C41C7`).
- `modernC04Refusals` no longer keeps anything flat on base CoM2. It now only keeps Warlord Apotheosis beside a Chaos Channels mark flat, with a reason naming F371.
- F368 and F273.1e were added to the coverage evidence, and stale comments were updated.

**How the flying ruling is applied**
- It applies only to base CoM2 1.05.11 roster cards whose `UNITS.INI` row has `Flying=Yes` and whose card marks CC: +Flight.
- Warlord already refused Flight on a flyer through the Flying control.
- **This is not a deliberate deviation, so I made no `PROPOSALS.md` entry.** The engine's helper can never draw Flight for a unit whose base record flies. Refusing that mark follows the 2026-09-23 ruling to refuse an excluded outcome rather than substitute another one (the earlier sequence's question 4).
- Measured on Draconian Spearmen: the result equals the same card with the mark unchecked (1.800).

**Fixtures and tooltips**
- `presets_fire_and_blessings.js` and `test_tree.js`:
  - The three `cc*OverridesDestinyCoM2` fixtures are renamed `cc*ClearedByDestinyCoM2` and now expect 0.200 / 0.424.
  - New `ccFlightRefusedOnRosterFlyerCoM2`: 1.800 / 1.273.
- `enchantments.js`: the three CC tooltips add "CoM 2: Destiny removes it."

**Checks**
- `tools/unit_checks/derivation_stages.js`:
  - Warlord pair stays flat and names F371.
  - Base CoM2 pair runs native; in both orders the admissions come out as listed in claims 1 and 3, no CC flag is left standing, and none is published.
  - The template's flying is read; a flyer refuses Flight but admits Defense; a custom card counts as not flying.
- `tools/unit_checks/step_traces.js`: the check that Chaos Channels Fire Breath is applied before Destiny now runs on Warlord, which is still flat. On base CoM2 no record carries both any more.

**Docs**
- `Reference docs/Engine verification evidence.md` (D39) and `F279.4.migration-plan.md` (C04.M row) are updated.

**Retired claim:** "the Chaos Channels realm/type write lands after Destiny's inside the recalculation" (base CoM2). No base CoM2 source the calculator models reaches a record with both. It is still covered on the Warlord flat chain by the rewritten `step_traces` check.

## What I measured
- **Each Destiny fixture catches one specific clear.** With only that clear removed:
  - Breath fixture: 0.2 → 1.403
  - Defense fixture: 0.2 → 0.6
  - Flight fixture: 0.2 → 0.6

  In each case the other two fixtures stayed green.
- **Roster flyer:** forcing the flying read to false gives 5.392, compared with 1.800 when refused and 1.800 when unchecked.

## Left unproven
- The Warlord OLSpell arm (F371).
- Whether `ValidUnitSpellTarget` is the overland admission at all (an F346 open point).
- F368's own open loader conditions.

## Verification
- `npm test`: exit 0.
  - Citations PASS; provenance 548 formulas (462 verified, 86 UNVERIFIED).
  - Quotations: 522 exact, 23 reflowed, 46 prose, 0 missing.
  - Presets: 1400 of 1400.
  - Node unit checks: 50,572 assertions, all passed.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --check`: clean, excluding your uncommitted `PROPOSALS.md`.
- The first run failed on a line-number citation; I changed it to a label citation. The second run failed on the `step_traces` check; I moved it to Warlord. The final run is the green one above.

## Deferred scope
- Warlord Apotheosis beside a Chaos Channels mark is flat until F371 models the OLSpell `SChaosChannels` arm. The F371 agent should remove the Warlord branch of `modernC04Refusals` in `Calculator/cast_execution.js` when it does.

## Alternative not taken
- The more structural option is to offer the Flying control on base CoM2 as well, so the record's own `flying` byte comes from `UNITS.INI` and custom CoM2 cards can state flight. That adds a new visible control on CoM2 and a saved-state entry, and the UI suites are paused. I used the smaller template-layer read instead; question 2 below asks about it.

## To close C04.M
1. Close C04.M now and move its last cell (Warlord Apotheosis beside Chaos Channels) into F371, which already owns the OLSpell arm that blocks it? Recommendation: **yes**. It is a single-cell move, and F371 runs next in this sequence.
2. Keep the base CoM2 flying check as a template-layer read (`unitsIniFlying`), instead of offering the Flying control on base CoM2 so the record carries `UNITS.INI`'s `Flying` byte directly? Recommendation: **yes, keep it for now**. The control would only feed this one check on CoM2, and the UI suites are paused.
3. Accept retiring the base CoM2 claim that the Chaos Channels write lands after Destiny's (the `cc*OverridesDestinyCoM2` claim), now that the three fixtures show Destiny clearing the mutation? Recommendation: **yes**.
