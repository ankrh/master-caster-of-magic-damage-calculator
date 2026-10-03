// INSTRUMENT: per-phase solver work, storage, CPU and allocation profiles; read by calculator maintainers.
'use strict';
// node --expose-gc tools/matchup_profile.js timing|detail|phases|cpu|heap [haste|plain] [means|full] [warm|fresh] [case] [repetitions]
// Files go to OS temp. Detail instruments an in-memory copy; shipped sources are untouched.
// Loop counts are executed loop bodies; operators count source expressions, not CPU instructions.
// Allocation counts cover literal,
// constructor and selected allocating built-in results, not closures, iterator internals, rest
// parameters, engine backing stores or allocations inside native built-ins. V8 heap sampling
// separately estimates allocated bytes, including objects collected during the measurement.
const fs = require('fs');
const path = require('path');
const os = require('os');
const vm = require('vm');
const inspector = require('inspector');
const { performance } = require('perf_hooks');
const { calculatorSources, presetSourceFiles, repoRoot } = require('./calculator_sources');
const [mode = 'timing', haste = 'haste', outputMode = 'means', cache = 'warm',
  caseName = 'spearmenHasteWraith', repetitionsText = '7'] = process.argv.slice(2);
const repetitions = Number(repetitionsText);
if (!['timing', 'detail', 'phases', 'cpu', 'heap'].includes(mode) || !['haste', 'plain'].includes(haste)
    || !['means', 'full'].includes(outputMode) || !['warm', 'fresh'].includes(cache)
    || !Number.isInteger(repetitions) || repetitions < 1 || process.argv.length > 8) throw new Error('Invalid profile arguments');
const output = { mode, haste, outputMode, cache, node: process.version, cpu: os.cpus()[0].model,
  logicalCPUs: os.availableParallelism(), case: 'Barbarian Spearmen -> Wraiths, MoM 1.31',
  counters: {}, timing: {}, storage: {}, boundaries: [], iterations: [] };
let active = false, phase = 'setup';
const sites = [];
const counts = new Map();
function count(id) {
  if (!active) return;
  const key = phase + '|' + id;
  counts.set(key, (counts.get(key) || 0) + 1);
}
globalThis.__matchupProfile = { count, alloc(id, value) { count(id); return value; },
  premerge(groups) { recordStorage('Haste before branch merging', { groups: [...groups.values()] }); },
  figure(figure, before, after, drains) {
    if (active) output.healingFigures.push({ phase, figure, before: before.size, after: after.size,
      transitions: before.size * drains.size, numericPayloadBytes: graph(after).numericPayloadBytes });
  } };
output.healingFigures = [];

