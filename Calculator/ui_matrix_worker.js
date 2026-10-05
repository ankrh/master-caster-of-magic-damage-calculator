// The matrix worker's message handler. It runs only in a matrix worker, which imports index.html's
// core sources and then this file (`matrixWorkerSource`, `Calculator/ui_matrix.js`); its tag in
// index.html is `data-scope="worker"` and does not execute on the page.
//
// The handler runs after the core imports, so it uses the same resolution and moment helpers
// as the calculator. Unsupported clicks have no number; refusals and exchange choices retain
// their numbers and return the engine's explanation for the cell tooltip. A MoM 1.31 cell is
// computed by the native matrix module; a module that fails to load fails the matrix.
let preparations, opts, matrixWasm, nativeCell, nativeTransport, nativeClickMap, nativePlanMap,
  nativeSpecialMap, nativeInputEnd;
self.onmessage = function(e) {
  if (e.data.type === 'prepare') {
    const { context, items } = e.data;
    const prepared = items.map(({ state, side }) => dosPrepareUnit(state, side, context));
    self.postMessage({ type: 'prepared', prepared:dosPreparedTransport(prepared) });
    return;
  }
  if (e.data.type === 'initialize') {
    preparations = dosRestorePreparedTransport(e.data.preparations);
    opts = e.data.opts;
    if (opts.version !== 'mom_1.31') { self.postMessage({ type: 'ready' }); return; }
    const load = matrixWasm ? Promise.resolve(null) : fetch(opts.wasmUrl).then(response => {
      if (!response.ok) throw new Error('WASM fetch '+response.status);
      return response.arrayBuffer();
    }).then(bytes => WebAssembly.instantiate(bytes,
      {env:{frontier_clock_now:()=>performance.now()}}));
    load.then(instance => {
      if (instance) matrixWasm = instance.instance.exports;
      nativeCell = dosNativeCellResultReader(matrixWasm);
      const attackers = preparations.attackers;
      const defenders = preparations.defenders;
      const supported = [...attackers, ...defenders].find(row => row.supported);
      nativeTransport = null;
      if (supported) {
        nativeTransport = dosNativeAbiTransport(attackers, defenders,
          supported.context, matrixWasm);
        nativeClickMap = dosNativeClickIndexTable(nativeTransport, matrixWasm);
        nativePlanMap = dosNativePlanIndexTable(nativeTransport, matrixWasm);
        nativeSpecialMap = dosNativeSpecialCallIndexTable(nativeTransport, matrixWasm);
        nativeInputEnd = nativeSpecialMap + DOS_NATIVE_SPECIAL_CALL_FIELDS.length * 8;
      }
      self.postMessage({ type: 'ready', deadlineMs:opts.exactTimeoutMs });
    }).catch(error => {
      self.postMessage({ type: 'error', message: 'Matrix native module: '+error.message });
    });
    return;
  }
  const { start, count } = e.data;
  const isRanged = opts.isRanged;
  const reasons = new Array(count).fill(null);
  const notes = new Array(count).fill(null);
  const sampled = new Array(count).fill(false);
  const refused = new Array(count).fill(false);
  const ratio = (meanA, meanB, aRemHP, bRemHP) => {
    const pctB = bRemHP > 0 ? meanB / bRemHP : 0;
    if (isRanged) return pctB;
    const pctA = aRemHP > 0 ? meanA / aRemHP : 0;
    return pctA === 0 ? (pctB > 0 ? Infinity : 1) : pctB / pctA;
  };
  // An exact calculation that stopped is estimated from 100,000 samples of the pair view.
  const sampledRatio = (index, pair, cause) => {
    const prepared = prepareCombatSample(pair, null);
    const result = sampleCombatMeans(pair.a, pair.b, undefined, 100000, prepared);
    sampled[index] = true;
    notes[index] = [notes[index], 'Estimated from 100,000 samples after the exact calculation '+cause+'. Rare outcomes may be missed.'].filter(Boolean).join(' ');
    return ratio(result.meanDmgToA, result.meanDmgToB, result.aRemHP, result.bRemHP);
  };
  const nativeRatio = (index, attackerIndex, defenderIndex, attacker, defender) => {
    if (!attacker.supported || !defender.supported) {
      reasons[index] = [...new Set([attacker, defender].flatMap(row =>
        row.supported ? [] : row.unsupported))];
      return null;
    }
    const status = matrixWasm.native_plan_pair(
      nativeTransport.unitPointers.a[attackerIndex],
      nativeTransport.unitPointers.b[defenderIndex],
      nativeTransport.contextPointer, nativeClickMap, nativeSpecialMap,
      nativePlanMap, nativeInputEnd);
    if (status !== 0 && status !== 1)
      throw new Error('Native plan rejected valid prepared rows: status '+status);
    const admission = status === 1 || !!nativeCell.ranged() !== isRanged
      ? nativeCell.admission() : null;
    if (status === 1) {
      const refusal = dosNativeRefusalView(admission, attacker, defender);
      if (!refusal) throw new Error('Native refusal lacks an explanation');
      refused[index] = true;
      notes[index] = refusal.message;
      return isRanged ? 0 : 1;
    }
    const ranged = !!nativeCell.ranged();
    const [aRemHP, bRemHP] = nativeCell.caps();
    if (ranged !== isRanged) {
      const site = admission.click.site;
      const why = DOS_EXCHANGE_DECIDED[site];
      if (!why) throw new Error('Native exchange has no reason for '+site);
      notes[index] = 'The engine makes this a '+(ranged?'ranged':'melee')+
        ' attack, not the player: Battle_Unit_Attack ('+dosSiteAddress(site)+
        ') chooses it because '+why+'.';
    }
    const deadline = opts.exactTimeoutMs === undefined ? -1
      : performance.now() + opts.exactTimeoutMs;
    const solveStatus = matrixWasm.native_plan_solve(deadline);
    if (solveStatus === 0) {
      const [meanA, meanB] = nativeCell.means();
      return ratio(meanA, meanB, aRemHP, bRemHP);
    }
    if (solveStatus !== 1 && solveStatus !== 5)
      throw new Error('Unexpected native solve status '+solveStatus);
    // An aborted exact cell needs the ordinary pair view for the sampler.
    const pair = portResolvePrepared({a:attacker,b:defender},{matrixMeans:true});
    if (!pair.supported) throw new Error('Native plan admitted an unsupported pair');
    return sampledRatio(index, pair,
      solveStatus === 1 ? 'used its memory budget' : 'reached its time limit');
  };
  const resolvedRatio = (index, attacker, defender) => {
    const pair = portResolvePrepared({ a: attacker, b: defender }, { matrixMeans: true });
    if (!pair.supported) {
      reasons[index] = pair.unsupported;
      return null;
    }
    const { refusal, exchange } = pair.a.dos;
    refused[index] = !!refusal;
    notes[index] = refusal ? refusal.message
      : exchange && exchange.ranged !== isRanged ? exchange.message : null;
    let result;
    try {
      result = resolveCombat(pair.a, pair.b, { ...opts, outputMode:'means' });
    } catch (error) {
      if (!(error instanceof CombatDeadlineExceeded)) throw error;
      return sampledRatio(index, pair, 'reached its time limit');
    }
    if (result.unsupported) {
      reasons[index] = result.unsupported;
      return null;
    }
    return ratio(result.meanDmgToA, result.meanDmgToB, result.aRemHP, result.bRemHP);
  };
  const ratios = Array.from({ length: count }, (_, index) => {
    const cell = start + index;
    const attackerIndex = Math.floor(cell / opts.totalDefenders);
    const defenderIndex = cell % opts.totalDefenders - opts.defenderOffset;
    const attacker = preparations.attackers[attackerIndex];
    const defender = preparations.defenders[defenderIndex];
    return opts.version === 'mom_1.31'
      ? nativeRatio(index, attackerIndex, defenderIndex, attacker, defender)
      : resolvedRatio(index, attacker, defender);
  });
  self.postMessage({ start, count, ratios, reasons, notes, sampled, refused });
};
