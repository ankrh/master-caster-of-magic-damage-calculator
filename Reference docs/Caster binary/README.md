# `Caster.exe`

Everything read out of the modern engine's executable, which covers **both CoM2 and Warlord**
(Warlord bundles the same `Caster.exe` and ships no Warlord-specific engine executable).

| File | Owns |
|---|---|
| [`CoM2 binary analysis.md`](./CoM2%20binary%20analysis.md) and its linked subsystem files | short method/index plus mechanic-level findings and address anchors |
| [`Units.RecalculateUnits.pas`](./Units.RecalculateUnits.pas) and siblings | address-backed, Pascal-like reconstructions of the calculator-relevant flows |
| this file | the binary's identity, and the reconstruction's conventions |

The `.pas` files imitate the executable's control and data flow; they are not a claim to recover
the original source, and are intentionally not compilable — partial record layouts and unresolved
seams stay visible until their executable blocks have been reconstructed.

## The binary

**This table is the single home for `Caster.exe`'s identity — do not restate it elsewhere.**

| Field | Value |
|---|---|
| Path | `C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster Windows\Caster.exe` |
| Version | CoM2 **1.05.11** |
| md5 | `540c22dbd701fb2caa95bd3ecccd9447` |
| Size | 10,584,041 bytes |
| Format | PE32, i386, image base `0x400000`, Delphi (Embarcadero) |

The Warlord 1.5.12.9 distribution copy at
`Raw install files/CoM2ModWarlord1.5.12.9/CoMWin1511/Caster.exe` has the same size and MD5, so it
uses this exact engine binary; Warlord's executing `.CAS` scripts remain a separate higher-priority
layer where they overwrite compiled behavior.

Every address in this directory is a virtual address in that exact build. Verify the hash before
using them.

**`1.05.11` is the engine's own spelling.** It occurs twice, as Delphi short strings:

| VA | Length byte | String |
|---|---|---|
| `0x694975` | `0x1B` (27) at `0x694974` | `Version 1.05.11, 2025-12-06` — one string; the version substring starts at `0x69497D` |
| `0x699F11` | `0x07` at `0x699F10` | `Version` — the label only |
| `0x699F19` | `0x13` (19) at `0x699F18` | `1.05.11, 2025-12-06` — the value, a *separate* string from the label above it |

The string `1.5.11` does not occur in the executable at all, and the PE version resource is an
unset `1.0.0.0` placeholder that says nothing. Both the CoM2 and Warlord manuals write `1.5.11`
in prose; where they differ from the binary, the binary is the version name.

## Naming and confidence

- TD32 procedure, parameter and local names are retained verbatim.
- Names beginning `inferred_` are semantic aliases assigned by the reconstruction.
- `field_XXXX` names are record fields known only by byte offset.
- `global_XXXXXXXX` names are globals known only by virtual address.
- Every reconstructed block is tagged `exact`, `inferred`, or `unresolved`.
  - `exact`: branch/call/write structure is read directly from the executable.
  - `inferred`: the structure is exact but at least one semantic name or type is assigned.
  - `unresolved`: intentionally left source-shaped without pretending the body is decoded.
- Record fields carry their byte offset within the record as a comment wherever it is known, so a
  field claim can be checked against a disassembled operand without re-deriving the layout.
- Delphi's compiler-generated range and overflow checks (`cmp …, N; jbe` before an indexed
  access; `jno` after an `imul`) are omitted throughout, since they do not alter ordinary control
  flow. Where a check reveals something the source shape otherwise loses — most importantly an
  array's declared bound — that fact is recorded at the declaration instead.

## Reconstruction completeness

The primary deliverable is the Pascal-like body in the indexed reconstruction file. Narrative
findings, tables, call inventories and execution-order lists may accompany it, but none counts as
a reconstruction of the block it describes.

**Complete means complete semantic instruction coverage, not merely reaching the end address.**
Every semantic conditional branch, loop, call, return, branch-affecting read and state write in
the assigned extent must appear in the Pascal-like body. Preserve branch nesting and mutual
exclusion, loop bounds and order, base-record versus calculated-record access, persistent versus
calculated enchantment layers, exact constants or their exact supplying global addresses, and
the order of writes even when it looks redundant or buggy.

Every address in an assigned extent must be accounted for by a contiguous, non-overlapping
coverage ledger with these dispositions:

| Disposition | Meaning |
|---|---|
| `reconstructed` | The source-shaped body represents the complete semantic control and data flow. |
| `compiler-only` | Range/overflow checks, record-address calculation or routine scaffolding omitted under the convention above. |
| `unresolved` | An explicitly address-bounded block whose semantic body remains to be reconstructed. |

The ledger must begin and end at the assigned extent's exact boundaries and contain no gaps.
Any `unresolved` row means the item remains **in progress**.

Do not introduce a synthetic helper to hide an executable block. A helper is permitted only if
the executable really calls it, or if its complete reconstructed body appears in the same
artifact. Calls such as `inferred_ApplyEffects(...)`, comments such as "combat-global ladder",
and tables listing effects without their predicates and bodies are unresolved placeholders, not
reconstructed source.

`exact` requires the rendered block to include every branch condition, operation, operand,
constant or global source, and destination. If semantic control or data flow is omitted, use
`unresolved`; if the structure is complete but a semantic name or type is assigned, use
`inferred`. Never use `exact` for a summarized block. Before marking an extent complete, record
these six zero counts after its coverage ledger:

- `unresolved ranges: 0`
- `synthetic helpers without bodies: 0`
- `semantic conditional jumps omitted: 0`
- `semantic calls omitted: 0`
- `state writes omitted: 0`
- `declared parent mismatches: 0`

The final test is reproducibility: another agent must be able to reproduce every semantic branch
and write in the extent from the reconstruction without reopening the disassembly.

### Nesting must be declared, not implied

A ledger row lists an address range; it does not say whether that range is a block in its own
right or the tail of an enclosing one. **Every row therefore carries a `Within` column** naming
the row it is nested inside, or `—` for top level. This is the difference between a correct
reconstruction and one that reads a nested block as a sibling — a mistake the other four counts
cannot detect, because a mis-levelled block still cites every branch, call and write it contains.

Two supporting checks, in `tools/` and the durable reconstruction evidence files:

```
annotate_caster_disasm.py Caster.exe <va> <len> --inbound
```

