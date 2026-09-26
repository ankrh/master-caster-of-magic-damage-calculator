<!-- Tier: CONTRACT. See Document tiers below and the global CLAUDE.md. -->

# Project: Master/Caster of Magic tooling

This is the shared project contract for Claude and Codex. Before working, read the shared global
contract at `~/.claude/CLAUDE.md` if it is not already in context. `AGENTS.md` is the Codex entry
point and holds no rules of its own. `AGENT_WORKFLOW.md` holds the procedures for launching other
agents, including Method B.

## Document tiers

| Document | Tier | Write authority |
|---|---|---|
| `CLAUDE.md`, `AGENTS.md`, `AGENT_WORKFLOW.md`, `TESTS.md` | CONTRACT | Changed as the global contract says. `TESTS.md` is the list of permanent suites; the rules for it are in the global contract. |
| `TASKS.md` | TASKS | The global rule, plus the source-task exception under *Working on tasks*. |
| `PROPOSALS.md` | channel | Agents append entries. Only the user merges, edits or deletes them. |
| `Reference docs/**` | reference | Written freely: evidence, source transcriptions, designs and style guides. Not binding: a claim here is re-verified against the binaries or scripts before it is relied on. |

This project keeps no journal, and task reports are not saved to files.

## Purpose and scope

The project has two parts, a combat damage calculator and an interactive manual. Only the
calculator is under active development.

The calculator lets fans of the 1994 game Master of Magic, and of its later patches and mods, see
how roster units and custom units fare against each other. It must support any combination of the
combat-relevant enchantments and conditions. It is good when casual and expert fans can easily
compare units under varying enchantments and conditions, and can learn from the tooltips why each
final stat is what it is, by stepping through the chain of modifiers.

Supported versions:
- Master of Magic (MoM) 1.31
- MoM 1.60
- Caster of Magic (CoM1) 6.08
- CoM for Windows (CoM2) 1.05.11
- Warlord 1.5.12.9

MoM 1.31, MoM 1.60 and CoM1 are the "DOS versions"; CoM2 and Warlord are the "modern versions".

An "attack" is the result of one mouse click in the game on an enemy unit: one attacker against one
defender, through a sequence of attack phases such as breath, thrown, gaze, melee and
counterattack.

Out of scope: movement, ammo (the binaries' ammo tests are treated as tests for an ammo-based ranged
type), multi-round combat, positioning, army resolution, overland play, and regeneration. Hero
equipment comes after everything else works.

Game bugs are reproduced faithfully, except where a deliberate deviation below says otherwise. The source of truth for formulas and sequence is the binaries, `WIZARDS.EXE` and `CASTER.EXE`. Gaps in the reconstructed source are filled as `TASKS.md` rows under Method B.

## Sources and authority

Binaries outrank prose. For the modern versions, Warlord `.CAS` scripts outrank the compiled
behaviour they overwrite, and `UNITS.INI` is authoritative for the roster. The DOS versions have
neither scripts nor `UNITS.INI`; for those the binary is the only source. Modern sources compose:
compiled code supplies the control flow, INI files supply the runtime constants, and Warlord
scripts may add to or overwrite the result. Each modern version ships its own `MASTER.CAS`, with
version-specific numeric ids.

`C:\ReMoM`, the external MoM reconstruction, ships no licence file and is never vendored into this
repository. It never outranks the executable.

| Subject | Start here |
|---|---|
| MoM 1.31 / 1.60 / CoM1 compiled behaviour | `Reference docs/DOS reconstructed/README.md`; `Reference docs/MoM binary analysis.md` is the broader index |
| CoM2 / Warlord compiled behaviour | `Reference docs/Caster binary/CoM2 binary analysis.md`, whose subsystem index routes to the address-backed Pascal reconstructions |
| Warlord scripted behaviour | `Reference docs/Script source/Warlord 1.5.12.9/` |
| CoM2 / Warlord constants | `Reference docs/CoM2 data tables.md`; `UNITS.INI` separately owns roster data |
| DOS rosters | the versioned text sources under `Unit rosters/` |
| Manuals and helptext | the version-matched files under `Reference docs/` |
| The engine port | `Reference docs/Engine port design.md` |
| Unresolved evidence | `Reference docs/Engine verification evidence.md` |
| Script-versus-prose conflicts | `Reference docs/Source discrepancies.md` |
| Tooltip wording | `Reference docs/Tooltip style guide.md` |
| Citing a CAS location | `Reference docs/CAS citation grammar.md` |

## Rulings

Where the calculator cannot know what happened before the click, these rulings decide.

- Unit curses are assumed to have succeeded their resistance roll and landed, except where an
  immunity guarantees the unit cannot have been affected. A unit with Magic Immunity and Mind Storm
  both marked is assumed to have had Magic Immunity when Mind Storm was attempted, so Mind Storm
  fails. Resistance rolls that are part of an attack (Poison Touch, Stoning, Death Gaze, Life Steal)
  are modelled exactly, and resistance granted or imposed by a landed effect still modifies the
  stat.
