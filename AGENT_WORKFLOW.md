<!-- Tier: CONTRACT. Shared execution procedures referenced by CLAUDE.md. -->

# Agent execution

## Method B: binary reconstruction

1. The main agent prepares the reconstruction task and keeps it to at most 1200 instructions.
   A larger task is split into subunits, and only the first subunit is reconstructed.
2. The main agent prepares an address-backed evidence packet from the binary, recording the
   version, the binary's path and hash, the extraction commands, the address range and the
   instruction count. It includes the disassembly and the relevant raw data, but no existing
   reconstruction of the target.
3. One Claude agent and one GPT agent each receive the same packet and independently derive the
   source code, using the derivation procedure below. Each returns its complete derivation as its
   answer, and the launcher saves it unchanged to the untracked `.reviews/` scratch directory. An agent may extend the
   extent where it judges other code relevant, keeping the total under 1800 instructions.
   Evidence either agent requests is extracted from the binary and supplied to both before the
   round completes.
4. Once both return, each derivation session is resumed through its wrapper to review the other
   agent's work, and each review is saved separately.
5. Each agent revises in a fresh derivation session. Do not resume the reviewing session, because
   it already contains the other derivation. The revision's inputs are the agent's own derivation,
   the other agent's review, and the binary; the other agent's derivation is not an input.
