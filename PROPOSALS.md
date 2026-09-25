<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

<!-- F390, 2026-09-24. Design: Reference docs/Engine port design.md. Entries marked "at cutover"
     describe the calculator after the old derivation is deleted. -->

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
For each effect or spell application, establish the applicable version's engine recalculation
calls and their order, reusing existing reconstruction first. Assess whether replacing that
sequence with a full calculator recalculation pass preserves calculated results, persistent
state changes and subsequent effect eligibility. Prefer the shared full pass where equivalence
is established; otherwise preserve the required sequence and record the specific difference
or unresolved evidence that prevents simplification.

Document: CLAUDE.md
Section: Architecture — in place of the deleted paragraph above
Change: addition
Text:
An effect is applied by calling the routine the engine applies it with, followed by the
continuation that routine's caller runs in that version. A continuation that is not
reconstructed blocks the faithful effect; it is not replaced by a full recalculation pass.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Stat derivation is an ordered list of individually cited steps, not formulas. Each engine write is its own step carrying its provenance citation, and the citations are checked mechanically.

Document: CLAUDE.md
Section: Architecture — in place of the deleted paragraph above
Change: addition
Text:
Stat derivation is the ported routines running on the engine records. Every record write goes
through one recorder with its site: the routine and the reconstruction's address annotation for
that build, or the script label and line. The sites are checked mechanically, and the
recorder's log is the hover chain.

Document: CLAUDE.md
Section: Architecture — the phase paragraph, the phase table and the paragraph after it
Change: deletion
Text:
Each step in the sequence of calculating unit stats carries a **phase**: which region of the engine makes that write. Phase is a provenance label — it records where the evidence for the write was found. The chain is stored in the calculator code and for the most part corresponds to the order in which effects are applied in the binaries.

| Phase | Where it runs |
|---|---|
| **template** | Basic roster data |
| **training** | When the unit is trained |
| **immunities** | Cast-origin immunity requests are attempted before buffs and debuffs, using the applicable version's admission record and write destination at that time. Innate immunities belong to template preparation |
| **buffs** | Cast-origin beneficial enchantments and conditions are attempted in the assumed order; admission and writes use the applicable records as earlier execution left them. Recalculation-produced writes retain their source phase labels and execute at their evidenced invocation sites, rather than being replayed cast requests |
| **debuffs** | The same for curses and detrimental conditions, after every buff, so a marked immunity or an identity-changing buff is in place when the debuff's own test runs |
| **a** | precalc, in the binary |
| **b** | precalc, in the early script hook |
| **c** | magic calc, in the binary |
| **d** | magic calc, in the late script hook |
| **e** | the binary's post-hook tail: the clamps, the aura pass, and the effects after them |
| **attack-specific** | not a part of calculating the unit stats shown in the UI, but steps that are conditionally run within each attack phase |

The calculator has no cast history, so the order within **buffs** and within **debuffs** is an assumed cast order, declared once in the chain manifest and treated as a ruling rather than a derivation.

Document: CLAUDE.md
Section: Architecture — in place of the deleted phase text above
Change: addition
Text:
A write's provenance is the stack of routines that made it, not a phase label. Requests run in
three groups: immunities, then buffs, then debuffs. That way a marked immunity or an
identity-changing buff is in place when a debuff's own admission runs. The calculator has no
cast history, so the order within each group is an assumed cast order. It is declared once in
the request list and treated as a ruling rather than a derivation.

Document: CLAUDE.md
Section: Input/output contract — the paragraph beginning "Every enchantment and condition the selected version has"
Change: deletion
Text:
Eligibility is gated internally by the **buffs** and **debuffs** phases: the effect is marked, and
its step writes the record only where the engine's own test, read against the record as the
earlier steps left it, would have admitted it.

Document: CLAUDE.md
Section: Input/output contract — in place of the deleted sentence above
Change: addition
Text:
Eligibility is gated internally: the effect is marked, and its request writes engine state only
where the engine's own admission, read against the records as earlier requests left them, would
have admitted it.

Document: CLAUDE.md
Section: Architecture — new paragraph after "Each supported version is a first-class rule set, …"
Change: addition
Text:
The three DOS builds share one port of each routine, with the reconstruction's `BUILD` branches
at the sites where the builds' code differs. CoM2 and Warlord share the routines of their one
`Caster.exe`, and each has its own script functions and INI data.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Before attempted effects, the calculator starts from a fresh unit prepared from the supplied
innate/template and training inputs and an initial calculation, preserving the supplied damage
and external context. Selected cast-origin effects are requests, not preloaded record flags;
apply them after that baseline in the existing assumed order. This is a starting-state
convention, not an inferred cast history.

Document: CLAUDE.md
Section: Architecture — in place of the deleted sentences above, before "Use evidenced version-specific initialization"
Change: addition
Text:
Before attempted effects, the calculator states the persistent unit from the supplied template,
training, damage and external inputs. Overland requests are applied to it. The combat then
loads the battle units with the version's initial recalculation, and after that the combat
requests run. Selected cast-origin effects are requests, not preloaded record flags. This is a
starting-state convention, not an inferred cast history.

