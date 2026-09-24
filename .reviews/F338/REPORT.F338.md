F338 is finished and committed as `9ad3f12`. No calculator code changed, so no diagram was made.

**Validation:** this was a documentation-only change, so under TESTS.md's documentation rule `npm test` was not run.
- `npm run citations`: PASS, 0 deprecated line citations left.
- `node tools/comment_quotation_check.js`: 0 missing.
- `node tools/test_list_audit.js`: every test accounted for.
- `git diff --check`: clean. The new file has LF endings and no trailing whitespace.

---

# REPORT F338 — census of unit-card controls against the globals-frame rule

Method C, 2026-09-24. No reviewer was launched.

## Outcome

**Finished.** Every unit-card control is classified in the new reference doc `Reference docs/Globals-frame control census.md`, with one cited source per control. The doc is linked from the top of `Reference docs/Stat derivation control census.md`.

The rule I applied is `CLAUDE.md`, Input/output contract: "A condition that always applies equally to both sides, or always to the tactical attacker, or always to the tactical defender, is a control in the globals frame, not on the unit card."

**Controls the rule moves:**

| Control | Versions | Class |
|---|---|---|
| `blazingEyes`, `chaosEmbrace` | CoM2, Warlord | both sides |
| `badMoon` | CoM1, CoM2, Warlord | both sides |
| `goodMoon` | CoM2, Warlord | both sides |
| `natureConjunction` | CoM1, CoM2, Warlord | both sides |
| `spellWard` | CoM2, Warlord | both sides |
| `realmWard` | CoM1 | both sides |
| `eternalNight` | MoM 1.31 and 1.60 only | both sides |
| `blur` | CoM2 and Warlord only | always the tactical defender |

- No control is "always the tactical attacker".
- No control is unresolved.
- Every other row is "none": its value belongs to one unit, or to one side picked by owner, strategic attacker/defender, a friendly-side scan or the opponent.

**For F339: confirmed.** `blazingEyes` (CoM2) and `chaosEmbrace` (Warlord) apply equally to both sides.
- `Caster binary/Units.RecalculateUnits.pas:1887-1898` loops `for j := 0 to …` over every wizard holding `GEBlazingEyes`, with no owner term.
- `IsChaosUnit` (`Caster binary/Q31.evidence.md:34-39`) tests only the unit's race and its Chaos Channels/Undead flags.
- Warlord `spells.ini` `[227]` Chaos Embrace has `EnchantmentID=32`, which is `GEBlazingEyes` (`MASTER.CAS~"GEBlazingEyes = 32;"`).
- No Warlord unit-calc script reads `GEBlazingEyes`. `DisInfo.CAS` reads it for display only.
- The engine counts copies: the first copy makes a zero Doom Gaze 3, and each further copy adds 1 (`:1894-1897`). A global control therefore states how many copies are in play, not who owns them. This supersedes G08 decision 1, which kept a per-card boolean.

**Pillar of Faith (folded in from T02 filing 6): stated, not bounded.**
- **Range 0..11.** The Pillar block in `CreateUnit.CAS` sets `FAITH=0`, adds eleven `FAITH=FAITH+1` terms, then writes `RESIST+FAITH`.
- **Floor.** A Pillar city holding k of the four unique buildings has faith ≥ k. The four are Altar of Storm (`lightningBlade`), Altar of the Sun, Altar of the Moon and Basilica. The terms test `ISBUILT` directly, so the floor holds even when the unique-building chain skipped its own block.
- The current T02 refusal (`Calculator/cast_execution.js:1879-1886`) checks only Moon and Basilica, and only faith ≥ 1.
- The Heavenly Light term is the training city's enchantment. The `heavenlyLight` control states the combat location, so it sets no floor.
- Bounding the control is filed below rather than done here, because it needs a saved-state decision and a fixture change.

## How each classification was derived

- **Enumeration.** I evaluated `abilityUiDefs()` and `abilityVersionGated()` headlessly in a scratch script. That gave 228 definition rows (52 ability, 176 enchantment). Offered pairs per version: MoM 1.31 86, MoM 1.60 86, CoM1 97, CoM2 112, Warlord 213. I added the 31 card input ids from `index.html` and listed the 11 controls already in the globals frame.
- **"Both sides" rows.** Each cites the gate itself, which has no owner or controller test:
  - CoM1 Bad Moon, `unitcalc.c:3537`;
  - CoM1 Nature Conjunction, `:3542-3544`;
  - CoM1 Realm Ward, `:3966-3969`;
  - modern Bad Moon `:1970`, Good Moon `:1979` and Nature Conjunction `:1997`;
  - Spell Ward, `:2377-2388`.

  The modern Moon and Conjunction state names are marked `[inferred: event name]` in the reconstruction. The classification rests only on the missing owner test, not on those names.
