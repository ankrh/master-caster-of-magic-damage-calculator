# Common brief — requested sequence 2026-09-22c (F340, F341, F343, T04, T05, T06, G07.a, G07.b, G07.c, C14.a)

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

The most recent completed slices in the same mechanism are commits `d5aade4` (T01, Warlord Lava
Smelter and Hillfort) and `287e871` (C12.M). Their reports are `.reviews/T01/REPORT.T01.md` and
`.reviews/C12.M/REPORT.C12.M.md`. Use them to find the shape of the machinery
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

The tree was clean at the start of this sequence. Earlier rows of this sequence may have committed
just before you start; read `git log --oneline -15` and the earlier rows' reports under
`.reviews/<ID>/` when your row depends on them (F340/F341/F343 touch the same T01-T03 grant code
that T04-T06 extend). Stage your own files by path (no `git add -A`/`git commit -a`). If you append
a proposal to `PROPOSALS.md`, leave it uncommitted and say so in your report.

## Rulings now in CLAUDE.md (verified by the main agent; re-read them)

`CLAUDE.md`, "Damage calculator purpose and non-goals", quoted verbatim:

> A grant made when a unit is built in a city assumes that city could build it. Fantastic units
> cannot be built in a city. A racial building cannot reach a unit of another race. A generic unit is
> assumed to benefit from any ticked racial building. Where a script tests a unit's type id, a custom
> card is matched by its type id, not its name.

## Suite runtime (measured during this sequence)

In F341 the node unit checks alone exceeded the 600 s foreground ceiling. If `npm test` does not
fit, use `AGENT_WORKFLOW.md`'s stated exception: launch it in the background once, keep its task
ID, wait for its completion notification, and never start a second run while one is in flight.

## Writing the report file (measured during this sequence)

The harness refuses subagent writes of `REPORT.<ID>.md` ("Subagents should return findings as
text"). Do not attempt it: return the complete report as your final answer; the coordinator saves
it to `.reviews/<ID>/REPORT.<ID>.md` and commits it. The status file and diagram you still write
and commit yourself.
