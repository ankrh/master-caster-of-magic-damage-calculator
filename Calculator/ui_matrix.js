// --- UI Layer: the matrix view ---
// Builds each side's matrix stats, runs cell batches through matrix workers, and renders the
// table, its CSV export and the modal.

async function renderMatrixSnapshot() {
  const displayRun = {};
  matrixDisplayRun = displayRun;
  const startedAt = performance.now();
  let pendingRender = false;
  let pendingProgress = null;
  let pendingTimer = null;
  function flushDisplay() {
    pendingTimer = null;
    if (matrixDisplayRun !== displayRun) return;
    if (pendingRender) {
      renderMatrixTable();
      pendingRender = false;
      if (matrixDisplayTiming && matrixDisplayTiming.firstResultMs === null)
        matrixDisplayTiming.firstResultMs = performance.now() - startedAt;
    }
    if (pendingProgress) {
      updateMatrixProgress(...pendingProgress);
      pendingProgress = null;
    }
  }
  matrixDisplayTiming = { firstResultMs: null, completeMs: null };
  const titleEl = document.getElementById('matrixTitle');
  const noteEl = document.querySelector('.matrix-modal-note');
  const versionEl = document.getElementById('matrixVersion');
  const gameVersion = document.getElementById('gameVersion');
  const isRangedMatrix = activeMatrixMode === 'ranged';
  if (titleEl) {
    titleEl.textContent = isRangedMatrix ? 'Ranged Matrix' : 'Melee Matrix';
  }
  if (noteEl) {
    noteEl.textContent = isRangedMatrix
      ? 'Value shown is the % HP damage done to the defender.'
      : 'Value shown is the % HP damage done to the defender divided by % HP damage done to the attacker.';
  }
  if (versionEl && gameVersion) {
    versionEl.textContent = `Game version: ${gameVersion.selectedOptions[0].textContent}`;
  }
  ensureMatrixPropertyStateLoaded();
  renderAllMatrixPropLists();
  // The enchantment rows in card-state shape (`uiKey` -> control value): the roster rows overlay
  // them onto the card state `applyRosterUnit` produced.
  const attackerEnchantments = matrixEnchantmentRows('a');
  const defenderEnchantments = matrixEnchantmentRows('b');
  const wrap = document.getElementById('matrixTableWrap');
  if (wrap) wrap.classList.add('is-loading');
  try {
    await buildMatrixCache(attackerEnchantments, defenderEnchantments, activeMatrixMode, {
      ready(cache) {
        if (matrixDisplayRun !== displayRun) return;
        matrixCache = cache;
        renderMatrixTable();
        updateMatrixProgress(0, cache.rows.length * cache.defenders.length);
      },
      batch(_changedCells, completed, total) {
        if (matrixDisplayRun !== displayRun) return;
        pendingRender = true;
        pendingProgress = [completed, total];
        if (completed === total) {
          if (pendingTimer !== null) clearTimeout(pendingTimer);
          flushDisplay();
        } else if (matrixDisplayTiming.firstResultMs === null) {
          flushDisplay();
        } else if (pendingTimer === null) pendingTimer = setTimeout(flushDisplay, 250);
      },
    });
    if (matrixDisplayRun !== displayRun) return false;
    if (matrixDisplayTiming) matrixDisplayTiming.completeMs = performance.now() - startedAt;
    return true;
  } catch (error) {
    if (error.matrixCancelled) return false;
    throw error;
  } finally {
    if (pendingTimer !== null) clearTimeout(pendingTimer);
    if (matrixDisplayRun === displayRun && wrap) wrap.classList.remove('is-loading');
  }
}

let matrixDisplayRun = null;
let matrixDisplayTiming = null;

function updateMatrixProgress(completed, total) {
  const progress = document.getElementById('matrixProgress');
  if (progress) progress.textContent = `${completed} / ${total} cells`;
}

