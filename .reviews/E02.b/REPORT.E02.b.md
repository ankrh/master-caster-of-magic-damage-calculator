# E02.b — Modern Mystic Surge starting-input boundary

Category: decision. Method C. Commit `d88dd9a`. **Outcome: finished; row deleted.** No calculator
code, runtime data, fixtures or controls changed. One deliberate-deviation proposal appended to
`PROPOSALS.md` (uncommitted). Saved by the coordinator from the implementation agent's returned
answer (the harness refuses subagent report writes); content is the agent's, condensed.

## Outcome

- The compiled cast stores the Mystic Surge flag, then runs the random-grant script.
- The draw loop in both builds' `SpellMysticSurge.CAS` writes persistent base-unit fields with no
  target test; there is no single outcome (all-no-op probability 0.024 base CoM2, ~0.005 Warlord).
- Marking effects beside Mystic Surge does not state the same record as drawing them (five
  reasons below).
- Recommendation: C10.d.M implements the mark with no stated draws, named as a deliberate
  deviation; file an explicit "Mystic Surge drew" input as the faithful follow-up.

Evidence: [`Reference docs/E02.b.mystic-surge-starting-input.md`](../../Reference%20docs/E02.b.mystic-surge-starting-input.md)
(root, alongside other cross-source files; not `Engine verification evidence.md`, which holds
open dossiers).

## Claims re-derived

- `spells.ini [94]` both builds: `SpellTypeGroup=1`, `CastingLocation=255`, `EnchantmentID=32`
  (base 1819-1834, W 2134-2150); `EncMysticSurge = 32` in both `MASTER.CAS`.
- `F250.2.combat.reconstruction.md`:341-361: flag stored at `$5C9FD3`; for `sp = 94`,
  `SetScriptNumVar("TU")` at `$5C9FF3` and `RunScript(ImportedI32($708914))` at `$5CA001`
  (names from `F250.2.truesight-continuation.raw.md`:116-117). `MODDING.INI`:456-457 both builds:
  `MysticSurgeScript=SpellMysticSurge`. **Unproven:** `$708914` holds that handle.
- `Units.RecalculateUnits.pas`:1700-1718 rebuilds the fixed package each pass, including combat
  `EncNoHeal` (→ race 21, Fantastic).
- `Scripts.TXT` (prose): `RND(X)` 0..X-1 (:74-76); `} ENDLP cond` exits when true (:541-545);
  `SET*ENCHANTMENTFLAG` with `B=1` writes the base unit, no target test (:601-611).

| | Base CoM2 | Warlord |
|---|---|---|
| Draw | `R=RND(33)+1` | `R=RND(46)+1` |
| Exit chance per draw | 0.30 | 0.23 |
| Arms | 31; R=4 needs `RND(2)=1` | 45; R=43-45 packages |
| Tail | unconditional `EncNoHeal` | Transmute tail, Doom Mastery CC tail; `EncNoHeal` commented out |

Mean draws 3.33 / 4.35. Tails: base `EncNoHeal` indistinguishable from the recalculation-derived one
(`:1702`); Warlord Transmute tail a no-op on every prepared record (`CreateUnit.CAS~"IF
GETENCHANTMENTFLAG(U,EncAdamant,ABase) %AND …"`, `stats_identity.js`:2765-2771); Doom Mastery tail
unreachable natively (CC keys flat, D39).

## Why marked effects are not draws

1. Admission: Divine Protection refuses a permanently Fantastic target (`cast_execution.js`:
   2110-2121); the script has no test.
2. Layer: Spell Lock overland in both builds (`stats_identity.js`:3143-3150; Warlord's Marionette
   skip reads it); Endurance, base Land Link, Focus Magic, Blood Lust overland; Discipline has
   layer-specific packages (`Units.RecalculateUnits.pas`:1563-1572).
3. Identity: Warlord `bloodLust` writes `EncFrenzy` (`cast_execution.js`:6264-6274); the draw
   writes literal `EncBloodLust`.
4. Package: Spirit Link request writes `SMultiLabel := 14` (`OLSpell.CAS!NOTSENTIENTGRANTING!-6`);
   the draw does not.
5. Material: one `weaponMaterial` scalar cannot hold two drawn materials.

Also: Water Walking, Planewalking, Regeneration out of scope; Flight and Heroism have no control
(Heroism sets `U.level` 4, `Units.RecalculateUnits.pas`:813-817); Wraith Form, Discipline, Warp
Resist, Animated, the CC keys and Magic Immunity still flat.

## Measured / unproven

Headless `unitCastDomain` probe, Barbarian card, 43 single keys × two modern builds, plus
`markedControlVisibleInVersion`. Unproven: the `$708914` binding; RNG/loop semantics (prose); the
`Unsupplied_5CA369` continuation; layer-specific readers outside reconstructed sources; admission
of drawn keys other than Divine Protection.

## Changed files

New evidence file; census rows MS-C2/MS-W; `TASKS.md` row 51 and the category sentence;
`.reviews/E02.b/STATUS.E02.b.md`, [E02.b.flow.svg](E02.b.flow.svg); `PROPOSALS.md` (uncommitted):

> Document: CLAUDE.md / Section: Deliberate deviations / Change: addition / Text:
> - **Modern Mystic Surge's random grants are not modelled.** The `mysticSurge` mark on CoM2 and
>   Warlord states the cast, its compiled store and recalculation package, and each build's
>   deterministic `SpellMysticSurge.CAS` tail. The script's draw loop is positioned but writes
>   nothing, so the modelled outcome is the one where every draw was a no-op. Effects marked beside
>   Mystic Surge are ordinary requests, not draws. If an explicit input for the drawn outcome is
>   added, it removes this deviation.

## Verification

`npm run citations` PASS (line citations converted to text/label anchors);
`comment_quotation_check` 0 missing; `test_list_audit` clean; `git diff --check` clean; SVG parses.
No suite run (documentation only).

## Proposed new rows

1. "Mystic Surge drew" input (faithfulness), split: a. control and saved-state design; b. arms whose
   flags have native carriers, written without admission at the script position; c. new carriers
   (Heroism, Flight, Warlord literal `EncBloodLust`, combat-layer Spell Lock, Discipline, Magic
   Immunity; after C01.M.c and C13); d. CC, Warp Resist, Animated arms (after C04.M/D39,
   C03.M/D40, C05.c.M).
2. Bind `$708914` to `MysticSurgeScript` (binary reconstruction, Method B, small); before 1b.

Deferred to C10.d.M acceptance: base `EncNoHeal` tail step; Warlord tails shown no-op/unreachable;
opaque `randomGrants` position in C10.d.D's shape.

## To close E02.b

1. Implement option A in C10.d.M and merge the deviation proposal? Recommendation: yes.
2. Effects marked beside Mystic Surge stay ordinary requests (option B rejected)? Recommendation: yes.
3. File the "Mystic Surge drew" input (option D, split 1a–1d)? Recommendation: yes.
4. File the `$708914` binding reconstruction? Recommendation: yes.
5. Record the exact-mixture option C under "Decided against"? Recommendation: yes.
