// INSTRUMENT: digest of the MoM 1.31 native card's output over the fixture corpus and a deterministic sample of the core matrix workloads' pairs; read by whoever changes the card's native path or its callers and must show its output unchanged.
// Run: node tools/native_card_digest.js [--out <file.jsonl.gz>] [--compare <baseline file>]
//   [--every N] [--no-matrix]
// Each card is prepared as the page prepares it (`portPrepareCards`, `Calculator/dos_prepare.js`,
// traced) and resolved once by the engine module (`dosNativeCardRun`, `Calculator/dos_card.js`).
// Its entry is each side's prepared stat view (`dosPreparedStatView`), or the reasons a side is
// not prepared, and the card: the reasons the module cannot resolve it, or the card result
// (`dosNativeCardResult`: refusal, sides, phase rows, riders and their hover chains) and the full
// click decode (`dosNativeCardClick`: each side's attack calls, checks and record). The corpus
// section is every MoM 1.31 fixture; each matrix section is one core workload (MATRIX_WORKLOADS, tools/matrix_node_harness.js) in
// one mode, run headlessly with no exact deadline, sampled: in the n-th workload every cell whose
// index is n modulo --every (default CARD_SAMPLE_EVERY), its pair prepared by `cardPairPreparer`. --no-matrix records the corpus
// alone.
// A distribution is written as its offset and bins; finite doubles are kept exactly, and the
// infinite and NaN ones become strings. Each section's digest is the SHA-256 of its card list.
// The file is gzipped JSON Lines, one gzip member per line: a header line, then one line per
// section with its cards.
// --compare reports, per section, whether the digest equals the baseline file's and, where it
// differs, how many cards differ exactly, how many by more than 1e-9 in some number or in
// anything else, and the first differing paths. It asserts nothing.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const vm = require('vm');
const zlib = require('zlib');
const { spawnSync } = require('child_process');
const harness = require('./matrix_node_harness');
const { repoRoot } = require('./calculator_sources');

const VERSION = 'mom_1.31';
const TOLERANCE = 1e-9;

function argument(name) {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const value = process.argv[index + 1];
  if (value === undefined) throw new Error(`${name} needs a value`);
  return value;
}

// JSON of `value` with each distribution as { offset, bins } and the non-finite numbers as
// strings.
function canonical(value) {
  return JSON.stringify(value, (_, v) => {
    if (Array.isArray(v) && v.offset !== undefined) return { offset: v.offset, bins: [...v] };
    return typeof v === 'number' && !Number.isFinite(v) ? String(v) : v;
  });
}

// The first difference between `x` and `y` beyond `tolerance` in a number, or null.
function firstDifference(x, y, tolerance, at = '') {
  if (typeof x === 'number' && typeof y === 'number') {
    return x === y || Math.abs(x - y) <= tolerance * Math.max(1, Math.abs(x)) ? null
      : `${at}: ${x} vs ${y}`;
  }
  if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') {
    return x === y ? null : `${at}: ${JSON.stringify(x)} vs ${JSON.stringify(y)}`;
  }
  if (Array.isArray(x) !== Array.isArray(y)) return `${at}: array vs object`;
  const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])];
  for (const key of keys) {
    if (!(key in x) || !(key in y)) return `${at}.${key}: present in one only`;
    const why = firstDifference(x[key], y[key], tolerance, `${at}.${key}`);
    if (why) return why;
  }
  return null;
}

let realm = null;

// One card's entry.
function cardEntry(name, prepared) {
  const side = p => p.supported ? realm.dosPreparedStatView(p) : { unsupported: p.unsupported };
  const entry = { name, a: side(prepared.a), b: side(prepared.b) };
  if (prepared.a.supported && prepared.b.supported) {
    const run = realm.dosNativeCardRun(prepared.a, prepared.b);
    entry.card = run.unsupported ? run
      : { result: realm.dosNativeCardResult(run), click: realm.dosNativeCardClick(run) };
  }
  return JSON.parse(canonical(entry));
}