- **Eternal Night.**
  - MoM 1.31/1.60: `combat.c:3692-3716` turns every holder's copy into Darkness, and every Darkness reader ORs both sides' slots (`unitcalc.c:3490-3491`, `:3505-3506`). The only exception is a city True Light, which suppresses it.
  - CoM1 adds a penalty that skips the holder's own units (`unitcalc.c:4055-4058`), so it is "none".
  - Modern builds penalise only `U.owner <> j` (`:1926-1928`), so they are "none".
- **Blur.**
  - DOS: the damaged unit's own side decides which Blur applies (`combat.c:5305-5314`, `:5340-5370`), so it is "none".
  - Modern: the engine reads `CombatGlobals[CGADEnemy][CGBlur]` (`Combat.ApplyAttack.pas:565-569`). `Combat.ApplyAttack.R5.2c.evidence.md:226-241` shows the clicking unit is always on the active side, so Blur is always the tactical defender's army Blur, including during the counterattack.
- **"None" rows with specific gates:**
  - side combat globals: Prayer, High Prayer, Black Prayer, Supreme Light, Blazing March, Metal Fires, Breakthrough, Rally, Plague, Beat of Swiftness, Temporal Twist, Eye of Heaven;
  - owner globals and retorts: Holy Arms, Charm of Life, Survival Instinct, Inner Power, Reinforce Magic, Ruler of the Underworld, Angelic Guardians, Tactician, Marionette and its four retorts, the Outlander research controls;
  - strategic-defender or city-defender side: Guardian, Heavenly Light, Fortification, Hillfort, Dishearten Prophecy, Wall of Fire garrison;
  - friendly-side scans: auras, Lucky Star, Mechanical Expert;
  - opponent side: Great Unbinding;
  - per-unit rolls or tiles: Gods Play Dices, Favored Terrain;
  - non-human side: Uphill Battle.
- **Family sources** for innate, unit-cast and training rows: each unit's own record, cited as the IN-D, IN-M, UE-D, UE-M, SC-W and CU-W codes in the doc.
- **Citation format.** All Warlord `.CAS` citations are label or text anchors, per `Reference docs/CAS citation grammar.md`.

## What was measured, and what is left unproven

- **Measured:** the offered control set, for all five versions, from live definitions.
- **Not proven per row:** for "none" rows backed only by a family source, I did not trace every reader of each flag. I did check every `HASGLOBAL` and `HASCOMBATGLOBAL` read in Warlord `UnitCalc.CAS` and `UnitCalcPre.CAS`; all of them are side-scoped. The CoM2 base unit-calc scripts do not run (`MODDING.INI:1099` `UnitRecalculateEnabled=0`).

## Changed files

- `Reference docs/Globals-frame control census.md` (new)
- `Reference docs/Stat derivation control census.md` (one link line)
- `TASKS.md` (F338 priority row and body deleted)
- `.reviews/F338/STATUS.F338.md`

`PROPOSALS.md` was already modified before I started. I did not stage it.

## Noticed, not fixed

- `Stat derivation control census.md` still says 225 definitions / 49 abilities. The live counts are 228 / 52. That doc is reference tier; its coverage checkpoint is stale.
- The F339 row and body still say "Needs F338". The confirmation it needs is now in the census doc's BE section.
- The `pillarOfFaithRes` tooltip (`enchantments.js:133`) says the script has no cap. The count is capped at 11; only the resulting Resistance is uncapped.

## Filings (not written to TASKS.md)

1. **Bad Moon, Good Moon and Nature Conjunction to the globals frame**, with saved-state and share-link migration (other). Recommendation: file it. It is the same shape as F339 and the existing `chaosConjunction` global. Coordinate with F305: these are unmigrated G05 keys.
2. **Spell Ward (CoM2, Warlord) and Realm Ward (CoM1) to the globals frame** as one combat-city ward select, with migration (other). Recommendation: file it.
3. **Modern Blur to the globals frame** as "the tactical defender's army has Blur" (other). DOS keeps the per-side card control. Recommendation: file it. It is related to H1.
4. **MoM 1.31/1.60 Eternal Night placement** (decision). Its only effect there is Darkness on both sides unless a city True Light suppresses it. The options are: move it to the globals frame, fold it into `darkness` with the True Light suppression, or keep one control across versions. Recommendation: file it as a decision.
5. **Bound `pillarOfFaithRes` to 0..11 and extend the faith-floor refusal to Altar of Storm and Altar of the Sun** (faithfulness).
   - This means setting `max: 11`, correcting the tooltip, and retiring or rewriting `pillarOfFaithResistanceUncappedWarlord`, which states 12.
   - Saved states above 11 would halt on restore.
   - Recommendation: file it, and accept the halt, because no engine state produces more than 11.

## To close F338

1. Accept the census as finishing F338, with the Pillar range and floor stated rather than bounded? **Recommendation: yes.**
2. File filings 1–5 as proposed rows? **Recommendation: yes.** Filing 4 goes in as a decision.
3. For filing 5, accept that saved states with `pillarOfFaithRes` above 11 halt on restore, with no migration? **Recommendation: yes.** The engine cannot produce more than 11 faith.