Run **before** reconstructing any block. It reports, over the whole enclosing routine rather than
the dumped window, every branch that lands inside the range and — the part that matters — every
branch that **straddles** it: source before the range, target at or after its end. Each straddling
branch is an outer gate deciding whether the range runs at all. A plain dump cannot show these,
because they originate outside it.

```
verify_derivation.py Caster.exe <doc.md>
```

Parses the ledger, recomputes each row's innermost gate from the straddling branches, and fails on
any row whose `Within` disagrees with the binary. It also checks citation coverage for semantic
branches, calls and named-field writes, and exits non-zero if anything is wrong. Compiler
range/overflow guards immediately followed by their known handler calls are excluded from nesting,
just as they are from semantic-branch coverage; they are scaffolding rather than source-level
gates. A document
owning several extents is split one group per ledger — a new ledger begins wherever the row
number restarts or the addresses stop being contiguous — and each is checked separately, so no
extent argument is needed; pass one only to check a single extent. The row-number rule matters
because `Within` cites a row of its own ledger: R5.2a ends exactly where R5.2b begins, and
merging those two on address contiguity alone resolves every `Within` in the second against the
first one's rows. A clean run proves
coverage, not that the cited instructions were interpreted correctly; the branch-target and
full-arithmetic evidence still requires human review.

Both checks guard against treating a fall-through tail as a top-level sibling.

Mechanic-level analysis is split by subsystem and routed by
[`CoM2 binary analysis.md`](./CoM2%20binary%20analysis.md). Binary backing, extents, extraction
commands and ledgers remain in the per-item evidence companions below.

## Reconstruction artifact index

This is a navigation and evidence index, not a status register; open work is in `TASKS.md`.