function selectedUnitLabel(prefix) {
  const searchEl = document.getElementById(prefix + 'UnitSearch');
  const name = searchEl ? searchEl.value.trim() : '';
  const role = prefix === 'a' ? 'Custom attacker' : 'Custom defender';
  return name ? `${role}: ${name}` : role;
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

function matrixRealmClassForUnitType(unitType) {
  const realm = String(unitType || '').replace(/^fantastic_/, '');
  return ['life', 'death', 'chaos', 'nature', 'sorcery', 'arcane'].includes(realm) ? `realm-${realm}` : '';
}

// Which side the ranged matrix shoots with. Only side A attacks in ranged mode, so the roster
// row and the custom row must agree on the test; it is written once here.
function isRangedMatrixAttacker(matrixMode, prefix) {
  return matrixMode === 'ranged' && prefix === 'a';
}

// The battlefield the matrix states, in the shape the card's globals take. `perSide` carries the
// two cross-side enchantments for **both** sides; the ranged pair is per-side, since only side a
// shoots.
function matrixGlobalsForSide(prefix, matrixMode, version) {
  const rangedMatrixAttacker = isRangedMatrixAttacker(matrixMode, prefix);
  const crossSide = side => ({
    eternalNight: matrixHasActiveEnchantment(side, 'eternalNight'),
    eyeOfHeaven: matrixHasActiveEnchantment(side, 'eyeOfHeaven'),
  });
  return {
    version,
    nodeAura: matrixGlobalValue('nodeAura'),
    wallOfFire: !!matrixGlobalValue('wallOfFire'),
    wallOfDarkness: !!matrixGlobalValue('wallOfDarkness'),
    cityWalls: matrixGlobalValue('cityWalls'),
    strategicDefender: matrixGlobalValue('strategicDefender'),
    realmWard: matrixGlobalValue('realmWard'),
    spellWard: matrixGlobalValue('spellWard'),
    heavenlyLight: !!matrixGlobalValue('heavenlyLight'),
    cloudOfShadow: !!matrixGlobalValue('cloudOfShadow'),
    trueLight: !!matrixGlobalValue('trueLight'),
    darkness: !!matrixGlobalValue('darkness'),
    // The numeric globals are stringified because that is what the card's controls hold and
    // what `collectGlobals` and `presetGlobals` therefore state, so a matrix globals object and a
    // card one agree field for field.
    chaosSurge: String(matrixGlobalValue('chaosSurge')),
    chaosSurgeHeld: !!matrixGlobalValue('chaosSurgeHeld'),
    rangedCheck: rangedMatrixAttacker,
    rangedDist: String(rangedMatrixAttacker ? matrixGlobalValue('rangedDist') : 1),
    warpReality: !!matrixGlobalValue('warpReality'),
    chaosConjunction: !!matrixGlobalValue('chaosConjunction'),
    hurricane: !!matrixGlobalValue('hurricane'),
    poxHost: !!matrixGlobalValue('poxHost'),
    blazingEyes: String(matrixGlobalValue('blazingEyes')),
    perSide: { a: crossSide('a'), b: crossSide('b') },
  };
}

// One roster row's card state: the card's own roster statement, over the matrix's own settings.
//
// The order is the card's — an empty card, the roster record's statement of it, the settings the
// user chose, and version gating last
// (`applyVersionGating`, the state half of `updateTypeVisibility`). The enchantment rows go on as
// **controls**, keyed by `uiKey`, so a key an ability and an enchantment both name keeps two values
// for the engine's later provided/received contention (F252.1).
//
// Level, weapon and armor are written after the roster statement and are **not** put back by
// `cardStateLoadoutLocks`. That is the preset applier's treatment of a fixture's own level, and
// for the same reason: the matrix's settings are a statement about the whole filter, made after
// the record was named, not a control the record locks.
//
// Which gating rule reaches which control, since both now run over this state (F261's question):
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

// The card state of the user-customized row: innate abilities and base numeric stats come from
// the main panel; level, weapon, armor, enchantments and global options come from matrix state.
function readMatrixCustomCardState(prefix) {
  const version = document.getElementById('gameVersion').value;
  const state = collectCardState(prefix);
  const abilities = { ...state.abilities };
  // The card supplies innate controls and special-value blocks; only the matrix supplies
  // enchantments. Reset every enchantment control before overlaying the matrix's uiKey rows.
  for (const def of abilityUiDefs()) {
    if (def.source === 'enchantment') {
      abilities[cardStateAbilityUiKey(def)] = versionGatedClearedValue(def);
    }
  }
  Object.assign(abilities, matrixEnchantmentRows(prefix));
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
  const unitType = legacyUnitTypeFromIdentity(state.identity);
  const classTag = state.identity.isHero ? 'Hero'
    : state.identity.baseFantastic ? 'Fantastic' : 'Normal';
  return { classTag, realmClass: matrixRealmClassForUnitType(unitType) };
}

function selectedMatrixUnitRow(prefix) {
  const state = readMatrixCustomCardState(prefix);
  const label = selectedUnitLabel(prefix);
  const { classTag, realmClass } = matrixIdentityTags(state);
  return {
    label,
    matchText: [label, classTag].filter(Boolean).join(' '),
    realmClass,
    unitId: null,
    state,
  };
}

function predefinedMatrixUnitRows(prefix, enchantmentRows) {
  const version = document.getElementById('gameVersion').value;
  const unitsById = new Map((unitDatabases[version] || []).map(unit => [String(unit.id), unit]));
  return (unitComboboxData[prefix] || [])
    .map(entry => unitsById.get(entry.id))
    .filter(Boolean)
    .map(unit => {
      const state = matrixRosterCardState(prefix, unit, enchantmentRows, version);
      const { classTag, realmClass } = matrixIdentityTags(state);
      return {
        label: unit.name,
        matchText: [unit.name, unit.category, unit.race, classTag].filter(Boolean).join(' '),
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

// The worker imports the core sources the page already loaded and then its handler
// (`ui_matrix_worker.js`), read from index.html's data-scope tags — the same manifest
// tools/calculator_sources.js reads from Node. The file list is not restated here, nor in the
// specs that build a worker to check main-thread/worker parity, so splitting a source is one
// edit in index.html.
function matrixWorkerSource() {
  const urls = [...document.querySelectorAll('script[data-scope="core"]')].map(script => script.src);
  if (!urls.length) throw new Error('matrixWorkerSource: no core <script> tags in index.html');
  const handlers = [...document.querySelectorAll('script[data-scope="worker"]')].map(script => script.src);
  if (handlers.length !== 1) throw new Error('matrixWorkerSource: index.html needs one data-scope="worker" <script> tag');
  return `importScripts(${[...urls, ...handlers].map(url => JSON.stringify(url)).join(', ')});\n`;
}

function matrixWorkerCount(totalCells) {
  const cores = Number(navigator.hardwareConcurrency) || 2;
  return Math.max(1, Math.min(Math.max(1, cores - 1),
    Math.ceil(totalCells / MATRIX_CELL_BATCH_SIZE)));
}

function matrixWorkers(count) {
  if (!matrixWorkerBlobUrl) matrixWorkerBlobUrl = URL.createObjectURL(
    new Blob([matrixWorkerSource()], { type: 'text/javascript' }));
  while (matrixWorkerPool.length < count) matrixWorkerPool.push(matrixWorker());
  return matrixWorkerPool.slice(0, count);
}

function discardMatrixWorkers() {
  matrixWorkerPool.forEach(worker => worker.terminate());
  matrixWorkerPool = [];
}

// The reply type that answers each request type (`ui_matrix_worker.js`).
const MATRIX_WORKER_REPLIES = Object.freeze({ prepare:'prepared', initialize:'ready', cells:'cells' });
let matrixWorkerRequestId = 0;

// A pool worker routes each reply to the request whose id it carries (`worker.requests`). A
// reply that answers no waiting request is discarded: it answers a request of a run that has
// settled, such as an initialization the worker finished after the other workers had computed
// every cell. A worker error, or a reply that could not be deserialized, fails every request
// the worker has waiting; a worker error with none waiting is thrown.
function matrixWorker() {
  const worker = new Worker(matrixWorkerBlobUrl);
  worker.requests = new Map();
  const failWaiting = error => {
    for (const request of [...worker.requests.values()]) request.reject(error);
  };
  worker.onmessage = event => {
    const request = worker.requests.get(event.data.id);
    if (request) request.answer(event.data);
  };
  worker.onerror = event => {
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

async function matrixPrepareRows(groups, context, workers, run, engine) {
  const distinct = new Map();
  const jobs = [];
  for (const [side, rows] of groups) for (const row of rows) {
    const key = `${side}:${JSON.stringify(row.state)}`;
    if (!distinct.has(key)) {
      distinct.set(key, jobs.length);
      jobs.push({ state:row.state, side });
    }
    row.preparationIndex = distinct.get(key);
  }
  const portions = workers.map((_, index) => jobs.slice(
    Math.floor(index * jobs.length / workers.length),
    Math.floor((index + 1) * jobs.length / workers.length)));
  const replies = await Promise.all(workers.map((worker, index) =>
    matrixWorkerRequest(worker, {type:'prepare', context, items:portions[index], engine}, run)));
  if (run.cancelled) throw run.cancelError;
  const prepared = replies.flatMap(reply => dosRestorePreparedTransport(reply.prepared)
    .map(value => value.supported ? dosFreezePrepared({...value, context}) : value));
  for (const [, rows] of groups) for (const row of rows) {
    row.prepared = prepared[row.preparationIndex];
    delete row.preparationIndex;
  }
}

// A cell the port does not execute has no ratio; the sort keys and means read the numbered
// cells only.
function numberedRatios(values) {
  return values.filter(value => value != null);
}

function cappedLog10Ratio(value) {
  if (value <= 0) return -2;
  if (!Number.isFinite(value)) return 2;
  return clamp(Math.log10(value), -2, 2);
}

function meleeMatrixSortKey(values) {
  if (!values.length) return { wins: 0, meanLog: -1 };
  const wins = values.filter(value => value > 1).length;
  const meanLog = values.reduce((sum, value) => sum + cappedLog10Ratio(value), 0) / values.length;
  return { wins, meanLog };
}

function meleeMatrixAttackerSortKey(cells, defenderIndexes) {
  return meleeMatrixSortKey(numberedRatios(
    defenderIndexes.map(defenderIndex => cells[defenderIndex].ratio)));
}

function meleeMatrixDefenderSortKey(rows, defenderIndex) {
  return meleeMatrixSortKey(numberedRatios(rows.map(row => {
    const attackerRatio = row.cells[defenderIndex].ratio;
    if (attackerRatio == null) return null;
    return attackerRatio > 0 ? 1 / attackerRatio : Infinity;
  })));
}

function meanMatrixCellValue(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function rangedMatrixAttackerMeanDamage(cells, defenderIndexes) {
  return meanMatrixCellValue(numberedRatios(
    defenderIndexes.map(defenderIndex => cells[defenderIndex].ratio)));
}

function rangedMatrixDefenderMeanDamage(rows, defenderIndex) {
  return meanMatrixCellValue(numberedRatios(rows.map(row => row.cells[defenderIndex].ratio)));
}

function compareMeleeMatrixSortKeys(a, b) {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (a.wins !== b.wins) return a.wins < b.wins ? -1 : 1;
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
    version: document.getElementById('gameVersion').value,
    exactTimeoutMs: matrixExactTimeout(),
    wallOfFire: !!matrixGlobalValue('wallOfFire'),
    chaosConjunction: !!matrixGlobalValue('chaosConjunction'),
  };
}

async function buildMatrixCache(attackerEnchantments, defenderEnchantments, matrixMode, display = {}) {
  if (matrixActiveRun) matrixActiveRun.cancel();
  const opts = matrixCombatOptions(matrixMode);
  const { version } = opts;
  const isRangedMatrix = matrixMode === 'ranged';
  const globals = matrixGlobalsForSide('a', matrixMode, version);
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
  const allDefenders = predefinedMatrixUnitRows('b', defenderEnchantments);
  const selectedAttacker = selectedMatrixUnitRow('a');
  const selectedDefender = selectedMatrixUnitRow('b');
  const defenders = [...allDefenders, selectedDefender];
  const context = dosCreatePreparationContext(selectedAttacker.state, selectedDefender.state, globals);
  const candidateAttackers = [...predefinedMatrixUnitRows('a', attackerEnchantments), selectedAttacker];
  const workers = matrixWorkers(matrixWorkerCount(candidateAttackers.length * defenders.length));
  // The engine module the page compiled at startup (dosEngineModule), which each worker
  // instantiates for its preparation and its cells.
  let engine = null;
  try {
    engine = await dosEngineModule();
    await matrixPrepareRows([['b',defenders],['a',candidateAttackers]], context, workers, run, engine);
  } catch (error) {
    run.release();
    if (matrixActiveRun === run) {
      discardMatrixWorkers();
      matrixActiveRun = null;
    }
    throw error;
  }
  // The ranged roster filter reads the prepared unit's own ranged attack. The selected
  // card remains visible, with any refusal or unsupported reason on its cells.
  const attackers = candidateAttackers.filter(row => row === selectedAttacker || !isRangedMatrix
    || !row.prepared.supported || (dosConventionalRangedType(row.prepared.battle.ranged_type)
      && row.prepared.battle.ranged > 0));

  const rows = attackers.map((attackerInfo, attackerIndex) => ({
    attackerIndex,
    info: attackerInfo,
    completedCells: 0,
    cells: defenders.map((_, defenderIndex) => ({
      defenderIndex,
      ratio: undefined,
      unsupported: null,
      note: null,
      sampled: false,
      refused: false,
    })),
  }));
  const cache = {
    allAttackerIndexes: attackers.map((_, i) => i),
    allDefenderIndexes: defenders.map((_, i) => i),
    rows,
    defenders,
    mode: matrixMode,
  };
  if (display.ready) display.ready(cache);
  // The native loader has already used the complete unit-type table. Matchup queries
  // and healing rebuilds read the selected rows carried by each preparation, so workers
  // need neither the decoded roster nor its raw bytes.
  const sharedPreparedFields = {
    battlefield:[],combat_grid:[],
  };
  const fieldsToShare = isRangedMatrix ? [] : Object.keys(sharedPreparedFields);
  function sameImmutable(a,b) {
    if (Object.is(a,b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object'
        || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (Array.isArray(a) && a.length !== b.length) return false;
    const keysA = Object.getOwnPropertyNames(a);
    const keysB = Object.getOwnPropertyNames(b);
    if (keysA.length !== keysB.length) return false;
    for (let i=0;i<keysA.length;i++) {
      const key=keysA[i];
      if (key !== keysB[i] || (key === '__layout'
        ? a[key] !== b[key] : !sameImmutable(a[key],b[key]))) return false;
    }
    return true;
  }
  function sharePreparedFields(prepared) {
    if (!prepared.g) return prepared;
    const g={...prepared.g};
    delete g.unit_types;
    delete g.unit_types_bytes;
    for (const key of fieldsToShare) {
      const value=g[key];
      if (!value) continue;
      const bank=sharedPreparedFields[key];
      const canonical=bank.find(candidate=>sameImmutable(candidate,value));
      if (canonical) g[key]=canonical;
      else bank.push(value);
    }
    return Object.freeze({...prepared,g:Object.freeze(g)});
  }
  const attackerPreparations = attackers.map(row => sharePreparedFields(row.prepared));
  const defenderPreparations = defenders.map(row => sharePreparedFields(row.prepared));
  // Every worker gets the compact prepared graph and pulls from one work queue.
  const sharedPreparations = dosPreparedTransport({
    attackers:attackerPreparations,defenders:defenderPreparations,
  });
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
    async function work(worker) {
      await matrixWorkerRequest(worker, { type: 'initialize', engine,
        preparations:sharedPreparations,
        opts:{...opts,totalDefenders:defenders.length,defenderOffset:0} }, run);
      while (nextCell < totalCells) {
        const start = nextCell;
        const count = Math.min(MATRIX_CELL_BATCH_SIZE, totalCells - start);
        nextCell += count;
        const { ratios, reasons, notes, sampled, refused } =
          await matrixWorkerRequest(worker, { type: 'cells', start, count }, run);
        if (ratios.length !== count || reasons.length !== count || notes.length !== count
            || sampled.length !== count || refused.length !== count) {
          throw new Error('Matrix worker returned an unexpected cell batch.');
        }
        const changedCells = [];
        for (let i = 0; i < count; i++) {
          const row = Math.floor((start + i) / defenders.length);
          const col = (start + i) % defenders.length;
          const cell = rows[row].cells[col];
          cell.ratio = ratios[i];
          cell.unsupported = reasons[i];
          cell.note = notes[i];
          cell.sampled = sampled[i];
          cell.refused = refused[i];
          rows[row].completedCells++;
          changedCells.push({ row, col });
        }
        completedCells += count;
        if (display.batch) display.batch(changedCells, completedCells, totalCells);
        if (completedCells === totalCells) settle();
      }
    }
    for (const worker of workers) work(worker).catch(settle);
  });

  return cache;
}

function matrixNameFilterTerms(id) {
  const text = document.getElementById(id)?.value || '';
  return text
    .split(/\r?\n/)
    .map(term => term.trim().toLowerCase())
    .filter(Boolean);
}

function filterMeleeMatrixIndexes(indexes, infos, terms) {
  if (!terms.length) return indexes;
  return indexes.filter(index => {
    if (infos[index]?.unitId === null) return true;
    const matchText = String(infos[index]?.matchText || infos[index]?.label || '').toLowerCase();
    return terms.some(term => matchText.includes(term));
  });
}

function escHtmlAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function matrixCellPresentation(cell, mode) {
  if (cell.ratio === undefined) return { className: 'matrix-cell matrix-cell-pending',
    text: '…', tooltip: 'Pending calculation', background: '', color: '' };
  if (cell.ratio === null) return { className: 'matrix-cell matrix-cell-unsupported',
    text: '—', tooltip: 'Not computed: ' + (cell.unsupported || []).join('; '),
    background: '', color: '' };
  const color = (mode === 'ranged' ? rangedMatrixCellColor : meleeMatrixCellColor)(cell.ratio);
  return { className: 'matrix-cell' + (cell.refused ? ' matrix-cell-refused' : '')
      + (cell.sampled ? ' matrix-cell-sampled' : ' matrix-cell-exact'),
    text: (cell.sampled ? '≈' : '') + formatMatrixRatioValue(cell.ratio, mode),
    tooltip: cell.note || '', background: color.background, color: color.textColor };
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
    parts.push(`<th scope="col" class="matrix-col-header"><span class="matrix-col-label${rc}">${escHtmlAttr(defCol.info.label)}</span></th>`);
  }
  parts.push('</tr></thead><tbody>');
  for (const atkRow of matrixRows) {
    const rc = atkRow.info.realmClass ? ` class="${escHtmlAttr(atkRow.info.realmClass)}"` : '';
    parts.push(`<tr data-atk-idx="${atkRow.attackerIndex}"><th scope="row"><span${rc}>${escHtmlAttr(atkRow.info.label)}</span></th>`);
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
      if (matrixCache.rows[atkIdx]?.cells[defIdx]?.ratio === undefined) return;
      applyMatrixCellToMain(atkIdx, defIdx);
    });
  }
}

function applyMatrixCellToMain(attackerIndex, defenderIndex) {
  if (!matrixCache) return;
  const attackerInfo = matrixCache.rows[attackerIndex]?.info;
  const defenderInfo = matrixCache.defenders[defenderIndex];
  if (!attackerInfo || !defenderInfo) return;

  const matrixMode = matrixCache.mode;

  for (const [prefix, info] of [['a', attackerInfo], ['b', defenderInfo]]) {
    if (info.unitId != null) {
      const hiddenEl = document.getElementById(prefix + 'Unit');
      hiddenEl.value = info.unitId;
      syncUnitDisplay(prefix);
      updateUnitLock(prefix);
    }
    const level  = matrixSideSetting(prefix, 'level');
    const weapon = matrixSideSetting(prefix, 'weapon');
    const armor  = matrixSideSetting(prefix, 'armor');
    const levelEl  = document.getElementById(prefix + 'Level');
    const weaponEl = document.getElementById(prefix + 'Weapon');
    const armorEl  = document.getElementById(prefix + 'Armor');
    if (levelEl  && !levelEl.disabled)  levelEl.value  = level;
    if (weaponEl) weaponEl.value = weapon;
    if (armorEl)  armorEl.value  = armor;
    refreshHeroControls(prefix, matrixHeroState(prefix, readCardHeroState(prefix)));
    // A roster cell has already stated the card through `updateUnitLock` → `applyUnit` above,
    // and the selected-unit row (`unitId == null`) is the card as it stands, which must not be
    // reset to the roster record it was edited away from (F136).

    document.getElementById(prefix + 'Dmg').value = matrixSideSetting(prefix, 'damageTaken');

    clearAbilities(prefix, 'enchantment');
    applyAbilities(prefix, matrixAppliedEnchantments(prefix), 'enchantment');
  }

  const isRanged = matrixMode === 'ranged';
  const rangedCheckEl = document.getElementById('rangedCheck');
  if (rangedCheckEl) rangedCheckEl.checked = isRanged;
  const rangedDistEl = document.getElementById('rangedDist');
  if (rangedDistEl) rangedDistEl.value = isRanged ? matrixGlobalValue('rangedDist') : 1;

  document.getElementById('aCityPosition').value = matrixSideSetting('a', 'cityPosition');
  document.getElementById('bCityPosition').value = matrixSideSetting('b', 'cityPosition');
  for (const id of ['cityWalls', 'strategicDefender', 'realmWard', 'spellWard']) {
    document.getElementById(id).value = matrixGlobalValue(id);
  }
  document.getElementById('wallOfDarkness').checked = !!matrixGlobalValue('wallOfDarkness');
  document.getElementById('heavenlyLight').checked = !!matrixGlobalValue('heavenlyLight');
  document.getElementById('cloudOfShadow').checked = !!matrixGlobalValue('cloudOfShadow');
  document.getElementById('nodeAura').value   = matrixGlobalValue('nodeAura')   || 'none';
  document.getElementById('trueLight').checked   = !!matrixGlobalValue('trueLight');
  document.getElementById('darkness').checked    = !!matrixGlobalValue('darkness');
  document.getElementById('wallOfFire').checked  = !!matrixGlobalValue('wallOfFire');
  document.getElementById('warpReality').checked = !!matrixGlobalValue('warpReality');
  document.getElementById('chaosConjunction').checked = !!matrixGlobalValue('chaosConjunction');
  document.getElementById('hurricane').checked   = !!matrixGlobalValue('hurricane');
  document.getElementById('poxHost').checked     = !!matrixGlobalValue('poxHost');
  document.getElementById('chaosSurge').value    = matrixGlobalValue('chaosSurge') || 0;
  document.getElementById('chaosSurgeHeld').checked = !!matrixGlobalValue('chaosSurgeHeld');
  document.getElementById('blazingEyes').value   = matrixGlobalValue('blazingEyes') || 0;
  refreshAbilityFieldVisibility();
  updateTypeVisibility();
  updateAbilityVisibility();
  recalculate();

  if (typeof closeMatrixModal === 'function') closeMatrixModal();
}

function currentMatrixView() {
  if (!matrixCache) return {};

  const isRangedMatrix = matrixCache.mode === 'ranged';
  const sortDefenders = !!document.getElementById('matrixSortDefenders')?.checked;
  const sortAttackers = !!document.getElementById('matrixSortAttackers')?.checked;
  const attackerFilterTerms = matrixNameFilterTerms('matrixAttackerNameFilter');
  const defenderFilterTerms = matrixNameFilterTerms('matrixDefenderNameFilter');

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
      complete: cachedRow.completedCells === undefined
        ? cachedRow.cells.every(cell => cell.ratio !== undefined)
        : cachedRow.completedCells === matrixCache.defenders.length,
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
  if (sortAttackers) {
    matrixRows.sort((a, b) => Number(b.complete) - Number(a.complete)
      || (a.complete ? compareMeleeMatrixSortKeys(b.sortKey, a.sortKey) : 0)
      || (a.viewIndex - b.viewIndex));
  }
  if (sortDefenders) {
    matrixCols.sort((a, b) => {
      const sortResult = isRangedMatrix
        ? compareMeleeMatrixSortKeys(a.sortKey, b.sortKey)
        : compareMeleeMatrixSortKeys(b.sortKey, a.sortKey);
      return sortResult || (a.viewIndex - b.viewIndex);
    });
  }

  return { matrixRows, matrixCols };
}

function buildMatrixCsv() {
  const { matrixRows, matrixCols } = currentMatrixView();
  if (!matrixRows || !matrixCols) return '';

  const lines = [
    ['Attacker / Defender', ...matrixCols.map(col => col.info.label)].map(csvEscape).join(','),
  ];
  for (const attackerRow of matrixRows) {
    const row = [csvEscape(attackerRow.info.label)];
    for (const defenderCol of matrixCols) {
      const cell = attackerRow.cells[defenderCol.defenderIndex];
      row.push((cell.sampled ? '≈' : '') + numericMeleeMatrixCsvValue(cell.ratio));
    }
    lines.push(row.join(','));
  }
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
  const attackerFilter = document.getElementById('matrixAttackerNameFilter');
  const defenderFilter = document.getElementById('matrixDefenderNameFilter');
  if (attackerFilter && defenderFilter) {
    const tmp = attackerFilter.value;
    attackerFilter.value = defenderFilter.value;
    defenderFilter.value = tmp;
    saveMatrixFilters();
  }
  swapAttackerDefender();
  const tmpRows = matrixPropertyState.a;
  matrixPropertyState.a = matrixPropertyState.b;
  matrixPropertyState.b = tmpRows;
  // The Strategic defender follows its side, as on the card (`swapAttackerDefender`). Its row
  // exists only while the matrix states a city, which a swap leaves as it was, so a swap adds or
  // drops no row (`syncMatrixDependentRows`).
  const strategicRow = matrixPropertyRow('global', 'strategicDefender');
  if (strategicRow) strategicRow.value = strategicRow.value === 'a' ? 'b' : 'a';
  saveMatrixPropertyState();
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

// Scroll gestures that start on the matrix's sticky header cells (top row or
// name column) move the modal's page scroller vertically instead of the table,
// so the header/footer content stays reachable when the matrix fills the
// screen. Horizontal deltas still pan the table. Listeners are delegated on
// the wrap since the table is re-rendered on every snapshot.
function initMatrixHeaderScrollRouting() {
  const wrap = document.getElementById('matrixTableWrap');
  const scroller = document.querySelector('#matrixModal .modal-scroll');
  if (!wrap || !scroller) return;
  const onHeader = target =>
    target instanceof Element && !!target.closest('.matrix-table thead th, .matrix-table tbody th');

  wrap.addEventListener('wheel', e => {
    if (!onHeader(e.target)) return;
    e.preventDefault();
    scroller.scrollTop += e.deltaY;
    wrap.scrollLeft += e.deltaX;
  }, { passive: false });

  // Touch drags: header cells have touch-action:none, so native panning never
  // starts there and these handlers own the gesture.
  let lastTouch = null;
  wrap.addEventListener('touchstart', e => {
    lastTouch = (e.touches.length === 1 && onHeader(e.target))
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
      : null;
  }, { passive: true });
  wrap.addEventListener('touchmove', e => {
    if (!lastTouch || e.touches.length !== 1) return;
    e.preventDefault();
    const t = e.touches[0];
    scroller.scrollTop += lastTouch.y - t.clientY;
    wrap.scrollLeft += lastTouch.x - t.clientX;
    lastTouch = { x: t.clientX, y: t.clientY };
  }, { passive: false });
  wrap.addEventListener('touchend', () => { lastTouch = null; });
  wrap.addEventListener('touchcancel', () => { lastTouch = null; });
}

const MATRIX_FILTER_STORAGE_KEY = 'matrixNameFilters_v1';

function loadPersistedMatrixFilters() {
  try {
    const raw = localStorage.getItem(MATRIX_FILTER_STORAGE_KEY);
    if (!raw) return { attacker: '', defender: '' };
    const parsed = JSON.parse(raw);
    return {
      attacker: typeof parsed.attacker === 'string' ? parsed.attacker : '',
      defender: typeof parsed.defender === 'string' ? parsed.defender : '',
    };
  } catch (err) {
    return { attacker: '', defender: '' };
  }
}

function saveMatrixFilters() {
  const attackerEl = document.getElementById('matrixAttackerNameFilter');
  const defenderEl = document.getElementById('matrixDefenderNameFilter');
  try {
    localStorage.setItem(MATRIX_FILTER_STORAGE_KEY, JSON.stringify({
      attacker: attackerEl ? attackerEl.value : '',
      defender: defenderEl ? defenderEl.value : '',
    }));
  } catch (err) { /* ignore */ }
}

function resetMeleeMatrixControls() {
  const persisted = loadPersistedMatrixFilters();
  const initial = { matrixAttackerNameFilter: persisted.attacker, matrixDefenderNameFilter: persisted.defender };
  ['matrixAttackerNameFilter', 'matrixDefenderNameFilter'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = initial[id];
    el.defaultValue = initial[id];
  });
  ['matrixSortDefenders', 'matrixSortAttackers'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.checked = true;
    el.defaultChecked = true;
  });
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
  resetMeleeMatrixControls();
  const deadlineInput = document.getElementById('matrixExactTimeout');
  deadlineInput.addEventListener('change', async () => {
    if (!deadlineInput.checkValidity() || deadlineInput.value === '') return;
    matrixPropertyState.exactTimeoutMs = Number(deadlineInput.value);
    saveMatrixPropertyState();
    deadlineInput.disabled = true;
    try { await renderMatrixSnapshot(); }
    catch (error) { if (!error.matrixCancelled) throw error; }
    finally { deadlineInput.disabled = false; }
  });

  let pendingFilterRender = 0;
  const renderOpenMatrixTable = () => {
    if (modal.classList.contains('is-open')) renderMatrixTable();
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
  [sortDefenders, sortAttackers].forEach(el => {
    if (!el) return;
    el.addEventListener('change', renderOpenMatrixTable);
  });
  [attackerFilter, defenderFilter].forEach(el => {
    if (!el) return;
    el.addEventListener('input', () => { saveMatrixFilters(); updateMatrixDrawerBadges(); scheduleFilterRender(); });
  });
  initMatrixSidePanel();
  initMatrixHeaderScrollRouting();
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

