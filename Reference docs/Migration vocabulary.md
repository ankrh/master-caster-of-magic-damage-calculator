<!-- Tier: reference. Not binding. A glossary of how the cast-migration documents and agent reports
use recurring words; the authoritative definitions of any mechanism are CLAUDE.md, the migration
plan and the code itself. -->

# Migration vocabulary

Recurring terms in `TASKS.md`, `Reference docs/F279.4.migration-plan.md` and agent reports about the
flat → cast-sequence migration. Each entry marks whether the term is **project vocabulary** (used by
the project's own documents, so it carries their meaning) or **general** (ordinary engineering
vocabulary, included because it is used densely here).

Entries are ordered so that a term is defined before it is relied on: the standalone ones first, the
ones built out of other entries last.

## run — *project, plus two ordinary senses*

**1. One unit-side stat derivation.** The usual sense, and the unit the executor decides over:
`deriveUnitStats(input)` in `Calculator/stats.js` selects cast or flat once, for the side named by
`input.prefix`. Attacker and defender are separate runs and can select differently.

This is the scope of the temporary deviation in `CLAUDE.md`: "Do not mix the two paths **within a
run** or use the old final result as new admission state." Note that a run is not a single pass
through the steps — the architecture calls for repeated execution of a unit-stat routine, each call
with its own position, arguments and trace entry, so one run may contain several recalculations.
That is why the no-mixing rule is stated at run level rather than at call level.

**2. A process invocation** — "fail a run", "a sweep re-run", "out-of-range values stop the run".
The sense in *gate* (2).

**3. A work session over a sequence of rows** — "the F227 run", "the run also produced F211–F216",
`CLAUDE.md`'s "Running a requested sequence".

The three rarely collide: sense 1 appears beside *mode*, *domain* and *ledger*, sense 2 beside
*exit* and *suite*, sense 3 beside row ids.

## row — *project*

One line of `TASKS.md`'s priority list: one subtask, sized for a single agent prompt (T-2). "A row
that turns out blocked", "approved rows precede consumers" and "the row is left open" all refer to
this unit of work.

The migration plan also has rows in the ordinary table sense, and warns that these are not the same
thing: the group table "is the shared scope/acceptance home; its rows are not themselves execution
prompts." A group table row can expand into many `TASKS.md` rows.

The unit *inside* a row is a **cell** — one control × version pair, e.g. `enchantment:weakness`
under `com2_1.05.11`. Audit sizes are quoted in cells ("58 cells"); work is scheduled in rows.

## citation — *project*

The `file:line`, binary address or CAS locator attached to an engine write, recorded in the code as
a provenance comment. `CLAUDE.md`: "Each engine write is its own step carrying its provenance
citation, and the citations are checked mechanically."

A citation has a status as well as a value. F284 exists to "anchor-review … and promote" citations
currently marked UNVERIFIED — so *promoting a citation* means raising its confidence, not moving it.
`Reference docs/CAS citation grammar.md` owns the syntax for script locations.

## census — *project*

A once-produced enumeration of every instance of something, kept as a reference document or a tool.
`Reference docs/Stat derivation control census.md` (F279.1a) lists every exposed control;
`Reference docs/Version gating census.md` lists version splits; `tools/comment_citation_census.js`
counts unsourced comment blocks.

What makes it a census rather than a list is that **completeness is the claim**. That is why "not in
the census" is itself a finding — F289 is filed precisely because Metal Fires' `Weapon_Plus1` write
is absent from one. A census is a snapshot: it is re-run or re-enumerated rather than trusted
indefinitely, which is what F279.5a exists to do.

## gate — *general, three senses*

