# REPORT.F314

**Row:** F314, the DOS cast-handler duplication. Category: other. Method C.

Outcome: **finished**. Commit `235143f`. Validation: `npm test` exit 0 (citations PASS, provenance audit 548 formulas, comment quotation 0 missing, preset-checks 1396/1396, node-unit-checks 50516 assertions with no failures), `node tools/test_list_audit.js` passed ("Every test is accounted for in both directions"), `git diff --check` clean. A probe comparing the old and new cast programs across all five versions found 0 differences.

## Was the row ready to run?

The row said it needed the C10 group closed first. I checked that myself.

- `TASKS.md`'s priority table has no `C10*` row left. The group's commits are all in the log: `6022775` C10.a.D, `ad1354c` C10.a.M, `fb5a32c` C10.b.D, `fed8c57` C10.c.D, `80a329a` C10.d.D and `3504900` C10.d.M.
- No `C02.D*` or `C03.D*` row is left either. C02.D.c is `c874abc`, and the Vertigo and Mind Storm work is `e36c5c2`/`073c8c4`.
- Open rows that will still add DOS handlers: C01.a.D, C01.b.D, C01.c.D (priority 184-186), C07.d.D (183) and C04.c.D (191). The row only waited on C10, so these don't block it. They can now use the installer instead of copying a loop.

## What the "four loops" actually were

The row counted four copies. There were many more. Inside `buildUnitCastProgram` the DOS handler installations were:

**Pure-DOS blocks, each with its own copy of the loop or handler:**
- Holy Weapon
- C08.D (guardianWind, flameBlade)
- C05.a.D (animated)
- C01.D (righteousness)
- C04.D (blackChannels)
- C02.D (weakness, blackSleep, shatter)
- C03.D Warp (3 keys)
- F324 Vertigo
- F325 Mind Storm
- C10.a.D (haste)
- C10.b.D, C10.c.D, C10.d.D and C06.D, as four one-key singletons

**Mixed modern/DOS loops, one loop serving both families:** elemental (F272.3), protection (F272.2b), condition (F272.5), and C09.a, C09.b and C09.c.

The copied admission body was also widespread. "Controller is the caster, then the flag is absent from the permanent, item and battle enchantment carriers" appeared 16 times. The class-15 target-kind test was copied twice (Holy Weapon, Flame Blade). The target-screen admission was copied twice (Vertigo, Mind Storm).

Handlers now installed per build:
- **MoM 1.31 and 1.60:** 25 handlers.
- **CoM 1:** 28 handlers.

## What changed (`Calculator/cast_execution.js` only, plus the `TASKS.md` row)

New helpers at module level:
- **`dosThreeCarrierAdmission(read, mask, reasons, targetRefusal?)`:** the one home of the controller-plus-three-carrier admission. Reads happen in the same order with the same short-circuits.
- **Reason-wording helpers:** `DOS_THREE_CARRIER_REASONS`, `dosKeyReasons(key)` and `dosSelectedUnitReasons(label)`. Every reason string is unchanged byte for byte.
- **`dosClass15TargetRefusal(read, version, label)`:** Holy Weapon's and Flame Blade's kind test, including CoM 1's `com1NormalCeilingAdmits` arm and the fail-loud race-byte check.
- **`dosTargetScreenAdmission(read, key, label)`:** the shared Vertigo and Mind Storm target screen.

New installers inside `buildUnitCastProgram`:
- **`installDosCast(key, steps, {destination, admit, resolve, enter, continuation})`:** registers `${key}.write` on `unit` or `base` for `calculated` or `persistent`, and builds the handler. The continuation defaults to `continueDosCombatCast`.
- **`installDosCasts(keys, buildSteps, optionsFor)`:** the single loop. It groups in-scope steps by `sourceId` in step order, which covers Black Channels' two-step routine.
- **`installDosCombatFlagCast(key, label, extra)`:** used by C10.b.D, C10.c.D and C10.d.D. C10.d.D passes its `enter`, and the `mysticSurge.randomGrants` routine is still created before the write routine.
- **`dosThreeCarrierCast(key)`:** the options for the common case.