function instrument(source, file) {
  // Use the parser already shipped with the project's Playwright dependency.
  const { babelParse } = require('../node_modules/playwright/lib/transform/babelBundle');
  const tree = babelParse(source, file);
  const edits = [];
  const insert = (at, text, order) => edits.push({ at, text, order });
  const site = (node, kind, owner) => {
    const id = sites.length;
    sites.push({ file, line: node.loc.start.line, kind, owner });
    return id;
  };
  function walk(node, owner = 'top-level', depth = 0) {
    if (!node || typeof node.type !== 'string') return;
    const isFunction = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ObjectMethod)$/.test(node.type);
    if (isFunction) owner = node.id?.name || `${owner}/callback:${node.loc.start.line}`;
    if (isFunction && node.body.type === 'BlockStatement') {
      insert(node.body.start + 1, `__matchupProfile.count(${site(node, 'call', owner)});`, depth);
    }
    if (/^(ForStatement|ForOfStatement|ForInStatement|WhileStatement|DoWhileStatement)$/.test(node.type)) {
      const code = `__matchupProfile.count(${site(node, 'loop', owner)});`;
      if (node.body.type === 'BlockStatement') insert(node.body.start + 1, code, depth);
      else { insert(node.body.start, '{' + code, depth); insert(node.body.end, '}', -depth); }
    }
    let kind = node.type === 'ObjectExpression' ? 'object literal'
      : node.type === 'ArrayExpression' ? 'array literal'
      : node.type === 'NewExpression' ? `new ${node.callee.name || 'constructor'}` : null;
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
      const member = node.callee.property.name;
      if (['map', 'filter', 'slice', 'concat', 'flat', 'flatMap', 'from', 'fromEntries'].includes(member)
          || (['keys', 'values', 'entries'].includes(member) && node.callee.object.name === 'Object')) {
        kind = `builtin ${member}`;
      }
    }
    if (kind) {
      insert(node.start, `__matchupProfile.alloc(${site(node, kind, owner)},(`, depth);
      insert(node.end, '))', -depth);
    }
    if (['BinaryExpression', 'UnaryExpression', 'UpdateExpression'].includes(node.type)
        || (node.type === 'AssignmentExpression' && node.operator !== '=')) {
      insert(node.start, `(__matchupProfile.count(${site(node, 'operator ' + node.operator, owner)}),(`, depth);
      insert(node.end, '))', -depth);
    }
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'comments', 'tokens'].includes(key)) continue;
      if (Array.isArray(value)) for (const child of value) walk(child, owner, depth + 1);
      else if (value && typeof value === 'object') walk(value, owner, depth + 1);
    }
  }
  walk(tree);
  edits.sort((a, b) => b.at - a.at || b.order - a.order);
  for (const edit of edits) source = source.slice(0, edit.at) + edit.text + source.slice(edit.at);
  if (file === 'Calculator/engine.js') {
    const marker = '    paths = next;';
    if (source.split(marker).length !== 2) throw new Error('Healing loop marker changed');
    source = source.replace(marker, '__matchupProfile.figure(figure, paths, next, drains);' + marker);
    const mergeMarker = '  for (const group of groups.values()) {';
    if (source.split(mergeMarker).length !== 2) throw new Error('Haste merge marker changed');
    source = source.replace(mergeMarker, '__matchupProfile.premerge(groups);' + mergeMarker);
  }
  return source;
}
const core = new Set(calculatorSources().core);
for (const file of presetSourceFiles()) {
  let source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
  if (mode === 'detail' && core.has(file)) source = instrument(source, file);
  vm.runInThisContext(source, { filename: file });
}
const bindings = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,rosterRecordsForVersion,VERSION_DATA,expectedDamage})');
const cases = require('./solver_profile_cases')(bindings);
if (!Object.hasOwn(cases, caseName)) throw new Error('Unknown case ' + caseName);
const preset = structuredClone(cases[caseName]);
output.case = caseName;
const state = bindings.presetToCardState('profile', preset, { version: 'mom_1.31', origin: 'authored' });
if (haste === 'plain') for (const side of ['a', 'b']) state[side].abilities.haste = false;
output.rosters = Object.keys(bindings.VERSION_DATA).map(version => {
  const n = bindings.rosterRecordsForVersion(version).length;
  return { version, rows: n, squareCells: n * n, fiveSecondBudgetUs: 5e6 / (n * n) };
});
const opts = { version: state.globals.version, isRanged: state.globals.rangedCheck,
  wallOfFire: state.globals.wallOfFire, ...(outputMode === 'means' ? { outputMode } : {}) };
