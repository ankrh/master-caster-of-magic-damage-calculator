// INSTRUMENT: isolated native-roll sampling and convergence inputs; read by solver-study maintainers.
'use strict';
// node --expose-gc tools/solver_sampled_study.js [case] [samples] [seed] [means|full] [exact|sample] [heap]
// No Calculator source is changed. Samples run the shipped phase/record pipeline with singleton
// random outcomes. This is a reference prototype, not an optimized matrix implementation.
const vm = require('vm');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {performance} = require('perf_hooks');
const {presetSourceFiles, repoRoot} = require('./calculator_sources');

// Executed inside a dedicated VM (or this process's realm for the CLI benchmark).
function installSampledRolls() {
  let seed = 0;
  let draws = 0;
  function randomWord() {
    // Mulberry32 is a reproducible study PRNG, not the executable's LFSR. Native dice use
    // the same uniform 9-bit-word model as the exact solver: d10's low faces are heavier.
    seed = (seed + 0x6D2B79F5) >>> 0;
    let x = seed;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    draws++;
    return ((x ^ (x >>> 14)) >>> 0) >>> 23;
  }
  function bernoulli(p) {
    if (!Number.isFinite(p) || p < 0 || p > 1 || !Number.isInteger(p * 512)) {
      throw new Error('Sampled study requires native 512-word probability: ' + p);
    }
    return randomWord() < p * 512 ? 1 : 0;
  }
  function count(n, p) {
    if (!Number.isInteger(n) || n < 0) throw new Error('Invalid sampled die count ' + n);
    let total = 0;
    for (let i = 0; i < n; i++) total += bernoulli(p);
    return total;
  }
  function point(value) {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid sample ' + value);
    const result = new Array(value + 1).fill(0);
    result[value] = 1;
    return result;
  }
  const exactContext = dosClickContext;
  dosClickContext = function(a, b, ranged, chains) {
    const context = exactContext(a, b, ranged, chains);
    if (ranged || context.aGaze || context.bGaze || context.wallOfFire || context.aFear
        || Object.values(context.aImm).some(Boolean) || Object.values(context.bImm).some(Boolean)) {
      throw new Error('Sampled study supports melee/thrown, Haste, native touch/healing; '
        + 'ranged, gaze, spells and active attacker Fear are outside its audited subset.');
    }
    return context;
  };
  // A stochastic attack is never memoized. Deterministic native healing transitions remain
  // cached: identical record + drain must still produce the identical next native record.
  cachedCombatAttack = (_spec, _name, _args, compute) => compute();
  binomialPMF = (n, p) => {
    const result = new Array(n + 1).fill(0);
    result[count(n, p)] = 1;
    return result;
  };
  calcTotalDamageDist = (figures, attack, hit, defense, block, hp, invulnerability, blur) => {
    // A Haste thrown repeat reuses the distribution object. Retain a roll plan and draw
    // afresh at each buildTouchAttack consumption, never reuse a sampled first strike.
    const plan = [1];
    plan.sample = () => {
      if (!(hp > 0)) throw new Error('Sampled overflow needs positive target HP');
      let damage = 0;
      for (let figure = 0; figure < figures; figure++) {
        let hits = count(attack, hit);
        // Match blurSurvivingDist's 1.31 success-skips-next-roll bug, not independent thinning.
        if (blur) for (let i = 0; i < hits; i++) if (bernoulli(blur)) hits--;
        while (hits > 0) {
          const net = Math.max(0, hits - count(defense, block) - (invulnerability || 0));
          if (net < hp) { damage += net; break; }
          damage += hp;
          hits = net - hp;
        }
      }
      return point(damage);
    };
    return plan;
  };
  const nativeTouch = buildTouchAttack;
  buildTouchAttack = (dist, figures, spec) => nativeTouch(dist.sample ? dist.sample() : dist,
    figures, spec);
  calcDosLifeStealHealOutcomes = (figures, resistance, modifier, initial) => {
    let state = initial, rawDrain = 0, healedDamage = 0;
    for (let figure = 0; figure < Math.max(0, figures); figure++) {
      const raw = Math.max(0, randomWord() % 10 + 1 - resistance - modifier);
      const healed = mom131CellLifeStealHeal(state, raw);
      state = healed.state;
      rawDrain += raw;
      healedDamage += healed.healedDamage;
    }
    return [{probability: 1, state, rawDrain, healedDamage}];
  };
  return {
    reseed(value) {
      if (!Number.isInteger(value) || value < 0 || value > 0xFFFFFFFF) throw new Error('Invalid seed');
      seed = value >>> 0;
      draws = 0;
    },
    get draws() { return draws; },
  };
}

