# Common brief — requested sequence 2026-09-23b (F368, F369, C04.M, C01.M.b, C01.M.c, F348, C03.M, F370, F371, F337)

You are the implementation agent for exactly one TASKS.md subtask, named in your launch prompt.
Stage assigned: **implement, validate, report, commit** under Method C. Do not launch reviewer
agents, derivation agents or further implementation agents, and do not run the full task protocol
for any other row.

## Read first (binding)

- `C:\Users\ander\.claude\CLAUDE.md` — global contract (document tiers, proposals, test list rules,
  "surface the rewrite option", single source of truth).
- `CLAUDE.md` at the repo root — project contract. In particular: Method C, "Running a requested
  sequence", Invariants, Deliberate deviations (the temporary whole-run execution selection owned
  by F279.5), Architecture, and Source routing.
- `AGENT_WORKFLOW.md` — waiting and validation (run each suite as one foreground call with the
  maximum timeout; never run a second instance concurrently).
- `TESTS.md` — validation selection. Entries 5-12 are paused: do not run `npm run test:ui` or
  `npm run test:all`.
- `Reference docs/F279.4.migration-plan.md` — the "Approved bounded tasks" common acceptance
  (quoted below) and your row's exact cells, dependencies and control mapping in the appendix.

Common acceptance, quoted verbatim from `Reference docs/F279.4.migration-plan.md` (verified by the
main agent; re-read it yourself):

> first join the named existing source to admission, writer layer, consumers and enclosing
> calls; then migrate those records and readers together, preserve permanent mutations
> across repeated recalculation without replaying casts, and qualify only the proven
> combined domain. Supply discriminating admitted/refused/order cases as preset data and
> structural trace checks in existing suites. List unresolved predicates/extent sizes
> explicitly; do not fill them with defaults. This common criterion is part of every row.

## Precedent (not authority)

Recent completed slices in the same mechanism: `f4588b9` (C15), `171e481` (C14.b), `1eadeb2`
(F333, the modern group-1 cast admission helper). Five rows of this sequence (C04.M, C01.M.b,
C01.M.c, F348, C03.M) were partially done in the previous sequence and left reports under
`.reviews/<ID>/REPORT.<ID>.md`; the sequence report is `.reviews/SEQ-2026-09-23/REPORT.SEQ-2026-09-23.md`.
Your TASKS.md priority row states what remains. Build on those commits; do not redo finished parts. Use these to find the shape of the machinery
(`Calculator/cast_execution.js`, `Calculator/stats_manifests.js`, `Calculator/steps.js`,
`tools/unit_checks/derivation_stages.js`, `tools/provenance_verified_anchors.json`), not as
evidence for any claim about the game.

## Rules for this run

- Every claim about engine behaviour is re-derived from the source (Warlord/CoM2 `.CAS` scripts,
  INI files, the address-backed reconstructions under `Reference docs/Caster binary/`). Claims in
  your launch prompt are labelled verified or unverified; re-derive them either way.
- If the task needs compiled behaviour that no existing reconstruction covers, do not guess and do
  not reconstruct it yourself (binary reconstruction requires Method B). Implement the part that is
  evidenced, leave the row open, and name the gap precisely (binary, address range if known,
  predicate) in the report. If nothing can be implemented faithfully, report the row as blocked
  with no calculator edit and no commit of calculator code.
- If the faithful route needs a change to a CONTRACT document (CLAUDE.md, AGENTS.md,
  AGENT_WORKFLOW.md, TESTS.md) or a deliberate deviation from binary faithfulness, do not make it:
  append a proposal to `PROPOSALS.md` in the required format and continue with whatever does not
  depend on it.
- If a quick local fix and a structural rewrite are both possible, do not silently pick one. Take
  the one the contract already decides (faithful fork wins; compatibility shims are not kept) and
  record the choice; otherwise implement the in-contract option and list the alternative as a
  decision in your closing block.
- Do not write new rows into `TASKS.md`. Collect any filings, splits or re-scopes in the report
  with category and recommendation. Delete your own row (priority line and body if any) only if
  the subtask is finished.
- New numeric claims enter as preset fixtures; structural checks fold into existing suites. Suite
  count is a cost — no new test files.
- `node`/`npm` are not on the default PATH. Prefix commands with
  `PATH="/c/Users/ander/.local/share/node-v24.19.0/node-v24.19.0-win-x64:$PATH"` in Git Bash.
- If your file tools refuse to create `REPORT.<ID>.md`, write it with a Bash heredoc instead; if
  that is also refused, return the full report as your final answer and say so.
