// INSTRUMENT: what pruning the native frontier's low-probability mass would gain in MoM 1.31 matrix solve time and lose in accuracy; read by whoever decides whether to adopt pruning.
// Run: node tools/matrix_pruning_study.js [--reps <n>] [--thresholds 1e-12,1e-8,...]
//   [--sites row,branch,outcome] [--out <file.json>]
// Builds, from a patched copy of native/ in a temporary directory, one engine module per pruning
// site and threshold, and runs the core matrix workloads (MATRIX_WORKLOADS, both modes) on each
// headlessly (tools/matrix_node_harness.js), against the shipped module. The shipped sources and
// products are not touched. WASM_CC must name Zig, as tools/build_native.js requires.
// The sites, each on the means' run only (the card's run is unchanged):
// - row: after a step builds a bank (frontier_finish), its rows of probability below the threshold
//   are dropped and the rest renormalized to mass 1.
// - branch: a branch below the threshold is dropped before it joins or makes a row
//   (frontier_keep), and the built bank renormalized where any was dropped.
// - outcome: a strike's outcomes below the threshold are dropped when the strike cache keeps them
//   (strike_entry), and the rest renormalized; this reaches the rows and the exchange's totals.
// The patched copy without a site compiled must equal the shipped module byte for byte, or the
// study halts: the variants then differ from the shipped module only at their site.
// Accuracy: one pass of every variant with no deadline, each cell's two terminal means and its
// published ratio compared with the shipped module's, and the ratio as the page displays it
// (formatMatrixRatioValue) and as the CSV writes it (toPrecision(3)). Time: `--reps` interleaved
// passes (the variants in rotated order each pass) at the page's own deadline, recording each
// workload's summed native solve and sample time over the workers (`timeSolves`), its elapsed time,
// and its sampled cells. The accuracy pass runs first and warms every module. It asserts nothing.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { ZIG_VERSION, ENGINE_FLAGS } = require('./build_native');
const harness = require('./matrix_node_harness');
const { repoRoot } = require('./calculator_sources');

const VERSION = 'mom_1.31';
const SITES = Object.freeze({ row: 1, branch: 2, outcome: 3 });
const DEFAULT_THRESHOLDS = ['1e-15', '1e-12', '1e-10', '1e-8', '1e-6', '1e-4'];
// The deviations each summary counts the values above.
const DEVIATION_BOUNDS = [1e-12, 1e-9, 1e-6, 1e-3, 1e-2];

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index < 0) return fallback;
  if (process.argv[index + 1] === undefined) throw new Error(`${name} needs a value`);
  return process.argv[index + 1];
}

// The patches, each a source file, an anchor found exactly once, and its replacement.
const PRUNE_DECLARATIONS = `#ifndef PRUNE_SITE
#define PRUNE_SITE 0
#endif
#ifndef PRUNE_THRESHOLD
#define PRUNE_THRESHOLD 0.0
#endif
#if PRUNE_SITE==2
static int prune_dropped;
#endif
#if PRUNE_SITE==1||PRUNE_SITE==2
static void prune_bank(int dst){
  if(frontier.card)return;
  int32_t kept=0,count=frontier.row_count[dst];
  double total=0;
  for(int32_t n=0;n<count;n++){
    FrontierRow *row=&frontier.rows[dst].at[n];
#if PRUNE_SITE==1
    if(row->mass<PRUNE_THRESHOLD)continue;
#endif
    total+=row->mass;
    if(kept!=n)frontier.rows[dst].at[kept]=*row;
    kept++;
  }
#if PRUNE_SITE==1
  int dropped=kept<count;
#else
  int dropped=prune_dropped;
#endif
  if(!dropped||!kept||!(total>0))return;
  frontier.row_count[dst]=kept;
  for(int32_t n=0;n<kept;n++)frontier.rows[dst].at[n].mass/=total;
}
#endif
`;
const PATCHES = [
  ['frontier_state.c', '// Empties bank `dst` for a step to build.\nstatic SolveStatus frontier_begin(int dst){\n',
    PRUNE_DECLARATIONS + '// Empties bank `dst` for a step to build.\nstatic SolveStatus frontier_begin(int dst){\n'
    + '#if PRUNE_SITE==2\n  prune_dropped=0;\n#endif\n'],
  ['frontier_state.c', '  if(!frontier.card)next->mass=mass;\n',
    '#if PRUNE_SITE==2\n  if(!frontier.card&&mass<PRUNE_THRESHOLD){prune_dropped=1;*kept=-1;return SOLVE_OK;}\n'
    + '#endif\n  if(!frontier.card)next->mass=mass;\n'],
  ['frontier_state.c', 'static SolveStatus frontier_finish(int dst,int phase_end){\n',
    'static SolveStatus frontier_finish(int dst,int phase_end){\n'
    + '#if PRUNE_SITE==1||PRUNE_SITE==2\n  prune_bank(dst);\n#endif\n'],
  ['frontier_steps.c', '  for(int32_t n=0;n<count;n++)scratch.strike_pool.at[start+n]=built[n];\n',
    `#if PRUNE_SITE==3
  {
    int32_t kept=0;double total=0;
    for(int32_t n=0;n<count;n++){
      if(!frontier.card&&built[n].probability<PRUNE_THRESHOLD)continue;
      scratch.strike_pool.at[start+kept++]=built[n];total+=built[n].probability;
    }
    if(kept<count&&kept>0&&total>0){
      for(int32_t n=0;n<kept;n++)scratch.strike_pool.at[start+n].probability/=total;
      count=kept;
    }else for(int32_t n=0;n<count;n++)scratch.strike_pool.at[start+n]=built[n];
  }
#else
  for(int32_t n=0;n<count;n++)scratch.strike_pool.at[start+n]=built[n];
#endif
`],
];

