// scaffolding — delete when F641 closes
// (Proposed as a permanent suite; until its TESTS.md entry exists this header schedules it.)
//
// The MoM 1.31 matrix's native path against the JavaScript engine port, cell by cell.
// Run: node tools/matrix_native_parity.js [--workloads melee:default,...] [--js-deadline <ms>|none]
// The default runs every workload in MATRIX_WORKLOADS (tools/matrix_node_harness.js), melee and
// ranged, with a 1000 ms JavaScript deadline per cell; `--js-deadline none` compares every cell.
//
// The click, attack-call and combat-resolution logic exists twice: the JavaScript port the card
// runs (`portResolvePrepared`, `resolveCombat`) and the C port the matrix runs
// (`tools/matrix_wasm_frontier_state.c`). This check runs the shipped matrix headlessly with no
// exact deadline (`tools/matrix_node_harness.js`) and, for every cell whose two prepared rows are
// supported, compares the native output with the JavaScript port's on the same prepared rows:
// - the JavaScript click is supported wherever the native pair ran;
// - both refuse the same cells, and the cell's note is the JavaScript refusal message;
// - both choose the same exchange, and an exchanged cell's note is the JavaScript exchange message;
// - the two remaining-HP caps are equal;
// - each side's mean damage agrees within MEAN_TOLERANCE, relative to max(1, |JS mean|).
// A cell the native solver could not finish exactly, or whose JavaScript resolution exceeds the
// per-cell deadline, is not compared; such cells are listed and counted, and do not fail the run.
'use strict';
const { MATRIX_WORKLOADS, runMatrixWorkload, jsMeans, closeMatrixRealm } = require('./matrix_node_harness');

// Independent exact computations differ only by floating-point summation order.
const MEAN_TOLERANCE = 1e-9;
const DEFAULT_WORKLOADS = Object.keys(MATRIX_WORKLOADS)
  .flatMap(settings => ['melee', 'ranged'].map(mode => mode + ':' + settings));
const DEFAULT_JS_DEADLINE_MS = 1000;

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index < 0) return fallback;
  if (process.argv[index + 1] === undefined) throw new Error(`${name} needs a value`);
  return process.argv[index + 1];
}

function compareCell(cell, js, ranged) {
  const native = cell.native;
  const failures = [];
  if (js.unsupported || js.rowUnsupported) {
    failures.push(`JS click unsupported where the native pair ran: ${JSON.stringify(js.unsupported)}`);
    return { failures };
  }
  if ((native.pair === 1) !== (js.refusal !== null)) {
    failures.push(`refusal: native pair status ${native.pair}, JS refusal ${JSON.stringify(js.refusal)}`);
    return { failures };
  }
  if (native.pair === 1) {
    if (cell.note !== js.refusal) failures.push(`refusal note: ${JSON.stringify(cell.note)} vs JS ${JSON.stringify(js.refusal)}`);
    return { failures };
  }
  const jsExchange = js.exchange && js.exchange.ranged !== ranged ? js.exchange.message : null;
  if (!!native.ranged !== (js.exchange ? js.exchange.ranged : ranged)) {
    failures.push(`exchange: native ranged ${native.ranged}, JS ${JSON.stringify(js.exchange)}`);
  }
  if (native.solve !== 0) return { failures, skipped: `native solve status ${native.solve}` };
  if (cell.note !== jsExchange) failures.push(`exchange note: ${JSON.stringify(cell.note)} vs JS ${JSON.stringify(jsExchange)}`);
  if (js.deadline) return { failures, skipped: 'JS deadline' };
  if (js.resolutionUnsupported) {
    failures.push(`JS resolution unsupported: ${JSON.stringify(js.resolutionUnsupported)}`);
    return { failures };
  }
  if (native.caps[0] !== js.caps[0] || native.caps[1] !== js.caps[1]) {
    failures.push(`caps: native ${native.caps}, JS ${js.caps}`);
  }
  native.means.forEach((mean, side) => {
    const expected = js.means[side];
    if (!(Math.abs(mean - expected) <= MEAN_TOLERANCE * Math.max(1, Math.abs(expected)))) {
      failures.push(`mean to ${side ? 'B' : 'A'}: native ${mean}, JS ${expected}`);
    }
  });
  return { failures };
}

async function main() {
  const workloads = argument('--workloads', DEFAULT_WORKLOADS.join(',')).split(',');
  const deadlineText = argument('--js-deadline', String(DEFAULT_JS_DEADLINE_MS));
  const jsDeadlineMs = deadlineText === 'none' ? null : Number(deadlineText);
  if (jsDeadlineMs !== null && !(jsDeadlineMs > 0)) throw new Error('Invalid --js-deadline');
  let failed = 0;
  try {
    for (const workload of workloads) {
      const [mode, settings] = workload.split(':');
      if (!['melee', 'ranged'].includes(mode) || !MATRIX_WORKLOADS[settings]) throw new Error(`Unknown workload ${workload}`);
      const start = Date.now();
      const run = await runMatrixWorkload('mom_1.31', mode, settings, { deadlineMs: null });
      const compared = run.cells.filter(cell => cell.native);
      const results = await jsMeans(compared.map(cell => cell.index), { deadlineMs: jsDeadlineMs });
      if (results.length !== compared.length) throw new Error('JS results do not cover the compared cells');
      const counts = { cells: run.cells.length, rowUnsupported: run.cells.length - compared.length,
        refused: 0, means: 0, skipped: 0, failed: 0 };
      const skipped = [];
      const failures = [];
      let jsMs = 0, slowest = null;
      compared.forEach((cell, i) => {
        const js = results[i];
        if (js.cell !== cell.index) throw new Error('JS results are out of order');
        if (js.ms !== undefined) {
          jsMs += js.ms;
          if (!slowest || js.ms > slowest.ms) slowest = { a: cell.a, b: cell.b, ms: Math.round(js.ms) };
        }
        const outcome = compareCell(cell, js, mode === 'ranged');
        const name = `${cell.a} -> ${cell.b}`;
        if (outcome.failures.length) {
          counts.failed++;
          failures.push(`${name}: ${outcome.failures.join('; ')}`);
        } else if (outcome.skipped) {
          counts.skipped++;
          skipped.push(`${name} (${outcome.skipped})`);
        } else if (cell.native.pair === 1) counts.refused++;
        else counts.means++;
      });
      failed += counts.failed;
      console.log(`${workload}: ${JSON.stringify(counts)}; JS ${Math.round(jsMs / 1000)} s summed, `
        + `slowest ${JSON.stringify(slowest)}; ${Math.round((Date.now() - start) / 1000)} s elapsed`);
      for (const line of skipped) console.log(`  not compared: ${line}`);
      for (const line of failures.slice(0, 50)) console.log(`  FAIL ${line}`);
      if (failures.length > 50) console.log(`  ... ${failures.length - 50} more failures`);
    }
  } finally { closeMatrixRealm(); }
  console.log(failed ? `${failed} cell(s) disagree.` : 'Native and JavaScript ports agree on every compared cell.');
  if (failed) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