- A spell that can be cast in combat but not overland is modelled as a combat cast.
- A spell that can also be cast overland is modelled as an overland cast, stored on the
  persistent unit record before the combat loads.
- The battle is tactical combat: an engine or script test of whether it is, is taken as true.
- Doom Mastery is absent: an engine or script test of whether a wizard has it is taken as false.
- A `.CAS` `IF` condition whose brackets do not balance is read as its author evidently intended:
  each missing `)` is supplied at the end of the condition, immediately before `THEN`, and a
  surplus `)` at the end of the condition is ignored. The rest of the line is evaluated as written.
  This is a ruling, not a reconstruction of the script interpreter.
- A unit-targeted spell's immunity screen runs: the engine's test of whether the caster is
  computer-controlled, in auto combat or has Targeting Aid on (`Immunitycheck`) is taken as true,
  so a target's calculated Magic and Illusion Immunity refuse the spells whose target tail reaches
  them.
- A DOS request is admitted through the human player's target screen. The caster is player 0, and
  the target is on the side the spell addresses: its caster's own side for a beneficial spell, and
  the enemy side for a curse. Every other read of a unit's controller uses the side the card states.
- A grant made when a unit is built in a city applies only if some city could have built both the
  unit and the granting building: a city of the unit's race, or of any race for a generic unit,
  where neither the unit's required buildings nor the granting building, nor any of their
  prerequisites, is forbidden to that race. The version's own race and building data decide this.
  Where a script tests a unit's type id, a custom card is matched by its type id, not its name.
- Warlord's Wall of Fire is one city enchantment with two separately stated effects, and the page
  offers a control for each. The `wallOfFire` global states that this click is a melee attack
  crossing into the city, which burns the attacking side. The per-unit `wallOfFireBoost` mark states
  that the unit is a non-Fantastic defender of a Wall of Fire city and carries that block's +1
  melee, +1 physical ranged, +1 thrown and magic weapon.

## Deliberate deviations

At a fork between a binary-faithful implementation and one that is not, the faithful one is
preferred, even when it is the more expensive of the two. A choice made against it is a deviation,
named as one when it is proposed, and listed here.

- **Some checks for whether a unit has ammo are replaced with a check for whether the unit has an ammo based ranged type.**
- **MoM 1.31's hero magical-ranged repeat is modelled as the common case.** 1.31's gate recognises only the Caster unit flags, so a hero falls through to the ammunition branch and gets no repeat; CP 1.60 added the missing hero test. The real 1.31 gate reads an unrelated battle-unit slot and can flip either way, so the modelled outcome is the common one, not the guaranteed one.
- **Only total Damage Taken is a starting-state input.** Irrecoverable/Irreversible Damage, Undeath Damage and Bonus HP/Extra Hits are exact internal state but are not exposed on the card or matrix, which start from Regular damage with zero bonus and no explicit override.
- **Wall Crusher is not applied to the city-wall defense bonus.** In CoM2 a Wall-Crusher attacker calls `CrushWall` before its own attack resolves, so an intact segment's +3 becomes +1 within the same click. The calculator does not model that transition.
- **Rust's two resistance rolls are represented as a single control despite being two independent conditions in the binary.**
- **A spell ward's counter of combat spells is not modelled.** CoM 1's Realm Ward and CoM2's and
  Warlord's Spell Ward apply only their stat penalties to units of the warded realm. No cast is
  refused by a ward, although the helptext of each build says the ward counters every combat spell
  of its realm cast in the city unless the caster has researched Spell of Mastery.
- **Modern Mystic Surge's random draws are not modelled.** The `mysticSurge` mark on CoM2 and
  Warlord states the cast, its compiled store and recalculation package, and each build's
  deterministic `SpellMysticSurge.CAS` tail. The script's random draw loop writes nothing, so the
  modelled outcome is the one where every draw was a no-op. Effects marked beside Mystic Surge are
  ordinary requests, not draws.

## Architecture

The calculator is a port of the engine, not a model of its effects. Its code is organised as the
reconstructed engine routines are: one function per engine routine (for example `BU_Construct`,
`BU_Apply_Battlefield_Effects`, `RecalculateUnits`, `ValidUnitSpellTarget`, `CombatSpellEffect`),
with that routine's control flow, names and call order. Its unit state is the engine's own records,
the permanent and the calculated unit record, with the engine's field names and flag words and one
field per fact. The card is translated into engine state (unit records, wizard and combat globals,
city), and a marked effect is applied by calling the engine routine that applies it. Warlord script
blocks are ported by hand into the same shape, one function per script label, and are not
interpreted. Code the engine does not have exists only for a ruling or deviation in this file, for
translating the card into engine state, and for combat resolution, which computes exact
distributions over the engine's rolls and reads the engine records.