// A copy of native/ in `directory`, patched.
function patchedSources(directory) {
  const native = path.join(repoRoot, 'native');
  for (const file of fs.readdirSync(native)) fs.copyFileSync(path.join(native, file), path.join(directory, file));
  for (const [file, anchor, replacement] of PATCHES) {
    const target = path.join(directory, file);
    const text = fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n');
    if (text.split(anchor).length !== 2) throw new Error(`Pruning patch anchor not found once in native/${file}: ${JSON.stringify(anchor)}`);
    fs.writeFileSync(target, text.replace(anchor, () => replacement));
  }
}

function zig() {
  const compiler = process.env.WASM_CC;
  if (!compiler) throw new Error(`Set WASM_CC to Zig ${ZIG_VERSION}`);
  const reported = spawnSync(compiler, ['version'], { encoding: 'utf8', windowsHide: true });
  if (reported.status !== 0 || reported.stdout.trim() !== ZIG_VERSION) {
    throw new Error(`WASM_CC must be Zig ${ZIG_VERSION}`);
  }
  return compiler;
}

// Compiles the patched engine.c in `sources` with `defines` into its own directory, as
// dos_engine.wasm (the shipped module's name, which the module carries); resolves to its bytes.
function compileVariant(compiler, sources, name, defines) {
  const directory = path.join(sources, '..', name);
  fs.mkdirSync(directory, { recursive: true });
  const output = path.join(directory, 'dos_engine.wasm');
  const args = ['cc', ...ENGINE_FLAGS, ...defines, path.join(sources, 'engine.c'), '-o', output];
  return new Promise((resolve, reject) => {
    const child = spawn(compiler, args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(fs.readFileSync(output))
      : reject(new Error(`zig cc ${name} failed: ${stderr}`)));
  });
}

// Runs `jobs` (functions returning promises) at most `width` at a time.
async function pooled(jobs, width) {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: width }, async () => {
    while (next < jobs.length) {
      const index = next++;
      results[index] = await jobs[index]();
    }
  }));
  return results;
}

function quantile(sorted, q) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
}
const median = values => quantile([...values].sort((x, y) => x - y), 0.5);

// The cell's facts this study reads.
function cellFacts(cell) {
  const native = cell.native || {};
  return { ratio: cell.ratio, sampled: !!cell.sampled, refused: !!cell.refused,
    pair: native.pair, solve: native.solve, means: native.means || null,
    solveMs: native.solveMs || 0, sampleMs: native.sample ? native.sample.sampleMs : 0 };
}

async function runAll(workloads, deadlineMs) {
  const runs = {};
  for (const workload of workloads) {
    const [mode, settings] = workload.split(':');
    const run = await harness.runMatrixWorkload(VERSION, mode, settings, { deadlineMs });
    runs[workload] = { mode, elapsedMs: run.elapsedMs, cells: run.cells.map(cellFacts) };
  }
  return runs;
}

