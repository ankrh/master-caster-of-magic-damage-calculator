// INSTRUMENT: factored terminal expectation experiment; read by solver-study maintainers.
'use strict';
// node tools/solver_terminal_study.js [case] [repetitions]
// Installs only into a loaded VM. Full output delegates unchanged to the shipped solver.
const vm = require('vm');

function terminalExperiment() {
  const original = accumulateTerminalPair;
  let counting = false;
  const stats = { branches: 0, expectationDraws: 0, expectationCacheHits: 0,
    nativeValidations: 0, validationCacheHits: 0, terminalCalls: 0 };
  accumulateTerminalPair = function(result, joint, path, counterOut, nextStrike, capA) {
    if (!joint.means) return original(result, joint, path, counterOut, nextStrike, capA);
    if (counting) stats.terminalCalls++;
    // Cache lifetime is one terminal frontier path, so its conditional histories and
    // pending words cannot be confused with those of any other path or solve.
    const expectations = { a: new WeakMap(), b: new WeakMap() };
    const validations = new WeakMap();
    const massCache = new WeakMap();
    function mass(distribution) {
      let value = massCache.get(distribution);
      if (value === undefined) {
        value = distribution.reduce((sum, draw) => sum + draw.probability, 0);
        massCache.set(distribution, value);
      }
      return value;
    }
    function groupMass(group) {
      let value = 0;
      for (const branch of group.branches) value += branch.probability * mass(branch.distribution);
      return value;
    }
    function validate(state, branch) {
      let byDistribution = validations.get(state);
      if (!byDistribution) { byDistribution = new WeakMap(); validations.set(state, byDistribution); }
      let shifts = byDistribution.get(branch.distribution);
      if (!shifts) { shifts = new Set(); byDistribution.set(branch.distribution, shifts); }
      const shift = branch.shift;
      const key = [shift.damage || 0, shift.normalDamage || 0,
        shift.undeadDamage || 0, shift.irrecoverableDamage || 0].join('|');
      if (shifts.has(key)) { if (counting) stats.validationCacheHits++; return; }
      // Keep the actual native application, including its support-gap and narrowing
      // behavior. Only redundant applications with identical input are eliminated.
      const incoming = {};
      for (const draw of branch.distribution) {
        for (const metric of ['damage', 'normalDamage', 'undeadDamage', 'irrecoverableDamage']) {
          incoming[metric] = (draw[metric] || 0) + (shift[metric] || 0);
        }
        mom131CellApplied(applyOutcomeDamageToState(state, incoming));
        if (counting) stats.nativeValidations++;
      }
      shifts.add(key);
    }
    function expectation(side, state, branch) {
      if (counting) stats.branches++;
      let cache = expectations[side].get(branch.distribution);
      if (!cache) { cache = new Map(); expectations[side].set(branch.distribution, cache); }
      const shift = branch.shift;
      const pending = state.pending;
      const key = [...pending, shift.damage || 0, shift.normalDamage || 0,
        shift.undeadDamage || 0, shift.irrecoverableDamage || 0].join('|');
      if (cache.has(key)) { if (counting) stats.expectationCacheHits++; return cache.get(key); }
      const cap = joint.caps[side];
      const history = path.histories[side === 'a' ? 0 : 1];
      const prior = path[side + 'DamageTaken'];
      const before = pending[0] + pending[1] + pending[2];
      let mean = 0;
      for (const draw of branch.distribution) {
        if (counting) stats.expectationDraws++;
        const normal = (draw.normalDamage || 0) + (shift.normalDamage || 0);
        const undead = (draw.undeadDamage || 0) + (shift.undeadDamage || 0);
        const irrecoverable = (draw.irrecoverableDamage || 0) + (shift.irrecoverableDamage || 0);
        if (normal + undead + irrecoverable !== (draw.damage || 0) + (shift.damage || 0)) {
          throw new Error('Terminal study: damage categories do not sum to damage');
        }
        const delta = mom131AttackWord(pending[0] + normal)
          + mom131AttackWord(pending[1] + undead)
          + mom131AttackWord(pending[2] + irrecoverable) - before;
        if (typeof history === 'number') {
          mean += draw.probability * path.probability * shownDamage(history + prior + delta, cap);
        } else for (const [value, weight] of history) {
          mean += draw.probability * weight * path.historyWeight * shownDamage(value + prior + delta, cap);
        }
      }
      cache.set(key, mean);
      return mean;
    }
    const counterOutcomes = outcomePaths(counterOut, path.bState);
    for (const counterGroup of phaseStateGroups(counterOutcomes).groups) {
      const counterMass = groupMass(counterGroup);
      if (!(counterMass > 0)) continue;
      const strikeOutcomes = outcomePaths(nextStrike(counterGroup.state), path.aState);
      let strikeMass = 0;
      for (const strikeGroup of strikeOutcomes.groups) {
        strikeMass += groupMass(strikeGroup);
        if (strikeGroup.state.record.hits === 0) {
          for (const branch of counterGroup.branches) validate(strikeGroup.state, branch);
        }
        for (const branch of strikeGroup.branches) {
          validate(counterGroup.state, branch);
          result.means.b += counterMass * branch.probability * expectation('b', counterGroup.state, branch);
        }
      }
      for (const branch of counterGroup.branches) {
        result.means.a += strikeMass * branch.probability * expectation('a', path.aState, branch);
      }
    }
  };
  return { stats, setCounting(value) { counting = !!value; }, restore() { accumulateTerminalPair = original; } };
}

