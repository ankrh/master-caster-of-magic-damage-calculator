<!-- Tier: reference. Not binding. A glossary of how TASKS.md and agent reports talk about the engine
port; the authoritative definitions of any mechanism are CLAUDE.md, the Engine port design and the
code itself. -->

# Agent vocabulary

Recurring terms in `TASKS.md` and agent reports about the engine port
([Engine port design](Engine%20port%20design.md)). Where `CLAUDE.md` states the rule a term
names, the entry points there instead of restating it. Terms fall into three registers: engine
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
for the modern builds. *P*, *I* and *B* are the permanent, item and battle enchantment words; the
design's header defines them. A **field** outside a record's schema halts.

### write, site, write log

A **write** is one assignment to a record field, made through `put` in `port_trace.js`. Its
**site** is `<routine>@<build>:<address>`, the reconstruction's annotation for that statement; the
citations check resolves it. The **write log** is the traced sequence of writes, and the hover
chain is that log filtered to one field.

### branch

One arm of a conditional **in the game binary or script**, not in JavaScript. A **build branch**
is a reconstruction's `#if BUILD` arm, ported as `if (BUILD === …)` at the same site (decision D3).
"Implement both branches" means writing both arms as the source has them, even where only one is
currently reachable.

### translation, translator

Turning the card and the globals frame into engine state: records, globals and the request list.
The design places it in `dos_translate.js`, with the support table. `CLAUDE.md`,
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

"Admission" means only this. The old derivation's second sense, a whole run being accepted into
the cast path, retires with that code.

### rebuild, recalculation

A call that recomputes a unit's calculated record from its permanent one: `BU_Construct` plus the
battlefield pass on DOS, `RecalculateUnits` on the modern builds. Each call is its own position in
the sequence and its own trace entry (`CLAUDE.md`, *Architecture*).

### run

**1. One click.** `dos_run.js`: load, requests, and the records each side publishes. Attacker and
defender are computed in the same run.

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

**1. A combat phase** — thrown, breath, gaze, melee and the rest of one attack (`CLAUDE.md`,
*Architecture*).

**2. A stat-derivation phase label** — template, training, buffs, `a`–`e` — from `CLAUDE.md`'s
*Current stat derivation*. It describes the old derivation and goes with it at the cutover.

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

### old derivation

The code the cutover deletes (design §4): `stats.js`, `cast_execution.js` and their siblings.
Agents still call its two modes the **flat path** and the **cast path** until it is gone.

## Work words

### row

One line of `TASKS.md`'s priority list: one subtask (`CLAUDE.md`, *Working on tasks*). Closing a
row deletes it, so *closed* and *absent from `TASKS.md`* mean the same.

### needs, consumer

"Needs F400" names a row that must close first. A **consumer** is the later row: it reads what the
earlier row's code writes.

### cutover, slice

The **cutover** (F400) is the one commit that deletes the old derivation and wires the port
(decision D5). A **slice** is the first set of inputs the port supports end to end and checks
against the oracle.

### absorbed, replaced, standing

The design's §6 dispositions of rows filed before the port. An **absorbed** row's finding becomes
acceptance for the port row of its version, and its body names that row. A **replaced** row served
the old derivation and is deleted at the cutover. A **standing** row is unaffected.

### gap, decision

**G1**–**G7** are the design's source gaps, each a Method B row. **D1**–**D5** are its open
decisions. **C1**–**C5** are its proposed control changes (F410).

### ruling, deviation, interim

A **ruling** decides what the calculator cannot know about before the click; a **deviation** is a
named departure from the binary. Both are listed in `CLAUDE.md`. **Interim** marks a stand-in until
a gap closes (D2's combat-start schedule), which the design names as a deviation.

### spike

A short, time-boxed investigation whose product is an answer, including a "no" and why. F391 was a
spike.

## Evidence words

### oracle

`tools/mom131_oracle.py`, from F391: CPU emulation of the 1.31 `WIZARDS.EXE` stat routines under
unicorn. Where a fixture and the port disagree, the reconstruction or the oracle decides.
`tools/mom131_attack_oracle.py` runs 1.31's `BU_AttackTarget` the same way, for damage PMFs.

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

Reading a deliberately over-inclusive tool's output to separate real findings from legitimate ones
(`tools/drift_class_sweep.js`: "Triage is still a human step"). A flag is a lead, not a verdict, and
a triage pass is itself reviewable.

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

**Collisions.** `T8`/`T15` are items, and `M3` is an item where `.M` is a suffix. The design's
`G1`–`G7`, `D1`–`D5` and `C1`–`C5` are unrelated to the legacy group ids that share their letters,
and so are `Engine verification evidence.md`'s section-numbered ids (`A32`, `D37`).
