// INSTRUMENT: packed exact-composition storage experiment; read by solver-study maintainers.
'use strict';
// node --expose-gc tools/solver_storage_study.js combined|packed case means|full count
// F604_HEAP=1 enables sampled cumulative allocation; those timings are diagnostic only.
// node tools/solver_storage_study.js parity reports differences without asserting equivalence.
const vm = require('vm');

function storageExperiment(initialCapacity, measure) {
  const original = convolveConditionalAttacks;
  const metrics = ATTACK_OUTCOME_METRICS;
  const riders = TOUCH_RIDER_KEYS, sources = SOURCE_RIDER_KEYS;
  const width = metrics.length + riders.length + sources.length;
  const stride = width + 4; // probability, collision link, first-outcome rider masks
  const pool = [];
  const stats = {pairs: 0, retained: 0, growths: 0, peakRows: 0, peakCapacity: 0, bufferBytes: 0};
  function acquire() {
    let arena = pool.find(value => !value.busy);
    if (!arena) { arena = {data: new Float64Array(initialCapacity * stride), scratch: new Float64Array(width), capacity: initialCapacity}; pool.push(arena); }
    arena.busy = true; arena.used = 0;
    return arena;
  }
  function capacity(arena) {
    if (arena.used === arena.capacity) {
      arena.capacity *= 2;
      const data = new Float64Array(arena.capacity * stride); data.set(arena.data); arena.data = data;
      if (measure) stats.growths++;
    }
  }
  convolveConditionalAttacks = function(first, continuation, kernels) {
    const arena = acquire(), groups = new Map(), stateIds = new Map(), identityIds = new WeakMap();
    const cache = kernels?.convolutions || new WeakMap();
    const means = !!kernels?.meansOnly, dimensions = means ? 4 : width;
    const scratch = arena.scratch;
    function stateId(state) {
      let id = identityIds.get(state);
      if (id === undefined) {
        const key = mom131CellStateKey(state);
        id = stateIds.get(key);
        if (id === undefined) { id = stateIds.size; stateIds.set(key, id); }
        identityIds.set(state, id);
      }
      return id;
    }
    try {
      for (const prior of first.groups) {
        const next = continuation(prior);
        for (const after of next.groups) {
          const id = stateId(after.state);
          let byFigures = groups.get(id);
          if (!byFigures) { byFigures = new Map(); groups.set(id, byFigures); }
          let group = byFigures.get(prior.figures);
          if (!group) { group = {state: after.state, figures: prior.figures, distributions: new Map()}; byFigures.set(prior.figures, group); }
          if (group.state.heals !== after.state.heals) throw new Error('Mixed healing sources');
          for (const a of prior.branches) for (const b of after.branches) {
            if (measure) stats.pairs++;
            let second = cache.get(a.distribution);
            if (!second) { second = new WeakMap(); cache.set(a.distribution, second); }
            let distribution = second.get(b.distribution);
            if (!distribution) {
              distribution = convolveAttackDistributions(a.distribution, b.distribution, means);
              second.set(b.distribution, distribution);
            }
            const probability = a.probability * b.probability;
            if (!(probability > 0)) continue;
            let bucket = group.distributions.get(distribution);
            if (!bucket) { bucket = {heads: new Map(), rows: []}; group.distributions.set(distribution, bucket); }
            let k = 0;
            for (const key of metrics) scratch[k++] = (a.shift[key] || 0) + (b.shift[key] || 0);
            if (!means) {
              for (const key of riders) scratch[k++] = (a.shift.riders?.[key] || 0) + (b.shift.riders?.[key] || 0);
              for (const key of sources) scratch[k++] = (a.shift.sourceRiders?.[key] || 0) + (b.shift.sourceRiders?.[key] || 0);
            }
            // Hash only selects candidates. Every original scalar is compared exactly;
            // no numeric key packing or narrowing changes signed-word boundary inputs.
            let hash = 2166136261;
            for (let j = 0; j < dimensions; j++) hash = Math.imul(hash ^ scratch[j], 16777619);
            let row = bucket.heads.get(hash), found = false;
            while (row !== undefined && row !== -1) {
              const offset = row * stride;
              let same = true;
              for (let j = 0; j < dimensions; j++) if (arena.data[offset + j] !== scratch[j]) { same = false; break; }
              if (same) { arena.data[offset + width] += probability; found = true; break; }
              row = arena.data[offset + width + 1];
            }
            if (found) continue;
            capacity(arena); row = arena.used++;
            const offset = row * stride;
            arena.data.set(scratch, offset);
            arena.data[offset + width] = probability;
            arena.data[offset + width + 1] = bucket.heads.get(hash) ?? -1;
            arena.data[offset + width + 2] = riders.reduce((mask, key, j) => mask | ((Object.hasOwn(a.shift.riders || {}, key) || Object.hasOwn(b.shift.riders || {}, key)) ? 2 ** j : 0), 0);
            arena.data[offset + width + 3] = sources.reduce((mask, key, j) => mask | ((Object.hasOwn(a.shift.sourceRiders || {}, key) || Object.hasOwn(b.shift.sourceRiders || {}, key)) ? 2 ** j : 0), 0);
            bucket.heads.set(hash, row); bucket.rows.push(row);
          }
        }
      }
      const result = [];
      for (const byFigures of groups.values()) for (const group of byFigures.values()) {
        const branches = [];
        for (const [distribution, bucket] of group.distributions) for (const row of bucket.rows) {
          const offset = row * stride, shift = {riders: {}, sourceRiders: {}};
          metrics.forEach((key, j) => { shift[key] = arena.data[offset + j]; });
          riders.forEach((key, j) => { if (arena.data[offset + width + 2] & 2 ** j) shift.riders[key] = arena.data[offset + metrics.length + j]; });
          sources.forEach((key, j) => { if (arena.data[offset + width + 3] & 2 ** j) shift.sourceRiders[key] = arena.data[offset + metrics.length + riders.length + j]; });
          branches.push({probability: arena.data[offset + width], shift, distribution});
        }
        result.push({state: group.state, figures: group.figures, branches});
      }
      if (measure) { stats.retained += arena.used; stats.peakRows = Math.max(stats.peakRows, arena.used); }
      return conditionalAttackOutcomes(result);
    } finally {
      arena.busy = false;
      stats.peakCapacity = Math.max(stats.peakCapacity, ...pool.map(value => value.capacity));
      stats.bufferBytes = pool.reduce((sum, value) => sum + value.data.byteLength + value.scratch.byteLength, 0);
    }
  };
  return {stats, reset() { for (const key of ['pairs', 'retained', 'growths', 'peakRows']) stats[key] = 0; },
    restore() { convolveConditionalAttacks = original; }};
}

