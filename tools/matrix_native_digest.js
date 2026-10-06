// INSTRUMENT: digest of the MoM 1.31 matrix's native per-cell output over the matrix workloads; read by whoever restructures the native matrix path and must show its output unchanged.
// Run: node tools/matrix_native_digest.js [--out <file.jsonl.gz>] [--compare <baseline file>]
//   [--deadline <ms>|exact] [--sweep | --workloads melee:default,ranged:haste,...]
// Runs the shipped matrix headlessly (tools/matrix_node_harness.js) and records, per cell, the page's
// published value (ratio, unsupported reasons, note, sampled, refused) and the native facts behind it:
// the pair status, its 17 admission words, the ranged flag, the two caps, the solve status and the
// two terminal means as exact doubles, and for a sampled cell the sample count, seed and sampled
// means. The default deadline is `exact`, so no cell is sampled and the
// output does not depend on timing. Each workload's digest is the SHA-256 of its cell list.
// The default runs the core workloads (MATRIX_WORKLOADS) in each of their modes; --sweep adds the
// sweep of every control the matrix offers (`matrixSweepWorkloads`).
// The file is gzipped JSON Lines, one gzip member per line, written as each workload finishes: a
// header line, then one line per workload with its cells. (The sweep's cells run to gigabytes of
// JSON, which no single string holds.)
// --compare reports, per workload, whether the digest equals the baseline file's and the first
// differing cells. It asserts nothing.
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

const VERSION = 'mom_1.31';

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

async function baselineCells(file, workload) {
  for await (const entry of digestLines(file)) if (entry.workload === workload) return entry.cells;
  throw new Error(`Baseline lost workload ${workload}`);
}

async function main() {
  const deadlineText = argument('--deadline') || 'exact';
  const deadlineMs = deadlineText === 'exact' ? null : Number(deadlineText);
  if (deadlineMs !== null && (!Number.isFinite(deadlineMs) || deadlineMs < 0)) throw new Error('Invalid --deadline');
  const workloads = matrixWorkloadRuns(VERSION, process.argv);
  const out = argument('--out') || path.join(os.tmpdir(), `matrix-native-digest-${Date.now()}.jsonl.gz`);
  const baselineFile = argument('--compare');
  const baseline = baselineFile ? await baselineDigests(baselineFile) : null;
  const write = value => fs.appendFileSync(out, zlib.gzipSync(canonical(value) + '\n'));
  fs.writeFileSync(out, '');
  write({ source: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim(),
    dirty: spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim() !== '',
    deadline: deadlineText, generatedAt: new Date().toISOString() });
  try {
    for (const workload of workloads) {
      const [mode, settings] = workload.split(':');
      const run = await runMatrixWorkload(VERSION, mode, settings, { deadlineMs });
      const text = canonical(run.cells);
      const counts = { cells: run.cells.length, unsupported: 0, refused: 0, exact: 0, sampled: 0, exchanged: 0 };
      for (const cell of run.cells) {
        if (cell.ratio === null) counts.unsupported++;
        else if (cell.refused) counts.refused++;
        else if (cell.sampled) counts.sampled++;
        else counts.exact++;
        if (cell.native && cell.native.pair === 0 && !!cell.native.ranged !== (mode === 'ranged')) counts.exchanged++;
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
          const changed = entry.cells.filter(cell => before.get(cell.index) !== canonical(cell));
          summary.differences = changed.length + priorCells.filter(cell => !now.has(cell.index)).length;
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
