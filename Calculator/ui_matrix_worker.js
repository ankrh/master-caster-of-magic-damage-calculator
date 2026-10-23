// The page's worker handler, for the matrix and for the card. It runs only in a worker the page
// starts (`pageWorker`, `Calculator/ui_matrix.js`), which imports index.html's core sources and then
// this file (`matrixWorkerSource`), or in the frame that stands in for one on a page opened from a
// file (`matrixFrameWorker`); its tag in index.html is `data-scope="worker"` and does not execute on
// the page.
//
// The handler runs after the core imports, so it uses the same resolution and moment helpers
// as the calculator. Unsupported and refused clicks have no number; a refusal returns the
// engine's explanation for the cell tooltip and its group for the rankings (DOS_REFUSAL_RANKING).
// A computed cell also returns the two sides' mean damage and remaining HP behind its number
// (`damage`), and a cell whose calculation halts returns the halt as its error (`errors`) rather
// than failing the batch. A cell of a version whose click the module resolves
// (`dosClickSupported`) is computed by the native engine module, exactly or, where the exact solve
// stops, from samples of the same plan; any other version's cell of two prepared units is
// unsupported. The worker adopts an instance of the version's module the page compiled
// (`engine` of `prepare`, `initialize` and `card`, `dosEngineAdopt`; none where no module serves
// the version), which its preparation calls too; a module that fails to instantiate fails the
// matrix.
//
// Each request carries an `id`, and the handler answers it with exactly one reply carrying the same
// id: `prepare` with `prepared`, `initialize` with `ready` or `error`, `cells` with `cells`,
// `card` with `card` or `error`, `judge` with `judged` or `error`.
//
// `prepare` returns each prepared unit as its packed NativeUnit (`dosNativePreparedUnit`), with
// its request outcomes or its error (`matrixPrepareItem`), and
// `initialize` brings the matrix's input region as bytes (`dosNativeInputImage`), the context the
// rows were prepared under, which a refusal is explained with, and each row's support, with the
// reasons of a row the port does not prepare.
//
// `card` computes the page's card (`dosNativeCard`, `dos_card.js`) from the page state it carries,
// prepared traced as the page prepares it (`pageStatePrepare`, `page_state.js`), and returns its
// result or the reasons it is not computed, with the number of the judgements of its controls
// with no effect on this attack (`pageStateMatchupNoEffectJudgements`), given the no-effect marks
// the page found (`marks`). `judge` runs one of those judgements of the card `cardId` names, the
// last one this worker computed, and returns its mark or null.
let matrixContext, matrixRows, opts, matrixWasm, nativeCell, nativeTransport;
function matrixInitialize(message) {
  matrixContext = message.context;
  matrixRows = { a: message.attackers, b: message.defenders };
  opts = message.opts;
  nativeTransport = null;
  if (!dosClickSupported(opts.version)) return { type: 'ready' };
  try {
    matrixWasm = dosEngineAdopt(opts.version, message.engine);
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
// One row's preparation for the matrix (`prepare`): its packed unit (`dosNativePreparedUnit`),
// and for a prepared row the outcome of each request the card publishes for its side
// (`dosPreparedRequestOutcomes`, `dos_prepare.js`: the attacker's own and the globals', the
// defender's own), each `{ side, control, stored, message }`, a request not stored carrying the
// card's no-effect explanation (`dosRequestExplanation`). A preparation that halts is an error,
// not an unsupported input, and fails the row alone: `failed` is the engine's message, and
// `culprits` are those of the row's matrix-marked controls `marked` (uiKeys) without any one of
// which the row prepares.
function matrixPrepareItem({ state, side, marked = [] }, context) {
  try {
    const prepared = dosPrepareUnit(state, side, context);
    const packed = dosNativePreparedUnit(prepared);
    if (!prepared.supported) return packed;
    const outcomes = prepared.requests
      .filter(outcome => (side === 'a' ? outcome.side !== 'b' : outcome.side === 'b'))
      .map(outcome => ({ side: outcome.side, control: outcome.control, stored: !!outcome.stored,
        message: outcome.stored ? null : dosRequestExplanation(outcome).message }));
    return { ...packed, outcomes };
  } catch (error) {
    const version = context.globals.version;
    const culprits = marked.filter(uiKey => {
      const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
      if (!def) return false;
      const without = { ...state, abilities: { ...state.abilities,
        [uiKey]: versionGatedClearedValue(def, version) } };
      try { dosPrepareUnit(without, side, context); return true; } catch { return false; }
    });
    return { supported: false, failed: error.message, culprits };
  }
}

let cardJudgements = null;
function cardCompute({ id, state, marks, engine }) {
  if (engine) dosEngineAdopt(state.version, engine);
  const card = dosNativeCard(pageStatePrepare(state, { trace: true }));
  const judgements = pageStateMatchupNoEffectJudgements(state, card, marks);
  cardJudgements = { cardId: id, judgements };
  return card.supported ? { result: card.result, judgements: judgements.length }
    : { unsupported: card.unsupported, judgements: judgements.length };
}
function cardJudge({ cardId, index }) {
  if (!cardJudgements || cardJudgements.cardId !== cardId
      || !(index >= 0 && index < cardJudgements.judgements.length)) {
    throw new Error(`no judgement ${index} of card ${cardId} in this worker`);
  }
  return { mark: cardJudgements.judgements[index].judge() };
}
const CARD_REQUESTS = Object.freeze({ card: ['card', cardCompute], judge: ['judged', cardJudge] });
self.onmessage = function(e) {
  const { id, type } = e.data;
  if (CARD_REQUESTS[type]) {
    const [replyType, compute] = CARD_REQUESTS[type];
    let reply;
    try { reply = { type: replyType, ...compute(e.data) }; }
    catch (error) {
      reply = { type: 'error', message: `Card worker ${type}: ${error.message}`, stack: error.stack };
    }
    self.postMessage({ id, ...reply });
    return;
  }
  if (type === 'prepare') {
    const { context, items, engine } = e.data;
    if (engine) dosEngineAdopt(context.globals.version, engine);
    const prepared = items.map(item => matrixPrepareItem(item, context));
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
  if (type !== 'cells') throw new Error('Page worker: unknown request '+type);
  const { start, count } = e.data;
  const isRanged = opts.isRanged;
  const reasons = new Array(count).fill(null);
  const notes = new Array(count).fill(null);
  const sampled = new Array(count).fill(false);
  const refused = new Array(count).fill(false);
  const rankings = new Array(count).fill(null);
  const damage = new Array(count).fill(null);
  const errors = new Array(count).fill(null);
  // The ratio, with the means and remaining HP behind it kept for the cell's tooltip. A melee cell
  // in which neither side deals damage has the ratio 1, which the rankings count as an even
  // trade; the page shows it as no damage (`matrixCellPresentation`, `ui_matrix.js`).
  const ratio = (index, meanA, meanB, aRemHP, bRemHP) => {
    damage[index] = [meanA, meanB, aRemHP, bRemHP];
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
    if (!dosClickSupported(opts.version)) {
      reasons[index] = [DOS_CLICK_NOT_PORTED];
      return null;
    }
    const { pair: PAIR, solve: SOLVE } = DOS_NATIVE_STATUS;
    const status = dosNativeCall(matrixWasm, 'native_plan_pair', [
      nativeTransport.unitPointers.a[attackerIndex],
      nativeTransport.unitPointers.b[defenderIndex],
      nativeTransport.contextPointer]);
    if (status !== PAIR.ADMITTED && status !== PAIR.REFUSED)
      throw new Error('Native plan rejected valid prepared rows: status '+status);
    if (status === PAIR.REFUSED) {
      const refusal = dosClickRefusal(nativeCell.admission(), matrixContext);
      if (!refusal) throw new Error('Native refusal lacks an explanation');
      if (!refusal.ranking) throw new Error('Native refusal at '+refusal.test
        +' has no matrix ranking group: '+refusal.message);
      refused[index] = true;
      rankings[index] = refusal.ranking;
      notes[index] = refusal.message;
      return null;
    }
    // An admitted click is the kind of attack the matrix states; the other kind is refused.
    if (!!nativeCell.ranged() !== isRanged)
      throw new Error('Native plan admitted a '+(isRanged ? 'melee' : 'ranged')+' click');
    const [aRemHP, bRemHP] = nativeCell.caps();
    const deadline = opts.exactTimeoutMs === undefined ? -1
      : performance.now() + opts.exactTimeoutMs;
    const solveStatus = dosNativeCall(matrixWasm, 'native_plan_solve', [deadline]);
    if (solveStatus === SOLVE.OK) {
      const [meanA, meanB] = nativeCell.means();
      return ratio(index, meanA, meanB, aRemHP, bRemHP);
    }
    if (solveStatus !== SOLVE.CAPACITY && solveStatus !== SOLVE.DEADLINE)
      throw new Error('Unexpected native solve status '+solveStatus);
    // An exact calculation that stopped is estimated from 100,000 samples of the same plan.
    dosNativeCall(matrixWasm, 'native_plan_sample', [100000]);
    const [meanA, meanB] = nativeCell.means();
    sampled[index] = true;
    notes[index] = [notes[index], 'Estimated from 100,000 samples after the exact calculation '
      +(solveStatus === SOLVE.CAPACITY ? 'used its memory budget' : 'reached its time limit')
      +'. Rare outcomes may be missed.'].filter(Boolean).join(' ');
    return ratio(index, meanA, meanB, aRemHP, bRemHP);
  };
  const ratios = Array.from({ length: count }, (_, index) => {
    const cell = start + index;
    const attackerIndex = Math.floor(cell / opts.totalDefenders);
    const defenderIndex = cell % opts.totalDefenders - opts.defenderOffset;
    const attacker = matrixRows.a[attackerIndex];
    const defender = matrixRows.b[defenderIndex];
    // A halt in one cell is that cell's error, not the matrix's.
    try { return nativeRatio(index, attackerIndex, defenderIndex, attacker, defender); }
    catch (error) {
      errors[index] = error.message;
      reasons[index] = notes[index] = damage[index] = null;
      sampled[index] = refused[index] = false;
      rankings[index] = null;
      return null;
    }
  });
  self.postMessage({ id, type: 'cells', start, count, ratios, reasons, notes, sampled, refused,
    rankings, damage, errors });
};
