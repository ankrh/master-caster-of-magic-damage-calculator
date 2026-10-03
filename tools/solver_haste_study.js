// INSTRUMENT: isolated Haste aggregation/healing prototype and measurements; read by solver-study maintainers.
'use strict';
// node --expose-gc tools/solver_haste_study.js baseline|prototype fresh|repeated|cross [case] means|full [count]
// F603_COUNTERS=1 measures logical construction/cache counts (diagnostic timings only).
// F603_HEAP=1 samples allocations, including collected objects (diagnostic timings only).
// Fresh means fresh prepared native sources with process-wide probability kernels warmed.
// Cross always uses the shared sequence setup's three opponents, then repeats modulo three.
const vm = require('vm');
const { performance } = require('perf_hooks');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Install only after loading calculator sources into this realm. No shipped source is edited.
// The cache is source-scoped: native rebuild inputs cannot be shared across prepared units.
function install({ prototype = true, healingLimit = 65536, measure = true } = {}) {
  const originalCombine = globalThis.convolveConditionalAttacks;
  const originalHeal = globalThis.mom131CellLifeStealHeal;
  const stats = { pairVisits: 0, retainedBranches: 0, intermediateBranchObjects: 0,
    healCalls: 0, healMisses: 0, healHits: 0, peakHealingEntriesPerSource: 0,
    healingEntryInsertions: 0, healingEvictions: 0 };
  const caches = new WeakMap();
  const stateKey = vm.runInThisContext('mom131CellStateKey');
  globalThis.mom131CellLifeStealHeal = (state, amount) => {
    if (measure) stats.healCalls++;
    if (!prototype || !state.heals) { if (measure) stats.healMisses++; return originalHeal(state, amount); }
    let cache = caches.get(state.heals);
    if (!cache) { cache = new Map(); caches.set(state.heals, cache); }
    const key = stateKey(state) + '|' + amount;
    if (cache.has(key)) { if (measure) stats.healHits++; return cache.get(key); }
    if (measure) stats.healMisses++;
    const result = originalHeal(state, amount);
    if (cache.size >= healingLimit) { cache.delete(cache.keys().next().value); if (measure) stats.healingEvictions++; }
    cache.set(key, result);
    if (measure) {
      stats.healingEntryInsertions++;
      stats.peakHealingEntriesPerSource = Math.max(stats.peakHealingEntriesPerSource, cache.size);
    }
    return result;
  };
  if (prototype) {
    const makeCombine = vm.runInThisContext(`(stats => function(first, continuation, kernels) {
      const groups = new Map();
      const cache = kernels?.convolutions || new WeakMap();
      for (const prior of first.groups) {
        const next = continuation(prior);
        for (const after of next.groups) {
          const key = mom131CellStateKey(after.state) + '|' + (prior.figures === undefined ? '' : prior.figures);
          let group = groups.get(key);
          if (group && group.state.heals !== after.state.heals) throw new Error('Mixed healing sources');
          if (!group) {
            group = {state: after.state, figures: prior.figures, byDistribution: new Map()};
            groups.set(key, group);
          }
          for (const a of prior.branches) for (const b of after.branches) {
            if (stats) stats.pairVisits++;
            let bySecond = cache.get(a.distribution);
            if (!bySecond) { bySecond = new WeakMap(); cache.set(a.distribution, bySecond); }
            let distribution = bySecond.get(b.distribution);
            if (!distribution) {
              distribution = convolveAttackDistributions(a.distribution, b.distribution, !!kernels?.meansOnly);
              bySecond.set(b.distribution, distribution);
            }
            let shifts = group.byDistribution.get(distribution);
            if (!shifts) { shifts = new Map(); group.byDistribution.set(distribution, shifts); }
            const sum = addAttackMetrics(a.shift, b.shift);
            sum.probability = a.probability * b.probability;
            addTouchOutcome(shifts, sum, !!kernels?.meansOnly);
          }
        }
      }
      const result = [];
      for (const group of groups.values()) {
        const branches = [];
        for (const [distribution, shifts] of group.byDistribution) for (const shift of shifts.values()) {
          const {probability, ...metrics} = shift;
          branches.push({probability, shift: metrics, distribution});
          if (stats) stats.retainedBranches++;
        }
        result.push({state: group.state, figures: group.figures, branches});
      }
      return conditionalAttackOutcomes(result);
    })`);
    globalThis.convolveConditionalAttacks = makeCombine(measure ? stats : null);
  } else if (measure) {
    globalThis.convolveConditionalAttacks = (first, continuation, kernels) => {
      const out = originalCombine(first, prior => {
        const next = continuation(prior);
        for (const after of next.groups) {
          const count = prior.branches.length * after.branches.length;
          stats.pairVisits += count; stats.intermediateBranchObjects += count;
        }
        return next;
      }, kernels);
      for (const group of out.groups) stats.retainedBranches += group.branches.length;
      return out;
    };
  }
  if (!prototype && !measure) globalThis.mom131CellLifeStealHeal = originalHeal;
  return { stats, reset() { for (const key of Object.keys(stats)) stats[key] = 0; },
    restore() { globalThis.convolveConditionalAttacks = originalCombine; globalThis.mom131CellLifeStealHeal = originalHeal; } };
}

