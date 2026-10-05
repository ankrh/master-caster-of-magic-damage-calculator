// INSTRUMENT: digest of the MoM 1.31 matrix's native per-cell output over the profile workloads; read by whoever restructures the native matrix path and must show its output unchanged.
// Run: node tools/matrix_native_digest.js [--out <file>] [--compare <baseline file>] [--deadline <ms>|exact]
//   [--workloads melee:default,ranged:haste,...]
// Runs the shipped matrix headlessly (tools/matrix_node_harness.js) and records, per cell, the page's
// published value (ratio, unsupported reasons, note, sampled, refused) and the native facts behind it:
// the pair status, its 17 admission words, the ranged flag, the two caps, the solve status and the
// two terminal means as exact doubles. The default deadline is `exact`, so no cell is sampled and the
// output does not depend on timing. Each workload's digest is the SHA-256 of its cell list.
// --compare reports, per workload, whether the digest equals the baseline file's and the first
// differing cells. It asserts nothing.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { MATRIX_WORKLOADS, runMatrixWorkload, closeMatrixRealm } = require('./matrix_node_harness');
const { repoRoot } = require('./calculator_sources');

const DEFAULT_WORKLOADS = ['default', 'haste', 'mixed']
  .flatMap(settings => ['melee', 'ranged'].map(mode => `${mode}:${settings}`));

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

async function main() {
  const deadlineText = argument('--deadline') || 'exact';
  const deadlineMs = deadlineText === 'exact' ? null : Number(deadlineText);
  if (deadlineMs !== null && (!Number.isFinite(deadlineMs) || deadlineMs < 0)) throw new Error('Invalid --deadline');
  const workloads = (argument('--workloads') || DEFAULT_WORKLOADS.join(',')).split(',');
  for (const workload of workloads) {
    const [mode, settings] = workload.split(':');
    if (!['melee', 'ranged'].includes(mode) || !MATRIX_WORKLOADS[settings]) throw new Error(`Unknown workload ${workload}`);
  }
  const out = argument('--out') || path.join(os.tmpdir(), `matrix-native-digest-${Date.now()}.json`);
  const baselineFile = argument('--compare');
  const baseline = baselineFile ? JSON.parse(fs.readFileSync(baselineFile, 'utf8')) : null;
  const output = { source: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim(),
    dirty: spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim() !== '',
    deadline: deadlineText, generatedAt: new Date().toISOString(), workloads: [] };
  try {
    for (const workload of workloads) {
      const [mode, settings] = workload.split(':');
      const run = await runMatrixWorkload('mom_1.31', mode, settings, { deadlineMs });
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
      output.workloads.push(entry);
      const summary = { workload, dimensions: run.dimensions, counts, elapsedMs: entry.elapsedMs, digest: entry.digest };
      if (baseline) {
        const prior = baseline.workloads.find(w => w.workload === workload);
        summary.baseline = !prior ? 'absent' : prior.digest === entry.digest ? 'identical' : 'different';
        if (prior && prior.digest !== entry.digest) {
          const before = new Map(prior.cells.map(cell => [cell.index, canonical(cell)]));
          summary.differences = entry.cells.filter(cell => before.get(cell.index) !== canonical(cell)).length
            + prior.cells.filter(cell => !entry.cells.some(now => now.index === cell.index)).length;
          summary.firstDifferences = entry.cells.filter(cell => before.get(cell.index) !== canonical(cell))
            .slice(0, 5).map(cell => ({ now: cell, before: before.get(cell.index) || null }));
        }
      }
      console.log('DIGEST ' + JSON.stringify(summary));
    }
  } finally {
    closeMatrixRealm();
    fs.writeFileSync(out, canonical(output));
    console.log('DIGEST file ' + out);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
