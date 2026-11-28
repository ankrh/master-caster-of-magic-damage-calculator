// --- UI Layer: the matrix view ---
// Builds each side's matrix stats, runs cell batches through matrix workers, and renders the
// table, its CSV export and the modal.

// Calculates the matrix the controls state and renders it once, when every cell has its result.
// While it calculates, the matrix frame is greyed under a progress bar of cells completed
// (`setMatrixFrameState`), and `matrixCache` stays the matrix on screen. A calculation that fails
// leaves the frame greyed with its error; one cancelled without a successor restores the
// previous matrix.
async function renderMatrixSnapshot() {
  const displayRun = {};
  matrixDisplayRun = displayRun;
  const startedAt = performance.now();
  matrixDisplayTiming = { completeMs: null };
  const titleEl = document.getElementById('matrixTitle');
  const noteEl = document.querySelector('.matrix-modal-note');
  const versionEl = document.getElementById('matrixVersion');
  const gameVersion = document.getElementById('gameVersion');
  const isRangedMatrix = activeMatrixMode === 'ranged';
  if (titleEl) {
    titleEl.textContent = isRangedMatrix ? 'Ranged Matrix' : 'Melee Matrix';
  }
  if (noteEl) renderMatrixNote(noteEl, isRangedMatrix);
  if (versionEl && gameVersion) {
    versionEl.textContent = `Game version: ${gameVersion.selectedOptions[0].textContent}`;
  }
  renderAllMatrixPropLists();
  // The enchantment rows in card-state shape (`uiKey` -> control value): the roster rows overlay
  // them onto the card state `applyRosterUnit` produced.
  const attackerEnchantments = matrixEnchantmentRows('a');
  const defenderEnchantments = matrixEnchantmentRows('b');
  setMatrixFrameState('calculating');
  updateMatrixProgress(null, null);
  // At most one progress write per frame: the batches arrive faster than the page paints.
  let latestProgress = null;
  let progressFrame = 0;
  const progress = (completed, total) => {
    latestProgress = [completed, total];
    if (progressFrame) return;
    progressFrame = requestAnimationFrame(() => {
      progressFrame = 0;
      if (matrixDisplayRun === displayRun) updateMatrixProgress(...latestProgress);
    });
  };
  try {
    const cache = await buildMatrixCache(attackerEnchantments, defenderEnchantments,
      activeMatrixMode, progress);
    if (matrixDisplayRun !== displayRun) return false;
    matrixCache = cache;
    renderMatrixTable();
    renderMatrixErrors(cache);
    setMatrixFrameState(null);
    matrixDisplayTiming.completeMs = performance.now() - startedAt;
    return true;
  } catch (error) {
    if (matrixDisplayRun !== displayRun) return false;
    if (error.matrixCancelled) {
      setMatrixFrameState(null);
      renderMatrixTable();
      return false;
    }
    setMatrixFrameState('failed');
    updateMatrixProgress(null, null, `Matrix calculation failed: ${error.message}`);
    throw error;
  } finally {
    if (progressFrame) cancelAnimationFrame(progressFrame);
    if (matrixDisplayRun === displayRun) matrixDisplayRun = null;
  }
}

let matrixDisplayRun = null;
let matrixDisplayTiming = null;

// The header's note: what a cell's value is, and a legend of the cells that show no plain value,
// but for a cell not computed yet (`?`), which a released calculator does not show (user,
// 2026-10-24).
function renderMatrixNote(noteEl, isRangedMatrix) {
  const value = document.createElement('div');
  value.textContent = isRangedMatrix
    ? 'Value shown is the % HP damage done to the defender.'
    : 'Value shown is the % HP damage done to the defender divided by % HP damage done to the attacker.';
  const legend = document.createElement('div');
  legend.className = 'matrix-legend';
  const items = [
    ...(isRangedMatrix ? [] : [['matrix-cell-nodamage', '0/0', 'neither side deals damage']]),
    ['matrix-cell-invalid', '—', 'invalid matchup'],
    ['matrix-cell-refused', '—', 'attack refused'],
  ];
  for (const [className, mark, text] of items) {
    const item = document.createElement('span');
    item.className = 'matrix-legend-item';
    const swatch = document.createElement('span');
    swatch.className = `matrix-legend-swatch ${className}`;
    swatch.textContent = mark;
    item.append(swatch, ` ${text}`);
    legend.append(item);
  }
  const hint = document.createElement('span');
  hint.className = 'matrix-legend-item matrix-legend-hint';
  hint.textContent = 'Click a cell to open the matchup.';
  legend.append(hint);
  noteEl.replaceChildren(value, legend);
}

// The status line under the header: the rows and cells whose calculation halted, each named,
// which their cells show as errors (`matrixCellPresentation`). Each is also reported to the
// console once.
function renderMatrixErrors(cache) {
  const status = matrixStatusElement();
  const cellErrors = cache.rows.reduce((sum, row) => sum
    + row.cells.filter(cell => cell.error && !cell.rowError).length, 0);
  const lines = [...new Set([...cache.rows.map(row => row.info), ...cache.defenders]
    .flatMap(row => row.preparations.filter(preparation => preparation.failed)
      .map(preparation => matrixRowFailureText(row, preparation))))];
  if (cellErrors) {
    lines.push(`${cellErrors} matchup${cellErrors === 1 ? '' : 's'} could not be calculated.`);
  }
  for (const line of lines) console.error('Matrix calculation error: ' + line);
  status.textContent = lines.length
    ? `Calculation errors (cells marked !; hover one for its error): ${lines.join(' ')}` : '';
  status.hidden = !lines.length;
}

function matrixStatusElement() {
  let status = document.getElementById('matrixStatus');
  if (!status) {
    status = document.createElement('div');
    status.id = 'matrixStatus';
    status.className = 'matrix-status';
    status.setAttribute('role', 'status');
    status.hidden = true;
    const frame = document.getElementById('matrixFrame');
    frame.parentNode.insertBefore(status, frame);
  }
  return status;
}

// A row's preparation `preparation` that halted, in plain words: the unit, its side, the marked
// effects without any one of which it prepares (`matrixPrepareItem`, `ui_matrix_worker.js`), and
// the error.
function matrixRowFailureText(row, preparation) {
  const { failed, culprits } = preparation;
  const side = row.state.prefix === 'b' ? 'defender' : 'attacker';
  const version = pageState.version;
  const labels = (culprits || []).map(uiKey => matrixControlLabel(row.state.prefix, uiKey, version));
  return `${row.label} (${side}) could not be prepared`
    + (labels.length ? ` with ${labels.join(' or ')}` : '') + `: ${failed}`;
}

// The label of the control `control` a request outcome names: a card control's uiKey on side
// `side`, or a global's key for side null.
function matrixControlLabel(side, control, version) {
  if (side === null) return globalControlLabel(control, version) || control;
  const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === control);
  return (def && controlLabel(def, version)) || control;
}

