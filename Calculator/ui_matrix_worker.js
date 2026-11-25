// The page's worker handler, for the matrix and for the card. It runs only in a worker the page
// starts (`pageWorker`, `Calculator/ui_matrix.js`), which imports index.html's core sources and then
// this file (`matrixWorkerSource`), or in the frame that stands in for one on a page opened from a
// file (`matrixFrameWorker`); its tag in index.html is `data-scope="worker"` and does not execute on
// the page.
//
// The handler runs after the core imports, so it uses the same resolution and moment helpers
// as the calculator. Unsupported and refused clicks and invalid matchups have no number; a refusal
// returns the engine's explanation for the cell tooltip and its group for the rankings
// (NATIVE_REFUSAL_RANKING), and an invalid matchup its statements (`invalid`), whether a row's
// preparation or the click states it. Every engine routine it calls is its version's engine's
// (`engineRoutines`, `engines.js`).
// A computed cell also returns the two sides' mean damage and remaining HP behind its number
// (`damage`), and a cell whose calculation halts returns the halt as its error (`errors`) rather
// than failing the batch. The cells of a version whose click the module resolves
// (`clickSupported`) are computed by the native engine module, all of a request's cells of two
// prepared units in one call of the loaded matrix's `cells` (`matrixLoad`), exactly or, where the
// exact solve stops, from samples of the same plan; any other
// version's cell of two prepared units is unsupported. The worker adopts an instance of the version's module the page compiled
// (`engine` of `prepare`, `initialize` and `card`, `nativeEngineAdopt`; none where no module serves
// the version), which its preparation calls too; a module that fails to instantiate fails the
// matrix.
//
// Each request carries an `id`, and the handler answers it with exactly one reply carrying the same
// id: `prepare` with `prepared`, `initialize` with `ready` or `error`, `cells` with `cells`,
// `card` with `card` or `error`, `judge` with `judged` or `error`.
//
// `prepare` returns each prepared unit as its packed unit (`preparedUnit`), or its error
// (`matrixPrepareItem`), each under the context of its pair of context classes (`contexts`,
// `matrixContexts`, `ui_matrix.js`), and
// `initialize` brings the matrix's input region as bytes (`inputImage`), the contexts the
// rows were prepared under, which a refusal is explained with, each preparation's support, with
// why the port does not prepare it (`unsupported` and `invalid`, `preparedUnit`), and each row's
// context class and the index of its preparation under each class of the other side.
//
// `card` computes the page's card (`card`) from the page state it carries,
// prepared traced as the page prepares it (`pageStatePrepare`, `page_state.js`), and returns its
// result or the reasons it is not computed, with the number of the judgements of its controls
// with no effect on this attack (`pageStateMatchupNoEffectJudgements`), given the no-effect marks
// the page found (`marks`). `judge` runs one of those judgements of the card `cardId` names, the
// last one this worker computed, and returns its mark or null.
let matrixContexts, matrixUnits, matrixRows, opts, matrixWasm, nativeTransport;
function matrixInitialize(message) {
  matrixContexts = message.contexts;
  matrixUnits = message.units;
  matrixRows = message.rows;
  opts = message.opts;
  nativeTransport = null;
  const engine = engineRoutines(opts.version);
  if (!engine.clickSupported(opts.version)) return { type: 'ready' };
  try {
    matrixWasm = nativeEngineAdopt(opts.version, message.engine);
    if (message.input) nativeTransport = engine.matrixLoad(matrixWasm, message.input);
    for (const side of ['a', 'b']) {
      const units = matrixUnits[side];
      const pointers = nativeTransport ? nativeTransport.unitPointers[side] : units.map(() => null);
      if (pointers.length !== units.length
          || units.some((unit, i) => unit.supported !== (pointers[i] !== null))) {
        throw new Error('the packed units do not match the supported preparations');
      }
    }
    return { type: 'ready', deadlineMs:opts.exactTimeoutMs };
  } catch (error) {
    return { type: 'error', message: 'Matrix native module: '+error.message };
  }
}
// One row's preparation for the matrix (`prepare`): its packed unit (`matrixUnit`).
// A preparation that halts is an error, not an unsupported input, and fails the row alone:
// `failed` is the engine's message, and
// `culprits` are those of the row's matrix-marked controls `marked` (uiKeys) without any one of
// which the row prepares.
function matrixPrepareItem({ state, side, marked = [] }, context) {
  const engine = engineRoutines(context.globals.version);
  try {
    return engine.matrixUnit(state, side, context);
  } catch (error) {
    const version = context.globals.version;
    const culprits = marked.filter(uiKey => {
      const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
      if (!def) return false;
      const without = { ...state, abilities: { ...state.abilities,
        [uiKey]: versionGatedClearedValue(def, version) } };
      try { engine.prepareUnit(without, side, context); return true; } catch { return false; }
    });
    return { supported: false, failed: error.message, culprits };
  }
}