Document: CLAUDE.md
Section: Rulings — new bullet after "A spell that can be cast in combat but not overland is modelled as a combat cast."
Change: addition
Text:
A spell that can also be cast overland is modelled as an overland cast, stored on the
persistent unit record before the combat loads.

Document: CLAUDE.md
Section: Rulings — new bullet after the `Immunitycheck` bullet
Change: addition
Text:
A DOS request is admitted through the human player's target screen. The caster is player 0, and
the target is on the side the spell addresses: its caster's own side for a beneficial spell, and
the enemy side for a curse. Every other read of a unit's controller uses the side the card states.

Document: CLAUDE.md
Section: Architecture — new paragraph after "Fail-loud on out-of-range values. …"
Change: addition
Text:
An input the port does not execute yet is unsupported, not invalid. One support table per
version declares what is executed. The page names an unsupported input and shows no result for
it. The fixture runner lists a fixture with an unsupported input as pending.

Document: TESTS.md
Section: 1. preset-checks (at cutover)
Change: deletion
Text:
- Only it can fail: a wrong number anywhere in the fixture corpus, headlessly. For each
  fixture it runs `presetToCardState` -> `cardStateToDerivationInput` -> `deriveUnitStats` ->
  `resolveCombat` and compares each side's total-damage mean and standard deviation, rounded as
  `renderDistPanel` publishes them, against the fixture's `expected` block at tolerance 0.002, plus the per-damage-category and healing moments where a fixture states them.
  A fixture stating a mean without its spread halts; a corpus in which nothing is checked halts.

Document: TESTS.md
Section: 1. preset-checks — in place of the deleted bullet above
Change: addition
Text:
- Only it can fail: a wrong number anywhere in the fixture corpus, headlessly. For each
  fixture it runs `presetToCardState`, the translation into engine state, the engine port and
  `resolveCombat`. It compares each side's total-damage mean and standard deviation, rounded as
  `renderDistPanel` publishes them, against the fixture's `expected` block at tolerance 0.002,
  plus the per-damage-category and healing moments where a fixture states them. A fixture whose
  inputs its version's support table does not cover is pending: listed and counted, neither
  passed nor failed. A fixture stating a mean without its spread halts; a corpus in which nothing
  is checked halts.

Document: TESTS.md
Section: 2. node-unit-checks — family table (at cutover)
Change: deletion
Text:
| `ability_inputs` | which abilities reach `deriveUnitStats` at all |
| `ability_origins` | the origin table against the code it classifies |
| `card_state_projection` | `cardStateToDerivationInput` in the headless core context |
| `derivation_stages` | the To-Block chance ledger, staged records, and cast execution record ownership, admission, invocation arguments and reset/carry structure |
| `derive_unit_stats` | per-ability, per-enchantment and per-version stat values, five engines |
| `identity` | roster identities, ordered conversions, the live unit-type projection |
| `identity_record_choice` | which record each identity read takes |
| `step_traces` | step construction and the modifier trace the UI reads back |
| `version_scope` | the canonical engine-version scope table stays current |
| `warlord_abilities` | script-granted packages and the building grants only 1.5.12.9 makes |

Document: TESTS.md
Section: 2. node-unit-checks — family table, in place of the deleted rows above
Change: addition
Text:
| `card_state_projection` | the translation of card state into engine state, and the support table, in the headless core context |
| `engine_records` | record field widths and wrap, and the write log the hover chain reads back |

Document: TESTS.md
Section: 2. node-unit-checks — the hosted-suite paragraph (at cutover)
Change: deletion
Text:
Four hosted suites have no file of their own — `source-order-f20` (every b/c/d step in source
order), `modern-gaze-riders-f25` (gaze types excluded from the touch-rider dispatcher),

Document: TESTS.md
Section: 2. node-unit-checks — in place of the deleted lines above
Change: addition
Text:
Three hosted suites have no file of their own — `modern-gaze-riders-f25` (gaze types excluded
from the touch-rider dispatcher),

Document: TESTS.md
Section: 3. citations — appended to the "Only it can fail" bullet
Change: addition
Text:
  Every engine-write site names a routine and an address that the named reconstruction annotates
  for that build.

Document: TESTS.md
Section: 9. modifier-traces (at cutover)
Change: deletion
Text:
- Only it can fail: the hover-chain contract. Source-ordered traces for every calculated stat,
  including the `a:baseCopy` boundary marker over the stat record and its To-Hit/To-Block
  projection; and their presentation in the tooltip and on the per-rider effective-resistance and
  effective-defense chains, each header naming the realm its roll asked.

Document: TESTS.md
Section: 9. modifier-traces — in place of the deleted bullet above
Change: addition
Text:
- Only it can fail: the hover-chain contract. The write log for every calculated stat, in
  execution order, and its presentation in the tooltip and on the per-rider effective-resistance
  and effective-defense chains, each header naming the realm its roll asked.
