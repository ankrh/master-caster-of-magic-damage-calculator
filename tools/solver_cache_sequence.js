// INSTRUMENT: cross-cell healing-cache reuse and retained storage; read by solver-study maintainers.
'use strict';
// node --expose-gc tools/solver_cache_sequence.js [timing|cache] [means|full]
// One persistent worker-like realm restores structured-cloned preparations as the matrix does.
// Timing has no counter wrappers. Cache mode timings are diagnostic, never baseline timings.
const vm = require('vm');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const [mode = 'cache', outputMode = 'means'] = process.argv.slice(2);
if (!['timing', 'cache'].includes(mode) || !['means', 'full'].includes(outputMode)
    || process.argv.length > 4) throw new Error('Expected [timing|cache] [means|full]');
const { realm } = require('./preset_evaluation').prepareRealm('mom_1.31');
const native = vm.runInThisContext(`({dosCreatePreparationContext,dosPrepareUnit,
  dosPreparedTransport,dosRestorePreparedTransport,LIFE_STEAL_KERNELS,
  DOS_HEALING_TRANSITIONS,mom131RecordKey,mom131CellStateKey})`);
const sequence = require('./solver_sequence_setup')(realm);
const {names} = sequence;
let counts;
if (mode === 'cache') {
  const heal = globalThis.dosLifeStealTransition;
  globalThis.dosLifeStealTransition = (source, from, amount) => {
    const hit = native.DOS_HEALING_TRANSITIONS.get(source)?.next.get(native.mom131RecordKey(from))?.has(amount);
    counts[hit ? 'nativeHits' : 'nativeMisses']++;
    return heal(source, from, amount);
  };
  const kernel = globalThis.calcDosLifeStealHealOutcomes;
  globalThis.calcDosLifeStealHealOutcomes = (figures, res, modifier, state) => {
    const key = `${figures}|${res}|${modifier}|${native.mom131CellStateKey(state)}`;
    const hit = native.LIFE_STEAL_KERNELS.get(state.heals)?.has(key);
    counts[hit ? 'kernelHits' : 'kernelMisses']++;
    return kernel(figures, res, modifier, state);
  };
}
function retained(sources) {
  let kernelEntries = 0, kernelOutcomes = 0, nativeRecords = 0, nativeTransitions = 0;
  for (const source of sources) {
    const kernels = native.LIFE_STEAL_KERNELS.get(source);
    kernelEntries += kernels?.size || 0;
    for (const outcomes of kernels?.values() || []) kernelOutcomes += outcomes.length;
    const transitions = native.DOS_HEALING_TRANSITIONS.get(source)?.next;
    nativeRecords += transitions?.size || 0;
    for (const values of transitions?.values() || []) nativeTransitions += values.size;
  }
  return {sources:sources.size, kernelEntries, kernelOutcomes, nativeRecords, nativeTransitions};
}
const sources = new Set();
const rows = [];
// Three different cells, then a repeat: do not confuse across-opponent reuse with same-cell reuse.
for (const index of [0, 1, 2, 0]) {
  const click = sequence.click(index);
  if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
  for (const side of ['a','b']) if (click[side].dos.healingSource) sources.add(click[side].dos.healingSource);
  counts = {nativeHits:0,nativeMisses:0,kernelHits:0,kernelMisses:0};
  global.gc?.();
  const before = process.memoryUsage();
  const start = performance.now();
  const result = realm.resolveCombat(click.a,click.b,{...click.options,
    ...(outputMode === 'means' ? {outputMode} : {})});
  const elapsedMs = performance.now()-start;
  global.gc?.();
  const row = {opponent:names[index], repeat:rows.length===3, elapsedMs,
    counts:mode==='cache'?counts:undefined, retained:retained(sources),
    heapBefore:before.heapUsed,heapAfterGC:process.memoryUsage().heapUsed,
    meanDmgToA:outputMode==='means'?result.meanDmgToA:realm.expectedDamage(result.totalDmgToA),
    meanDmgToB:outputMode==='means'?result.meanDmgToB:realm.expectedDamage(result.totalDmgToB)};
  rows.push(row);
}
const output={mode,outputMode,node:process.version,cpu:os.cpus()[0].model,rows};
const filename=path.join(os.tmpdir(),`solver-cache-sequence-${mode}-${outputMode}-${Date.now()}.json`);
fs.writeFileSync(filename,JSON.stringify(output,null,2));
console.log(JSON.stringify({...output,filename}));