Represent repeated execution of a unit-stat routine by reusing its implementation, with a
separate position, input arguments and execution/hover trace entry for each call. Each call
uses the state present at that point, including changes made since the previous call.
The call sequence and arguments follow each game version's own engine; sharing an
implementation does not impose one version's sequence on another.

Each supported version is a first-class rule set, independently correct, and Warlord is not a
flavour of CoM2.

The three DOS builds share one port of each routine, with the reconstruction's `BUILD` branches
at the sites where the builds' code differs. CoM2 and Warlord share the routines of their one
`Caster.exe`, and each has its own script functions and INI data.

Results are exact distributions computed in closed form. The state carried through an attack is a
joint distribution over (damage to attacker, damage to defender), with living figure counts
recomputed per cell before each phase. Phases are not independent and must not be computed
separately and summed.

Damage is applied in phases, e.g. thrown, breath, gaze, first strike, counterattack. Damage is not
truncated within a combat phase: the per-rider accumulators, the per-category accumulators and the
combat-healing state all carry the engine's uncapped figures. What a phase publishes is capped at
the HP its target had entering it, and so is the cumulative total built from those. A rider
histogram is not capped, so in an overkill cell the riders bound their phase total rather than
summing to it.

Fail-loud on out-of-range values. This is a code-design principle, verified by
inspection; individual halt sites are not each a test. What it prevents is unjustified clamping or
defaulting of values.

Compatibility-only code is not kept. A second code path that exists solely so an older call shape,
input map or stored value keeps working is deleted in the change that finishes the migration that
introduced it.

Comments describe the code as it is and cite its sources. How the code came to be, what it used to
do and which task changed it belong in git history, not in comments.

A new numeric claim enters as preset fixtures. A new test file is written only where the claim
cannot be a fixture: page-layer behaviour, layout, or console errors. A reproduced game bug and a
named deliberate deviation are each carried by fixtures, not by a suite of their own.

The calculator is a single static page. No build step, no bundler, no framework, no runtime
dependencies: every source loads through a plain `<script src>` tag in `index.html`. The
calculation layer holds no DOM references and loads headlessly. `index.html`'s `<script>` tags are
the single source manifest, and each tag's scope marks whether the source is calculation or page.

`Calculator/units_<version>.js` and `Calculator/unit_types_mom131.js` are build products of the
generators under `tools/`. A wrong value is fixed in the generator or in its source data, never in
the output.

### Current stat derivation (replaced by the engine port)

Until the cutover, the existing code follows these rules. The port replaces them.

For each effect or spell application, establish the applicable version's engine recalculation
calls and their order, reusing existing reconstruction first. Assess whether replacing that
sequence with a full calculator recalculation pass preserves calculated results, persistent
state changes and subsequent effect eligibility. Prefer the shared full pass where equivalence
is established; otherwise preserve the required sequence and record the specific difference
or unresolved evidence that prevents simplification.

Before attempted effects, the calculator starts from a fresh unit prepared from the supplied
innate/template and training inputs and an initial calculation, preserving the supplied damage
and external context. Selected cast-origin effects are requests, not preloaded record flags;
apply them after that baseline in the existing assumed order. This is a starting-state
convention, not an inferred cast history. Use evidenced version-specific initialization and
reset/retain rules; do not invent a default for required retained state whose source is not
established. Required state means a demonstrated dependency of a modelled result, persistent
effect or later admission claim; an out-of-scope engine read alone is not a blocker.

Stat derivation is an ordered list of individually cited steps, not formulas. Each engine write is its own step carrying its provenance citation, and the citations are checked mechanically.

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

## Input/output contract

The user specifies the version, a roster unit or a custom unit both for the attacker and defender,
and a set of enchantments and conditions for the attacker and defender. A condition includes what
the side's owning wizard supplies, such as retorts.

The calculator shows the probability mass functions for each of the damage and fear phases in the
combat sequence (e.g. thrown, breath, gaze, melee, counterattack, wall of fire).

Hovering a final modified value shows the complete chain that produced it: the editable base, then
every applied transform with its source and running value before and after the write, and finally
the displayed result. The chain follows the applicable binary/CAS execution order, not UI grouping
or effect name. It is emitted from the same ordered transform path that computes the value, never
reconstructed independently after calculation.

There is also a melee and a ranged matrix view, where the user specifies filters for which units to
consider as attackers and defenders, and which enchantments and conditions are attempted applied to
the attacker, defender, and globally. The matrices then show how each matchup would fare.

