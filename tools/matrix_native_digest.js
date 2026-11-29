// INSTRUMENT: digest of the MoM 1.31, CoM2 and Warlord matrices' native per-cell output over the matrix workloads; read by whoever restructures a native matrix path and must show its output unchanged.
// Run: node tools/matrix_native_digest.js [--version mom_1.31|com2_1.05.11|com2_warlord_1.5.12.9] [--out <file.jsonl.gz>]
//   [--compare <baseline file> [--tolerance <relative>]] [--deadline <ms>|exact]
//   [--sweep | --workloads melee:default,...]
// Runs the shipped matrix headlessly (tools/matrix_node_harness.js) and records, per cell, the page's
// published value (ratio, unsupported reasons, invalid matchup, note, sampled, refused) and the
// native facts behind it (the harness's TRACE_HOOK):
// - MoM 1.31 (the default version): the pair status, its 17 admission words, the ranged flag, the
//   two caps, the solve status and the two terminal means as exact doubles, and for a sampled cell
//   the sample count, seed and sampled means;
// - CoM2 and Warlord: the plan status, the refusal site of a refused click and the ranged flag of an admitted
//   one, the solve status, the two means and the two start-HP caps as exact doubles, and for a
//   sampled cell the sample count, seed, sample and means statuses and sampled means.
// The default deadline is `exact`, so no cell is sampled and the output does not depend on timing.
// Each workload's digest is the SHA-256 of its cell list.
// The default runs the core workloads (MATRIX_WORKLOADS) the version's matrix offers, in each of
// their modes: for CoM2 `default`, `bless` and `haste`, whose rows it offers. --sweep adds the sweep
// of every control the matrix offers (`matrixSweepWorkloads`), which needs the version's request
// order (`DOS_REQUEST_ORDER`) and halts for CoM2.
// The file is gzipped JSON Lines, one gzip member per line, written as each workload finishes: a
// header line, then one line per workload with its cells. (The sweep's cells run to gigabytes of
// JSON, which no single string holds.)
// --compare reports, per workload, whether the digest equals the baseline file's and the first
// differing cells. With --tolerance, a workload whose digest differs is compared cell by cell: the
// mean fields (the published ratio, the terminal means and the sampled means) may differ by that
// relative tolerance, or absolutely where either value is 0, and every other field must be equal.
// It then reports whether the workload is within tolerance, the cells that are not, and the
// largest relative and absolute deviation of the ratios and of the means. It asserts nothing.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const zlib = require('zlib');
const { spawnSync } = require('child_process');
const { matrixWorkloadRuns, runMatrixWorkload, closeMatrixRealm } = require('./matrix_node_harness');
const { repoRoot } = require('./calculator_sources');

const VERSIONS = Object.freeze(['mom_1.31', 'com2_1.05.11', 'com2_warlord_1.5.12.9']);

function argument(name) {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const value = process.argv[index + 1];
  if (value === undefined) throw new Error(`${name} needs a value`);
  return value;
}

// JSON keeps finite doubles exactly; the two infinite ratios become strings.
function canonical(value) {
  return JSON.stringify(value, (_, v) => typeof v === 'number' && !Number.isFinite(v) ? String(v) : v);
}

// Each line of a digest file, parsed, in order.
async function* digestLines(file) {
  const lines = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()),
    crlfDelay: Infinity });
  for await (const line of lines) if (line) yield JSON.parse(line);
}

// The baseline's digest per workload; the cells are read again only for a workload that differs.
async function baselineDigests(file) {
  const digests = new Map();
  let header = true;
  for await (const entry of digestLines(file)) {
    if (header) { header = false; continue; }
    digests.set(entry.workload, entry.digest);
  }
  return digests;
}

// The cell's mean fields, by path: the published ratio where it is finite, and the terminal and
// sampled means.
function meanFields(cell) {
  const fields = [];
  if (typeof cell.ratio === 'number') fields.push(['ratio', cell.ratio]);
  const native = cell.native || {};
  (native.means || []).forEach((value, side) => fields.push([`native.means.${side}`, value]));
  ((native.sample || {}).means || []).forEach((value, side) => fields.push([`native.sample.means.${side}`, value]));
  return fields;
}
// The cell with its mean fields set to null, so the rest compares exactly.
function withoutMeans(cell) {
  const copy = JSON.parse(canonical(cell));
  if (typeof copy.ratio === 'number') copy.ratio = null;
  if (copy.native && copy.native.means) copy.native.means = copy.native.means.map(() => null);
  if (copy.native && copy.native.sample && copy.native.sample.means)
    copy.native.sample.means = copy.native.sample.means.map(() => null);
  return canonical(copy);
}
// Compares `now` with `before` (its canonical text) at `tolerance`, folding the mean fields'
// deviations into `deviation`, the ratio's under `ratio` and the means' under `means`: whether the
// cell is within it.
function cellWithin(now, beforeText, tolerance, deviation) {
  if (!beforeText) return false;
  const before = JSON.parse(beforeText);
  if (withoutMeans(now) !== withoutMeans(before)) return false;
  const was = new Map(meanFields(before));
  let within = true;
  for (const [field, value] of meanFields(now)) {
    if (!was.has(field)) return false;
    const prior = was.get(field);
    const absolute = Math.abs(value - prior);
    const scale = Math.max(Math.abs(value), Math.abs(prior));
    const relative = scale === 0 ? 0 : absolute / scale;
    const largest = deviation[field === 'ratio' ? 'ratio' : 'means'];
    largest.absolute = Math.max(largest.absolute, absolute);
    if (value !== 0 && prior !== 0) largest.relative = Math.max(largest.relative, relative);
    if (value === 0 || prior === 0 ? absolute > tolerance : relative > tolerance) within = false;
  }
  return within;
}

