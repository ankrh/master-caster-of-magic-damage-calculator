<!-- Tier: reference. Not binding. A glossary of how TASKS.md and agent reports talk about the engine
port. CLAUDE.md owns the specification; the binaries and scripts establish engine behavior. -->

# Agent vocabulary

Recurring terms in `TASKS.md` and agent reports about the engine port. Where `CLAUDE.md` states
the rule a term names, the entry points there instead of restating it. Terms fall into three registers: engine
words (what the port is made of), work words (how `TASKS.md` schedules it) and evidence words (what
is known and how well). A dense sentence usually crosses between them.

## Engine words

### routine

One engine function as a reconstruction or Pascal source has it (`BU_Construct`,
`RecalculateUnits`). The port has one JS function per routine; `CLAUDE.md`, *Architecture*, owns
that rule. "Port a routine" means writing that function; a **stub** is a named no-op standing in
for an opaque callee nothing modelled depends on, so the call sequence stays visible.

### record

An engine record under its reconstruction's field names: `unit_types`, `_UNITS`, `BATTLE_UNIT`,
the player and battlefield records, the combat globals (DOS); `unitT`, `CombatdataT` and the others
for the modern builds. *P*, *I* and *B* abbreviate `_UNITS[].enchantments`,
`BATTLE_UNIT.item_enchantments` and `BATTLE_UNIT.enchantments`, respectively. The record layouts
are in `Reference docs/DOS reconstructed/F398.records.evidence.md`.

### write, site, write log

A **write** is one assignment to a record field, made through the native recorder (`record_put`,
`native/recorder.c`). Its
**site** is `<routine>@<build>:<address>`, the reconstruction's annotation for that statement; the
citations check resolves it. Each write also states its **cause**, one of `DOS_WRITE_CAUSES`
(`Calculator/dos_write_causes.js`), with its kind: change, reset, recompute or stated. The **write
log** is the traced sequence of writes, and the hover chain is that log filtered to one field.

### branch

One arm of a conditional **in the game binary or script**, not in JavaScript. A **build branch**
is a reconstruction's `#if BUILD` arm, ported at the same site (`CLAUDE.md`, *Architecture*).
"Implement both branches" means writing both arms as the source has them, even where only one is
currently reachable.

### translation, translator

Turning the card and the globals frame into engine state: records, globals and the request list.
The DOS implementation is in `dos_translate.js`, with the support table. `CLAUDE.md`,
*Architecture*, limits what such code may contain.

### request

A marked control translated into a call to the engine routine that would apply it, in the assumed
cast order. The ruling that decides whether a spell is an overland or a combat cast is in
`CLAUDE.md`, *Rulings*.

### admission, store, continuation

The three stages a request passes through, named after the engine's own split:

- **Admission** — the engine's test of whether the effect may land on this target, read against
  the records as earlier writes left them. *Marked but not admitted* is the normal outcome for,
  say, Mind Storm on a Magic-Immune unit. Which target screen admits a request is a `CLAUDE.md`
  ruling.
- **Store** — the write that records the effect (`Combat_Effects |= 0x10` for Shatter).
- **Continuation** — what the engine runs after the store, typically a rebuild of the target.

### rebuild, recalculation

A call that recomputes a unit's calculated record from its permanent one: `BU_Construct` plus the
battlefield pass on DOS, `RecalculateUnits` on the modern builds. Each call is its own position in
the sequence and its own trace entry (`CLAUDE.md`, *Architecture*).

### run

**1. One click.** Each side's preparation (`dos_prepare.js`: load, requests and the records it
publishes) and the native card's click (`dosNativeCard`, `dos_card.js`). Attacker and defender
are computed in the same run.

**2. A process invocation** — "fail a run", "re-run the sweep". The sense in *gate* (2).

**3. A work session over a sequence of rows** — "the F227 run", `CLAUDE.md`'s *Requested
sequences*.

Sense 1 appears beside *request* and *record*, sense 2 beside *exit* and *suite*, sense 3 beside
row ids.

### reader

Code that reads a record field to decide something, typically in combat resolution. "Re-point the
readers" (F408) means replacing a read of the old derivation's result (`hasAbil(`) with a read of
the field the ported attack routine produces.

### phase

A combat phase — thrown, breath, gaze, melee and the rest of one attack (`CLAUDE.md`,
*Architecture*). A write's provenance is its routine stack, not a phase label.