function install(evaluate = source => vm.runInThisContext(source)) {
  return evaluate(`(${terminalExperiment.toString()})()`);
}
module.exports = { install };

if (require.main === module) {
  const fs = require('fs'), path = require('path'), os = require('os');
  const { performance } = require('perf_hooks');
  const { presetSourceFiles, repoRoot } = require('./calculator_sources');
  for (const file of presetSourceFiles()) vm.runInThisContext(fs.readFileSync(path.join(repoRoot, file), 'utf8'), { filename: file });
  const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})');
  const cases = require('./solver_profile_cases')(realm);
  const [caseName = 'spearmenHasteWraith', n = '5'] = process.argv.slice(2);
  if (!Object.hasOwn(cases, caseName) || !Number.isInteger(+n) || +n < 1) throw new Error('Invalid arguments');
  const card = realm.presetToCardState('terminal-study', cases[caseName], { version: 'mom_1.31', origin: 'authored' });
  const prepare = () => realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
  const run = mode => { const click = prepare(); return realm.resolveCombat(click.a, click.b, { version: card.globals.version, ...(mode === 'means' ? { outputMode: mode } : {}) }); };
  const countRun = () => {
    const counts = { expandedOutcomes: 0 };
    const originals = new Map();
    for (const name of ['mom131AttackWord', 'applyTargetOutcome', 'weightFrontierBranch',
      'mom131CellState', 'mom131CellApplied', 'frontierDamageMean']) {
      const original = globalThis[name]; originals.set(name, original); counts[name] = 0;
      globalThis[name] = (...args) => { counts[name]++; return original(...args); };
    }
    const original = globalThis.conditionalAttackOutcomes;
    originals.set('conditionalAttackOutcomes', original);
    globalThis.conditionalAttackOutcomes = (...args) => {
      const value = original(...args), iterator = value[Symbol.iterator];
      value[Symbol.iterator] = function* () {
        for (const outcome of iterator.call(this)) { counts.expandedOutcomes++; yield outcome; }
      };
      return value;
    };
    try { run('means'); } finally { for (const [name, original] of originals) globalThis[name] = original; }
    return counts;
  };
  const report = { caseName, node: process.version, baseline: [], prototype: [] };
  run('means');
  for (let i = 0; i < +n; i++) { const start = performance.now(); report.baselineResult = run('means'); report.baseline.push(performance.now() - start); }
  const controlFull = run('full');
  report.baselineCounts = countRun();
  const experiment = install();
  run('means');
  for (let i = 0; i < +n; i++) { const start = performance.now(); report.prototypeResult = run('means'); report.prototype.push(performance.now() - start); }
  const serialize = value => JSON.stringify(value, (key, item) => Array.isArray(item) && Object.hasOwn(item, 'offset') ? { offset: item.offset, values: [...item] } : item);
  report.fullIdenticalIncludingOffsets = serialize(controlFull) === serialize(run('full'));
  experiment.setCounting(true);
  report.prototypeCounts = countRun();
  report.stats = experiment.stats;
  report.meanDifference = Object.fromEntries(['meanDmgToA', 'meanDmgToB'].map(key => [key, report.prototypeResult[key] - report.baselineResult[key]]));
  const filename = path.join(os.tmpdir(), `solver-terminal-${caseName}-${Date.now()}.json`);
  fs.writeFileSync(filename, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ...report, filename }));
}