function corpusCards() {
  realm.assertPresetCorpus(realm.PRESETS, realm.TEST_TREE);
  const cards = [];
  for (const [name, preset] of Object.entries(realm.PRESETS)) {
    const state = realm.presetToCardState(name, preset, { version: VERSION });
    if (state.globals.version !== VERSION) continue;
    cards.push(cardEntry(name,
      realm.portPrepareCards(state.a, state.b, state.globals, { trace: true })));
  }
  return cards;
}

async function* digestLines(file) {
  const lines = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()),
    crlfDelay: Infinity });
  for await (const line of lines) if (line) yield JSON.parse(line);
}

// The baseline's sections by name, with their cards.
async function baselineSections(file) {
  const sections = new Map();
  let header = true;
  for await (const entry of digestLines(file)) {
    if (header) { header = false; continue; }
    sections.set(entry.section, entry);
  }
  return sections;
}

function compareSection(section, prior) {
  if (!prior) return { baseline: 'absent' };
  if (prior.digest === section.digest) return { baseline: 'identical' };
  const before = new Map(prior.cards.map(card => [card.name, card]));
  const now = new Set(section.cards.map(card => card.name));
  let exact = 0, beyond = 0;
  const first = [];
  for (const card of section.cards) {
    const old = before.get(card.name);
    if (!old) { exact++; beyond++; first.push(`${card.name}: absent from the baseline`); continue; }
    if (canonical(old) === canonical(card)) continue;
    exact++;
    const why = firstDifference(old, card, TOLERANCE);
    if (why) {
      beyond++;
      if (first.length < 5) first.push(`${card.name}${why}`);
    }
  }
  const lost = prior.cards.filter(card => !now.has(card.name)).map(card => card.name);
  return { baseline: 'different', differExactly: exact, differBeyondTolerance: beyond,
    lost: lost.length, firstDifferences: [...first, ...lost.slice(0, 5).map(name => `${name}: lost`)] };
}

async function main() {
  const out = argument('--out') || path.join(os.tmpdir(), `native-card-digest-${Date.now()}.jsonl.gz`);
  const every = Number(argument('--every') || harness.CARD_SAMPLE_EVERY);
  const matrix = !process.argv.includes('--no-matrix');
  const baselineFile = argument('--compare');
  const baseline = baselineFile ? await baselineSections(baselineFile) : null;
  const write = value => fs.appendFileSync(out, zlib.gzipSync(canonical(value) + '\n'));
  // The harness loads the core and page sources into this realm; the bindings are read from it.
  harness.loadMatrixRealm(VERSION);
  realm = vm.runInThisContext(`({ PRESETS, TEST_TREE, assertPresetCorpus,
    presetToCardState, portPrepareCards, dosPreparedStatView, dosNativeCardRun, dosNativeCardResult,
    dosNativeCardClick })`);
  fs.writeFileSync(out, '');
  write({ source: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim(),
    dirty: spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).stdout.trim() !== '',
    every: matrix ? every : null, generatedAt: new Date().toISOString() });
  const record = (name, cards, extra = {}) => {
    const section = { section: name, ...extra, count: cards.length,
      digest: crypto.createHash('sha256').update(canonical(cards)).digest('hex'), cards };
    write(section);
    const summary = { section: name, ...extra, count: cards.length, digest: section.digest };
    if (baseline) Object.assign(summary, compareSection(section, baseline.get(name)));
    console.log('DIGEST ' + JSON.stringify(summary));
  };
  try {
    let start = Date.now();
    record('corpus', corpusCards(), { elapsedMs: Date.now() - start });
    if (matrix) {
      const prepare = harness.cardPairPreparer();
      for (const [position, workload] of harness.matrixWorkloadRuns(VERSION, process.argv).entries()) {
        const [mode, settings] = workload.split(':');
        const run = await harness.runMatrixWorkload(VERSION, mode, settings, { deadlineMs: null });
        start = Date.now();
        const cards = harness.sampledCardPairs(run, every, position).map(pair => cardEntry(
          `${workload} #${pair.cell.index} ${pair.cell.a} -> ${pair.cell.b}`, prepare({ workload, ...pair })));
        record(workload, cards, { elapsedMs: Date.now() - start });
      }
    }
  } finally {
    harness.closeMatrixRealm();
    console.log('DIGEST file ' + out);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