### support table, unsupported, pending

A version's **support table** lists the controls and values its port executes. An input outside it
is **unsupported**: translation returns the list instead of throwing, and the page names the
inputs. A fixture whose translation is unsupported is **pending** in `npm test`, not failing. So
*written* and *reachable* are separate: code for a routine can exist before any input is supported
through it.

### gate

**1. A conditional test that decides whether something proceeds** — an engine gate (a type-token
test), an admission test, a version gate (INV-2). "Gated on X" means X must hold.

**2. A check that can fail a run.** A gated citation is one whose failure exits nonzero, as
against one that is counted and printed. `cas_citation_audit.js`: "Out-of-scope sources are counted
and printed and never gate".

**3. Restricting by version**, usually as *guard*.

### predicate

A named boolean function standing in for an inline condition (F357's city-built predicate). A gate
given a name and one home.

### family

Effects the engine handles together, e.g. fear and immolation, or the blade/wind group. It says
the members move together, not which grouping is meant.

## Work words

### row

One line of `TASKS.md`'s priority list: one subtask (`CLAUDE.md`, *Working on tasks*). Closing a
row deletes it, so *closed* and *absent from `TASKS.md`* mean the same.

### needs, consumer

"Needs F400" names a row that must close first. A **consumer** is the later row: it reads what the
earlier row's code writes.

### slice

A set of inputs the port supports end to end and checks against the oracle.

### absorbed, replaced, standing

An **absorbed** row's finding becomes acceptance for another row, which its body names.
A **replaced** row is superseded by other work. A **standing** row is unaffected.

### gap, decision

A **gap** is engine behavior whose source is not yet established. A **decision** is a choice
for the user that the contract does not already settle (`CLAUDE.md`, *Working on tasks*).

### ruling, deviation, interim

A **ruling** decides what the calculator cannot know about before the click; a **deviation** is a
named departure from the binary. Both are listed in `CLAUDE.md`. **Interim** describes a temporary
implementation; it does not change what the contract permits.

### spike

A short, time-boxed investigation whose product is an answer, including a "no" and why. F391 was a
spike.

## Evidence words

### oracle

`tools/oracle.py`, from F391: CPU emulation of a DOS build's `WIZARDS.EXE` stat routines (MoM 1.31
or CP 1.60, `--version`) under unicorn, with each marked spell cast through the game's own target screens and store. Where a fixture and the port disagree, the reconstruction or the oracle decides.
`tools/attack_oracle.py` runs the build's `BU_AttackTarget` the same way, for damage PMFs.

### citation

The `file:line`, binary address or CAS locator attached to a claim or a write. In the port a
write's citation is its site. `CAS citation grammar.md` owns the script syntax.

### census

A once-produced enumeration of every instance of something, where **completeness is the claim**:
"not in the census" is itself a finding. A census is a snapshot and is re-run rather than trusted
indefinitely. `tools/comment_citation_census.js` is one. A census is a measuring instrument in the
global contract's sense.

### audit

A mechanical check that gates something, e.g. `tools/cas_citation_audit.js`. An audit verifies an
existing claim; one that finds real work files a row rather than doing it.

### triage

Reading a deliberately over-inclusive tool's output to separate real findings from legitimate ones.
A flag is a lead, not a verdict, and a triage pass is itself reviewable.

## Task label letters

Standalone item prefixes:

| Prefix | Meaning |
|---|---|
| `F` | Filed item — defect, refactor, documentation or port work. Sequential; the letter carries no meaning. |
| `Q` | Open evidence question awaiting an answer from a source. |
| `T` | An older multi-subtask item (`T8`, `T15`), split as `T8.1`, `T8.2` … |
| `M` | `M3`, the DOS Destruction path. |
| `H` | `H1`, `H2` — blocked on a person (contacting Seravy). |

**Legacy migration ids.** Absorbed rows keep ids from the retired cast-migration plan, such as
`C01.a.D`, `C05.c.M` and `C13.a`: a group letter and number (`C` was cast effects), lettered
subclaims, and `.D`/`.M` for DOS or modern. Their bodies still use the old path's words; read them
for the finding, which the named port row takes over.

**Collisions.** `T8`/`T15` are items, and `M3` is an item where `.M` is a suffix.
`Engine verification evidence.md`'s section-numbered ids (`A32`, `D37`) are separate from task ids.