// The deviation of `now` from `base`, one workload's cells: those both solved exactly.
function deviation(base, now, mode) {
  if (base.cells.length !== now.cells.length) throw new Error('Pruning study: the cell lists differ');
  const result = { compared: 0, statusChanged: 0, meansMoved: 0, ratioMoved: 0, ratioFiniteFlips: 0,
    displayChanged: 0, csvChanged: 0, meanAbs: [], meanRel: [], ratioAbs: [], ratioRel: [], examples: [] };
  base.cells.forEach((was, index) => {
    const cell = now.cells[index];
    if (was.pair !== cell.pair || was.solve !== cell.solve || was.refused !== cell.refused
      || (was.ratio === null) !== (cell.ratio === null)) { result.statusChanged++; return; }
    if (was.solve !== 0 || cell.solve !== 0 || was.sampled || cell.sampled) return;
    result.compared++;
    let moved = false;
    was.means.forEach((value, side) => {
      const absolute = Math.abs(cell.means[side] - value);
      const scale = Math.max(Math.abs(value), Math.abs(cell.means[side]));
      result.meanAbs.push(absolute);
      result.meanRel.push(scale ? absolute / scale : 0);
      if (absolute) moved = true;
    });
    if (moved) result.meansMoved++;
    if (Number.isFinite(was.ratio) && Number.isFinite(cell.ratio)) {
      const absolute = Math.abs(cell.ratio - was.ratio);
      const scale = Math.max(Math.abs(was.ratio), Math.abs(cell.ratio));
      result.ratioAbs.push(absolute);
      result.ratioRel.push(scale ? absolute / scale : 0);
      if (absolute) result.ratioMoved++;
    } else if (was.ratio !== cell.ratio) { result.ratioMoved++; result.ratioFiniteFlips++; }
    const display = formatMatrixRatioValue(was.ratio, mode) !== formatMatrixRatioValue(cell.ratio, mode);
    const csv = Number.isFinite(was.ratio) && Number.isFinite(cell.ratio)
      && was.ratio.toPrecision(3) !== cell.ratio.toPrecision(3);
    if (display) {
      result.displayChanged++;
      if (result.examples.length < 3) result.examples.push({ index, was: was.ratio, now: cell.ratio,
        shown: [formatMatrixRatioValue(was.ratio, mode), formatMatrixRatioValue(cell.ratio, mode)] });
    }
    if (csv) result.csvChanged++;
  });
  const summary = list => {
    const sorted = [...list].sort((x, y) => x - y);
    const over = bound => sorted.filter(value => value > bound).length;
    return { max: sorted.length ? sorted[sorted.length - 1] : 0, p99: quantile(sorted, 0.99),
      p999: quantile(sorted, 0.999), nonzero: over(0),
      over: Object.fromEntries(DEVIATION_BOUNDS.map(bound => [bound, over(bound)])) };
  };
  for (const key of ['meanAbs', 'meanRel', 'ratioAbs', 'ratioRel']) result[key] = summary(result[key]);
  return result;
}