// The matrix frame's state: null shows `matrixCache` as current; 'calculating' and 'failed' grey
// it as stale under the progress overlay, which takes the pointer, so a stale cell neither shows
// its tooltip nor applies to the card, and the CSV export is disabled.
function setMatrixFrameState(state) {
  const frame = document.getElementById('matrixFrame');
  frame.classList.toggle('is-calculating', state === 'calculating');
  frame.classList.toggle('is-failed', state === 'failed');
  document.getElementById('matrixExportCsv').disabled = state !== null;
}

function matrixFrameIsStale() {
  const frame = document.getElementById('matrixFrame');
  return frame.classList.contains('is-calculating') || frame.classList.contains('is-failed');
}

// Cells completed of the total; before the cells are counted, the units are being prepared.
// `message` replaces the count.
function updateMatrixProgress(completed, total, message) {
  const progress = document.getElementById('matrixProgress');
  const counted = total !== null;
  const label = message || (counted ? `${completed} / ${total} cells` : 'Preparing units…');
  progress.querySelector('.matrix-progress-label').textContent = label;
  progress.querySelector('.matrix-progress-fill').style.transform =
    `scaleX(${counted && total > 0 ? completed / total : 0})`;
  progress.setAttribute('aria-valuetext', label);
  if (counted) {
    progress.setAttribute('aria-valuemax', String(total));
    progress.setAttribute('aria-valuenow', String(completed));
  } else {
    progress.removeAttribute('aria-valuemax');
    progress.removeAttribute('aria-valuenow');
  }
}

function formatMatrixRatioValue(value, matrixMode) {
  if (matrixMode === 'ranged') {
    const percent = value * 100;
    if (percent > 999) return '>999%';
    return `${Math.round(percent)}%`;
  }
  if (!Number.isFinite(value)) return '>99';
  if (value > 99) return '>99';
  if (value < 0.01) return '<0.01';
  return value.toPrecision(2);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function meleeMatrixCellColor(ratio) {
  const logValue = ratio > 0 ? Math.log10(ratio) : -Infinity;
  const scaled = clamp(logValue, -1, 1);
  const red = [214, 72, 72];
  const white = [255, 255, 255];
  const green = [66, 157, 92];
  const rgb = scaled < 0
    ? mixRgb(red, white, scaled + 1)
    : mixRgb(white, green, scaled);
  const textColor = Math.abs(scaled) > 0.68 ? '#fff' : '#1d2438';
  return {
    background: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
    textColor,
  };
}

function rangedMatrixCellColor(value) {
  const red = [214, 72, 72];
  const white = [255, 255, 255];
  const green = [66, 157, 92];
  const percent = value * 100;
  const rgb = percent <= 10
    ? mixRgb(red, white, clamp(percent / 10, 0, 1))
    : mixRgb(white, green, clamp((percent - 10) / 40, 0, 1));
  const textColor = percent <= 2 || percent >= 42 ? '#fff' : '#1d2438';
  return {
    background: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
    textColor,
  };
}

// Which side the ranged matrix shoots with. Only side A attacks in ranged mode; the test is
// written once here.
function isRangedMatrixAttacker(matrixMode, prefix) {
  return matrixMode === 'ranged' && prefix === 'a';
}

// The battlefield the matrix states, in the shape the card's globals take: each global's matrix
// row, as its control holds it (`GLOBAL_FIELDS`, `fields.js`). The matrix mode states the ranged
// pair, since only side a shoots: ranged mode is on exactly in the ranged matrix, and the melee
// matrix states the distance's off value. `perSide` carries the cross-side enchantments for
// **both** sides.
function matrixGlobals(matrixMode, version) {
  const ranged = isRangedMatrixAttacker(matrixMode, 'a');
  const globals = { version };
  for (const field of GLOBAL_FIELDS) {
    const value = field.matrix === false ? ranged
      : field.matrix === 'ranged' && !ranged ? fieldOffValue(field, version)
        : matrixGlobalValue(field.key);
    globals[field.key] = fieldControlValue(field, value);
  }
  return {
    ...globals,
    perSide: crossSidePerSide((side, def) => matrixHasActiveEnchantment(side, def.key)),
  };
}

// One roster row's card state: the card's own roster statement, over the matrix's own settings.
//
// The order is the card's — an empty card, the roster record's statement of it, the settings the
// user chose, and version gating last
// (`applyVersionGating`, the state half of `updateTypeVisibility`). The enchantment rows go on as
// **controls**, keyed by `uiKey`, so a key an ability and an enchantment both name keeps two values
// for the engine's later provided/received contention.
//
// Level, weapon and armor are written after the roster statement, which states none of them.
//
// Which gating rule reaches which control, since both run over this state:
// `matrixEnchantmentValue` **refuses** a gated row, so a version-hidden enchantment never arrives
// with an active value; `applyVersionGating` **clears**, which is what covers the innate rows the
// reader never sees — `applyRosterUnit` writes every ability row the record states, gated or not,
// exactly as it does on the card. The two do overlap on the enchantment rows, which the empty card
// carries at their off values: there the clearing pass rewrites an already-off value and decides
// nothing. Both are needed; neither is a fallback for the other.
function matrixRosterCardState(prefix, unit, enchantmentRows, version) {
  const state = applyRosterUnit(presetDefaultCardState(prefix, version), unit, version);
  const abilities = { ...state.abilities, ...enchantmentRows };
  return applyVersionGating({
    ...state,
    abilities,
    level: matrixSideSetting(prefix, 'level'),
    hero: matrixHeroState(prefix, state.hero),
    weapon: matrixSideSetting(prefix, 'weapon'),
    armor: matrixSideSetting(prefix, 'armor'),
    cityPosition: String(matrixSideSetting(prefix, 'cityPosition')),
    dmg: String(matrixSideSetting(prefix, 'damageTaken')),
  }, version);
}

// A row's display facts, off the identity its card states.
function matrixIdentityTags(state) {
  const { isHero, baseFantastic, baseRace } = state.identity;
  const classTag = isHero ? 'Hero' : baseFantastic ? 'Fantastic' : 'Normal';
  const realm = unitRealmColour(baseFantastic, baseRace);
  return { classTag, realmClass: realm ? `realm-${realm}` : '' };
}

// Whether the matrix offers the roster picker's `entry` as a roster row. A hero is not offered
// (user, 2026-10-09: "for now"); the picker list itself keeps them for a restore and a fixture.
function matrixOffersRosterEntry(entry) {
  return !entry.hero;
}

function predefinedMatrixUnitRows(prefix, enchantmentRows) {
  const version = pageState.version;
  const unitsById = new Map((unitDatabases[version] || []).map(unit => [String(unit.id), unit]));
  return (unitComboboxData[prefix] || [])
    .filter(matrixOffersRosterEntry)
    .map(entry => unitsById.get(entry.id))
    .filter(Boolean)
    .map(unit => {
      const state = matrixRosterCardState(prefix, unit, enchantmentRows, version);
      const { classTag, realmClass } = matrixIdentityTags(state);
      return {
        label: unit.name,
        matchText: [unit.name, unit.category, unit.race, classTag].filter(Boolean).join(' '),
        classTag,
        realmClass,
        unitId: String(unit.id),
        state,
      };
    });
}

let matrixCache = null;
let activeMatrixMode = 'melee';
let matrixWorkerBlobUrl = null;
let matrixWorkerPool = [];
let closeMatrixModal = null;
let matrixActiveRun = null;
const MATRIX_CELL_BATCH_SIZE = 16;
// The deadline of a cell's exact calculation, in milliseconds, after which the cell is estimated
// from samples (CLAUDE.md, *Architecture*).
const MATRIX_EXACT_TIMEOUT_MS = 60;

// A page worker (`pageWorker`), the matrix's or the card's, loads the core sources the page
// already loaded and then its handler (`ui_matrix_worker.js`), read from index.html's data-scope
// tags — the same manifest tools/calculator_sources.js reads from Node. The file list is not
// restated here, nor in the specs that build a worker to check main-thread/worker parity, so
// splitting a source is one edit in index.html.
function matrixWorkerScriptUrls() {
  const urls = [...document.querySelectorAll('script[data-scope="core"]')].map(script => script.src);
  if (!urls.length) throw new Error('matrixWorkerSource: no core <script> tags in index.html');
  const handlers = [...document.querySelectorAll('script[data-scope="worker"]')].map(script => script.src);
  if (handlers.length !== 1) throw new Error('matrixWorkerSource: index.html needs one data-scope="worker" <script> tag');
  return [...urls, ...handlers];
}

function matrixWorkerSource() {
  return `importScripts(${matrixWorkerScriptUrls().map(url => JSON.stringify(url)).join(', ')});\n`;
}

// Chrome lets no worker of a page opened from a file read a file: `importScripts`, `fetch` and a
// worker script URL are all refused for the page's opaque origin. There the matrix runs in one
// frame worker (`matrixFrameWorker`) on the page's thread instead.
function matrixInFrame() {
  return location.protocol === 'file:';
}

function matrixWorkerCount(totalCells) {
  if (matrixInFrame()) return 1;
  const cores = Number(navigator.hardwareConcurrency) || 2;
  return Math.max(1, Math.min(Math.max(1, cores - 1),
    Math.ceil(totalCells / MATRIX_CELL_BATCH_SIZE)));
}

function matrixWorkers(count) {
  while (matrixWorkerPool.length < count) matrixWorkerPool.push(matrixWorker());
  return matrixWorkerPool.slice(0, count);
}

// A new worker running the page's worker handler (`ui_matrix_worker.js`), for the matrix and for the
// card (`ui_card_worker.js`): a Worker over the page's sources, or on a page opened from a file
// the frame that stands in for one (`matrixFrameWorker`). `pageWorkerDiscard` ends it: a worker
// the page discards may still report an error it met while it was being ended, such as an
// `importScripts` the termination aborted, and its owner ignores that report (`discarded`).
function pageWorker() {
  if (matrixInFrame()) return matrixFrameWorker();
  if (!matrixWorkerBlobUrl) matrixWorkerBlobUrl = URL.createObjectURL(
    new Blob([matrixWorkerSource()], { type: 'text/javascript' }));
  return new Worker(matrixWorkerBlobUrl);
}

function pageWorkerDiscard(worker) {
  worker.discarded = true;
  worker.terminate();
}

// A stand-in for a matrix worker that a page opened from a file can run: a hidden frame whose own
// realm loads the same sources with `<script>` tags, which a file page may load, and runs the
// same handler. It has a Worker's `postMessage`, `terminate` and event handlers, and takes each
// message as a task on the page's thread, after the previous one. Messages are cloned into the
// receiving realm, as a worker's are.
function matrixFrameWorker() {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  document.body.appendChild(frame);
  const realm = frame.contentWindow;
  let terminated = false;
  // Each message is a task of its own, queued through a channel, since nested timeouts are
  // clamped to 4 ms and a matrix sends two messages per batch.
  const tasks = [];
  const channel = new MessageChannel();
  channel.port1.onmessage = () => tasks.shift()();
  const task = run => {
    tasks.push(run);
    channel.port2.postMessage(null);
  };
  const endpoint = { onmessage: null, onerror: null, onmessageerror: null };
  const fail = (message, filename = 'matrix frame', lineno = 0) => {
    if (!terminated && endpoint.onerror) endpoint.onerror({ message, filename, lineno });
  };
  realm.addEventListener('error', event => fail(event.message, event.filename, event.lineno));
  realm.postMessage = message => {
    let data;
    try { data = structuredClone(message); }
    catch (error) {
      if (!terminated && endpoint.onmessageerror) endpoint.onmessageerror(error);
      return;
    }
    task(() => { if (!terminated && endpoint.onmessage) endpoint.onmessage({ data }); });
  };
  const loaded = matrixWorkerScriptUrls().reduce((ready, src) => ready.then(() =>
    new Promise((resolve, reject) => {
      const script = realm.document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`${src} failed to load`));
      realm.document.head.appendChild(script);
    })), Promise.resolve());
  endpoint.postMessage = message => {
    const data = realm.structuredClone(message);
    loaded.then(() => task(() => {
      if (terminated) return;
      try { realm.onmessage({ data }); }
      catch (error) { fail(error.message); }
    }), error => fail(error.message));
  };
  endpoint.terminate = () => {
    terminated = true;
    channel.port1.close();
    frame.remove();
  };
  return endpoint;
}