How the blocks were converted:
- All eleven pure-DOS blocks and the CoM 1 singletons now go through the installers. Their spell comments stay where they were.
- In the mixed loops, only the DOS admission arm was replaced, with a call to `dosThreeCarrierAdmission`. Modern arms and modern handlers were not touched.
- The F309.2 comment was moved above the `STAT-FORMULA[holyWeapon:overlandSource]` marker. The provenance audit flagged the marker as orphaned when the comment sat between it and its step.

## Differences kept on purpose

These are real differences, so they stay explicit:
- **C02.D curses:** the immunity record, the per-build Death Immunity refusals, the repeat test and the class-16 target class.
- **C03.D Warp:** the immunity refusal only.
- **C10.a.D Haste:** the controller test plus a `Combat_Effects` occupancy test, not the three-carrier union.
- **F272.5 Undead:** the `UM_UNDEAD` mutation byte.
- **Vertigo and Mind Storm resolve stages:** Vertigo has a resistance stage, Mind Storm a resolver stage.
- **Continuations:** Black Sleep's and Vertigo's are separate, because their evidenced tails differ from the common one.
- **Write destinations:** Holy Weapon and Black Channels write `persistent`. Every other DOS cast writes `calculated`.

## What a reviewer would have been given

**The behaviour-preservation probe.** This was scaffolding and was not committed; it lived in the session scratchpad.
- It loads the core calculator context twice, once with the pre-change `cast_execution.js`. For each of the five versions it builds the program and compares:
  - the order of routines and handlers;
  - each routine's destination, record target and extra fields;
  - the step id, sourceId, phase and writes of every `.write` and `.randomGrants` routine;
  - each handler's field set and `writeRoutine`;
  - `continue` and `enter`, via spies on `continueDos*`, `continueModernCombatCast` and `invokeCastRoutine`;
  - 400 fuzzed admissions per handler, plus resolutions where a handler has them. Each comparison covers the result, the reason, the thrown message, and the exact ordered sequence of reads with their values.
- Result: 171 handlers compared, 0 differences.
- To check the probe could catch anything, I swapped the order of two reads in the three-carrier helper. The probe reported 48 differences. I then restored the code and it was back to 0.

**Limits of the probe.**
- The fuzzed values are drawn from a fixed set. Mask words are random 32-bit values; `race` is drawn from integers and strings including out-of-range ones; `type` includes null and undefined.
- Modern handlers were compared by the same method. Their code was not edited.

**Full suite.** `npm test` passed unchanged.

No engine claim was made or changed. This is a pure refactor, so no binary, CAS script or INI source was consulted beyond confirming that the evidence comments stayed attached to their handlers.

**Not proven:** that routine and handler order matters to anything downstream. I preserved it anyway, and the probe checks it.

## Files

- `Calculator/cast_execution.js`
- `TASKS.md`: F314 priority row and body deleted.
- `.reviews/F314/STATUS.F314.md`
- Diagram: [F314.dos-cast-installer.svg](F314.dos-cast-installer.svg). It shows the installer, the helpers, what was kept separate, and the F279.5-owned flat fallback, which this change leaves alone and which is still scheduled for removal.

## Deferred scope and possible filings

- **Mixed modern/DOS loops** (elemental, protection, condition, C09.a, C09.b, C09.c) still build handlers for both families in one loop. The larger rewrite is to split each into a DOS call to `installDosCasts` plus a modern loop. Cost: about six blocks, touching modern code in each, which is outside a DOS-scoped row. Benefit: every DOS handler would sit on one installer. Category: other. Recommendation: file it only when the modern side gets its own equivalent unification, so each loop is split once.
- **Modern handlers** have the same duplication pattern: the group-1 admission blocks and the runtime slot/group checks. That is outside F314's scope. Category: other. Recommendation: consider filing it after the C01.M, C13 and F348 series settles.

## To close F314

1. Should the mixed modern/DOS loops be split so that every DOS handler goes through `installDosCasts`? That means filing a row, category other. Recommendation: **no, not now.** File it together with a modern-side unification row later.
2. Should the open rows that will add DOS casts (C01.a.D, C01.b.D, C01.c.D, C07.d.D, C04.c.D) be told to use `installDosCasts` or `installDosCast` and the shared admission helpers rather than a new copy? Recommendation: **yes**, as a one-line note on each row when it is next touched. Nothing waits on this.