Every enchantment and condition the selected version has is specifiable on every unit, whether or
not that unit could have received it. Eligibility is gated internally by the **buffs** and **debuffs** phases: the effect is marked, and
its step writes the record only where the engine's own test, read against the record as the
earlier steps left it, would have admitted it. The matrix view is why the rule is this way round
rather than the other: one enchantment is attempted across a whole filter, and it must land on the
eligible units and not the rest, which a disabled control could not express. The only controls
disabled are those a roster unit selection locks.

A condition that always applies equally to both sides, or always to the tactical attacker, or always
to the tactical defender, is a control in the globals frame, not on the unit card.

Every ability and enchantment control carries a tooltip describing its modelled effect.

The page keeps its full state in `localStorage` and restores it on reload; Reset returns the page to
the state a fresh load has. A share link carries the same state in the URL fragment. On load a share
link takes precedence over stored state, and it is one-shot: the fragment is dropped after import,
so the recipient's later edits save to their own storage.

Restoring a saved state ignores a control id this build no longer has, but halts on a value outside
the set its control offers. Retiring an option therefore obliges the build either to accept that
older saved states stop, or to state a migration for the retired value. A state that fails to apply
is discarded rather than retried: a stored blob is removed so it cannot throw on every reload, and a
share link falls back to the recipient's own stored state.

Each rider that contributes damage inside a combat phase gets its own histogram in that phase's row,
plotted in HP on one shared axis. Figures killed is a derived label, not a separate quantity. Cause
Fear plots figures removed and Life Steal's healing plots source HP; those two are the only riders
off the shared axis. A rider whose gate is false for the matchup is omitted; a rider that is gated
on but lands with probability zero is drawn with all mass at 0.

## Invariants

INV-1. **Valid PMF.** Every computed distribution has probabilities in [0,1] summing to 1 within 1e-9.
   A phase that cannot fire folds its mass in at damage 0 rather than dropping it.
INV-2. **Version gating.** A control hidden for the active version cannot move a number.
INV-3. **Swap involution.** Two swaps restore the original state; one swap exchanges sides.
INV-4. **Roster soundness.** Every unit in every version's roster selects without error.
INV-5. **No console errors** during normal interaction.
INV-6. **State round-trip.** Serialize → load → serialize is a fixpoint, and Reset yields the state a
   fresh page has.

## Working on tasks

**Methods.** By default the implementing agent works alone. When the user asks for cross-model
review, a Claude agent and a GPT agent split the work: one implements, the other reviews, and the
implementer revises once. Binary reconstruction always uses Method B, two independent derivations,
whose procedure is in `AGENT_WORKFLOW.md`. The preferred agents are Claude Opus 5.5 on medium
effort and GPT-5.6 Sol on medium reasoning.

**Requested sequences.** When the user requests several rows, the main agent runs one background
subagent per subtask, one at a time, and posts when each starts and finishes. If the platform
cannot launch subagents, the main agent does the subtasks itself. The sequence runs to completion
without pausing for input:
- Where the contract already decides (the faithful fork wins, an unresolved source gap blocks the
  dependent implementation, suite count is a cost), apply it.
- A row that turns out blocked is reported as blocked, left open, and passed over.
- Stop only for a change to a CONTRACT document or a deliberate deviation. Both go to
  `PROPOSALS.md`, and the sequence continues wherever the remaining rows do not depend on them.

**Briefing a subtask agent.** A brief carries pointers and verified quotations, never the main
agent's summary of either. Quote the source's own words with its `file:line`. Do not brief a fact
the agent can derive, such as cell lists, occurrence counts, call sites or a fixture's version.
Label every claim the brief does make as verified by the main agent or not, and require
re-derivation either way.

**Validation.** `TESTS.md` owns test selection; follow its change-based rule. Run suites as
`AGENT_WORKFLOW.md` says. Suite count is a cost: a new check enters as a preset fixture or folds
into an existing suite. A reviewer's "add a test here" is acted on only where the claim is
genuinely uncovered and cannot enter as a fixture.

**TASKS.md.**
- New rows need the user's approval. During a requested sequence the main agent collects filings,
  splits of oversized rows and re-scopes into the closing block, each with a category and a
  recommendation, and the user adds them. Where a split would have separated work, the in-scope
  part is done, the row stays open and the report names what remains.
- Categories: binary reconstruction, decision, faithfulness (the calculator moved towards the
  binary), workaround (a change that is not binary-faithful), documentation, other. An approved
  row carries its category.
- Every subtask is sized for one agent prompt. The priority list at the top has one row per
  subtask, in execution order, and a subtask comes before any subtask that depends on it.
- A finished row is deleted in the change that finishes it.
- Exception: agents may scope, add and start binary reconstruction, data collation or commenting
  rows without asking, provided they change no calculator code, runtime data, fixture
  expectations or behaviour. A task that also changes the calculator separates that
  implementation and needs the user's authorization for it.

**Version control.** Work happens on `main`. Commit once per completed subtask.