**1. A conditional test that decides whether something proceeds.** Used at every scale: an engine
gate (Supreme Light's type-token test), an admission gate (`identity.ishero`), a version gate
(INV-2). "Gated on X" means X must hold. Near-interchangeable with *test*; *gate* emphasises the
blocking, *test* emphasises the reading.

**2. A check that can fail a run.** The CI sense, and the one in "the audit **gates** in-scope script
citations": a gated citation is one whose failure to resolve exits nonzero, as against one
that is merely counted and printed. `cas_citation_audit.js` states the contrast directly —
"Out-of-scope sources are counted and printed and never gate", because `.reviews/` and `.derivations/`
are records, and "rewriting any of those would falsify the record." F318 uses the
noun the same way: two red specs mean `npm run test:all` is not "a usable gate".

Nothing about a gated citation is conditional — it is the build that is. The tool's own usage line
calls plain mode "census + gate": the complete list, and the pass/fail over the part of it that
counts.

**3. Restricting by version**, usually as *guard* — "version-guarding the coverage match", "with no
version guard" (F305).

## predicate — *project, from the code and plan*

A named boolean function standing in for an inline condition. F145.1 added family predicates over
the `SCOPE_*` sets. The F145 subtasks used them to replace open-coded version tests. A gate given a name
and a home — which is why it is a refactoring target rather than just a condition.

## disjunction — *general*

A logical OR. `selectUnitCastExecution` is described as "a disjunction of domain predicates": each
term names one migrated effect family, and **any single term matching selects the cast path for the
whole run**.

That is why an unscoped term is a real defect and not a cosmetic one. The F320 comment in
`cast_execution.js` records exactly this: a term for a control the active version hides still
matched, so marking that control chose the execution mode and flipped the run from flat to cast,
against INV-2.

## unscoped term — *project*

One term of a disjunction (or any condition) that does not restrict itself to the versions its
control belongs to. The control's own definition carries a `versions` list; the term testing it does
not repeat that restriction, so it can match under a version where the control is hidden.

F320 is the worked case: `mislead`'s carrier entry is scoped to the two modern versions, but its
term in `selectUnitCastExecution` was not, so a DOS run marking it chose the cast path. No stat
moved — what moved was the execution mode, and with it the trace flags the cast path publishes.
"Unscoped" therefore means *missing a restriction the source already states elsewhere*, not
*unknown scope*: the fix quotes the carrier entry rather than making a new ruling. F145 is the
general remedy — route version membership through named predicates so a term cannot omit it.

## (source) branch — *project*

One arm of a conditional **in the game binary or CAS script** — the engine doing one thing for a
hero and another for a nonhero. "Implement both source branches" means writing both arms as the
binary has them, even where only one is currently reachable. *Source* here means game source, not
JavaScript source.

## (effect) family — *project*

A set of related controls treated as one scope. Three different kinds of kinship get the word:

- **Engine kinship** — effects the binary handles together, e.g. `['fear','immolation']`, or the
  blade/wind group in C08.
- **Audit partition** — the `F279.5b` rows are "family audits", each covering one group of the
  ownership table (preparation, innate immunity, curses and mutations, …).
- **Field kinship** — "prove this field family structurally", meaning a set of record fields that
  are read and written together. The To-Hit/To-Block family is the clearest example: the
  projection-roots table groups `toHitMod`, `toHitRtbMod`, `hitChance`, `hitMelee`, `hitRanged`,
  `hitThrown`, `hitBreath` and `toBlkMod` as one row owned by B03/B04. They move together because
  the engine's source/copy/publication path is shared — modern per-channel hit changes and nonzero
  block changes are rejected by the domain as a group, not field by field.

*Family* marks that the members must move together; it does not itself say which grouping is meant.

## domain — *project*

The set of version + input combinations the new executor currently accepts, computed by
`unitCastDomain`. Everything outside it runs the old flat path. A set, not a subsystem: widening the
domain means accepting more input shapes, not adding features.

## qualifying — *project*

What the executor does when it checks an input set against the domain (`qualifyUnitCastInputs`).
"Qualifying only the nonhero domain" means the code exists for both source branches, but only
nonhero inputs are let through.

## admission — *project, two related senses*

1. **Effect-level** — the sense in `CLAUDE.md`'s **buffs**/**debuffs** phases: whether the engine's
   own test lets a marked effect actually write the record. A Magic-Immune unit marked with Mind
   Storm is *marked but not admitted*.
2. **Run-level** — the sense used across F279.4: whether a whole run is accepted into the cast
   executor at all. "Admission is blocked" in this sense means the run falls back to flat.

The plan distinguishes these as "early structural acceptance … distinct from admitted runtime
acceptance".

## implementation — *project*

Writing the calculator code for an effect: the positioned steps, their citations, and the readers
that consume what they write. Deliberately **not** the same as making those steps run for a given
input — the plan's early owner "retains implementation of its reusable reader" even where hero
inputs cannot yet qualify. Implementation is a property of the code; admission is a property of a
run.

## (effect) owner — *project*

The `TASKS.md` row accountable for a given control or effect family — C11 owns material/Transmute,
G01 owns nonhero globals, N04 owns certain innate immunities. Accountability for a scope, not a
person or a code module. The migration plan's ownership appendix maps every cell to exactly one
owner, which is what makes "unowned" a meaningful finding.

## consumer — *project*

A row that depends on an earlier row's output and is therefore scheduled after it. F230 consumes
G01's global implementation: G01 does nonhero globals, F230 later corrects the Life-hero reader on
top. "Approved rows precede consumers" is T-3 restated.

A scheduling relationship, not a runtime one — though it usually mirrors one, since the later row's
code reads what the earlier row's code writes.

## closure — *project, overloaded three ways*

**1. Dependency closure** — the transitive set of everything a run touches. `CLAUDE.md`'s deviation
note requires "version/input domains whose complete dependency closure is covered": not just the
marked effect, but its innate/template/training inputs, the globals, whatever recalculation
produces, and every reader of those. The mathematical sense, and the reason the domain is narrow —
one uncovered reader anywhere in the closure disqualifies the run.

**2. A closure task** — a `TASKS.md` row that finishes something an earlier row deliberately left
open. The nine `.Dh`/`.Mh` rows are the standard example: `B02.M` implemented the reusable modern
statistics work and stopped at the nonhero domain; `B02.Mh` is "the closure" that takes the hero
acceptance it deferred. The plan's phrase is that the acceptance "transfers to the corresponding
late row … it is not waived".

**3. Closing a row** — finishing it. "Needs the C10 group closed", "F311 closed and carried the U1
item with it". Per `CLAUDE.md`, a closed row is deleted in the same change that finishes it, so
*closed* and *absent from `TASKS.md`* mean the same thing.

Sense 1 is a property of a run; senses 2 and 3 are about work. Context separates them, but the
collision is real and worth reading for.

## audit — *project, two uses*

**1. A migration audit** — a `TASKS.md` row whose product is proof rather than behaviour. The
`F279.5b` family audits and `F279.5c` pair audits check, over an assigned set of cells, that the
records, invocation arguments, reset/carry rules, permanent changes, reader time and discriminating
coverage are what the migration claims. They are bounded by construction: each cell is assigned to
exactly one audit, and the partition is "cleanup against completed bounded audit reports, not an
unsized review of all combinations".

**2. A tooling audit** — a mechanical check that gates something, e.g. `tools/cas_citation_audit.js`
gating script citations, including bare continuations and slash tails, while reporting non-script
references without gating them. Here *audit* means the program.

The shared sense is *verification of an existing claim*, as against implementation. An audit that
finds real work files a row; it does not do the work itself.

## triage — *project*

The reading step that separates genuine findings from legitimate ones in a tool's output. It is
named as a separate step because the tools are deliberately over-inclusive:
`tools/drift_class_sweep.js` says so outright — "Triage is still a human step — `predicates` in
particular reports co-located repetition beside genuine second homes, and only reading them
separates the two."

T2 is the worked example. `preset_vacuity_sweep.js` flagged 389 of 1122 presets; each was read
against the code that decides its number and given a verdict of keep / re-aim / delete. A `keep`
clears the finding, and the other two are left undeclared so the sweep goes on reporting them — the
triage verdict is recorded on the fixture, so it does not have to be redone.

Two rules the project has learned about it: a flag is a lead, not a verdict; and a triage pass is
itself reviewable — F268's deletions were caught by review *after* the fact.

## spike — *general*

A short, time-boxed investigation whose product is an answer, not a feature: can this be done, and
how? It may leave a working tool behind, but its report is what counts, including a "no" and why.
F391, the MoM 1.31 stat oracle, was a spike.

## Task label letters

Two separate schemes share the alphabet.

**Standalone item prefixes**, used across `TASKS.md` generally:

| Prefix | Meaning |
|---|---|
| `F` | Filed item — defect, refactor, or documentation work. Sequential; the letter carries no meaning beyond "an item". The largest class by far. |
| `Q` | Open evidence question awaiting an answer from a source. |
| `T` | An older-style multi-subtask item (`T2`, `T8`, `T15`), split as `T8.1`, `T8.2` … |
| `M` | `M3`, the DOS Destruction path. |
| `H` | `H1`, `H2` — blocked on a person (contacting Seravy). |

**Migration group letters**, from the F279.4 plan's group table. These are the letters in rows like
`B01.Mh`, `N02.c.D`, `C10.b.M`. The plan does not spell the letters out; the readings below are
taken from what each group's rows actually cover, so treat them as descriptive rather than stated:

| Letter | Group table contents |
|---|---|
| `B` | Baseline preparation — identity, primary fields/figures/damage, attacks, To-Hit/To-Block (B01–B04). |
| `N` | Native/innate record — innate gaze and touch, typed immunities, attack property bits, granted statuses, aura and caster fields, Warlord custom attributes (N01–N06). |
| `T` | Training and materials — selected level and weapon/armor (T07), then buildings, terrain and Warlord training grants (T01–T06). |
| `C` | Cast effects — immunities, curses, mutations, resurrection, buffs, materials, identity casts (C01–C15). |
| `G` | Globals and battlefield — light/darkness/prayers, auras, battlefield damage, city/node/ward context, summon routes, scripted effects (G01–G08). |
| `H` | Hero packages — `H01.a`–`H01.e`, the Warlord Marionette books, ascension and grant closure. |
| `E` | Evidence or decision preparation that must precede an implementation row (E01, E02.a–c). |
| `U` | UI/surface work (U02, matrix global availability). |

**Suffixes** on migration ids:

- `.D` / `.M` — restrict the row to DOS or modern cells.
- `.Dh` / `.Mh` — the late hero closure of that row (sense 2 of *closure*).
- `.a`, `.b`, `.c` … — lettered subclaims splitting a group into one-prompt rows.
- `S` in the group table's *source* column marks scripted (Warlord `.CAS`) material, alongside `D`
  and `M`. It is a source-family marker in that table, not an id suffix.

**Collisions worth knowing.** `T2`/`T8`/`T15` are standalone items; `T01`–`T07` are migration
groups. `H1`/`H2` are people-blocked items; `H01` is the hero migration group. `M3` is an item;
`.M` is a modern suffix. Separately, `Reference docs/Engine verification evidence.md` numbers its
own entries `A32`, `B10`, `D37` and so on by section — those are evidence ids and unrelated to the
migration groups that share their letters.

## Two patterns

- The project consistently separates **writing code** from **letting inputs reach it**:
  implementation versus admission / qualification / domain. Most of the hero discussion is this one
  distinction applied repeatedly.
- The vocabulary falls into three registers, and a dense sentence is usually crossing between them:
  **row**, **owner**, **consumer** and **closure** (sense 2) are scheduling words attached to
  `TASKS.md`; **gate**, **predicate**, **branch**, **disjunction** and **unscoped term** are code
  words; **census**, **audit**, **triage** and **citation** are evidence words, about what is known
  and how well. A sentence mixing registers is describing how the work plan maps onto the codebase.