function createStudy({ownRealm = false} = {}) {
  const realm = ownRealm ? null : vm.createContext({console});
  const evaluate = source => ownRealm ? vm.runInThisContext(source) : vm.runInContext(source, realm);
  for (const file of presetSourceFiles()) evaluate(fs.readFileSync(path.join(repoRoot, file), 'utf8'));
  const bindings = evaluate('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,expectedDamage,remainingUnitState})');
  const cases = require('./solver_profile_cases')(bindings);
  let random = null;
  return {
    cases: Object.keys(cases),
    prepare(nameOrPreset) {
      const preset = typeof nameOrPreset === 'string' ? cases[nameOrPreset] : nameOrPreset;
      if (!preset) throw new Error('Unknown sample case ' + nameOrPreset);
      const state = bindings.presetToCardState('sample-study', preset, {version:'mom_1.31', origin:'authored'});
      const click = bindings.portResolvePrepared(bindings.portPrepareCards(state.a, state.b, state.globals));
      if (click.unsupported) throw new Error(JSON.stringify(click.unsupported));
      return {click, options: {version:state.globals.version}, state,
        totalHP:[bindings.remainingUnitState(click.a).totalHP, bindings.remainingUnitState(click.b).totalHP]};
    },
    exact(prepared, full = false) {
      if (random) throw new Error('Use a separate study realm for exact comparisons after sampling');
      return bindings.resolveCombat(prepared.click.a, prepared.click.b,
        {...prepared.options, ...(full ? {} : {outputMode:'means'})});
    },
    sample(prepared, {samples = 10000, seed = 1, full = false, retain = false} = {}) {
      if (!Number.isSafeInteger(samples) || samples < 1) throw new Error('Invalid sample count');
      if (!random) random = evaluate('(' + installSampledRolls.toString() + ')()');
      random.reseed(seed);
      const moments = [{sum:0, sumSquares:0}, {sum:0, sumSquares:0}];
      const totals = [new Map(), new Map()];
      let sumProduct = 0;
      const raw = retain ? [new Float64Array(samples), new Float64Array(samples)] : null;
      const metrics = {};
      function collect(value, key) {
        if (Array.isArray(value) && value.every(item => typeof item === 'number')) {
          const entry = metrics[key] || (metrics[key] = {histogram:{}});
          for (let i = 0; i < value.length; i++) if (value[i]) {
            const bin = i + (value.offset || 0);
            entry.histogram[bin] = (entry.histogram[bin] || 0) + value[i];
          }
        } else if (typeof value === 'number') {
          const entry = metrics[key] || (metrics[key] = {sum:0});
          entry.sum += value;
        } else if (value && typeof value === 'object') {
          for (const [field, child] of Object.entries(value)) collect(child, key ? key + '.' + field : field);
        }
      }
      if (global.gc) global.gc();
      const before = process.memoryUsage();
      const start = performance.now();
      let result;
      for (let i = 0; i < samples; i++) {
        result = bindings.resolveCombat(prepared.click.a, prepared.click.b,
          {...prepared.options, ...(full ? {} : {outputMode:'means'})});
        if (result.unsupported) throw new Error(JSON.stringify(result.unsupported));
        const values = full ? [bindings.expectedDamage(result.totalDmgToA), bindings.expectedDamage(result.totalDmgToB)]
          : [result.meanDmgToA, result.meanDmgToB];
        for (let side = 0; side < 2; side++) {
          const value = values[side];
          if (!Number.isSafeInteger(value)) throw new Error('Sample pipeline retained non-singleton damage: ' + value);
          moments[side].sum += value;
          moments[side].sumSquares += value * value;
          totals[side].set(value, (totals[side].get(value) || 0) + 1);
          if (raw) raw[side][i] = value;
        }
        sumProduct += values[0] * values[1];
        if (full) collect(result, '');
      }
      const elapsedMs = performance.now() - start;
      const after = process.memoryUsage();
      const stats = moments.map(({sum, sumSquares}) => ({mean:sum / samples,
        variance:samples > 1 ? Math.max(0, (sumSquares - sum * sum / samples) / (samples - 1)) : null}));
      for (const entry of Object.values(metrics)) {
        if (entry.histogram) for (const bin of Object.keys(entry.histogram)) entry.histogram[bin] /= samples;
        else { entry.mean = entry.sum / samples; delete entry.sum; }
      }
      return {samples, seed, full, stats, totalHP:prepared.totalHP,
        covariance:samples > 1 ? (sumProduct - moments[0].sum * moments[1].sum / samples) / (samples - 1) : null,
        remainingHP:[result.aRemHP,result.bRemHP],
        totals:totals.map(hist => Object.fromEntries([...hist].sort((a,b) => a[0]-b[0]).map(([bin,n]) => [bin,n/samples]))),
        elapsedMs, samplesPerSecond:samples * 1000 / elapsedMs, randomWords:random.draws,
        memory:{before, after, heapDeltaBytes:after.heapUsed-before.heapUsed,
          retainedSampleBytes:raw ? raw[0].byteLength + raw[1].byteLength : 0,
          note:'Heap delta is retained plus uncollected heap, not allocation volume.'},
        ...(full ? {metrics} : {}), ...(raw ? {raw} : {})};
    },
  };
}