async function baselineCells(file, workload) {
  for await (const entry of digestLines(file)) if (entry.workload === workload) return entry.cells;
  throw new Error(`Baseline lost workload ${workload}`);
}

async function main() {
  const deadlineText = argument('--deadline') || 'exact';
  const deadlineMs = deadlineText === 'exact' ? null : Number(deadlineText);
  if (deadlineMs !== null && (!Number.isFinite(deadlineMs) || deadlineMs < 0)) throw new Error('Invalid --deadline');
  const version = argument('--version') || VERSIONS[0];
  if (!VERSIONS.includes(version)) throw new Error(`--version is one of ${VERSIONS.join(', ')}`);
  const workloads = matrixWorkloadRuns(version, process.argv);
  const out = argument('--out') || path.join(os.tmpdir(), `matrix-native-digest-${Date.now()}.jsonl.gz`);
  const baselineFile = argument('--compare');
  const toleranceText = argument('--tolerance');
  const tolerance = toleranceText === undefined ? null : Number(toleranceText);
  if (tolerance !== null && (!baselineFile || !Number.isFinite(tolerance) || tolerance < 0))
    throw new Error('--tolerance needs --compare and a nonnegative number');
  const baseline = baselineFile ? await baselineDigests(baselineFile) : null;
  const write = value => fs.appendFileSync(out, zlib.gzipSync(canonical(value) + '\n'));
  fs.writeFileSync(out, '');
  write({ source: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim(),
    dirty: spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim() !== '',
    version, deadline: deadlineText, generatedAt: new Date().toISOString() });
  try {
    for (const workload of workloads) {
      const [mode, settings] = workload.split(':');
      const run = await runMatrixWorkload(version, mode, settings, { deadlineMs });
      const text = canonical(run.cells);
      const counts = { cells: run.cells.length, unsupported: 0, invalid: 0, refused: 0, exact: 0,
        sampled: 0 };
      for (const cell of run.cells) {
        if (cell.invalid) counts.invalid++;
        else if (cell.refused) counts.refused++;
        else if (cell.ratio === null) counts.unsupported++;
        else if (cell.sampled) counts.sampled++;
        else counts.exact++;
      }
      const entry = { workload, dimensions: run.dimensions, counts, elapsedMs: Math.round(run.elapsedMs),
        digest: crypto.createHash('sha256').update(text).digest('hex'), cells: JSON.parse(text) };
      write(entry);
      const summary = { workload, dimensions: run.dimensions, counts, elapsedMs: entry.elapsedMs, digest: entry.digest };
      if (baseline) {
        const prior = baseline.get(workload);
        summary.baseline = !prior ? 'absent' : prior === entry.digest ? 'identical' : 'different';
        if (prior && prior !== entry.digest) {
          const priorCells = await baselineCells(baselineFile, workload);
          const before = new Map(priorCells.map(cell => [cell.index, canonical(cell)]));
          const now = new Set(entry.cells.map(cell => cell.index));
          let changed = entry.cells.filter(cell => before.get(cell.index) !== canonical(cell));
          const lost = priorCells.filter(cell => !now.has(cell.index)).length;
          if (tolerance !== null) {
            const deviation = { ratio: { relative: 0, absolute: 0 }, means: { relative: 0, absolute: 0 } };
            const moved = changed.length;
            changed = changed.filter(cell => !cellWithin(cell, before.get(cell.index), tolerance, deviation));
            summary.tolerance = { relative: tolerance, cellsMoved: moved, largest: deviation };
            if (!changed.length && !lost) summary.baseline = 'within tolerance';
          }
          summary.differences = changed.length + lost;
          summary.firstDifferences = changed.slice(0, 5)
            .map(cell => ({ now: cell, before: before.get(cell.index) || null }));
        }
      }
      console.log('DIGEST ' + JSON.stringify(summary));
    }
  } finally {
    closeMatrixRealm();
    console.log('DIGEST file ' + out);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