let cardJudgements = null;
function cardCompute({ id, state, marks, engine }) {
  if (engine) nativeEngineAdopt(state.version, engine);
  const card = engineRoutines(state.version).card(pageStatePrepare(state, { trace: true }));
  const judgements = pageStateMatchupNoEffectJudgements(state, card, marks);
  cardJudgements = { cardId: id, judgements };
  return card.supported ? { result: card.result, judgements: judgements.length }
    : { unsupported: card.unsupported, invalid: card.invalid, judgements: judgements.length };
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
    const { contexts, items, engine } = e.data;
    const context = ([a, b]) => contexts[a][b];
    if (engine && items.length) {
      nativeEngineAdopt(context(items[0].context).globals.version, engine);
    }
    const prepared = items.map(item => matrixPrepareItem(item, context(item.context)));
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
  const invalid = new Array(count).fill(null);
  const notes = new Array(count).fill(null);
  const sampled = new Array(count).fill(false);
  const refused = new Array(count).fill(false);
  const rankings = new Array(count).fill(null);
  const damage = new Array(count).fill(null);
  const errors = new Array(count).fill(null);
  // The ratio, with the means and remaining HP behind it kept for the cell's tooltip. Each mean is
  // the side's net HP loss, negative where its heals added more HP than the click's damage removed
  // (CLAUDE.md, *Architecture*). A melee cell in which neither side deals damage has the ratio 1,
  // which the rankings count as an even trade; the page shows it as no damage
  // (`matrixCellPresentation`, `ui_matrix.js`). A side that loses no HP or gains some caps the
  // ratio: Infinity (`>99`) where the attacker does and the defender does not, 0 (`<0.01`) where
  // the defender does and the attacker does not. Each side's gain is at most the HP it drained from
  // the other, so both sides cannot gain, and a ranged click heals neither side: either halts.
  const ratio = (index, meanA, meanB, aRemHP, bRemHP) => {
    damage[index] = [meanA, meanB, aRemHP, bRemHP];
    const pctB = bRemHP > 0 ? meanB / bRemHP : 0;
    if (isRanged) {
      if (pctB < 0) throw new Error(`Page worker: a ranged click's defender gains HP (${meanB}).`);
      return pctB;
    }
    const pctA = aRemHP > 0 ? meanA / aRemHP : 0;
    if (pctA < 0 && pctB < 0) {
      throw new Error(`Page worker: both sides gain HP in one click (${meanA}, ${meanB}).`);
    }
    if (pctA > 0 && pctB > 0) return pctB / pctA;
    if (pctA === 0 && pctB === 0) return 1;
    return pctB > pctA ? Infinity : 0;
  };
  const engine = engineRoutines(opts.version);
  // A halt in one cell is that cell's error, not the matrix's.
  const fail = (index, message) => {
    errors[index] = message;
    reasons[index] = invalid[index] = notes[index] = damage[index] = null;
    sampled[index] = refused[index] = false;
    rankings[index] = null;
  };
  // The ratio of a computed cell `cell` (the loaded matrix's `cells`).
  const nativeRatio = (index, cell) => {
    if (cell.error) {
      fail(index, cell.error);
      return null;
    }
    if (cell.unsupported) {
      reasons[index] = cell.unsupported;
      return null;
    }
    if (cell.invalid) {
      invalid[index] = cell.invalid;
      return null;
    }
    if (cell.refusal) {
      refused[index] = true;
      rankings[index] = cell.refusal.ranking;
      notes[index] = cell.refusal.message;
      return null;
    }
    // A sampled cell is shown as an exact cell is (`matrixCellPresentation`, `ui_matrix.js`).
    const [meanA, meanB] = cell.means;
    const [aRemHP, bRemHP] = cell.caps;
    sampled[index] = cell.sampled;
    return ratio(index, meanA, meanB, aRemHP, bRemHP);
  };
  // A cell with an unprepared row has its preparation's reasons, and a cell of a version whose
  // click the module does not resolve is unsupported; the others are computed together, those of
  // each pair of context classes in one call. Each row's unit in a cell is its preparation under
  // the other row's class.
  const ratios = new Array(count).fill(null);
  const groups = new Map();
  for (let index = 0; index < count; index++) {
    const cell = start + index;
    const attackerRow = matrixRows.a[Math.floor(cell / opts.totalDefenders)];
    const defenderRow = matrixRows.b[cell % opts.totalDefenders - opts.defenderOffset];
    const attackerUnit = attackerRow.units[defenderRow.contextClass];
    const defenderUnit = defenderRow.units[attackerRow.contextClass];
    const attacker = matrixUnits.a[attackerUnit];
    const defender = matrixUnits.b[defenderUnit];
    try {
      if (!attacker.supported || !defender.supported) {
        const why = preparationReasons([attacker, defender]);
        reasons[index] = why.unsupported.length ? why.unsupported : null;
        invalid[index] = why.invalid.length ? why.invalid : null;
      } else if (!engine.clickSupported(opts.version)) {
        reasons[index] = [ENGINE_CLICK_NOT_PORTED];
      } else {
        const key = `${attackerRow.contextClass}:${defenderRow.contextClass}`;
        if (!groups.has(key)) {
          groups.set(key, { context: matrixContexts[attackerRow.contextClass][defenderRow
            .contextClass], pairs: [], computed: [] });
        }
        const group = groups.get(key);
        group.pairs.push([attackerUnit, defenderUnit]);
        group.computed.push(index);
      }
    } catch (error) { fail(index, error.message); }
  }
  for (const { context, pairs, computed } of groups.values()) {
    nativeTransport.cells(pairs, context, { isRanged, exactTimeoutMs: opts.exactTimeoutMs })
      .forEach((cell, k) => {
        const index = computed[k];
        try { ratios[index] = nativeRatio(index, cell); }
        catch (error) { fail(index, error.message); }
      });
  }
  self.postMessage({ id, type: 'cells', start, count, ratios, reasons, invalid, notes, sampled,
    refused, rankings, damage, errors });
};