function discardMatrixWorkers() {
  matrixWorkerPool.forEach(pageWorkerDiscard);
  matrixWorkerPool = [];
}

// The reply type that answers each request type (`ui_matrix_worker.js`).
const MATRIX_WORKER_REPLIES = Object.freeze({ prepare:'prepared', initialize:'ready', cells:'cells' });
let matrixWorkerRequestId = 0;

// A pool worker routes each reply to the request whose id it carries (`worker.requests`). A
// reply that answers no waiting request is discarded: it answers a request of a run that has
// settled, such as an initialization the worker finished after the other workers had computed
// every cell. A worker error, or a reply that could not be deserialized, fails every request
// the worker has waiting; a worker error with none waiting is thrown. An error of a worker the
// page has discarded (`pageWorkerDiscard`) is not the page's.
function matrixWorker() {
  const worker = pageWorker();
  worker.requests = new Map();
  const failWaiting = error => {
    for (const request of [...worker.requests.values()]) request.reject(error);
  };
  worker.onmessage = event => {
    const request = worker.requests.get(event.data.id);
    if (request) request.answer(event.data);
  };
  worker.onerror = event => {
    if (worker.discarded) return;
    const error = new Error(`Matrix worker error: ${event.message || 'unknown'} at ${event.filename || 'worker'}:${event.lineno || 0}`);
    if (!worker.requests.size) throw error;
    failWaiting(error);
  };
  worker.onmessageerror = () => failWaiting(new Error('Matrix worker result could not be deserialized.'));
  return worker;
}