6. The main agent merges the two revised derivations into the final reconstruction, preserving
   provenance (each claim's addresses and binary backing, not which agent derived it) and naming
   unresolved disagreements. It does not rewrite either agent's derivation.

Derivations, reviews, prompts and packets are working files in the untracked `.reviews/` scratch
directory, and are deleted once the reconstruction is merged. The only kept output is the merged
evidence, written by the main agent: `Reference docs/DOS reconstructed/<PACKAGE>.evidence.md` for
`WIZARDS.EXE`, `Reference docs/Caster binary/<PACKAGE>.evidence.md` for `CASTER.EXE`. It records the
binary's hash, the address ranges and the extraction commands, so a packet can be regenerated.

## Diff pass: CP 1.60 or CoM 1 against a MoM 1.31 reconstruction

CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds, except inside the overlays CP 1.60 relinked
(`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`), where a routine is found through
its export slot. CoM 1's differences are located by its own diff map in the same directory. For
CoM 1 the main agent chooses, per routine, between a diff pass and Method B, from how much of the
routine differs and whether its differences are moved code, in-place patches or rewritten logic.

1. The main agent gives one Claude agent a routine's existing 1.31 reconstruction, the build's
   byte clusters that differ inside it or in the data it reads, the disassembly of each cluster
   in both builds, and both binaries' paths and hashes.
2. The agent amends the reconstruction in place, following its annotation and `BUILD` branch
   conventions (`Reference docs/DOS reconstructed/README.md`), and records each difference and
   its addresses in the routine's evidence file.
3. A cluster the agent cannot read with confidence, and a site where the build's oracle
   contradicts the amended reading, is reconstructed under Method B.

## Launchers and prompts

Use these launchers for cross-model review and derivation from either coordinator. Resolve `~`
to the user's home directory. Use an installed Python interpreter; on Windows, expand paths
through `$env:USERPROFILE` and quote them. In Codex, run wrappers as foreground commands inside
the background-capable shell tool and retain its session handle. In Claude, start long commands
in the shell tool's background mode and retain its task ID for Monitor or the output tool.

| Target | Python script |
|---|---|
| GPT | `~/.claude/tools/codex_agent.py` |
| Claude | `~/.codex/skills/claude-review/scripts/claude_agent.py` |

Always pass the model and effort flags, set to `CLAUDE.md`'s preference or the user's choice for
the task; the wrapper defaults differ. Do not silently substitute an unavailable model.

Both launchers accept `--repo <directory> --prompt <UTF-8-file> --out <answer-file>` and
`--resume <session-id>`. GPT derivations additionally use `--require-session`; Claude returns a
validated session ID on every success. Claude derivations use `--mode derivation`; Claude reviews
use `--mode review` (the default). Do not type `codex exec` or `codex exec resume` directly.
Use a distinct output filename for every call, including evidence continuations, so prior answers
and their logs remain available and the GPT launcher's existing-log guard does not reject a run.

Put prompts and evidence packets in a named task directory under `.reviews/`. Pass relevant global and project instructions explicitly in every launch prompt;
do not assume the child inherits the coordinator's context. The Claude launcher disables
automatic customizations, hooks, skills and MCP servers. Identify the child's assigned stage so
it performs only that stage, without recursively launching the project's full task protocol.

For a review, supply the exact scope, user requirements, relevant source paths, a diff that
includes new files, and verification results. Claude can read and search files but has no shell:
the coordinator supplies the diff and any tool-generated evidence. Ask for concrete defects,
locations, impact and corrections, separating optional suggestions. Include the suite-cost rule from
`CLAUDE.md`, *Validation*.

For a derivation, supply the common evidence packet required by Method B and ask for the complete
derivation as the final answer. Use reading tools only, with no delegation or workspace edits;
do not pass GPT's `--write`. An agent requests missing disassembly or raw data from the
coordinator, who extracts it from the binary and supplies it to both agents. Continue each
derivation session with the added evidence through its wrapper.

## Independence and round outputs

Prepare an evidence-only working directory for each derivation agent and tell it to read only the
supplied evidence paths. Claude's `--restricted` file tools are confined to `--repo`; copy every
permitted evidence file inside it. This is an application restriction, not an OS sandbox. GPT
uses its wrapper's read-only sandbox; direct its reads to the supplied evidence.

Use Claude's review mode for the reciprocal review, and derivation mode for the fresh revision
session. Provide binary evidence directly; do not supply links to excluded derivations through
handoff files.

## Waiting and validation

- In Claude, use Monitor when available, or the native background-task completion/output tool.
- In Codex, use the shell tool's returned session handle and its follow-up output tool. Use the
  agent wait/message tools for native implementation subagents. If a tool call itself yields a
  running cell, wait on that cell with its matching tool.
- In Codex, follow the shared global contract's "Codex: waiting for agents and reviews" rule
  for wait cadence and user updates.
- Do not spawn sleep, timer or shell polling processes merely to wait, relaunch a slow job, or
  treat a running job as a failed one.

A run counts as completed only when its wrapper exits successfully and its new, nonempty answer
has been read and checked against the task. Give the printed session ID and log paths in the
report. Failed runs can leave an older answer in place; that file is not a
successful result of the failed attempt. Inspect error logs before retrying. Use the active
platform's normal approval mechanism when execution requires access outside its permissions;
do not weaken the wrapper's restrictions to work around a denial.

A test suite is not an agent launch and does not use the background facilities. Run one as a
single foreground shell call with the tool's maximum timeout (in Claude, `timeout: 600000`).
One call launches it, waits for it and returns its result, so there is no task ID to carry, no
completion notification to wait on, and no opportunity to poll.

A suite that does not fit inside that ceiling is the stated exception: launch it in the
background, keep its task ID, and wait for its completion notification. Whichever mode a suite
runs in, never start a second run of it while one is still in flight. Concurrent runs of the
same suite contend for the same cores, and the result is a slow run that reads as a hung one —
which is what invites the polling the rule above forbids.

The launcher wrappers in **Launchers and prompts** are agent launches, not test commands, and
keep their background mode.

The test selection policy remains in `CLAUDE.md` and `TESTS.md`.

## Parallel subtasks

Found when rows ran in parallel git worktrees:
- A new worktree can start from a stale commit; the agent fast-forwards it to `main` first.
- A worktree left inside the repository fails the CAS citation audit in the main checkout, so it
  is removed once its commit is on `main`.
- Agents in separate worktrees can run the same suite at once; it runs slower, not wrong.

## Game evidence for a MoM 1.31 fixture

A 1.31 fixture's numbers are checked against the game with
`node tools/attack_compare.js --version mom_1.31 <fixture>`. Its default mode enumerates the attack exactly,
bounded by 600 seconds, and otherwise samples it 1,000,000 times with the game's own dice.

- Enumerated: the fixture states the instrument's values.
- Sampled: the fixture states the calculator's values, and only when the sample agrees. A
  disagreement is investigated, not re-expected.

A sampled fixture keeps the tolerance of `TESTS.md` entry 1.

The instrument caches each game result outside the repository, in the directory its header
names, and writes each entry as soon as that fixture's oracle run returns. A sweep with `--all`
is resumable: an interrupted run loses at most the fixture in flight, and rerunning the same
command emulates only what the cache lacks. It is an instrument, not a suite: launch a sweep in
the background, keep its task ID, wait for its completion notification, and never start a second
sweep while one is in flight.