async function main() {
  const reps = Number(argument('--reps', '3'));
  if (!Number.isInteger(reps) || reps < 1) throw new Error('--reps needs a positive integer');
  const thresholds = argument('--thresholds', DEFAULT_THRESHOLDS.join(',')).split(',');
  for (const threshold of thresholds) {
    if (!/^[0-9.]+e-?[0-9]+$/.test(threshold) || !(Number(threshold) > 0)) throw new Error(`Bad threshold ${threshold}`);
  }
  const sites = argument('--sites', Object.keys(SITES).join(',')).split(',');
  for (const site of sites) if (!SITES[site]) throw new Error(`Unknown site ${site}`);
  const out = argument('--out', path.join(repoRoot, 'tmp', `matrix-pruning-study-${Date.now()}.json`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const started = Date.now();

  // The variants' modules.
  const compiler = zig();
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'matrix-pruning-'));
  const sources = path.join(work, 'native');
  fs.mkdirSync(sources);
  patchedSources(sources);
  const specs = [{ name: 'unpatched-site', defines: [] }, ...sites.flatMap(site => thresholds.map(threshold =>
    ({ name: `${site}@${threshold}`, site, threshold,
      defines: [`-DPRUNE_SITE=${SITES[site]}`, `-DPRUNE_THRESHOLD=${threshold}`] })))];
  const width = Math.max(1, os.availableParallelism() - 1);
  const built = await pooled(specs.map(spec => () => compileVariant(compiler, sources, spec.name, spec.defines)), width);
  fs.rmSync(work, { recursive: true, force: true });
  console.log(`STUDY built ${specs.length} modules in ${((Date.now() - started) / 1000).toFixed(0)} s`);

  harness.loadMatrixRealm(VERSION, { timeSolves: true });
  const shipped = Buffer.from(dosEngineBytes());
  if (!built[0].equals(shipped)) throw new Error('Pruning study: the patched sources without a site do not build the shipped module');
  const variants = [{ name: 'shipped', module: null },
    ...specs.slice(1).map((spec, index) => ({ ...spec, module: new WebAssembly.Module(built[index + 1]) }))];
  const workloads = harness.matrixWorkloadRuns(VERSION, []);

  // Accuracy, with no deadline; it also warms every module.
  const accuracy = {};
  let baseline = null;
  for (const variant of variants) {
    harness.setMatrixEngineModule(variant.module);
    const runs = await runAll(workloads, null);
    if (!baseline) { baseline = runs; continue; }
    accuracy[variant.name] = Object.fromEntries(workloads.map(workload =>
      [workload, deviation(baseline[workload], runs[workload], runs[workload].mode)]));
  }
  console.log(`STUDY accuracy pass done at ${((Date.now() - started) / 1000).toFixed(0)} s`);

  // Time, interleaved at the page's deadline.
  const timing = Object.fromEntries(variants.map(variant => [variant.name, []]));
  for (let rep = 0; rep < reps; rep++) {
    for (let k = 0; k < variants.length; k++) {
      const variant = variants[(k + rep) % variants.length];
      harness.setMatrixEngineModule(variant.module);
      const runs = await runAll(workloads, undefined);
      timing[variant.name].push(Object.fromEntries(workloads.map(workload => {
        const cells = runs[workload].cells;
        return [workload, { solveMs: cells.reduce((sum, cell) => sum + cell.solveMs, 0),
          sampleMs: cells.reduce((sum, cell) => sum + cell.sampleMs, 0),
          elapsedMs: runs[workload].elapsedMs, sampled: cells.filter(cell => cell.sampled).length }];
      })));
    }
    console.log(`STUDY timing pass ${rep + 1}/${reps} done at ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
  harness.closeMatrixRealm();

  // The summary: per variant, the total over the workloads per pass, and the accuracy over them.
  const total = (passes, key) => passes.map(pass => Object.values(pass).reduce((sum, w) => sum + w[key], 0));
  const base = { solve: median(total(timing.shipped, 'solveMs')), elapsed: median(total(timing.shipped, 'elapsedMs')) };
  const rows = variants.map(variant => {
    const solve = total(timing[variant.name], 'solveMs'), elapsed = total(timing[variant.name], 'elapsedMs');
    const row = { variant: variant.name, solveMsMedian: median(solve), solveMsRange: [Math.min(...solve), Math.max(...solve)],
      solveSaved: 1 - median(solve) / base.solve, elapsedMsMedian: median(elapsed),
      elapsedRange: [Math.min(...elapsed), Math.max(...elapsed)], elapsedSaved: 1 - median(elapsed) / base.elapsed,
      sampled: Math.max(...total(timing[variant.name], 'sampled')) };
    const acc = accuracy[variant.name];
    if (acc) {
      const all = Object.values(acc);
      const max = key => Math.max(...all.map(w => w[key].max));
      const sum = key => all.reduce((s, w) => s + w[key], 0);
      const over = (key, bound) => all.reduce((s, w) => s + w[key].over[bound], 0);
      Object.assign(row, { compared: sum('compared'), statusChanged: sum('statusChanged'), meansMoved: sum('meansMoved'),
        meanAbsMax: max('meanAbs'), meanAbsP99: Math.max(...all.map(w => w.meanAbs.p99)),
        meanRelMax: max('meanRel'), ratioRelMax: max('ratioRel'),
        ratioRelP99: Math.max(...all.map(w => w.ratioRel.p99)),
        ratioOver: Object.fromEntries(DEVIATION_BOUNDS.map(bound => [bound, over('ratioRel', bound)])),
        meanAbsOver: Object.fromEntries(DEVIATION_BOUNDS.map(bound => [bound, over('meanAbs', bound)])),
        ratioFiniteFlips: sum('ratioFiniteFlips'), displayChanged: sum('displayChanged'), csvChanged: sum('csvChanged') });
    }
    return row;
  });
  fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), node: process.version,
    cpus: os.cpus()[0].model, logicalCpus: os.cpus().length, reps, workloads, rows, accuracy, timing }, null, 1));
  console.log('STUDY variant | solve ms median [range] | saved | elapsed ms median [range] | saved | sampled | '
    + 'max |dmean| HP | p99 |dmean| HP | means |dmean|>1e-3 HP | max rel dratio | p99 rel dratio | '
    + 'ratios rel>1e-9 / 1e-6 / 1e-3 | ratio finite<->infinite | display changed | csv changed');
  const e = value => value === undefined ? '-' : value.toExponential(1);
  for (const row of rows) {
    const range = values => values.map(v => v.toFixed(0)).join('-');
    console.log(['STUDY', row.variant, `${row.solveMsMedian.toFixed(0)} [${range(row.solveMsRange)}]`,
      `${(100 * row.solveSaved).toFixed(1)}%`, `${row.elapsedMsMedian.toFixed(0)} [${range(row.elapsedRange)}]`,
      `${(100 * row.elapsedSaved).toFixed(1)}%`, row.sampled, e(row.meanAbsMax), e(row.meanAbsP99),
      row.meanAbsOver ? row.meanAbsOver[1e-3] : '-', e(row.ratioRelMax), e(row.ratioRelP99),
      row.ratioOver ? [1e-9, 1e-6, 1e-3].map(bound => row.ratioOver[bound]).join(' / ') : '-',
      row.ratioFiniteFlips ?? '-', row.displayChanged ?? '-', row.csvChanged ?? '-'].join(' | '));
  }
  console.log(`STUDY file ${out} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