- Validation: `npm test` (foreground, `timeout: 600000`), plus `node tools/test_list_audit.js`,
  `npm run citations`, `node tools/comment_quotation_check.js` and `git diff --check`. Report exact
  results.

## Status, report, visualization, commit

- Task scratch directory: `.reviews/<ID>/`. Keep `.reviews/<ID>/STATUS.<ID>.md`, one line per stage
  actually run, each prefixed with an ISO timestamp from `date -Iseconds`: implementing, verifying,
  done (or blocked).
- Write `.reviews/<ID>/REPORT.<ID>.md` before returning. It states what a reviewer would have been
  given: each claim re-derived with its `file:line` source, what was measured and over what, what
  was left unproven. It lists changed files, verification results, deferred scope, and ends with a
  `To close <ID>` block (numbered yes/no questions with a recommendation, or an explicit statement
  that none is required) with nothing after it.
- Produce a standalone SVG or HTML flow diagram in `.reviews/<ID>/` of the code changes (function
  calls, explanatory text), highlighting anything still scheduled for removal later in TASKS (e.g.
  the F279.5-owned flat fallback). Link it from the report.
- Commit once on `main` if the subtask produced changes: implementation, validation-driven fixes,
  report, status, diagram and the TASKS row deletion when finished. Commit message ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push. Do not commit if the
  run is blocked with no changes other than the report — in that case commit the report and status
  only, with a message saying the subtask is blocked.
- Your final answer to the coordinator: outcome (finished / partially done / blocked), commit hash,
  test results, and the full `To close <ID>` block.

## Working tree and ordering