// Sends `message` to `worker` and resolves with its reply. The request waits in `run.pending`
// until it is answered: cancelling the run rejects it, and settling the run drops it. A request
// of a run already cancelled is rejected at once.
function matrixWorkerRequest(worker, message, run) {
  const id = ++matrixWorkerRequestId;
  const expected = MATRIX_WORKER_REPLIES[message.type];
  if (!expected) throw new Error(`Matrix worker request has an unknown type ${message.type}`);
  if (run.cancelled) return Promise.reject(run.cancelError);
  return new Promise((resolve, reject) => {
    const request = {
      message,
      drop() {
        worker.requests.delete(id);
        run.pending.delete(request);
      },
      reject(error) {
        request.drop();
        reject(error);
      },
      answer(reply) {
        request.drop();
        if (reply.type === 'error') reject(new Error(reply.message));
        else if (reply.type !== expected) {
          reject(new Error(`Matrix worker answered ${message.type} with ${reply.type}.`));
        } else resolve(reply);
      },
    };
    worker.requests.set(id, request);
    run.pending.add(request);
    try { worker.postMessage({ ...message, id }); }
    catch (error) { request.reject(error); }
  });
}

// The matrix's fixed settings by pair of rows (CLAUDE.md, *Architecture*: a fixed setting a
// Ruling derives from both cards is decided before either preparation): each side's classes, the
// distinct facts the fixed settings read of its rows (`contextFacts`, `engines.js`), with each
// row's class as `row.contextClass`; and `contexts[a][b]`, the context of a pair of an attacker of
// class `a` and a defender of class `b`.
function matrixContexts(routines, version, globals, attackers, defenders) {
  const classes = { a: [], b: [] };
  for (const [side, rows] of [['a', attackers], ['b', defenders]]) {
    const keys = new Map();
    for (const row of rows) {
      const facts = routines.contextFacts(row.state, side, version);
      const key = JSON.stringify(facts);
      if (!keys.has(key)) {
        keys.set(key, classes[side].length);
        classes[side].push(facts);
      }
      row.contextClass = keys.get(key);
    }
  }
  return { classes, contexts: classes.a.map(a =>
    classes.b.map(b => routines.contextFromFacts(a, b, globals))) };
}

// Prepares each distinct row once under each class of the other side (`matrixContexts`), since
// its preparation reads the context of its pair, spread over the workers, and gives every row its
// preparation under each class of the other side, by that class (`row.preparations`), as the
// worker returns it (`matrixPrepareItem`, `ui_matrix_worker.js`): its packed NativeUnit, the
// reasons the port does not prepare it, or the error its preparation halted on. `groups` are
// `[side, rows, marked]`, `marked` the uiKeys of the side's matrix-marked controls.
async function matrixPrepareRows(groups, { classes, contexts }, workers, run, engine) {
  const distinct = new Map();
  const jobs = [];
  for (const [side, rows, marked] of groups) for (const row of rows) {
    row.preparationJobs = classes[side === 'a' ? 'b' : 'a'].map((_, otherClass) => {
      const key = `${side}:${otherClass}:${JSON.stringify(row.state)}`;
      if (!distinct.has(key)) {
        distinct.set(key, jobs.length);
        jobs.push({ state:row.state, side, marked, context: side === 'a'
          ? [row.contextClass, otherClass] : [otherClass, row.contextClass] });
      }
      return distinct.get(key);
    });
  }
  const portions = workers.map((_, index) => jobs.slice(
    Math.floor(index * jobs.length / workers.length),
    Math.floor((index + 1) * jobs.length / workers.length)));
  const replies = await Promise.all(workers.map((worker, index) =>
    matrixWorkerRequest(worker, {type:'prepare', contexts, items:portions[index], engine}, run)));
  if (run.cancelled) throw run.cancelError;
  const prepared = replies.flatMap(reply => reply.prepared);
  if (prepared.length !== jobs.length) {
    throw new Error(`Matrix preparation returned ${prepared.length} units for ${jobs.length} `
      + 'preparations.');
  }
  for (const [, rows] of groups) for (const row of rows) {
    row.preparations = row.preparationJobs.map(job => prepared[job]);
    delete row.preparationJobs;
  }
}

// A cell the port does not execute, an invalid matchup and a refused attack have no ratio. An
// invalid matchup (`invalid`) counts in neither ranking. The rankings read a refused attack by its
// group (`refusalRanking`, NATIVE_REFUSAL_RANKING): one whose attacker cannot attack any defender is
// a loss in the attacker's ranking only; one whose defender cannot be hit is a loss for the
// attacker and a win for the defender. A unit with no counted cell has no sort key, and sorts
// after every unit that has one.
const matrixCellCounted = (cell, groups) => !cell.invalid
  && (!cell.refused || groups.includes(cell.refusalRanking));
const MATRIX_ATTACKER_COUNTS = [NATIVE_REFUSAL_RANKING.ATTACKER, NATIVE_REFUSAL_RANKING.DEFENDER];
const MATRIX_DEFENDER_COUNTS = [NATIVE_REFUSAL_RANKING.DEFENDER];

function cappedLog10Ratio(value) {
  if (value <= 0) return -2;
  if (!Number.isFinite(value)) return 2;
  return clamp(Math.log10(value), -2, 2);
}

// A melee cell's attacker ratio for the sort keys: a counted refused attack is a loss for the
// attacker, as if it dealt no damage; null for a cell not counted or not executed.
function meleeMatrixSortRatio(cell, groups) {
  if (!matrixCellCounted(cell, groups)) return null;
  return cell.refused ? 0 : cell.ratio;
}

// A unit's melee sort key over its counted ratios: the share of those matchups it wins, a ratio
// of exactly 1 as half a win, then its mean capped log ratio.
function meleeMatrixSortKey(values) {
  if (!values.length) return null;
  const wins = values.reduce((sum, value) => sum + (value > 1 ? 1 : value === 1 ? 0.5 : 0), 0);
  const meanLog = values.reduce((sum, value) => sum + cappedLog10Ratio(value), 0) / values.length;
  return { winShare: wins / values.length, meanLog };
}

function meleeMatrixAttackerSortKey(cells, defenderIndexes) {
  return meleeMatrixSortKey(defenderIndexes
    .map(defenderIndex => meleeMatrixSortRatio(cells[defenderIndex], MATRIX_ATTACKER_COUNTS))
    .filter(value => value != null));
}

function meleeMatrixDefenderSortKey(rows, defenderIndex) {
  return meleeMatrixSortKey(rows.map(row => {
    const attackerRatio = meleeMatrixSortRatio(row.cells[defenderIndex], MATRIX_DEFENDER_COUNTS);
    if (attackerRatio == null) return null;
    return attackerRatio > 0 ? 1 / attackerRatio : Infinity;
  }).filter(value => value != null));
}