function install({initialCapacity = 1024, measure = false} = {}) {
  if (!Number.isSafeInteger(initialCapacity) || initialCapacity < 1) throw new Error('Invalid capacity');
  return vm.runInThisContext(`(${storageExperiment.toString()})(${initialCapacity},${!!measure})`);
}

async function main() {
  const [variant = 'packed', name = 'spearmenHasteWraith', mode = 'means', countText = '5'] = process.argv.slice(2);
  if (variant === 'parity') return parity();
  if (!['combined', 'packed'].includes(variant) || !['means', 'full'].includes(mode)) throw new Error('Invalid variant/mode');
  const count = +countText;
  if (!Number.isInteger(count) || count < 1) throw new Error('Invalid count');
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})');
  const cases = require('./solver_profile_cases')(realm);
  if (!cases[name]) throw new Error('Unknown case');
  require('./solver_terminal_study').install();
  require('./solver_haste_study').install({prototype: true, measure: false});
  const hooks = variant === 'packed' ? install({measure: process.env.F604_COUNTERS === '1'}) : null;
  const prepare = () => {
    const card = realm.presetToCardState('storage-study', structuredClone(cases[name]), {version: 'mom_1.31', origin: 'authored'});
    const click = realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
    if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
    return {click, options: {...card.globals, version: 'mom_1.31', isRanged: card.globals.rangedCheck, ...(mode === 'means' ? {outputMode: mode} : {})}};
  };
  const solve = input => realm.resolveCombat(input.click.a, input.click.b, input.options);
  solve(prepare()); solve(prepare()); hooks?.reset(); global.gc?.();
  let session;
  const post = (method, params = {}) => new Promise((resolve, reject) => session.post(method, params, (error, value) => error ? reject(error) : resolve(value)));
  if (process.env.F604_HEAP === '1') {
    session = new (require('inspector').Session)(); session.connect();
    await post('HeapProfiler.enable');
    await post('HeapProfiler.startSampling', {samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
  }
  const before = process.memoryUsage(), timings = []; let result;
  for (let i = 0; i < count; i++) { const input = prepare(), start = performance.now(); result = solve(input); timings.push(performance.now() - start); }
  const after = process.memoryUsage(); global.gc?.();
  let sampledAllocatedBytes;
  if (session) { const {profile} = await post('HeapProfiler.stopSampling'); sampledAllocatedBytes = profile.samples.reduce((sum, sample) => sum + sample.size, 0); session.disconnect(); }
  const report = {variant, name, mode, timings, stats: hooks?.stats, sampledAllocatedBytes, memory: {before, after, afterGC: process.memoryUsage()}, result};
  const path = require('path'), fs = require('fs');
  const file = path.join(require('os').tmpdir(), `solver-storage-${variant}-${name}-${mode}-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(report, (key, value) => Array.isArray(value) && Object.hasOwn(value, 'offset') ? {offset: value.offset, values: [...value]} : value, 2));
  console.log(JSON.stringify({...report, result: undefined, file}));
}
function parity() {
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})');
  const cases = require('./solver_profile_cases')(realm);
  require('./solver_terminal_study').install();
  require('./solver_haste_study').install({prototype: true, measure: false});
  const rows = [];
  for (const name of Object.keys(cases).filter(name => name !== 'customHeavyLifeSteal')) {
    for (const mode of ['means', 'full']) {
      const solve = () => {
        const card = realm.presetToCardState('storage-parity', structuredClone(cases[name]), {version: 'mom_1.31', origin: 'authored'});
        const click = realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
        return realm.resolveCombat(click.a, click.b, {...card.globals, version: 'mom_1.31', isRanged: card.globals.rangedCheck, ...(mode === 'means' ? {outputMode: mode} : {})});
      };
      const before = solve(), hook = install();
      let after;
      try { after = solve(); } finally { hook.restore(); }
      const result = {name, mode, maxNumericDifference: 0, numericValues: 0, shapeDifferences: [], nonNumericDifferences: []};
      function compare(a, b, path) {
        if (typeof a === 'number' && typeof b === 'number') {
          result.numericValues++; result.maxNumericDifference = Math.max(result.maxNumericDifference, Math.abs(a - b)); return;
        }
        if (a && b && typeof a === 'object' && typeof b === 'object') {
          const aa = Object.keys(a), bb = Object.keys(b);
          if (aa.slice().sort().join('|') !== bb.slice().sort().join('|')) result.shapeDifferences.push(path);
          for (const key of aa) compare(a[key], b[key], path + '.' + key);
        } else if (a !== b) result.nonNumericDifferences.push(path);
      }
      compare(before, after, 'result'); rows.push(result); console.log(JSON.stringify(result));
    }
  }
  return rows;
}
module.exports = {install};
if (require.main === module) main().catch(error => {console.error(error); process.exitCode = 1;});