At the start of this sequence the only working-tree change is the user's uncommitted `PROPOSALS.md` entry; never stage or edit it. Earlier rows of this sequence may have committed
just before you start; read `git log --oneline -15` and the earlier rows' reports under
`.reviews/<ID>/` when your row depends on them (this sequence's Method B row F368 feeds F369, C04.M, C01.M.b and C01.M.c). Stage your own files by path (no `git add -A`/`git commit -a`). If you append
a proposal to `PROPOSALS.md`, leave the file uncommitted and say so in your report.

## Rulings now in CLAUDE.md (verified by the main agent; re-read them)

`CLAUDE.md`, "Damage calculator purpose and non-goals", quoted verbatim:

> A grant made when a unit is built in a city assumes that city could build it. Fantastic units
> cannot be built in a city. A racial building cannot reach a unit of another race. A generic unit is
> assumed to benefit from any ticked racial building. Where a script tests a unit's type id, a custom
> card is matched by its type id, not its name.

## Suite runtime (measured in an earlier sequence)

In the 2026-09-22c sequence (F341) the node unit checks alone exceeded the 600 s foreground ceiling. If `npm test` does not
fit, use `AGENT_WORKFLOW.md`'s stated exception: launch it in the background once, keep its task
ID, wait for its completion notification, and never start a second run while one is in flight.

## Writing the report file (measured in an earlier sequence)

The harness refuses subagent writes of `REPORT.<ID>.md` ("Subagents should return findings as
text"). Do not attempt it: return the complete report as your final answer; the coordinator saves
it to `.reviews/<ID>/REPORT.<ID>.md` and commits it. The status file and diagram you still write
and commit yourself.

## Method B row (F368)

For a Method B row you are the Method B coordinator (the "main agent" of CLAUDE.md Method B) for
that one package only. Follow CLAUDE.md "Method B" and AGENT_WORKFLOW.md exactly: address-backed
evidence packet (version, binary path and hash, extraction commands, ranges, instruction count,
no existing reconstruction of the target), one Claude and one GPT derivation from identical
evidence, reciprocal reviews resumed in the derivation sessions, fresh revision sessions whose
inputs are own derivation + other review + binary, and your merge into
`Reference docs/Caster binary/<PACKAGE>.evidence.md`. You do not write or rewrite either agent's
derivation.

- Models (CLAUDE.md, "Method A"/"Method B" preferred agents): Claude `--model claude-opus-5-5
  --effort medium`; GPT `--model gpt-5.6-sol --reasoning-effort medium`. Always pass both flags.
  Do not substitute an unavailable model; report it.
- Launchers: `python "$USERPROFILE/.claude/tools/codex_agent.py"` (GPT, with `--require-session`)
  and `python "$USERPROFILE/.codex/skills/claude-review/scripts/claude_agent.py"` (Claude,
  `--mode derivation` for derivations and revisions, `--mode review` for the reciprocal review,
  `--restricted`-style confinement by giving `--repo` an evidence-only directory). Run each in
  Bash background mode and wait for its completion notification; do not poll with sleep.
- Precedent for the packet shape (not authority): `.reviews/F329/` (`extract_packet.py`, prompts,
  evidence dirs) and `Reference docs/Caster binary/D36.evidence.md`. Caster.exe tooling:
  `tools/annotate_caster_disasm.py` (run `--inbound` before reconstructing any block),
  `tools/scan_caster_binary.py`, `tools/verify_derivation.py`. The Caster.exe identity and path
  are owned by `Reference docs/Caster binary/README.md`.
- Instruction budget: at most 1200 instructions in the packet; split and reconstruct only the
  first subunit if larger. Agents may extend to 1800 total.
- Artifacts: `.derivations/<PACKAGE>.{GPT,Claude}[.revised].md`,
  `.reviews/<PACKAGE>.review-of-{Claude,GPT}.md`, merged evidence in `Reference docs/Caster
  binary/`, plus update the dossier (`Reference docs/Engine verification evidence.md`, whichever entry names this gap)
  and any index (`Reference docs/Caster binary/README.md`, `CoM2 binary analysis.md`) so the
  gap is marked resolved. No calculator code changes.
- Visualize the reconstructed code (standalone SVG/HTML, function calls and explanatory text)
  next to the evidence file and link it from the report.
- Status lines for Method B: implementing (packet), derivations launched, derivations received,
  reviews launched, reviews received, revising, merging, verifying, done.
- Validation for a Method B row: it changes documentation and evidence only, so follow TESTS.md's
  documentation rule — run `npm run citations`, `node tools/comment_quotation_check.js`,
  `node tools/test_list_audit.js` and `git diff --check`, plus any checker whose input you edit.
  Do not run `npm test` unless your change can affect what it verifies.
- Claude launcher: the installed Claude Code is now 2.1.281 and accepts `claude-opus-5-5`
  (verified by the main agent with a live probe on 2026-09-23). No `--launcher` override is needed.
- Precedent for the prompts and directory layout (not authority): `.reviews/F347/` and
  `.reviews/F346/` (`extract_packet.py`, `initial.prompt.md`, `review.prompt.md`,
  `revise.prompt.md`, evidence dirs). F347's packet is the one that elided these arms; its
  merged evidence is `Reference docs/Caster binary/F347.evidence.md`. That file is an existing
  reconstruction of the *surrounding* routine: it may go into the packet as context for the
  caller and tail, but the elided arms themselves must reach the agents only as disassembly.

## Rulings for this run (in CLAUDE.md, verified by the main agent; re-read them)

`CLAUDE.md`, "Damage calculator purpose and non-goals", quoted verbatim:

> Doom Mastery is assumed absent: an engine or script test of whether a wizard has Doom Mastery is
> taken as false.

> A unit-targeted spell's immunity screen is assumed to run: the engine's test of whether the caster
> is computer-controlled, in auto combat or has Targeting Aid on (`Immunitycheck`) is taken as true,
> so a target's calculated Magic and Illusion Immunity refuse the spells whose target tail reaches
> them.

The TASKS.md row for C04.M quotes a further user ruling on base CoM2 flying roster templates;
re-read it there.

## Single-spell admission arms (F368 feeds the later rows)

F368 reconstructs the single-spell arms of modern `ValidUnitSpellTarget` in `$0053DD37..$0053E5FF`
(merged evidence under `Reference docs/Caster binary/`). Rows after it read that evidence, not
C01.M.b's earlier measurement. If F368 ends partial or blocked, a row whose admission depends on an
arm it did not reconstruct keeps that cell unqualified and names the arm's address range (TASKS.md
preamble: "An unresolved census gap blocks its dependent implementation; it is not permission to
guess a gate").

## Added during the sequence (verified by the main agent)

- `.reviews/` is gitignored. Stage your status file and diagram with `git add -f <path>`.
- F369 (`8ac3bd0`, report `.reviews/F369/REPORT.F369.md`) added `MODERN_SINGLE_SPELL_ABILITY_ARMS`
  and `modernSingleSpellAbilityArm` in `Calculator/cast_execution.js`, which compose a
  single-spell arm's refusal over the modern group-1 admission. A row that needs another
  single-spell arm from F368 extends that table rather than adding a parallel mechanism.
- F348 (`09778b1`, report `.reviews/F348/REPORT.F348.remainder.md`) added
  `modernUnitTargetTailImmunityRefusal` (the `ValidUnitSpellTarget` unit-target tail, T8/T9 on
  the calculated record; T1-T7 halt if a spell record states their flags) and
  `modernUnitCurseImmunityRefusal` (tail, then `CombatSpellEffect`'s guards). Modern curse
  admission that depends on the tail reuses these; tail tests still missing are added there.
