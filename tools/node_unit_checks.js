// Scope: asserts on the engine port's records and translation, and on the native card's click,
// phase rows, riders and chains on probe cards: `TESTS.md` entry 2.
// Run: node tools/node_unit_checks.js [--only <family>]
//
// It does not evaluate PRESETS: `tools/preset_checks.js` does. Which suite carries which claim
// over the corpus is `TESTS.md`'s to say.

'use strict';

const { loadCalculatorContext } = require('./calculator_sources');
const { assertionTotal } = require('./unit_checks/assertions');

// The family files under tools/unit_checks/, in run order. Each exports `run(ctx)`, which is
// handed the headless core context; a family that needs the fixtures loads its own. `TESTS.md`
// entry 2 names each in its family table, and `--only` takes one of these names.
const FAMILIES = [
  'engine_records',
  'resolution_steps',
  'phases',
  'hidden_control_gating',
  'card_state_projection',
  'matrix_readers',
  'version_gating',
  'preset_applier',
];

// `--only <family>` runs exactly one family. Any other argument, a second `--only` or an unknown
// name halts rather than running something other than what the command line says.
function selectedFamilies(argv) {
  if (argv.length === 0) return FAMILIES;
  if (argv.length !== 2 || argv[0] !== '--only' || !FAMILIES.includes(argv[1])) {
    throw new Error(`node_unit_checks: expected no arguments or \`--only <family>\` with one of `
      + `${FAMILIES.join(', ')}; got ${JSON.stringify(argv)}.`);
  }
  return [argv[1]];
}

function main() {
  const families = selectedFamilies(process.argv.slice(2));
  const ctx = loadCalculatorContext();
  for (const family of families) require(`./unit_checks/${family}`).run(ctx);
  console.log(JSON.stringify({
    allPassed: true, families, total: assertionTotal(), failures: [],
  }));
}

try {
  main();
} catch (err) {
  console.error(err.stack || String(err));
  process.exit(1);
}