async function main() {
  const [variant = 'prototype', condition = 'fresh', caseName = 'spearmenHasteWraith', outputMode = 'means', countText = '5'] = process.argv.slice(2);
  const count = Number(countText);
  if (!['baseline', 'prototype'].includes(variant) || !['fresh', 'repeated', 'cross'].includes(condition)
      || !['means', 'full'].includes(outputMode) || !Number.isInteger(count) || count < 1) throw new Error('Invalid arguments');
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})');
  const cases = require('./solver_profile_cases')(realm);
  if (!cases[caseName]) throw new Error('Unknown case ' + caseName);
  const measure = process.env.F603_COUNTERS === '1';
  const hooks = install({ prototype: variant === 'prototype', measure });
  const prepare = () => {
    const state = realm.presetToCardState('haste-study', structuredClone(cases[caseName]), {version: 'mom_1.31', origin: 'authored'});
    const click = realm.portResolvePrepared(realm.portPrepareCards(state.a, state.b, state.globals));
    if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
    return {...click, options: {version: 'mom_1.31', isRanged: state.globals.rangedCheck,
      wallOfFire: state.globals.wallOfFire, chaosConjunction: state.globals.chaosConjunction}};
  };
  const solve = click => realm.resolveCombat(click.a, click.b, {...click.options, ...(outputMode === 'means' ? {outputMode} : {})});
  const cells = [prepare(), prepare(), prepare()];
  const sequence = condition === 'cross' ? require('./solver_sequence_setup')(realm) : null;
  for (let i = 0; i < 3; i++) solve(cells[0]);
  hooks.reset(); global.gc?.();
  let session;
  const post = (method, params = {}) => new Promise((resolve, reject) => session.post(method, params,
    (error, value) => error ? reject(error) : resolve(value)));
  if (process.env.F603_HEAP === '1') {
    session = new (require('inspector').Session)(); session.connect();
    await post('HeapProfiler.enable');
    await post('HeapProfiler.startSampling', {samplingInterval: 4096,
      includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
  }
  const before = process.memoryUsage();
  const timings = [], results = []; let result;
  for (let i = 0; i < count; i++) {
    const cell = condition === 'fresh' ? prepare() : condition === 'cross' ? sequence.click(i % 3) : cells[0];
    const start = performance.now(); result = solve(cell); timings.push(performance.now() - start);
    if (outputMode === 'means') results.push({opponent: sequence?.names[i % 3] || caseName,
      meanDmgToA: result.meanDmgToA, meanDmgToB: result.meanDmgToB});
  }
  const after = process.memoryUsage(); global.gc?.();
  let sampledAllocatedBytes;
  if (session) {
    const {profile} = await post('HeapProfiler.stopSampling');
    sampledAllocatedBytes = profile.samples.reduce((sum, sample) => sum + sample.size, 0);
    session.disconnect();
  }
  const report = {variant, condition, caseName, outputMode, timings, results,
    stats: measure ? hooks.stats : undefined,
    sampledAllocatedBytes, memory: {before, after, afterGC: process.memoryUsage()}, result};
  const file = path.join(os.tmpdir(), `solver-haste-${variant}-${condition}-${caseName}-${outputMode}-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(report, (key, value) => Array.isArray(value) && Object.hasOwn(value, 'offset')
    ? {offset: value.offset, values: [...value]} : value, 2));
  console.log(JSON.stringify({...report, result: undefined, file}));
}
module.exports = { install };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