| Item | File | Coverage |
|---|---|---|
| R5.1a | [`Units.RecalculateUnits.pas`](./Units.RecalculateUnits.pas); [`region-a evidence`](./Units.RecalculateUnits.R5.1a.evidence.md); [`late-hook evidence`](./Units.RecalculateUnits.R5.1a-late-hook.evidence.md); [`Castercore wrapper evidence`](./Castercore.RecalculateUnits.evidence.md); [`city-tile wrapper evidence`](./Units.RecalculateunitsonCityTile.evidence.md) | Signature/ABI, region `a`, both script-hook boundaries, an address-indexed seam for regions `c` and `e`, plus the CasterCore and city-tile wrappers; all four extents carry current-gate ledgers, branch/call/write evidence and six zero counts |
| R5.1b | same file, region `c`; [`Units.RecalculateUnits.R5.1b.evidence.md`](./Units.RecalculateUnits.R5.1b.evidence.md) | Region `c`, with branch-target, arithmetic and write evidence |
| D21 | same file, `@Units@ApplyLevelBonus`; [`D21.evidence.md`](./D21.evidence.md) | Complete `$005981F8..$00598D86` helper, current CoM2/Warlord table bindings and values, and exhaustive no-gaze-write result |
| F461.1 | [`Units.SetMaxMp.evidence.md`](./Units.SetMaxMp.evidence.md) | Complete `$00597F50..$005981F6` `@Units@SetMaxMp`, `ApplyLevelBonus`' MP tail: non-hero level-table MP addition, hero `HeroMP` store, checks and ledger (Method B) |
| F461.2 | [`Units.ApplyHeroBonus.evidence.md`](./Units.ApplyHeroBonus.evidence.md) | `@Units@ApplyHeroBonus` `$005992CC..$0059991F`, entry and non-hero exit only: no write for a unit that is no hero; hero body open (Method B) |
| D29 | same file, `@Units@ApplyMagicWeapons`; [`D29.evidence.md`](./D29.evidence.md) | Locate-and-bound result `$00598D88..$005992CC`, including exact adjacency, two direct callers, reachable exits, shared CoM2/Warlord build proof, with the body reconstructed in D33 |
| D32 | [`Spells.InitializeCombatSpellcasting.pas`](./Spells.InitializeCombatSpellcasting.pas); [`D32.evidence.md`](./D32.evidence.md) | Locate-and-bound result for Raise Dead case `$005CD1FF..$005CD372`, wrapper `$0064435C..$00644377`, the existing No-Heal recalculation consumer, direct callers, ordinary return, and symbol-owned post-return data |
| D33 | [`Units.RecalculateUnits.pas`](./Units.RecalculateUnits.pas), `@Units@ApplyMagicWeapons`; [`D33.evidence.md`](./D33.evidence.md) | Complete `$00598D88..$005992CC` material gates, rival-global suppression scan, tiered stat/To-Hit writes, runtime INI binding, checked arithmetic and shared-build ledgers |
| F18 | [`Units.RecalculateUnits.pas`](./Units.RecalculateUnits.pas), `@Units@applynodeaura`; [`F18.evidence.md`](./F18.evidence.md) | Complete `$0059718C..$005973A3` persistent-melee/current-ranged-and-breath gates, literal `+2` writes, compiler checks, callers and shared CoM2/Warlord ledgers |
| D36 | [`Spells.InitializeCombatSpellcasting.pas`](./Spells.InitializeCombatSpellcasting.pas); [`D36.evidence.md`](./D36.evidence.md) | Complete shared CoM2/Warlord Raise Dead case and Castercore wrapper: No-Heal/status/location/movement writes, checked half-HP damage, output ID, enclosing context, excluded Animate Dead sibling, and disjoint Warlord recount |
| R5.1c | same file, region `e`; and the named helpers | R5.1c-a–R5.1c-c durable source and evidence artifact group |
| R5.1c-a | same file; [`Units.RecalculateUnits.R5.1c-a.evidence.md`](./Units.RecalculateUnits.R5.1c-a.evidence.md) | Final first-pass clamps, aura-pass preparation/dispatch, `@Map@unitonoverlandtile`, and `@Units@Ismagicalranged` |
| R5.1c-b | same file; [`Units.RecalculateUnits.R5.1c-b.evidence.md`](./Units.RecalculateUnits.R5.1c-b.evidence.md) | Supreme Light, MP/movement reconciliation, DebugInvis, deferred-damage reconciliation, `@Units@Immobile`, `@Units@TotalHpLeft`, `@Combat@Iscombat`, `@Units@HpPerFigure`, and `@Game@Min` |
| R5.1c-c | same file; [`Units.RecalculateUnits.R5.1c-c.evidence.md`](./Units.RecalculateUnits.R5.1c-c.evidence.md) | `@Units@BuildAuraTable`, `@Units@AddtoAuraTable`, and `@Heroes@HeroBonus` |
| R5.2 | [`Combat.ApplyAttack.pas`](./Combat.ApplyAttack.pas) and subsequent combat-flow reconstructions | R5.2a–R5.2m artifact group; per-item evidence below |
| R5.2a | same file; [`Combat.ApplyAttack.R5.2a-b.evidence.md`](./Combat.ApplyAttack.R5.2a-b.evidence.md) | Setup/dispatch slice `$005B1970..$005B213D` |
| R5.2b | same file and evidence companion | Pre-roll slice `$005B213D..$005B2994`; the combined R5.2a–b evidence records its ledgers and completion counts |
| R5.2c | same file; [`Combat.ApplyAttack.R5.2c.evidence.md`](./Combat.ApplyAttack.R5.2c.evidence.md) | Rider, per-figure damage, spillover and result-routing slice `$005B2994..$005B32BC`; ledger and counts are recorded in the evidence |
| R5.2d | [`Combat.PerformAttacks.pas`](./Combat.PerformAttacks.pas); [`Combat.PerformAttacks.R5.2d.evidence.md`](./Combat.PerformAttacks.R5.2d.evidence.md) | Ranged and melee dispatchers |
| R5.2e | [`Combat.ResolutionHelpers.pas`](./Combat.ResolutionHelpers.pas); [`Combat.ResolutionHelpers.R5.2e.evidence.md`](./Combat.ResolutionHelpers.R5.2e.evidence.md) | Resistance, attack-roll, defense-roll, effective-defense and ranged-distance helpers; seven ledgers |
| R5.2f | [`Combat.DamageHandling.pas`](./Combat.DamageHandling.pas); [`Combat.DamageHandling.R5.2f.evidence.md`](./Combat.DamageHandling.R5.2f.evidence.md) | Damage accumulation, healing, living/top-figure and damage-dealing routines; five ledgers |
| R5.2g | [`Spells.DamageSpells.pas`](./Spells.DamageSpells.pas); [`Spells.DamageSpells.R5.2g.evidence.md`](./Spells.DamageSpells.R5.2g.evidence.md) | `DamageSpell` and `FirewallEffect`; the non-area spill is a pre-tested repeated loop within the one whole-routine ledger row |
| R5.2h | [`Combat.AttackAndWallHelpers.pas`](./Combat.AttackAndWallHelpers.pas); [`Combat.AttackAndWallHelpers.R5.2h.evidence.md`](./Combat.AttackAndWallHelpers.R5.2h.evidence.md) | Attack-flag, missile-classification, flying-eligibility and wall-helper extents |
| R5.2j | [`Spells.DamageSpells.pas`](./Spells.DamageSpells.pas); [`Spells.ApplyDamageSpell.R5.2j.evidence.md`](./Spells.ApplyDamageSpell.R5.2j.evidence.md) | `ApplyDamageSpell` category adjustment, dealing, spell-specific state flow and off-combat death routing |
| R5.2k | [`Combat.CallClosureHelpers.pas`](./Combat.CallClosureHelpers.pas); [`Combat.CallClosureHelpers.R5.2k.evidence.md`](./Combat.CallClosureHelpers.R5.2k.evidence.md) | Six resistance, spell, damage, distance, Blur-side and healing helpers |
| R5.2l | [`Combat.AttackAndWallHelpers.pas`](./Combat.AttackAndWallHelpers.pas); [`Combat.WallStateMapping.R5.2l.evidence.md`](./Combat.WallStateMapping.R5.2l.evidence.md) | `ctws` 12-slot wall-perimeter mapping and `SetWallState` |
| R5.2m | [`Combat.AmplifiedDamage.pas`](./Combat.AmplifiedDamage.pas); [`Combat.AmplifiedDamage.R5.2m.evidence.md`](./Combat.AmplifiedDamage.R5.2m.evidence.md) | Combat-only, non-stacking opposing-owner Amplifier predicate |
| R9-G1a-R2 | [`Spells.CombatSummonUnit.pas`](./Spells.CombatSummonUnit.pas); [`R9-G1a-R2.evidence.md`](./R9-G1a-R2.evidence.md) | Complete combat-summon creation, identity writes, Demon Lord/Lesser Demon gate and script handoff |
| Q31 | [`Q31.evidence.md`](./Q31.evidence.md) | Complete `@Units@IsChaosUnit`, `@Units@IsDeathUnit` and `@Units@ChaosChannel` (`$00594FE4..$0059511F`): the realm-plus-recovery predicate, one-based flag indexing, calculated-record proof, full caller set, and `BUG-Q31` |
| F346 | [`F346.evidence.md`](./F346.evidence.md) | Complete `@Spells@ChaosChannelsEffect` `$005C4070..$005C4326` (one random base-overland CC mutation, exclusions, `CCRangedFBAllowed`), the spell-93 `ValidUnitSpellTarget` refusal set including `$0053E37E..$0053E40F`, and the `SpellEffect` order helper → `RecalculateUnit` → `OLSpell` hook |
| F347 | [`F347.evidence.md`](./F347.evidence.md) | `ValidUnitSpellTarget`'s unit-target tail `$0053E5FF..$0053E9BA` (group {4,13,14,16} / slot {5,68,89} ladder, then nine spell-flag × calculated-immunity refusals; Magic Immunity last), complete `Immunitycheck` (`w > 0` or `CD.Auto` or `GD.options[8]`), `System.Random`'s `0..n-1` full-period range and `WarpCreatureEffect`'s outcome domain |
| F368 | [`F368.evidence.md`](./F368.evidence.md) | `ValidUnitSpellTarget`'s constant-`sp` arms `$0053DD31..$0053E5FF` (28 arms, 21 spell ids; the 27 F347 elided), `Iscombat`, `CanHealNaturally` and the `ExpToLevel` loader, with per-spell refusal order and tail selection |
| F276 | [`F276-apotheosis.reconstruction.md`](./F276-apotheosis.reconstruction.md); [`F276-source.evidence.md`](./F276-source.evidence.md) | `SpellEffect`'s slot-229 (Destiny/Apotheosis) branch `$5C4E57..$5C4F12` and `@Spells@RemoveNormalUniteffects` `$5C4328..$5C459C`: twelve overland flags cleared, experience and level reset, then `RecalculateUnits` before the shared continuation |
| F313.M | [`F313.M.evidence.md`](./F313.M.evidence.md) | Haste slot 77's combat store `BaseUnits.CombatEnchantmentFlags[15]` at `$5C9FD3` and route to the common tail, joined from existing reconstructions (no new binary reconstruction); Warlord's overland route open |
| F854.1 | [`F854.1.evidence.md`](./F854.1.evidence.md) | Complete `NewUnit` hero branch `$00596A3C..$00596D09`, `Newunitfromcity`, `CreateSettler`, `TurnToSettler`, `UnitEXPToLevel` and the level-table and script-name loaders; the CreateUnit script's one runner and its callers |
| F854.2 | [`F854.2.evidence.md`](./F854.2.evidence.md) | Complete `ProductionCompleted` and `@Game@CityProductionProgress`, and four `@Newgame@GenerateNewGame` windows: the city, type, `newgame` flag and gate of each of `Newunitfromcity`'s four callers |
| F938 | [`F938.evidence.md`](./F938.evidence.md) | Complete `@City@refreshreplacedbuildings`, `BuildingAvailable`, `HasRequirement` and `Checkbuildingrequirement`, with the callers and the `Replaces` loader: what a building's `Replaces` leaves in `Buildings[]` (replaced buildings at 2, id-order-dependent chains), and which values count as present |
| F950 | [`F950.evidence.md`](./F950.evidence.md) | Every store and read of `EncBuried` (60) in `Caster.exe` and the CoM2 and Warlord scripts, with a census: complete `@Combat@SafeFleeing` and `@Castercore@SafeFleeing`, and the `Immobile` readers in `ShowCombat`, `CombatAttackPriority`, `AiCombatUnitOrders`, `AdjustPrioOnTargetByDamageSpell` and `DispelMagicPriorityEnemyUnit`'s flag loop; which reads reach the modelled click and which the port executes |
| F854.3a | [`F854.3a.evidence.md`](./F854.3a.evidence.md) | Complete `RunScript`, `SetScriptNumVar` and the numeric-variable routines, `GetIntVal`, `EvaluateExpression`'s identifier path, `Run`'s statement loop and dispatch, and the `SETENCHANTMENTFLAG` and `SETSTAT` stat-26 arms; what `CreateUnit.CAS`'s statements write |
| F854.3b | [`F854.3b.evidence.md`](./F854.3b.evidence.md) | Complete `EvaluateExpression` operand arms `$00583C1B..$00583E44` and operator path `$0058898D..$00588F8C` (tables `$00588ACE`/`$00588AFD`), `getnumexpression`, `Subdue`, `NumFormat`, `numformat2`; right grouping without precedence or short-circuit, exact cross-product comparisons, what `CreateUnit.CAS`'s conditions evaluate to |
| F854.3c | [`F854.3c.evidence.md`](./F854.3c.evidence.md) | Complete `EvaluateExpression` arms `RETORT`, `HASGLOBAL`, `ISBUILT`, `CITYENCHANT`, `CITYOWNER`, `OREINRANGE`, `CITYRACE`, both `@Map@GetOreAtCity` overloads, `@Game@incityrange`, `@Map@EffectiveXCoord`; what each `CreateUnit.CAS` condition reads |
| F854.3d | [`F854.3d.evidence.md`](./F854.3d.evidence.md) | Complete `Clearvariables`, `skipblock`, `skipblock2`, `RunMaster`, `GetNumVarExternal` and `Run`'s assignment, `RETURN`, `IF`, `ELSE` and `CALL` arms; how `IF`/`ELSE` skip, unbalanced brackets against the bracket Ruling, how `CreateUnit.CAS`'s `W` and `RACE` are made and cleared |
| F854.4 | [`F854.4.evidence.md`](./F854.4.evidence.md) | Complete `@Units@unitgainexp`, `@Spells@WereWolfEffect` and `SpellEffect`'s Resurrection arm (sp = $85); the binary's writers of `level`, `experience` and `unittype`; the census of compiled type-index tests (all equalities: 81, 190, 173, `ChosenUnitID`, 44 on the card paths) |
| F827 | [`F827.evidence.md`](./F827.evidence.md) | Compiled `CityT`, `GameDataType.MaxCities`/`Cities`, `@Vars@CityOn` and `@Vars@CombatCity` from TD32 type and data symbols; complete `EmptyCitySlot`, `RefreshCityNodeLairStatus`, `cityontile`, `ValidCoords`; the city bindings of `CombatInitialize`, `Settlewith` and `RecalculateUnits` |
| F899 | [`F899.evidence.md`](./F899.evidence.md) | Complete `CombatInitialize`, with the binary's naming of city enchantment 7 as Cloud of Shadow (`SpellIDToCityEnchantment`, `CityEnchantmentToSpellID`, `CityEnchantmentName`, `SpellEffect`'s city arm) and of the combat-global slots it seeds for the defender; a census of the slots' readers and an oracle check |
| F459.1 | [`F459.1.evidence.md`](./F459.1.evidence.md) | Complete combat entry from `@Castercore@Movetocombat` to `@Combat@Normalcombat`'s map-builder call: 18 routines (`nonlaircombat`, `CombatInitialize`, `InitIncombatStatus`, `SkyFiresInit`, `Seaworthy`, …), the cancel, dialog, combat-UI and strategic stops with their response paths |
| F459.2 | [`F459.2.evidence.md`](./F459.2.evidence.md) | The lair branch of combat entry: `laircombat`, `CreateLairDefenders` (both), `lairontile` and the YesNoUI window-6 arm; the units a lair or guarded-node combat creates, the dialog and simulation paths, and the node-aura read's square |
| F459.3 | [`F459.3.evidence.md`](./F459.3.evidence.md) | `GenerateCombatTerrain` part 1 `$0053FD28..$005409F7` (land-type dispatch, jump table `$0053FE21`, per-case terrain fills and area passes, grid clears), `Isvalidcombattile`, `addmountainifvalid`, `Saveseed`; the `[CombatTerrain]` INI bindings; the boundary state F459.4 inherits |
| F459.4 | [`F459.4.evidence.md`](./F459.4.evidence.md) | `GenerateCombatTerrain` part 2 `$005409F7..$005412BA` (road walks from the overland road neighbours, river start square, neighbour scan, k draw and the inline dispatch table `$005412A2`), `CityTile`, `IsRiverTile`; the boundary state F459.5 inherits |
| F459.5 | [`F459.5.evidence.md`](./F459.5.evidence.md) | `GenerateCombatTerrain` part 3 `$005412BA..$00541BE3` (the river-step arms, the walk's closing test, the start-square tail, the island `Terrain := 12` blocks, `Loadseed`), `addriver`, `Rederror`, `Loadseed`; the river grids and the seed restore |
| F459.6 | [`F459.6.evidence.md`](./F459.6.evidence.md) | Complete `GenerateCombatCity`, `CentralStructure`, `fortress`, `nodeontile`, `CombatUnitStartingPosition`, `Unitpositionpriority` and their `Castercore` wrappers: wall states, city and central-structure terrain, the 16 starting slots per side, and the CoM2 inside-walls, wall, corner, gate and inner squares |
| F459.7 | [`F459.7.evidence.md`](./F459.7.evidence.md) | The script interpreter's `GETTERRAIN` arm (table entry 87 of `EvaluateExpression`), its function path and three shared arms, `EvaluateBoolean`, the lexer (`GetNextCommand`, `Writekeyword`, `GetNext*`, `DecrementProgramcounter`), `RaiseErrorMessage`/`ShowErrorText` (always `Halt0`), `@Scripts@initialization` and `@Castercore@CombatTileTerrain` |
| F459.8 | [`F459.8.evidence.md`](./F459.8.evidence.md) | Round 1 up to the human click: `CheckCombatEnd`, `humancombatturn`, `CombatturnPlayer`, `autoselectnextcombatunit`, `Iscombatunitof`, `HandleAutoTurn`, `AICombatTurn`, 14 `Castercore` accessors and `ProcessUI` `$6E02AA..$6E0962`; which half-turn holds the click, the passes before it, combat end and the selection checks |
| F459.10 | [`F459.10.evidence.md`](./F459.10.evidence.md) | Complete `@Combat@CETProcess` (phases 0–8, jump table `$005BD303`), `SetCallLightningtarget`, `SetSkyFiretarget` and `SpellIDToSummon`: what each phase tests and sets before the click, its one unit-record store, and its unit-creating and recalculating calls |
| F459.10b | [`F459.10b.evidence.md`](./F459.10b.evidence.md) | Complete `MoveVortex`, `ValidHealingAuraTarget`, `HealingAuraEffect` and the nine `CETProcess` callbacks and accessors; the unit-record writes of fortress lightning, Sky Fires, the healing aura and vortex moves before a human attacker's click, and when Gate of Hades and Call Lightning can fire |
| F459.10c | [`F459.10c.evidence.md`](./F459.10c.evidence.md) | Complete `ShowAnimation` arms 33, 66–70, 72, `VortexMoveAnimation`, `VortexStepDone`, `Vortexdamage`, `AiMoveVortex` and their accessors: which animation ends which phase, frame counts, the four-step vortex path and every unit-record write of vortex damage |
| F459.10d | [`F459.10d.evidence.md`](./F459.10d.evidence.md) | Complete `CheckForUIOverride`, `UIOverride2`, `StartAnimation`, the `OverlandMovingPlayerTrigger` accessors, `ProcessEvent`, `RenderEvent` (entry, combat arm, tail) and `TimerEvent`: when the combat triggers are consumed, the animation each starts, and what they can write before the click |
| F459.10e | [`F459.10e.evidence.md`](./F459.10e.evidence.md) | Complete `@Renderui@AnimateCombatMovement`, `@Uispell@CastCombatSpell`, `@Uispell@SpellAnimationGeneric` and nine `@Castercore@` wrappers: the movement animation's per-step `combatmovesleft`/`cox`/`coy` writes and final-tick calls, the spell-to-animation map, and the unit writes the AI's move and cast make before the click |
| F459.11 | [`F459.11.evidence.md`](./F459.11.evidence.md) | Census of every writer of `unitT.otherplanex/otherplaney`; complete `RefreshUnitsOnMapStatus`, `ShowAnimation`'s move arm, `GetMovingStack`, `InitNodeAuraOn`, `OverlandDistance` and `GenerateNewGame`'s node-centre and aura-tile windows; who the other-plane clause admits and which node aura it reads |
| F971 | [`F971.evidence.md`](./F971.evidence.md) | Census of every `MapTileT.LandType`, `NodeT.Nodetype`, `MaxNodes` and node-position writer; complete `GenerateNewGame`'s node pass (centre land type paired with `Nodetype`), node creation and candidate loop, `OverlandDistance`, `SelectFromPriorityArray`, the volcano revert and Change Terrain stores: with the shipped files a node land type stands only on a node's centre, and always of that node's realm |
| F521 | [`F521.evidence.md`](./F521.evidence.md) | The human click's ranged-or-melee choice: `ProcessUI` gates, `CombatUI` click arms, `HumanAttackType`, `Rangedattackvalid`/`Meleeattackvalid`, `HasWallOfDarkness`/`HasFlyingCity`, the attack-order animations and their `Perform…Attack` calls |
| F901 | [`F901.evidence.md`](./F901.evidence.md) | Wall of Darkness: complete `Rangedattackvalid`, `HasWallOfDarkness`, `Insidewalls`, `HumanAttackType`, the `CombatSpellEffect` and `SpellInvalidConditions` wall arms; the writers of `illusionimmunity`, a census of every wall reader, and an emulator check |
| F855 | [`F855.reconstruction.md`](./F855.reconstruction.md); [`F855.evidence.md`](./F855.evidence.md) | `modding.ini` loader bindings of `ApplyAttack`'s INI globals and the spell-path script names (`GameInitialize` reads, `TIniFile` readers, `ValLong`, `Loadscript`, `RunScript`), with consumer windows and per-version `MODDING.INI` values |
| F856.1 | [`F856.1.evidence.md`](./F856.1.evidence.md) | Exaltation's `CombatSpellEffect` body, `AmplifiedHeal`, Animate Dead and the shared return of `InitializeCombatSpellcasting`, `RemoveAllCurses`/`RemoveAllEnchantments` and their classifiers, `GetReviveTargets`, `MainCaster` and `humancombatturn`; an `EncUndead`/`EncAnimated` writer census |
| F856.2 | [`F856.2.evidence.md`](./F856.2.evidence.md) | Complete `ValidCombatSpellTarget` (whole routine, ten arms, last write wins), `Cansee`, `Iscombatunitof`, `InvisibilityDetection`, `Isvalidcombattile`; the CoM2 slot-to-arm classification, per-tile placement refusals and summon exemptions |
| F856.3 | [`F856.3.evidence.md`](./F856.3.evidence.md) | Complete `CombatSpellEffect` Disrupt, Cracks Call, Wall of Fire, Wall of Darkness and group-10 bodies and `SpellIDToCombatGlobalEnchantment`; the side each combat global is stored for, the combat-only `owner + 100` city walls, and every `destroywall` caller with its gate and tile |
| F856.5 | [`F856.5.evidence.md`](./F856.5.evidence.md) | Complete `InitializeCombatSpellcasting` prefix `$005CC49C..$005CD09B` (cost and debit per caster kind, the casting unit's move and attack stores, node, Spell Ward and Counter Magic counters with their exemptions, the `CombatSummonUnit` gate) and `Counterroll` |
| F867 | [`F867.evidence.md`](./F867.evidence.md) | Complete `CreateLairDefenders` and the three `Combatend` slices that make or record Undead units (Necromancy's `EncAnimated`, the loser's dead `undeaded` units copied to the winner with `EncUndead`, neutral-lair `unittype + 1000` codes), with a census of the `undeaded`, lair-slot and `±1000` stores |
| F867.2 | [`F867.2.evidence.md`](./F867.2.evidence.md) | Complete `Combatend` opening slices: the end-of-combat script call, Confusion/Possession/Creature Binding, combat-summon and Buried kills, Mystic Surge damage, regeneration and Herb Mastery heals, `endtype` 3 retreat and `endtype` 4 flee rolls; `UnitDies`, `Immobile` and the Necromancy/tile gap read as context; what they leave on a unit Animate Dead returned; a census of the stores and copies that can clear `OverlandEnchantmentFlags[5]`/`[50]` |
| F867.5 | [`F867.5.evidence.md`](./F867.5.evidence.md) | Complete `Combatend` `$005B81B3..$005B8EDC`: the end-of-combat kill and survivor loop (`UnitDiesEndofCombat`, neutral Fantastic and lair-return deaths, damage and `CombatEnchantmentFlags` reset, `overlandmovesleft`/`foughtalready`), lair slot shift, `DiplomaticReaction`, Fame pairs and winner experience; what it leaves on a unit Animate Dead returned for its own side |
| F867.4 | [`F867.4.evidence.md`](./F867.4.evidence.md) | Complete `Combatend` `$005B76C2..$005B81B3`: neutral survivors recorded as defenders of the lair a neutral-taken city becomes and killed with `UnitDies`, city population loss, building destruction rate and `destroybuildings`, lair-count reset in lair combat; the paths into the slice; what it leaves on a surviving unit |
| F867.3 | [`F867.3.evidence.md`](./F867.3.evidence.md) | Complete `Combatend` `$005B6C5B..$005B76C2`: Zombie Mastery's raise (gates, `NewUnit` call, base flag copies to the new Zombie), the city combat's enchantment strip, fame, gold, population and raider outcomes (`UnitDies` of neutral units, ruins lair via `Emptylair`); `NewUnit`, `UnitDies`, `Emptylair`, `Iscombat` read as context; what it leaves on a unit Animate Dead returned |
| F867.6 | [`F867.6.evidence.md`](./F867.6.evidence.md) | Complete `Combatend` tail `$005B9345..$005B9A15` (combat report, raising counts, lair scouting, city-combat diplomacy, banish and conquest calls, hero list, `webleft` and `CombatEnchantmentFlags` reset, the closing calls) and `SetOutsideCombat`; `checkover9regroup`, `Pushtofreetile`, `GoIfAble`, `Checkfordrowning`, `UnitDies`, `Iscombat` read as context; what they leave on a unit Animate Dead returned for its own side; a census of the callees' base-field stores |
| F867.7 | [`F867.7.evidence.md`](./F867.7.evidence.md) | Complete the computed-index stores into `OverlandEnchantmentFlags`: `IncomeandDesert`'s low-mana strips, Dispelling Wave and Disenchant Area (`SpellEffect` `sp=$34`/`$CD`), `DispelMagic`'s buff loop and `SetOverlandUnitEnchantment`; their gates and callers; why none clears index 5 or 50 with the shipped data |
| F867.8 | [`F867.8.evidence.md`](./F867.8.evidence.md) | Complete the whole-unit-record copies: `RemoveDeadUnits`' invalid-coordinate kill and compaction, the production, mercenary and hero previews at `Maxunits+1`, `TurnToSettler`, and `GetUnitData`/`GetBaseUnitData` into caller locals; their callers; what they leave on a unit Animate Dead returned for its own side |
| F852 | [`F852.evidence.md`](./F852.evidence.md) | Compiled `GameDataType`, `CombatdataT`, `WizardT` (`GD.Wizards` at `+8`, no drift) and their sub-records from TD32; complete `Iscombatunit`, `Iscombatunitof`, `CombatturnPlayer`, `Isvalidcombattile`, `SetOutsideCombat` and nine `@Castercore@` battle-unit accessors |
| F853 | [`F853.evidence.md`](./F853.evidence.md) | Census of player-specific reads (0, 15, human, computer, auto, unit caster) on the stat, admission, attack, entry and pre-click paths, each with its covering file; complete `SpellTargetingUI`, `CombatSpellTargetingHandle`, `CastSpell`, `AICastSpell`, `HumanInitiateCastingby`, `FillSpellMenu`, the `CombatUI` spell arm and `Caster`/`SetCaster`; the `GD.Maxwizards` writers |
| F853.2 | [`F853.2.evidence.md`](./F853.2.evidence.md) | Complete `@Uispell@SpellInvalidConditions` and `Spellcastrequest`: the human's combat and overland precondition tests (all judged for player 0), their callers, and a comparison with the computer's combat spell choice |
| F853.3 | [`F853.3.evidence.md`](./F853.3.evidence.md) | Complete `@Uispell@CastOverlandSpell` (`$0065A594..$0065B38D`): each arm's animation-or-effect choice and its `SpellEffect(sp, AITurn)` calls; the `AITURN` turn cycle and its writers; the caster the human's and the computer's routes pass to `ValidUnitSpellTarget`, `SpellEffect` and `OverlandBaseCost` |
| F868 | [`F868.evidence.md`](./F868.evidence.md) | Census of the CoM2 port's human-versus-computer reads (literal player 0, `humancombatturn`, `Immunitycheck`, `CD.Auto`, `w > 0`, `MainCaster <> 0`): each with its port site, the Ruling that governs it, and whether swapping the human's side changes its result |
| F464.1 | [`F464.1.evidence.md`](./F464.1.evidence.md) | Complete `@Spells@IsOverlandSpell` (`Loc` in 0..7), `SpellIDToGlobalEnchantment` (group 9) and `SpellIDToCityEnchantment` (groups 2 and 3), and their `@Castercore@` wrappers |
| F464.2 | [`F464.2.evidence.md`](./F464.2.evidence.md) | Complete `@Scripts@Run` `SETCOMBATENCHANTMENTFLAG` arm `$0058B506..$0058B685`: `CombatEnchantmentFlags[f]` of `BaseUnits[u]` when the selector is 1, else of `Units[u]` |
| F465.d.1 | [`F465.d.1.evidence.md`](./F465.d.1.evidence.md) | Complete `laircombat`, `CreateLairDefenders`, `NewUnit`, `RefreshUnitsOnMapStatus`, the `NOFUNITSONTILE`/`UNITONTILE` arms, `nofunitsontile`, `getunitsontile`, `SETSTAT` selector 74 and `ShowAnimation`'s end-of-move tail: a lair's or guarded node's defenders are made after the last tile-list rebuild, so `EnterCombat.CAS`'s tile loop does not list them and its lair block runs |
| F924 | [`F924.evidence.md`](./F924.evidence.md) | Complete `FOR`, `NEXT`, `LOOP` and `GOTO` arms of `Run`, `AddToForStack` and `findlabel`; loop-stack lifetime; how a `GOTO` to a label inside a `FOR` body behaves |
| F925.1 | [`F925.1.evidence.md`](./F925.1.evidence.md) | Complete `EvaluateExpression` `GETSTAT` head and exit and the first `GETSTAT`/`SETSTAT` selector arms (100–119 `custom` among them): layer 1 reads `BaseUnits`, else `Units`; an unhandled selector returns the unit argument; `GETSTAT` unchecked, `SETSTAT` bounded |
| F925.2 | [`F925.2.evidence.md`](./F925.2.evidence.md) | Complete second set of `GETSTAT`/`SETSTAT` selector arms: layer 1 is `BaseUnits`, else `Units`; Boolean setters store `True` only for value 1; narrow setters range-check, none clamp; `SETSTAT`'s layer register is TD32 `a3` |
| F925.3 | [`F925.3.evidence.md`](./F925.3.evidence.md) | Complete third set of `GETSTAT`/`SETSTAT` selector arms: layer 1 is `BaseUnits`, else `Units`; Boolean setters store `True` only for value 1; `SmallInt` setters range-check the value, none clamp; `GETSTAT` unbounded, `SETSTAT` bounded 1..40000 |
| F925.4 | [`F925.4.evidence.md`](./F925.4.evidence.md) | Complete ability-strength forms `GETSTAT(u,sel,layer,which)` and `SETSTAT(u,sel,layer,value,which)` (58–66; `which` 1/2/3 = `attackflags`/`meleeflags`/`rangedflags`; 100 = absent strength) and a fourth set of selector arms; `GETSTAT` 58–66 tests `b1`, always 0, so it reads `Units` whatever the layer; a failed `SETSTAT` check raises `ERangeError`/`EIntOverflow` and skips the store |
| F925.5 | [`F925.5.evidence.md`](./F925.5.evidence.md) | Complete fifth set of `GETSTAT`/`SETSTAT` selector arms: `SETSTAT` 72 stores `plane` only for 1 or 2; 73 wraps `overlandx` through `@Map@EffectiveXCoord`; 74 stores `overlandy` only within 1..`PlaneSizeY[BaseUnits[u].plane]` on either layer, then always calls `RefreshUnitsOnMapStatus(True)`; `SETSTAT` 41 and 11 both write `regeneration` |
| F925.6 | [`F925.6.evidence.md`](./F925.6.evidence.md) | Complete last `SETSTAT` selector arms, 90 `bonushp` (`SmallInt`) and 92 `eotheal` (`ShortInt`): layer 1 writes `BaseUnits`, else `Units`; unit bounded 1..40000, value range-checked to the field type, no clamp; `GETSTAT` 90/92 read the same fields with `movsx`, so an accepted value round-trips |
| F926 | [`F926.evidence.md`](./F926.evidence.md) | Complete `EvaluateExpression` arms `GETENCHANTMENTFLAG`/`GETOLENCHANTMENTFLAG`/`GETCOMBATENCHANTMENTFLAG` `$00587A72..$00587CA6` and `Run`'s `SETOLENCHANTMENTFLAG` arm `$0058B685..$0058B804`: the enchantment, overland or combat flag of `BaseUnits[u]` when the selector is 1, else of `Units[u]`; getters unchecked, setter bounded |
| F927 | [`F927.evidence.md`](./F927.evidence.md) | Complete `EvaluateExpression` `HASCOMBATGLOBAL` arm `$00587D52..$00587E6B` and `@Scripts@Run` `SETCOMBATGLOBAL` arm `$0058C4F5..$0058C648`: the side mapping of `CD.CombatEnchantments[k, e]`, the unnormalised store, and `HASCOMBATGLOBAL`'s value `E/i` |
| F928 | [`F928.evidence.md`](./F928.evidence.md) | Complete `EvaluateExpression` unit and combat query arms (`BASEFANTASTIC` … `GETITEMPOWER`), `DecrementProgramcounter`, `nofunitsontile` and `getunitsontile`; who consumes a call's `)`; `FANTASTIC` reads `Units`, the other unit queries `BaseUnits`; the combat queries outside combat |
| F929 | [`F929.evidence.md`](./F929.evidence.md) | Complete `EvaluateExpression` wizard and game query arms (`RND`, `ABS`, `CLIMATE`, `HOMERACE`, `SPELLSTATE`, `OVERLANDTURN`, `BASETURN`, `SCORINGOPTION`, `BANISHED`, `GETCITYDATA`, `GETWIZARDDATA`, `BUILDINGSOWNED`, `POPUNITS`, `ISFORTRESS`, `MAXCITY`) with `@City@fortress`, `@Game@GetOLTurnProgress` and `@System@Random`: `SCORINGOPTION` reads per-game `GD.options`, `RND` advances the engine generator, the data queries read only script-owned `Custom` arrays |
| F930 | [`F930.evidence.md`](./F930.evidence.md) | Complete `@Scripts@Run` arms `SETTERRAIN` (kind → `CD.Terrain` or a `GD.Map` member, `SetLandMassID` follow-up; jump table `$0058BDC2`), `DEALCOMBATDAMAGE`, `APPLYCHAOSCHANNEL`, `SETCITYENCHANTOWNER` and `COMBATHEAL`, with their argument parsing and bounds |
| F932 | [`F932.evidence.md`](./F932.evidence.md) | A statement's last argument whose `(` is never closed: read as if each missing `)` stood before the terminator (`;` or the next statement); the 48 on-path sites and the value each stores. No new reconstruction (the `(` operand is F854.3b T1) |
| F933 | [`F933.evidence.md`](./F933.evidence.md) | Complete `CombatSpellEffect` SpellGroup 4 arm `$005CA369..$005CA475` and the two-argument `ApplyDamageSpell` routine `$005C1954..$005C1974`: Life Drain and Syphon Life roll, deal undead damage and heal the casting unit; every other group-4 spell, Ice Bolt among them, is `ApplyDamageSpell(SpellTargetUnit, sp, 0)`, whose Frozen store (`$005C1BCC`) is gated on the calculated Cold Immunity, Non-Corporeal and Immolation; then the common tail. |
| F934 | [`F934.evidence.md`](./F934.evidence.md) | Complete `EvaluateExpression` arms `EVENTTURN`/`EVENTVAL` `$00587A14..$00587A72`, `ClearGameData`, `RandomEvents`' head, Plague arm and exit, and `Startturn`'s call of it: the arms read `GD.Events[e].startturn`/`.val1` unchecked (the start turn, not the turns active); the Plague record's start, end and slot drift; what the siege block's Plague test reads |
| F946 | [`F946.evidence.md`](./F946.evidence.md) | `GenerateCombatTerrain`'s `BoundErr` at `$540EF5` (return `$540EFA`) on a River or River Start combat tile whose `Riverdirection` is outside 1..4; the centre's direction alone decides it, and no river neighbour is needed |
| F299 | [`F299.evidence.md`](./F299.evidence.md) | Complete `SpellEffect`'s group-1/15 arm `$005C4D18..$005C503C` with Wraith Form's body (permanent `webleft` and combat-layer Web/Frozen cleared) and the path to the common tail, `SpellIDToUnitEnchantment`, `Iscombat`, and `RecalculateUnits`' loop head, copy and layer merge, King of Underworld / Wraith Form block and Web/Frozen flying block |
| F857.1 | [`F857.1.evidence.md`](./F857.1.evidence.md) | Complete `CombatEndTurn` (per-turn reset, immobilisers, Terror cower roll, Mana Leak, web, Confusion, healing), `UnitCombatMovesLeft`, `CGADEnemy`, and a census of every compiled `combatmovesleft` store |
| F857.4 | [`F857.4.evidence.md`](./F857.4.evidence.md) | Census of compiled terrain-class tests (`CD.Terrain`, `GD.Map`, `IsNonlandTile`) on the stat, admission and attack paths, with each no-rule answer; complete `Checkfordrowning` and `SeaworthyStack`, and a second derivation of the node counters and `Counterroll` (also in F856.5) |
| F897 | [`F897.evidence.md`](./F897.evidence.md) | Complete `@Map@NodeAuraType`, `RecalculateUnits`' node-aura block `$005A25F0..$005A273C`, `IsChaosUnit`, `ChaosChannel`, `applynodeaura` and `CombatInitialize`; each unit reads its own persistent tile's aura, `CombatNode` has no reader, the realm and race admission per value (Method B) |
| F886 | [`F886.evidence.md`](./F886.evidence.md) | Complete `@Spelltargeting@UntargetedSpell`: its eight tests (groups 0, 9 and 10, a bit set, two `AITURN` ids and two subtract chains, one gated on `Iscombat`), the per-spell result, and an emulator check against the CoM2 port's group-10 test (Method B) |

## F250.2 modern cast-store reconciliation

[Evidence](F250.2.combat.evidence.md), [reconstruction](F250.2.combat.reconstruction.md). Generic combat buffs/curses and Warp write `BaseUnits.CombatEnchantmentFlags`; existing accessor and recalculation evidence distinguishes that persistent object's combat layer from its base enchantment layer. The bounded reconciliation is complete; full admission, runtime installation and migration conditions remain explicit.

The subsequent [37-instruction overland store](F250.2.overland-store.evidence.md) writes
`BaseUnits.OverlandEnchantmentFlags`; it reuses the known converter, record mapping and
recalculation instead of reconstructing them again. Named runtime binding and complete admission
remain conditional. The [loader supplement](F250.2.loader.evidence.md) supplies the key-to-field
assignments and bounded startup branch; reuse it for those claims.

The [True Sight continuations](F250.2.truesight-continuation.evidence.md) connect the combat
route to its known tail and establish overland recalculation before the script/common tail.

## F250.4 player Illusion-refusal links

[Evidence](F250.4.modern.evidence.md), [reconstruction](F250.4.modern.reconstruction.md).
The Illusion-key writer
and conditional player/animation paths join the existing effect-entry refusal. Earlier
admission, runtime loading and animation scheduling remain external.

## P2.1 Holy Weapon admission and animation links

[Evidence](P2.1.evidence.md), [reconstruction](P2.1.reconstruction.md).
The bounded unit/outer-target continuations
preserve the preceding result for the stated live slot-124/group-15 route. The generic
animation and selected renderer entry connect conditionally to the known effect wrapper;
initializer, custom, runtime and intervening-call conditions remain explicit.
