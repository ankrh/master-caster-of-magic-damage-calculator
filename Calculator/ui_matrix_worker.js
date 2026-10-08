// The matrix worker's message handler. It runs only in a matrix worker, which imports index.html's
// core sources and then this file (`matrixWorkerSource`, `Calculator/ui_matrix.js`); its tag in
// index.html is `data-scope="worker"` and does not execute on the page.
//
// The handler runs after the core imports, so it uses the same resolution and moment helpers
// as the calculator. Unsupported clicks have no number; refusals and exchange choices retain
// their numbers and return the engine's explanation for the cell tooltip. A MoM 1.31 cell is
// computed by the native engine module, exactly or, where the exact solve stops, from samples of
// the same plan. The worker adopts an instance of the module the page compiled (`engine` of
// `prepare` and `initialize`, `dosEngineAdopt`), which its preparation calls too; a module that
// fails to instantiate fails the matrix.
//
// Each request carries an `id`, and the handler answers it with exactly one reply carrying the same
// id: `prepare` with `prepared`, `initialize` with `ready` or `error`, `cells` with `cells`.
//
// `prepare` returns each prepared unit as its packed NativeUnit (`dosNativePreparedUnit`), and
// `initialize` brings the matrix's input region as bytes (`dosNativeInputImage`), the context the
// rows were prepared under, which a refusal is explained with, and each row's support, with the
// reasons of a row the port does not prepare.
let matrixContext, matrixRows, opts, matrixWasm, nativeCell, nativeTransport;
function matrixInitialize(message) {
  matrixContext = message.context;
  matrixRows = { a: message.attackers, b: message.defenders };
  opts = message.opts;
  nativeTransport = null;
  if (opts.version !== 'mom_1.31') return { type: 'ready' };
  try {
    matrixWasm = dosEngineAdopt(message.engine);
    nativeCell = dosNativeCellResultReader(matrixWasm);
    if (message.input) nativeTransport = dosNativeInputLoad(matrixWasm, message.input);
    for (const side of ['a', 'b']) {
      const rows = matrixRows[side];
      const pointers = nativeTransport ? nativeTransport.unitPointers[side] : rows.map(() => null);
      if (pointers.length !== rows.length
          || rows.some((row, i) => row.supported !== (pointers[i] !== null))) {
        throw new Error('the packed units do not match the supported rows');
      }
    }
    return { type: 'ready', deadlineMs:opts.exactTimeoutMs };
  } catch (error) {
    return { type: 'error', message: 'Matrix native module: '+error.message };
  }
}
self.onmessage = function(e) {
  const { id, type } = e.data;
  if (type === 'prepare') {
    const { context, items, engine } = e.data;
    dosEngineAdopt(engine);
    const prepared = items.map(({ state, side }) =>
      dosNativePreparedUnit(dosPrepareUnit(state, side, context)));
    self.postMessage({ id, type: 'prepared', prepared });
    return;
  }
  if (type === 'initialize') {
    let reply;
    try { reply = matrixInitialize(e.data); }
    catch (error) { reply = { type: 'error', message: 'Matrix worker initialization: '+error.message }; }
    self.postMessage({ id, ...reply });
    return;
  }
  if (type !== 'cells') throw new Error('Matrix worker: unknown request '+type);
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
  const nativeRatio = (index, attackerIndex, defenderIndex, attacker, defender) => {
    if (!attacker.supported || !defender.supported) {
      reasons[index] = [...new Set([attacker, defender].flatMap(row =>
        row.supported ? [] : row.unsupported))];
      return null;
    }
    // Only MoM 1.31 has a support table, so no other version prepares a unit.
    if (opts.version !== 'mom_1.31') {
      throw new Error('Matrix worker: '+opts.version+' prepared a unit, and only MoM 1.31 has an '
        +'engine module');
    }
    const { pair: PAIR, solve: SOLVE } = DOS_NATIVE_STATUS;
    const status = dosNativePrepCall(matrixWasm, 'native_plan_pair', [
      nativeTransport.unitPointers.a[attackerIndex],
      nativeTransport.unitPointers.b[defenderIndex],
      nativeTransport.contextPointer]);
    if (status !== PAIR.ADMITTED && status !== PAIR.REFUSED)
      throw new Error('Native plan rejected valid prepared rows: status '+status);
    const admission = status === PAIR.REFUSED || !!nativeCell.ranged() !== isRanged
      ? nativeCell.admission() : null;
    if (status === PAIR.REFUSED) {
      const refusal = dosNativeRefusalView(admission, matrixContext);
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
    const solveStatus = dosNativePrepCall(matrixWasm, 'native_plan_solve', [deadline]);
    if (solveStatus === SOLVE.OK) {
      const [meanA, meanB] = nativeCell.means();
      return ratio(meanA, meanB, aRemHP, bRemHP);
    }
    if (solveStatus !== SOLVE.CAPACITY && solveStatus !== SOLVE.DEADLINE)
      throw new Error('Unexpected native solve status '+solveStatus);
    // An exact calculation that stopped is estimated from 100,000 samples of the same plan.
    dosNativePrepCall(matrixWasm, 'native_plan_sample', [100000]);
    const [meanA, meanB] = nativeCell.means();
    sampled[index] = true;
    notes[index] = [notes[index], 'Estimated from 100,000 samples after the exact calculation '
      +(solveStatus === SOLVE.CAPACITY ? 'used its memory budget' : 'reached its time limit')
      +'. Rare outcomes may be missed.'].filter(Boolean).join(' ');
    return ratio(meanA, meanB, aRemHP, bRemHP);
  };
  const ratios = Array.from({ length: count }, (_, index) => {
    const cell = start + index;
    const attackerIndex = Math.floor(cell / opts.totalDefenders);
    const defenderIndex = cell % opts.totalDefenders - opts.defenderOffset;
    const attacker = matrixRows.a[attackerIndex];
    const defender = matrixRows.b[defenderIndex];
    return nativeRatio(index, attackerIndex, defenderIndex, attacker, defender);
  });
  self.postMessage({ id, type: 'cells', start, count, ratios, reasons, notes, sampled, refused });
};