let click, kernels;
function prepare() { return bindings.portResolvePrepared(bindings.portPrepareCards(state.a, state.b, state.globals)); }
function solve() { return bindings.resolveCombat(click.a, click.b, opts); }
function inPhase(label, action) {
  const prior = phase; phase = label;
  try { return action(); } finally { phase = prior; }
}
// Structural storage: unique JS containers, numeric fields and reference slots. A double's
// mathematical payload is 8 bytes; this is not a V8 heap-size prediction. Native source
// contexts and weak caches are deliberately outside the traversed graph.
function graph(root) {
  const seen = new Set();
  const s = { objects: 0, arrays: 0, maps: 0, entries: 0, numbers: 0, slots: 0, stringChars: 0 };
  function visit(v) {
    if (typeof v === 'number') { s.numbers++; return; }
    if (typeof v === 'string') { s.stringChars += v.length; return; }
    if (!v || typeof v !== 'object' || v instanceof WeakMap || v instanceof WeakSet || seen.has(v)) return;
    seen.add(v);
    if (v instanceof Map) {
      s.maps++; s.entries += v.size;
      for (const [k, value] of v) { s.slots += 2; visit(k); visit(value); }
    } else {
      if (Array.isArray(v)) s.arrays++; else s.objects++;
      for (const key of Object.keys(v)) {
        if (['heals', 'context', 'kernels'].includes(key)) continue;
        s.slots++; visit(v[key]);
      }
    }
  }
  visit(root); s.numericPayloadBytes = s.numbers * 8;
  return s;
}
function shape(out) {
  const groups = out?.groups || out?.outcomes?.groups;
  if (!groups) return null;
  const unique = new Set(), states = new Set();
  let branches = 0, expandedDraws = 0, storedDraws = 0;
  for (const g of groups) {
    states.add(g.state);
    for (const b of g.branches) {
      branches++; expandedDraws += b.distribution.length;
      if (!unique.has(b.distribution)) { unique.add(b.distribution); storedDraws += b.distribution.length; }
    }
  }
  return { groups: groups.length, states: states.size, branches, expandedDraws,
    distributions: unique.size, storedDraws };
}
function recordStorage(name, value) {
  if (!active) return;
  const key = phase + ' / ' + name;
  const entry = output.storage[key] ||= { calls: 0, max: {}, sum: {} };
  entry.calls++;
  const metrics = { ...shape(value), ...graph(value) };
  for (const [k, n] of Object.entries(metrics)) {
    entry.max[k] = Math.max(entry.max[k] || 0, n);
    entry.sum[k] = (entry.sum[k] || 0) + n;
  }
}
function wrap(name, callback) {
  const original = globalThis[name];
  if (typeof original !== 'function') throw new Error('Missing function ' + name);
  globalThis[name] = (...args) => callback(original, args);
}
if (mode === 'detail' || mode === 'phases') {
  for (const [builder, label] of [['buildThrownPhase', 'Thrown'], ['buildMeleePhase', 'Melee'],
    ['buildCounterPhase', 'Counterattack'], ['buildAttackerGazePhase', 'Attacker gaze'],
    ['buildDefenderGazePhase', 'Defender gaze'], ['buildWallOfFirePhase', 'Wall of Fire']]) {
    if (typeof globalThis[builder] !== 'function') continue;
    wrap(builder, (original, args) => {
      const result = original(...args);
      if (result) {
        result.profileLabel = label;
        const compute = result.compute;
        result.compute = (...a) => inPhase(label + ' / kernel', () => compute(...a));
      }
      return result;
    });
  }
  wrap('applyDamagePhase', (original, args) => inPhase(args[1].profileLabel + ' / apply', () => {
    if (active) output.boundaries.push({ label: phase + ' entry', paths: args[0].states.size, storage: graph(args[0]) });
    const result = original(...args);
    if (active) output.boundaries.push({ label: phase + ' exit', paths: result.joint.states.size, storage: graph(result.joint) });
    return result;
  }));
  wrap('applySimultaneousPair', (original, args) => inPhase('Terminal integration', () => {
    if (active) output.boundaries.push({ label: phase + ' entry', paths: args[0].states.size, storage: graph(args[0]) });
    return original(...args);
  }));
  wrap('convolveConditionalAttacks', (original, args) => {
    const label = phase.split(' / ')[0];
    const continuation = args[1];
    args[1] = prior => inPhase(label + ' / Haste second kernel', () => continuation(prior));
    return inPhase(label + ' / Haste combine', () => {
      const result = original(...args); if (mode === 'detail') recordStorage('Haste result', result); return result;
    });
  });
  wrap('createCombatKernels', (original, args) => kernels = original(...args));
  for (const name of ['calcTotalDamageDist', 'calcDosLifeStealHealOutcomes', 'assembleTouchOutcomes', 'convolveAttackDistributions',
    'projectPhaseOutcomes', 'buildMeleeTouchOutcome', 'collapseTouchOutcomes']) {
    wrap(name, (original, args) => {
      const result = original(...args); if (mode === 'detail') recordStorage(name, result); return result;
    });
  }
  // Count lazy expansion without materializing it. Generator allocations remain in the
  // original source; the wrapper's own iterator is excluded from allocation counters.
  wrap('conditionalAttackOutcomes', (original, args) => {
    const result = original(...args), iterate = result[Symbol.iterator];
    result[Symbol.iterator] = function* () {
      for (const value of iterate.call(this)) {
        if (active) {
          const key = phase + ' / expanded outcomes';
          output.counters[key] = (output.counters[key] || 0) + 1;
        }
        yield value;
      }
    };
    return result;
  });
}
if (mode === 'phases') {
  const stack = [];
  for (const name of ['resolveSupportedCombat', 'applyDamagePhase', 'applySimultaneousPair',
    'accumulateTerminalPair', 'calcMeleeTouchOutcome', 'cachedCombatAttack',
    'buildMeleeTouchOutcome', 'buildTouchAttack', 'calcDosLifeStealHealOutcomes',
    'assembleTouchOutcomes', 'convolveConditionalAttacks', 'convolveAttackDistributions',
    'collapseTouchOutcomes', 'projectPhaseOutcomes', 'conditionalGroupSummary',
    'applyTargetOutcome', 'mom131CellApplied', 'frontierDamageMean']) {
    wrap(name, (original, args) => {
      if (!active) return original(...args);
      const key = phase + ' / ' + name;
      const row = output.timing[key] ||= { calls: 0, inclusiveMs: 0, exclusiveMs: 0 };
      const frame = { start: performance.now(), child: 0 }; stack.push(frame);
      try { return original(...args); } finally {
        const elapsed = performance.now() - frame.start;
        row.calls++; row.inclusiveMs += elapsed; row.exclusiveMs += elapsed - frame.child;
        stack.pop(); if (stack.length) stack.at(-1).child += elapsed;
      }
    });
  }
}
async function main() {
  click = prepare();
  if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
  output.nativeHaste = { a: click.a.dos.haste, b: click.b.dos.haste };
  const t0 = performance.now(); output.result = solve(); output.coldSolveMs = performance.now() - t0;
  if (mode === 'detail' || mode === 'phases') {
    // Warm native and probability caches, then count exactly one solve with fresh attack caches.
    output.boundaries = []; active = true;
    inPhase('Preparation and query', () => { click = prepare(); });
    // Warm this preparation's Life Steal cache, matching repeated solves of the same cell.
    active = false; if (cache === 'warm') solve(); output.boundaries = []; active = true;
    output.result = inPhase('Resolution setup', solve);
    active = false;
    output.kernelStorage = { attacks: kernels.attacks.size, independent: kernels.independent.size,
      graph: graph({ attacks: kernels.attacks, independent: kernels.independent }) };
    output.sites = [...counts].map(([key, count]) => {
      const split = key.lastIndexOf('|');
      return { phase: key.slice(0, split), ...sites[Number(key.slice(split + 1))], count };
    });
  } else {
    for (let i = 0; i < 3; i++) solve();
    global.gc?.();
    const session = new inspector.Session(); session.connect();
    const post = (method, params = {}) => new Promise((resolve, reject) => session.post(method, params,
      (err, value) => err ? reject(err) : resolve(value)));
    if (mode === 'cpu') { await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 100 }); await post('Profiler.start'); }
    if (mode === 'heap') {
      await post('HeapProfiler.enable');
      await post('HeapProfiler.startSampling', { samplingInterval: 4096,
        includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    }
    const before = process.memoryUsage();
    for (let i = 0; i < (mode === 'heap' ? 1 : repetitions); i++) {
      if (cache === 'fresh') click = prepare();
      const start = performance.now(); output.result = solve(); output.iterations.push(performance.now() - start);
    }
    output.memoryBefore = before; output.memoryAfter = process.memoryUsage();
    if (mode === 'cpu' || mode === 'heap') {
      const { profile } = await post(mode === 'cpu' ? 'Profiler.stop' : 'HeapProfiler.stopSampling');
      const filename = path.join(os.tmpdir(), `matchup-${mode}-${haste}-${outputMode}-${cache}-${Date.now()}.${mode === 'cpu' ? 'cpuprofile' : 'heapprofile'}`);
      fs.writeFileSync(filename, JSON.stringify(profile)); output.profileFile = filename;
    }
    session.disconnect();
    global.gc?.(); output.memoryAfterGC = process.memoryUsage();
    if (mode === 'timing') {
      output.preparationAndQueryMs = [];
      for (let i = 0; i < 7; i++) { const start = performance.now(); prepare(); output.preparationAndQueryMs.push(performance.now() - start); }
    }
  }
  // Keep every published distribution, including its array offset, in the reference artifact.
  if (outputMode === 'full') output.fullReference = JSON.parse(JSON.stringify(output.result,
    (key, value) => Array.isArray(value) && Object.hasOwn(value, 'offset')
      ? { offset: value.offset, values: [...value] } : value));
  if (outputMode === 'full') output.result = { meanDmgToA: bindings.expectedDamage(output.result.totalDmgToA),
    meanDmgToB: bindings.expectedDamage(output.result.totalDmgToB), phases: output.result.phases?.map(p => p.label) };
  const filename = path.join(os.tmpdir(), `matchup-${mode}-${haste}-${outputMode}-${cache}-${Date.now()}.json`);
  fs.writeFileSync(filename, JSON.stringify(output, null, 2));
  console.log(JSON.stringify({ ...output, sites: output.sites ? `${output.sites.length} rows in ${filename}` : undefined,
    storage: undefined, fullReference: output.fullReference ? 'See artifact' : undefined,
    healingFigures: output.healingFigures.length, boundaries: output.boundaries, filename }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