function meanMatrixCellValue(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// A ranged mean over the counted cells, a counted refused attack as 0 damage.
function rangedMatrixMeanDamage(cells, groups) {
  return meanMatrixCellValue(cells.filter(cell => matrixCellCounted(cell, groups))
    .map(cell => (cell.refused ? 0 : cell.ratio)).filter(value => value != null));
}

function rangedMatrixAttackerMeanDamage(cells, defenderIndexes) {
  return rangedMatrixMeanDamage(defenderIndexes.map(defenderIndex => cells[defenderIndex]),
    MATRIX_ATTACKER_COUNTS);
}

function rangedMatrixDefenderMeanDamage(rows, defenderIndex) {
  return rangedMatrixMeanDamage(rows.map(row => row.cells[defenderIndex]), MATRIX_DEFENDER_COUNTS);
}

function compareMeleeMatrixSortKeys(a, b) {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (a.winShare !== b.winShare) return a.winShare < b.winShare ? -1 : 1;
    if (a.meanLog !== b.meanLog) return a.meanLog < b.meanLog ? -1 : 1;
    return 0;
  }
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function numericMeleeMatrixCsvValue(ratio) {
  if (ratio == null) return '';
  if (Number.isFinite(ratio)) return ratio.toPrecision(3);
  return '1e99';
}

function csvEscape(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function matrixCombatOptions(matrixMode) {
  return {
    isRanged: matrixMode === 'ranged',
    version: pageState.version,
    exactTimeoutMs: MATRIX_EXACT_TIMEOUT_MS,
  };
}

// Resolves with the complete matrix. `onProgress(completed, total)`, if given, is called with the
// cells completed once the cells are counted and after every batch.
async function buildMatrixCache(attackerEnchantments, defenderEnchantments, matrixMode, onProgress) {
  if (matrixActiveRun) matrixActiveRun.cancel();
  const opts = matrixCombatOptions(matrixMode);
  const { version } = opts;
  const isRangedMatrix = matrixMode === 'ranged';
  const globals = matrixGlobals(matrixMode, version);
  // `pending` holds the run's requests still waiting for a reply (`matrixWorkerRequest`).
  const run = { pending:new Set(), cancelled:false, cancelError:null, cancel() {
    if (this.cancelled) return;
    this.cancelled = true;
    this.cancelError = new Error('Matrix calculation cancelled');
    this.cancelError.matrixCancelled = true;
    discardMatrixWorkers();
    for (const request of [...this.pending]) request.reject(this.cancelError);
    if (matrixActiveRun === this) matrixActiveRun = null;
  }, release() {
    for (const request of [...this.pending]) request.drop();
  } };
  matrixActiveRun = run;
  const defenders = predefinedMatrixUnitRows('b', defenderEnchantments);
  const candidateAttackers = predefinedMatrixUnitRows('a', attackerEnchantments);
  const routines = engineRoutines(version);
  let pairing;
  const workers = matrixWorkers(matrixWorkerCount(candidateAttackers.length * defenders.length));
  // The version's engine module, which the page compiled at startup (nativeEngineModule) and each
  // worker instantiates for its preparation and its cells; none for a version no module serves.
  let engine = null;
  let attackers, input;
  // Each side's distinct preparations of its rows (`units`), and of each row the index there of
  // its preparation under each class of the other side (`unitIndexes`).
  const units = { a: [], b: [] };
  const unitIndexes = new Map();
  try {
    pairing = matrixContexts(routines, version, globals, candidateAttackers, defenders);
    if (nativeEngineServes(version)) engine = await nativeEngineModule(version);
    await matrixPrepareRows([['b', defenders, Object.keys(defenderEnchantments)],
      ['a', candidateAttackers, Object.keys(attackerEnchantments)]], pairing, workers, run, engine);
    // The ranged roster filter reads the prepared unit's own ranged attack, under any defender.
    attackers = candidateAttackers.filter(row => !isRangedMatrix || row.preparations
      .some(preparation => !preparation.supported || routines.hasRangedAttack(preparation.unit)));
    for (const [side, rows] of [['a', attackers], ['b', defenders]]) {
      const index = new Map();
      for (const row of rows) {
        unitIndexes.set(row, row.preparations.map(preparation => {
          if (!index.has(preparation)) index.set(preparation, units[side].push(preparation) - 1);
          return index.get(preparation);
        }));
      }
    }
    // The input region every worker loads: the preparations' packed units. Every pair's context
    // has the support the globals give it.
    const unit = preparation => preparation.supported ? preparation.unit : null;
    input = routines.clickSupported(version)
      && [...units.a, ...units.b].some(preparation => preparation.supported)
      ? routines.inputImage(pairing.contexts[0][0], units.a.map(unit), units.b.map(unit)) : null;
  } catch (error) {
    run.release();
    if (matrixActiveRun === run) {
      discardMatrixWorkers();
      matrixActiveRun = null;
    }
    throw error;
  }

  // A cell of a row whose preparation for it halted carries that row's error (`rowError`);
  // `damage` is a computed cell's means and remaining HP (`ui_matrix_worker.js`).
  const rowError = (row, other) => {
    const preparation = row.preparations[other.contextClass];
    return preparation.failed ? matrixRowFailureText(row, preparation) : null;
  };
  const rows = attackers.map((attackerInfo, attackerIndex) => ({
    attackerIndex,
    info: attackerInfo,
    cells: defenders.map((defenderInfo, defenderIndex) => {
      const failure = rowError(attackerInfo, defenderInfo) || rowError(defenderInfo, attackerInfo);
      const error = failure && `Calculation error: ${failure}`;
      return {
        defenderIndex,
        ratio: undefined,
        unsupported: null,
        invalid: null,
        note: null,
        sampled: false,
        refused: false,
        refusalRanking: null,
        damage: null,
        error,
        rowError: !!error,
      };
    }),
  }));
  const cache = {
    allAttackerIndexes: attackers.map((_, i) => i),
    allDefenderIndexes: defenders.map((_, i) => i),
    rows,
    defenders,
    mode: matrixMode,
    globals,
  };
  if (onProgress) onProgress(0, attackers.length * defenders.length);
  // Every worker gets the input region, each pair of classes' context, each preparation's support,
  // each row's class and the index of its preparation under each class of the other side, and
  // pulls from one work queue.
  // A preparation that halted states no reasons: its cells carry its error (`rowError`).
  const support = preparation => (preparation.supported ? { supported: true }
    : preparation.failed ? { supported: false, unsupported: [], invalid: [] }
      : { supported: false, unsupported: preparation.unsupported,
        invalid: preparation.invalid });
  const initialization = { contexts: pairing.contexts, input,
    units: { a: units.a.map(support), b: units.b.map(support) },
    rows: { a: attackers.map(row => ({ contextClass: row.contextClass,
      units: unitIndexes.get(row) })),
    b: defenders.map(row => ({ contextClass: row.contextClass, units: unitIndexes.get(row) })) } };
  // Each worker is initialized and then takes batches from one queue until it is empty. The run
  // completes when every cell has its result, without waiting for a worker whose initialization
  // has not answered by then; that request is dropped and its reply discarded.
  await new Promise((resolve, reject) => {
    const totalCells = attackers.length * defenders.length;
    let nextCell = 0;
    let completedCells = 0;
    let settled = false;
    function settle(error) {
      if (settled) return;
      settled = true;
      run.release();
      if (matrixActiveRun === run) {
        if (error) discardMatrixWorkers();
        matrixActiveRun = null;
      }
      if (error) reject(error);
      else resolve();
    }
    // A matrix with no attacker or no defender has no cell to wait for.
    if (!totalCells) {
      settle();
      return;
    }
    async function work(worker) {
      await matrixWorkerRequest(worker, { type: 'initialize', engine, ...initialization,
        opts:{...opts,totalDefenders:defenders.length,defenderOffset:0} }, run);
      while (nextCell < totalCells) {
        const start = nextCell;
        const count = Math.min(MATRIX_CELL_BATCH_SIZE, totalCells - start);
        nextCell += count;
        const { ratios, reasons, invalid, notes, sampled, refused, rankings, damage, errors } =
          await matrixWorkerRequest(worker, { type: 'cells', start, count }, run);
        if ([ratios, reasons, invalid, notes, sampled, refused, rankings, damage, errors]
          .some(values => !Array.isArray(values) || values.length !== count)) {
          throw new Error('Matrix worker returned an unexpected cell batch.');
        }
        for (let i = 0; i < count; i++) {
          const row = Math.floor((start + i) / defenders.length);
          const col = (start + i) % defenders.length;
          const cell = rows[row].cells[col];
          cell.ratio = ratios[i];
          cell.unsupported = reasons[i];
          cell.invalid = invalid[i];
          cell.note = notes[i];
          cell.sampled = sampled[i];
          cell.refused = refused[i];
          cell.refusalRanking = rankings[i];
          cell.damage = damage[i];
          if (errors[i]) cell.error = `Calculation error in this matchup: ${errors[i]}`;
        }
        completedCells += count;
        if (onProgress) onProgress(completedCells, totalCells);
        if (completedCells === totalCells) settle();
      }
    }
    for (const worker of workers) work(worker).catch(settle);
  });

  return cache;
}

// The lines of the name filter of `side` (`attacker` or `defender`), trimmed and lowercased.
function matrixNameFilterTerms(side) {
  const text = pageState.matrixNameFilters[side];
  return text
    .split(/\r?\n/)
    .map(term => term.trim().toLowerCase())
    .filter(Boolean);
}

function filterMeleeMatrixIndexes(indexes, infos, terms) {
  if (!terms.length) return indexes;
  return indexes.filter(index => {
    const matchText = String(infos[index]?.matchText || infos[index]?.label || '').toLowerCase();
    return terms.some(term => matchText.includes(term));
  });
}

function escHtmlAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Whether a computed melee cell is one in which neither side deals damage. Its ratio is 1, which
// the rankings count as an even trade (`meleeMatrixSortKey`); the page shows it as `0/0`, and the
// CSV export likewise.
function matrixCellNoDamage(cell, mode) {
  if (mode === 'ranged' || !cell.damage || cell.ratio === null) return false;
  const [meanA, meanB, aRemHP, bRemHP] = cell.damage;
  return (meanA === 0 || aRemHP <= 0) && (meanB === 0 || bRemHP <= 0);
}

// An invalid matchup (`invalid`, dosInvalidMatchupMessage, `dos_sites.js`) and a refused attack
// show a dash, the invalid matchup hatched, with its statements or the engine's refusal as the
// tooltip, and an invalid matchup also names the inputs the port does not compute yet; any other
// cell the port does not compute yet shows `?` with the reasons. A cell whose calculation halted shows `!` with its error. A computed cell's tooltip is
// built when it is first hovered (`matrixComputedCellTooltip`), so it is not carried here.
function matrixCellPresentation(cell, mode) {
  const view = (kind, text, tooltip) => ({ className: `matrix-cell matrix-cell-${kind}`, text,
    tooltip, background: '', color: '' });
  if (cell.error) return view('error', '!', cell.error);
  const notComputed = cell.unsupported ? 'Not computed yet: ' + cell.unsupported.join('; ') : null;
  if (cell.invalid) {
    return view('invalid', '—', [dosInvalidMatchupMessage(cell.invalid), notComputed]
      .filter(Boolean).join('\n'));
  }
  if (cell.refused) return view('refused', '—', cell.note);
  if (cell.ratio === null) return view('unsupported', '?', notComputed);
  // A cell estimated from samples is shown as an exact one is (user, 2026-10-23).
  if (matrixCellNoDamage(cell, mode)) return { className: 'matrix-cell matrix-cell-nodamage',
    text: '0/0', tooltip: null, background: '', color: '' };
  const color = (mode === 'ranged' ? rangedMatrixCellColor : meleeMatrixCellColor)(cell.ratio);
  return { className: 'matrix-cell', text: formatMatrixRatioValue(cell.ratio, mode),
    tooltip: null, background: color.background, color: color.textColor };
}

function formatMatrixPercent(share) {
  const percent = share * 100;
  return percent > 0 && percent < 0.1 ? '<0.1%' : `${percent.toFixed(1)}%`;
}

// A computed cell's tooltip: the matchup, each side's mean damage, its net HP loss, against its
// remaining HP behind the value, the estimate's note, and what each unit's marked effects did.
function matrixComputedCellTooltip(cell, attacker, defender, mode) {
  const [meanA, meanB, aRemHP, bRemHP] = cell.damage;
  const shareA = aRemHP > 0 ? meanA / aRemHP : 0;
  const shareB = bRemHP > 0 ? meanB / bRemHP : 0;
  const damageLine = (unit, mean, remaining, share) => `Damage to ${unit.label}: `
    + `${mean.toFixed(2)} of ${remaining} HP (${formatMatrixPercent(share)})`;
  const lines = [`${attacker.label} attacks ${defender.label}`
      + (mode === 'ranged' ? ' with a ranged attack' : ' in melee'),
    damageLine(defender, meanB, bRemHP, shareB),
    damageLine(attacker, meanA, aRemHP, shareA)];
  if (mode === 'ranged') lines.push(`Value: ${formatMatrixPercent(shareB)} of the defender's HP.`);
  else if (matrixCellNoDamage(cell, mode)) lines.push('Neither side deals damage.');
  else {
    lines.push(`Value: ${formatMatrixPercent(shareB)} ÷ ${formatMatrixPercent(shareA)} = `
      + formatMatrixRatioValue(cell.ratio, mode));
  }
  if (cell.note) lines.push(cell.note);
  return lines.join('\n');
}

// The tooltip a computed cell of the rendered table gets when first hovered. A cell that carries
// its tooltip from rendering keeps it. Headers have none: a click on a cell opens the matchup on
// the cards, which show what each unit's marked effects did.
function matrixLazyTooltip(el) {
  if (!matrixCache) return null;
  const attacker = matrixCache.rows[parseInt(el.dataset.atkIdx, 10)];
  const def = parseInt(el.dataset.defIdx, 10);
  const cell = attacker && attacker.cells[def];
  if (!cell || !cell.damage || cell.error) return null;
  return matrixComputedCellTooltip(cell, attacker.info, matrixCache.defenders[def], matrixCache.mode);
}

function renderMatrixTable() {
  const wrap = document.getElementById('matrixTableWrap');
  if (!wrap) return;
  if (!matrixCache) return;

  const { matrixRows, matrixCols } = currentMatrixView();
  if (!matrixRows || !matrixCols) return;

  const parts = [
    '<table class="matrix-table"><thead><tr>',
    '<th class="matrix-corner-header"><span class="matrix-corner-attacker">Attacker</span><span class="matrix-corner-defender">Defender</span></th>',
  ];
  for (const defCol of matrixCols) {
    const rc = defCol.info.realmClass ? ` ${escHtmlAttr(defCol.info.realmClass)}` : '';
    parts.push(`<th scope="col" class="matrix-col-header" data-def-idx="${defCol.defenderIndex}"><span class="matrix-col-label${rc}">${escHtmlAttr(defCol.info.label)}</span></th>`);
  }
  parts.push('</tr></thead><tbody>');
  for (const atkRow of matrixRows) {
    const rc = atkRow.info.realmClass ? ` class="${escHtmlAttr(atkRow.info.realmClass)}"` : '';
    parts.push(`<tr><th scope="row" data-atk-idx="${atkRow.attackerIndex}"><span${rc}>${escHtmlAttr(atkRow.info.label)}</span></th>`);
    for (const defCol of matrixCols) {
      const cell = atkRow.cells[defCol.defenderIndex];
      const view = matrixCellPresentation(cell, matrixCache.mode);
      const tooltip = view.tooltip ? ` data-tooltip="${escHtmlAttr(view.tooltip)}"` : '';
      const style = view.background ? ` style="background-color:${view.background};color:${view.color}"` : '';
      parts.push(`<td class="${view.className}" data-atk-idx="${atkRow.attackerIndex}" data-def-idx="${defCol.defenderIndex}"${tooltip}${style}>${escHtmlAttr(view.text)}</td>`);
    }
    parts.push('</tr>');
  }
  parts.push('</tbody></table>');
  wrap.innerHTML = parts.join('');
  const tableEl = wrap.querySelector('.matrix-table');
  if (tableEl) {
    tableEl.addEventListener('click', e => {
      const cell = e.target.closest('td.matrix-cell');
      if (!cell) return;
      const atkIdx = parseInt(cell.dataset.atkIdx, 10);
      const defIdx = parseInt(cell.dataset.defIdx, 10);
      if (Number.isNaN(atkIdx) || Number.isNaN(defIdx)) return;
      applyMatrixCellToMain(atkIdx, defIdx);
    });
    // A computed cell's tooltip is built on first hover rather than for every cell up front;
    // `pointerover` precedes the pointer's mouse events, which the tooltip reads.
    tableEl.addEventListener('pointerover', e => {
      const target = e.target.closest('td.matrix-cell');
      if (!target || target.dataset.tooltip) return;
      const text = matrixLazyTooltip(target);
      if (text) target.dataset.tooltip = text;
    });
  }
}

// The matchup of a cell opened on the card: each side's row card state, the one the cell was
// computed from, and the matrix's globals (`pageStateApplyMatrixCell`, `page_state.js`).
function applyMatrixCellToMain(attackerIndex, defenderIndex) {
  if (!matrixCache) return;
  const attackerInfo = matrixCache.rows[attackerIndex]?.info;
  const defenderInfo = matrixCache.defenders[defenderIndex];
  if (!attackerInfo || !defenderInfo) return;
  commitPageState(pageStateApplyMatrixCell(pageState, { a: attackerInfo, b: defenderInfo },
    matrixCache.globals));
  if (typeof closeMatrixModal === 'function') closeMatrixModal();
}

function currentMatrixView() {
  if (!matrixCache) return {};

  const isRangedMatrix = matrixCache.mode === 'ranged';
  const { defenders: sortDefenders, attackers: sortAttackers } = matrixSortState();
  const attackerFilterTerms = matrixNameFilterTerms('attacker');
  const defenderFilterTerms = matrixNameFilterTerms('defender');

  const attackerIndexes = filterMeleeMatrixIndexes(
    matrixCache.allAttackerIndexes,
    matrixCache.rows.map(row => row.info),
    attackerFilterTerms
  );
  const defenderIndexes = filterMeleeMatrixIndexes(
    matrixCache.allDefenderIndexes,
    matrixCache.defenders,
    defenderFilterTerms
  );
  const matrixRows = attackerIndexes.map((attackerIndex, viewIndex) => {
    const cachedRow = matrixCache.rows[attackerIndex];
    return {
      attackerIndex,
      viewIndex,
      info: cachedRow.info,
      cells: cachedRow.cells,
      sortKey: isRangedMatrix
        ? rangedMatrixAttackerMeanDamage(cachedRow.cells, defenderIndexes)
        : meleeMatrixAttackerSortKey(cachedRow.cells, defenderIndexes),
    };
  });
  const matrixCols = defenderIndexes.map((defenderIndex, viewIndex) => ({
    defenderIndex,
    viewIndex,
    info: matrixCache.defenders[defenderIndex],
    sortKey: isRangedMatrix
      ? rangedMatrixDefenderMeanDamage(matrixRows, defenderIndex)
      : meleeMatrixDefenderSortKey(matrixRows, defenderIndex),
  }));
  // A unit without a sort key, no cell of whose line is counted, goes last.
  const keyless = (a, b) => (a.sortKey === null) - (b.sortKey === null);
  if (sortAttackers) {
    matrixRows.sort((a, b) => keyless(a, b) || compareMeleeMatrixSortKeys(b.sortKey, a.sortKey)
      || (a.viewIndex - b.viewIndex));
  }
  if (sortDefenders) {
    matrixCols.sort((a, b) => {
      const sortResult = isRangedMatrix
        ? compareMeleeMatrixSortKeys(a.sortKey, b.sortKey)
        : compareMeleeMatrixSortKeys(b.sortKey, a.sortKey);
      return keyless(a, b) || sortResult || (a.viewIndex - b.viewIndex);
    });
  }

  return { matrixRows, matrixCols };
}

// The matrix as the page shows it, one grid of values, which stay numbers: an invalid matchup, a
// refused attack, a cell not computed yet and a calculation error are empty, and a melee cell in which neither side deals
// damage is `0/0`. A cell estimated from samples is exported as an exact one is.
function buildMatrixCsv() {
  const { matrixRows, matrixCols } = currentMatrixView();
  if (!matrixRows || !matrixCols) return '';
  const mode = matrixCache.mode;
  const grid = (corner, value) => [
    [corner, ...matrixCols.map(col => col.info.label)].map(csvEscape).join(','),
    ...matrixRows.map(attackerRow => [csvEscape(attackerRow.info.label),
      ...matrixCols.map(defenderCol => value(attackerRow.cells[defenderCol.defenderIndex]))]
      .join(',')),
  ];
  const lines = grid('Attacker / Defender', cell => (cell.error ? ''
    : matrixCellNoDamage(cell, mode) ? '0/0' : numericMeleeMatrixCsvValue(cell.ratio)));
  return lines.join('\r\n');
}

async function writeTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (err) {
      // Fall through to the legacy copy path if browser policy blocks the API.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand('copy')) throw new Error('Copy command failed');
  } catch (err) {
    throw err;
  } finally {
    document.body.removeChild(textarea);
  }
}

async function exportMatrixCsvToClipboard(button) {
  if (!matrixCache) await renderMatrixSnapshot();
  const csv = buildMatrixCsv();
  if (!csv) return;

  const originalText = button ? button.textContent : '';
  try {
    await writeTextToClipboard(csv);
    if (button) button.textContent = 'Copied';
  } catch (err) {
    if (button) button.textContent = 'Copy failed';
  } finally {
    if (button) {
      window.setTimeout(() => {
        button.textContent = originalText || 'Export csv to clipboard';
      }, 1400);
    }
  }
}

async function swapMatrixSides() {
  commitPageState(pageStateSwapMatrixSides(pageState));
  updateMatrixDrawerBadges();
  await renderMatrixSnapshot();
}

// localStorage key remembering whether the combined Settings & Filters panel
// was last left open. First visit falls back to a screen-size default.
const MATRIX_SIDE_OPEN_KEY = 'matrixSidePanelOpen_v1';

function matrixSideDefaultOpen() {
  try {
    const raw = localStorage.getItem(MATRIX_SIDE_OPEN_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch (e) { /* storage disabled */ }
  // Wide screens have room to keep the panel open beside the matrix.
  return window.innerWidth >= 1000;
}

// Wire the combined left-edge Settings & Filters panel. It pushes the matrix
// (a real flex item) rather than overlaying it, and its open/closed state
// persists across sessions.
function initMatrixSidePanel() {
  const panel = document.getElementById('matrixSidePanel');
  const toggle = document.getElementById('matrixSideToggle');
  if (!panel || !toggle) return;

  const setOpen = (open, persist) => {
    panel.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (persist) {
      try { localStorage.setItem(MATRIX_SIDE_OPEN_KEY, open ? '1' : '0'); } catch (e) { /* ignore */ }
    }
  };

  setOpen(matrixSideDefaultOpen(), false);
  toggle.addEventListener('click', () => setOpen(!panel.classList.contains('open'), true));
}

// The matrix's name filters, by the side whose roster they filter. Their values are the page
// state's (`matrixNameFilters`, `page_state.js`), written by the renderer.
const MATRIX_NAME_FILTER_IDS = { attacker: 'matrixAttackerNameFilter', defender: 'matrixDefenderNameFilter' };

// The stated name filters a textarea cannot hold: a filter is a string, and a textarea's value
// has its line breaks normalised to LF, so a string with a CR is not one it offers. A side the
// state leaves out is empty; a key that names no side is ignored.
function matrixNameFilterOffences(filters) {
  if (filters === undefined) return [];
  if (!isPlainStateObject(filters)) return [`matrixNameFilters=${describeStatedValue(filters)} (not an object)`];
  const offences = [];
  for (const [side, id] of Object.entries(MATRIX_NAME_FILTER_IDS)) {
    if (!Object.prototype.hasOwnProperty.call(filters, side)) continue;
    const value = filters[side];
    if (typeof value !== 'string' || value.includes('\r')) {
      offences.push(`#${id}=${describeStatedValue(value)} (a string without CR)`);
    }
  }
  return offences;
}

function writeMatrixNameFilters(filters) {
  for (const [side, id] of Object.entries(MATRIX_NAME_FILTER_IDS)) {
    const el = document.getElementById(id);
    if (el.value !== filters[side]) el.value = filters[side];
  }
}


function initMatrixModal() {
  const openBtn = document.getElementById('meleeMatrixBtn');
  const rangedOpenBtn = document.getElementById('rangedMatrixBtn');
  const modal = document.getElementById('matrixModal');
  const closeBtn = document.getElementById('matrixClose');
  const exportBtn = document.getElementById('matrixExportCsv');
  const swapSidesBtn = document.getElementById('matrixSwapSides');
  const attackerFilter = document.getElementById('matrixAttackerNameFilter');
  const defenderFilter = document.getElementById('matrixDefenderNameFilter');
  const sortDefenders = document.getElementById('matrixSortDefenders');
  const sortAttackers = document.getElementById('matrixSortAttackers');
  if (!openBtn || !modal || !closeBtn) return;
  writeMatrixSortControls();

  let pendingFilterRender = 0;
  // A stale matrix is not re-rendered: the calculation in flight renders with the view as it
  // then stands.
  const renderOpenMatrixTable = () => {
    if (modal.classList.contains('is-open') && !matrixFrameIsStale()) renderMatrixTable();
  };
  const scheduleFilterRender = () => {
    clearTimeout(pendingFilterRender);
    pendingFilterRender = setTimeout(() => {
      pendingFilterRender = 0;
      renderOpenMatrixTable();
    }, 150);
  };

  const open = (matrixMode) => {
    const btn = matrixMode === 'ranged' && rangedOpenBtn ? rangedOpenBtn : openBtn;
    const originalHtml = btn.innerHTML;
    btn.innerHTML = 'Calculating...';
    btn.disabled = true;
    requestAnimationFrame(() => requestAnimationFrame(async () => {
      try {
        activeMatrixMode = matrixMode;
        setPageMatrix(pageState.matrix);
        updateMatrixDrawerBadges();
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        const tip = document.getElementById('tt');
        if (tip) tip.style.display = 'none';
        closeBtn.focus();
        if (!await renderMatrixSnapshot()) return;
      } catch (err) {
        if (!err.matrixCancelled) console.error('Matrix calculation failed:', err);
      } finally {
        btn.innerHTML = originalHtml;
        btn.disabled = false;
      }
    }));
  };
  const close = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    (activeMatrixMode === 'ranged' && rangedOpenBtn ? rangedOpenBtn : openBtn).focus();
  };
  closeMatrixModal = close;

  openBtn.addEventListener('click', () => open('melee'));
  if (rangedOpenBtn) rangedOpenBtn.addEventListener('click', () => open('ranged'));
  closeBtn.addEventListener('click', close);
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      void exportMatrixCsvToClipboard(exportBtn);
    });
  }
  if (swapSidesBtn) {
    swapSidesBtn.addEventListener('click', async () => {
      swapSidesBtn.disabled = true;
      try {
        await swapMatrixSides();
      } finally {
        swapSidesBtn.disabled = false;
        swapSidesBtn.focus();
      }
    });
  }
  // The sort checkboxes are matrix state (`matrixSortState`), saved with its rows.
  for (const [key, el] of [['defenders', sortDefenders], ['attackers', sortAttackers]]) {
    if (!el) continue;
    el.addEventListener('change', () => {
      setPageMatrix(withMatrixSort(pageState.matrix,
        { ...matrixSortState(), [key]: el.checked }));
      renderOpenMatrixTable();
    });
  }
  for (const [side, el] of [['attacker', attackerFilter], ['defender', defenderFilter]]) {
    el.addEventListener('input', () => {
      setPageMatrixState({ matrixNameFilters: { ...pageState.matrixNameFilters, [side]: el.value } });
      updateMatrixDrawerBadges();
      scheduleFilterRender();
    });
  }
  initMatrixSidePanel();
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });
  modal.addEventListener('wheel', e => {
    e.stopPropagation();
  }, { passive: true });
  modal.addEventListener('touchmove', e => {
    e.stopPropagation();
  }, { passive: true });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
  });
}