async function sampleWithAllocationProfile(study, prepared, options) {
  const session = new (require('inspector').Session)();
  session.connect();
  const post = (method, params = {}) => new Promise((resolve, reject) =>
    session.post(method, params, (error, result) => error ? reject(error) : resolve(result)));
  try {
    await post('HeapProfiler.startSampling', {samplingInterval:32768,
      includeObjectsCollectedByMajorGC:true, includeObjectsCollectedByMinorGC:true});
    const result = study.sample(prepared, options);
    const {profile} = await post('HeapProfiler.stopSampling');
    const bytes = node => node.selfSize + node.children.reduce((sum, child) => sum + bytes(child), 0);
    result.allocation = {estimatedBytes:bytes(profile.head),
      estimatedBytesPerSample:bytes(profile.head) / result.samples,
      note:'V8 statistical allocation sampling includes collected objects; timing includes profiler overhead.'};
    return result;
  } finally { session.disconnect(); }
}

module.exports = {createStudy, sampleWithAllocationProfile};
async function main() {
  const [caseName = 'spearmenHasteWraith', count = '10000', seed = '1', mode = 'means', comparison = 'sample', allocation] = process.argv.slice(2);
  if (!['means','full'].includes(mode) || !['sample','exact'].includes(comparison)) throw new Error('Invalid study mode');
  if (allocation !== undefined && allocation !== 'heap') throw new Error('Invalid allocation option');
  const study = createStudy({ownRealm:true});
  const prepared = study.prepare(caseName);
  const exact = comparison === 'exact' ? study.exact(prepared, mode === 'full') : null;
  const options = {samples:Number(count), seed:Number(seed), full:mode === 'full'};
  const result = allocation ? await sampleWithAllocationProfile(study, prepared, options)
    : study.sample(prepared, options);
  const output = {caseName, node:process.version, cpu:os.cpus()[0].model, exact, ...result};
  const outputPath = path.join(os.tmpdir(), `solver-sample-${caseName}-${seed}-${mode}-${Date.now()}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(JSON.stringify({outputPath, ...Object.fromEntries(Object.entries(output).filter(([key]) => !['metrics','totals','exact'].includes(key)))}));
}
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
