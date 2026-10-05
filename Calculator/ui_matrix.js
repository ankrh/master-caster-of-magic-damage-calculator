// --- UI Layer: the matrix view ---
// Builds each side's matrix stats, runs cell batches through matrix workers, and renders the
// table, its CSV export and the modal.

async function renderMatrixSnapshot() {
  const displayRun = {};
  matrixDisplayRun = displayRun;
  const startedAt = performance.now();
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
      batch(changedCells, completed, total) {
        if (matrixDisplayRun !== displayRun) return;
        if (matrixDisplayTiming && matrixDisplayTiming.firstResultMs === null)
          matrixDisplayTiming.firstResultMs = performance.now() - startedAt;
        updateMatrixCells(changedCells);
        updateMatrixProgress(completed, total);
      },
    });
    if (matrixDisplayRun !== displayRun) return false;
    if (document.getElementById('matrixSortDefenders')?.checked) renderMatrixTable();
    if (matrixDisplayTiming) matrixDisplayTiming.completeMs = performance.now() - startedAt;
    return true;
  } catch (error) {
    if (error.matrixCancelled) return false;
    throw error;
  } finally {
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
const MATRIX_CELL_BATCH_SIZE = 256;

// The handler runs after the core imports, so it uses the same resolution and moment helpers
// as the calculator. Unsupported clicks have no number; refusals and exchange choices retain
// their numbers and return the engine's explanation for the cell tooltip.
const MATRIX_WORKER_HANDLER = `
let preparations, opts, matrixWasm, nativeTransport, nativeClickMap, nativePlanMap,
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
    if (!opts.wasmUrl) { self.postMessage({ type: 'ready' }); return; }
    const load = matrixWasm ? Promise.resolve(null) : fetch(opts.wasmUrl).then(response => {
      if (!response.ok) throw new Error('WASM fetch '+response.status);
      return response.arrayBuffer();
    }).then(bytes => WebAssembly.instantiate(bytes,
      {env:{frontier_clock_now:()=>performance.now()}}));
    load.then(instance => {
      if (instance) matrixWasm = instance.instance.exports;
      if (opts.version === 'mom_1.31') {
        const attackers = preparations.attackers;
        const defenders = preparations.defenders;
        const supported = [...attackers, ...defenders].find(row => row.supported);
        if (supported) {
          nativeTransport = dosNativeAbiTransport(attackers, defenders,
            supported.context, matrixWasm);
          nativeClickMap = dosNativeClickIndexTable(nativeTransport, matrixWasm);
          nativePlanMap = dosNativePlanIndexTable(nativeTransport, matrixWasm);
          nativeSpecialMap = dosNativeSpecialCallIndexTable(nativeTransport, matrixWasm);
          nativeInputEnd = nativeSpecialMap + DOS_NATIVE_SPECIAL_CALL_FIELDS.length * 8;
        }
      }
      self.postMessage({ type: 'ready', wasmLoaded: true,
        deadlineMs:opts.exactTimeoutMs });
    }).catch(error => {
      console.warn('Matrix WASM unavailable; using exact JS: '+error.message);
      self.postMessage({ type: 'ready', wasmLoaded: false, wasmError:error.message });
    });
    return;
  }
  const { start, count } = e.data;
  const isRanged = opts.isRanged;
  const reasons = new Array(count).fill(null);
  const notes = new Array(count).fill(null);
  const sampled = new Array(count).fill(false);
  const refused = new Array(count).fill(false);
  const ratios = Array.from({ length: count }, (_, index) => {
    const cell = start + index;
    const attackerIndex = Math.floor(cell / opts.totalDefenders);
    const defenderIndex = cell % opts.totalDefenders - opts.defenderOffset;
    const attacker = preparations.attackers[attackerIndex];
    const defender = preparations.defenders[defenderIndex];
    if (matrixWasm && opts.version === 'mom_1.31'
        && (!attacker.supported || !defender.supported)) {
      reasons[index] = [...new Set([attacker, defender].flatMap(row =>
        row.supported ? [] : row.unsupported))];
      return null;
    }
    if (matrixWasm && nativeTransport && opts.version === 'mom_1.31'
        && attacker.supported && defender.supported) {
      const status = matrixWasm.native_plan_pair(
        nativeTransport.unitPointers.a[attackerIndex],
        nativeTransport.unitPointers.b[defenderIndex],
        nativeTransport.contextPointer, nativeClickMap, nativeSpecialMap,
        nativePlanMap, nativeInputEnd);
      if (status < 0) throw new Error('Native plan rejected valid prepared rows');
      const admission = status === 1 || (status === 0
        && !!matrixWasm.native_plan_flag_get(0) !== isRanged)
        ? dosNativeAdmissionResult(new Int32Array(matrixWasm.memory.buffer,
          matrixWasm.click_context_result_ptr(), 17)) : null;
      if (status === 0) {
        const ranged = !!matrixWasm.native_plan_flag_get(0);
        const aRemHP = matrixWasm.native_plan_cap_get(0);
        const bRemHP = matrixWasm.native_plan_cap_get(1);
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
          const meanA = matrixWasm.frontier_terminal_mean_get(0);
          const meanB = matrixWasm.frontier_terminal_mean_get(1);
          const pctB = bRemHP > 0 ? meanB / bRemHP : 0;
          if (isRanged) return pctB;
          const pctA = aRemHP > 0 ? meanA / aRemHP : 0;
          return pctA === 0 ? (pctB > 0 ? Infinity : 1) : pctB / pctA;
        }
        if (solveStatus !== 1 && solveStatus !== 5)
          throw new Error('Unexpected native solve status '+solveStatus);
        // An aborted exact cell needs the ordinary pair view for the unchanged
        // 100,000-sample fallback and its refusal/exchange explanation.
        const pair = portResolvePrepared({a:attacker,b:defender},{matrixMeans:true});
        if (!pair.supported) throw new Error('Native plan admitted an unsupported pair');
        const prepared = prepareCombatSample(pair, null);
        const result = sampleCombatMeans(pair.a,pair.b,undefined,100000,prepared);
        sampled[index] = true;
        const cause = solveStatus === 1 ? 'used its memory budget' : 'reached its time limit';
        notes[index] = [notes[index], 'Estimated from 100,000 samples after the exact calculation '+cause+'. Rare outcomes may be missed.'].filter(Boolean).join(' ');
        const pctB = result.bRemHP > 0 ? result.meanDmgToB / result.bRemHP : 0;
        if (isRanged) return pctB;
        const pctA = result.aRemHP > 0 ? result.meanDmgToA / result.aRemHP : 0;
        return pctA === 0 ? (pctB > 0 ? Infinity : 1) : pctB / pctA;
      }
      if (status === 1) {
        const refusal = dosNativeRefusalView(admission, attacker, defender);
        if (!refusal) throw new Error('Native refusal lacks an explanation');
        refused[index] = true;
        notes[index] = refusal.message;
        return isRanged ? 0 : 1;
      }
    }
    const pair = portResolvePrepared({
      a: attacker,
      b: defender,
    }, { matrixMeans: true });
    if (!pair.supported) {
      reasons[index] = pair.unsupported;
      return null;
    }
    const { refusal, exchange } = pair.a.dos;
    refused[index] = !!refusal;
    notes[index] = refusal ? refusal.message
      : exchange && exchange.ranged !== isRanged ? exchange.message : null;
    const plan = compileCompactFrontierPlan(pair.a, pair.b, opts.version);
    let result;
    if (plan.tag === 'frontier') {
      const exactOptions = opts.exactTimeoutMs === undefined ? {}
        : {deadline:performance.now() + opts.exactTimeoutMs};
      result = solveCompactFrontier(plan, exactOptions);
    } else if (plan.tag === 'refused') {
      refused[index] = true;
      result = {meanDmgToA:0, meanDmgToB:0,
        aRemHP:plan.caps[0], bRemHP:plan.caps[1]};
    } else if (plan.tag === 'notHandled') {
      try {
        result = resolveCombat(pair.a, pair.b, { ...opts, outputMode:'means' });
      } catch (error) {
        if (!(error instanceof CombatDeadlineExceeded)) throw error;
        result = {tag:'aborted', reason:'deadline'};
      }
    } else throw new Error('Unexpected compact plan tag: ' + plan.tag);
    if (result.tag === 'aborted') {
      if (result.reason !== 'deadline' && result.reason !== 'arenaLimit')
        throw new Error('Unexpected compact abort reason: ' + result.reason);
      const abortReason = result.reason;
      const prepared = prepareCombatSample(pair, null);
      result = sampleCombatMeans(pair.a, pair.b, undefined, 100000, prepared);
      sampled[index] = true;
      const cause = abortReason === 'arenaLimit' ? 'used its memory budget' : 'reached its time limit';
      notes[index] = [notes[index], 'Estimated from 100,000 samples after the exact calculation ' + cause + '. Rare outcomes may be missed.'].filter(Boolean).join(' ');
    } else if (result.tag === 'unsupported') {
      reasons[index] = result.reason;
      return null;
    } else if (result.tag && result.tag !== 'exact') {
      throw new Error('Unexpected compact result tag: ' + result.tag);
    }
    if (result.unsupported) {
      reasons[index] = result.unsupported;
      return null;
    }
    if (isRanged) {
      return result.bRemHP > 0 ? result.meanDmgToB / result.bRemHP : 0;
    }
    const pctToDefender = result.bRemHP > 0 ? result.meanDmgToB / result.bRemHP : 0;
    const pctToAttacker = result.aRemHP > 0 ? result.meanDmgToA / result.aRemHP : 0;
    if (pctToAttacker === 0) return pctToDefender > 0 ? Infinity : 1;
    return pctToDefender / pctToAttacker;
  });
  self.postMessage({ start, count, ratios, reasons, notes, sampled, refused });
};
`;

// The worker imports the core sources the page already loaded, read from index.html's data-scope
// tags — the same manifest tools/calculator_sources.js reads from Node. The file list is not
// restated here, nor in the specs that build a worker to check main-thread/worker parity, so
// splitting a source is one edit in index.html.
function matrixWorkerSource() {
  const urls = [...document.querySelectorAll('script[data-scope="core"]')].map(script => script.src);
  if (!urls.length) throw new Error('matrixWorkerSource: no core <script> tags in index.html');
  return `importScripts(${urls.map(url => JSON.stringify(url)).join(', ')});\n${MATRIX_WORKER_HANDLER}`;
}

function matrixWorkerCount(totalCells) {
  const cores = Number(navigator.hardwareConcurrency) || 2;
  return Math.max(1, Math.min(Math.max(1, cores - 1),
    Math.ceil(totalCells / MATRIX_CELL_BATCH_SIZE)));
}

function matrixWorkers(count) {
  if (!matrixWorkerBlobUrl) matrixWorkerBlobUrl = URL.createObjectURL(
    new Blob([matrixWorkerSource()], { type: 'text/javascript' }));
  while (matrixWorkerPool.length < count) matrixWorkerPool.push(new Worker(matrixWorkerBlobUrl));
  return matrixWorkerPool.slice(0, count);
}

function discardMatrixWorkers() {
  matrixWorkerPool.forEach(worker => worker.terminate());
  matrixWorkerPool = [];
}

function matrixWorkerRequest(worker, message, run) {
  return new Promise((resolve, reject) => {
    const fail = error => {
      run.pending.delete(fail);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      reject(error);
    };
    run.pending.add(fail);
    worker.onmessage = event => {
      run.pending.delete(fail);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      resolve(event.data);
    };
    worker.onerror = event => fail(new Error(`Matrix worker error: ${event.message || 'unknown'}`));
    worker.onmessageerror = () => fail(new Error('Matrix worker result could not be deserialized.'));
    try { worker.postMessage(message); }
    catch (error) { fail(error); }
  });
}

async function matrixPrepareRows(groups, context, workers, run) {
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
    matrixWorkerRequest(worker, {type:'prepare', context, items:portions[index]}, run)));
  if (run.cancelled) throw run.cancelError;
  const prepared = replies.flatMap(reply => {
    if (reply.type !== 'prepared') throw new Error('Matrix worker returned an unexpected preparation.');
    return dosRestorePreparedTransport(reply.prepared).map(value => value.supported
      ? dosFreezePrepared({...value, context}) : value);
  });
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
    wasmUrl: document.getElementById('gameVersion').value === 'mom_1.31'
      ? new URL('Calculator/combat_wasm_frontier.wasm', document.baseURI).href : null,
  };
}

async function buildMatrixCache(attackerEnchantments, defenderEnchantments, matrixMode, display = {}) {
  if (matrixActiveRun) matrixActiveRun.cancel();
  const opts = matrixCombatOptions(matrixMode);
  const { version } = opts;
  const isRangedMatrix = matrixMode === 'ranged';
  const globals = matrixGlobalsForSide('a', matrixMode, version);
  const run = { pending:new Set(), cancelled:false, cancelError:null, cancel() {
    if (this.cancelled) return;
    this.cancelled = true;
    this.cancelError = new Error('Matrix calculation cancelled');
    this.cancelError.matrixCancelled = true;
    discardMatrixWorkers();
    for (const reject of [...this.pending]) reject(this.cancelError);
    if (matrixActiveRun === this) matrixActiveRun = null;
  } };
  matrixActiveRun = run;
  const allDefenders = predefinedMatrixUnitRows('b', defenderEnchantments);
  const selectedAttacker = selectedMatrixUnitRow('a');
  const selectedDefender = selectedMatrixUnitRow('b');
  const defenders = [...allDefenders, selectedDefender];
  const context = dosCreatePreparationContext(selectedAttacker.state, selectedDefender.state, globals);
  const candidateAttackers = [...predefinedMatrixUnitRows('a', attackerEnchantments), selectedAttacker];
  const workers = matrixWorkers(matrixWorkerCount(candidateAttackers.length * defenders.length));
  try {
    await matrixPrepareRows([['b',defenders],['a',candidateAttackers]], context, workers, run);
  } catch (error) {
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
  await new Promise((resolve, reject) => {
    const totalCells = attackers.length * defenders.length;
    let nextCell = 0;
    let completedCells = 0;
    let settled = false;
    function fail(error) {
      if (settled) return;
      settled = true;
      discardMatrixWorkers();
      if (matrixActiveRun === run) matrixActiveRun = null;
      reject(error);
    }
    run.pending.add(fail);
    function dispatchNext(worker) {
      if (nextCell >= totalCells) return false;
      const start = nextCell;
      const count = Math.min(MATRIX_CELL_BATCH_SIZE, totalCells - start);
      nextCell += count;
      worker.pendingBatch = { start, count };
      worker.postMessage({ start, count });
      return true;
    }

    try {
      for (const worker of workers) {
        worker.onmessage = (e) => {
          try {
            if (settled) return;
            if (e.data.type === 'ready') { dispatchNext(worker); return; }
            const { start, count, ratios, reasons, notes, sampled, refused } = e.data;
            if (!worker.pendingBatch || start !== worker.pendingBatch.start || count !== worker.pendingBatch.count
                || ratios.length !== count || reasons.length !== count || notes.length !== count
                || sampled.length !== count || refused.length !== count) {
              throw new Error('Matrix worker returned an unexpected cell batch.');
            }
            worker.pendingBatch = null;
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
            if (completedCells === totalCells) {
              settled = true;
              run.pending.delete(fail);
              workers.forEach(w => { w.onmessage = w.onerror = w.onmessageerror = null; });
              if (matrixActiveRun === run) matrixActiveRun = null;
              resolve();
            } else {
              dispatchNext(worker);
            }
          } catch (error) { fail(error); }
        };
        worker.onerror = (err) => {
          if (settled) return;
          const error = new Error(`Matrix worker error: ${err.message || 'unknown'} at ${err.filename || 'worker'}:${err.lineno || 0}`);
          console.error(error);
          fail(error);
        };
        worker.onmessageerror = () => fail(new Error('Matrix worker result could not be deserialized.'));
        worker.postMessage({ type: 'initialize',
          preparations:sharedPreparations,
          opts:{...opts,totalDefenders:defenders.length,defenderOffset:0} });
      }
    } catch (error) { fail(error); }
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

function applyMatrixCellElement(element, cell, mode) {
  const view = matrixCellPresentation(cell, mode);
  element.className = view.className;
  element.textContent = view.text;
  element.style.backgroundColor = view.background;
  element.style.color = view.color;
  if (view.tooltip) element.dataset.tooltip = view.tooltip;
  else delete element.dataset.tooltip;
}

let matrixRenderedCells = null;
let matrixRenderedRows = null;

function updateMatrixCells(changedCells) {
  if (!matrixCache || !matrixRenderedCells) return;
  const completedRows = new Set();
  for (const { row, col } of changedCells) {
    const element = matrixRenderedCells.get(`${row}:${col}`);
    if (element) applyMatrixCellElement(element, matrixCache.rows[row].cells[col], matrixCache.mode);
    if (matrixCache.rows[row].completedCells === matrixCache.defenders.length)
      completedRows.add(row);
  }
  if (completedRows.size) sortRenderedMatrixRows(completedRows);
}

function sortRenderedMatrixRows(completedRows) {
  if (!matrixRenderedRows || !document.getElementById('matrixSortAttackers')?.checked) return;
  const tbody = document.querySelector('#matrixTableWrap .matrix-table tbody');
  if (!tbody) return;
  const { matrixRows } = currentMatrixView();
  for (let i = matrixRows.length - 1; i >= 0; i--) {
    const index = matrixRows[i].attackerIndex;
    if (!completedRows.has(index)) continue;
    const element = matrixRenderedRows.get(index);
    const next = i + 1 < matrixRows.length
      ? matrixRenderedRows.get(matrixRows[i + 1].attackerIndex) : null;
    if (element) tbody.insertBefore(element, next || null);
  }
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
  matrixRenderedRows = new Map();
  matrixRenderedCells = new Map();
  for (const row of wrap.querySelectorAll('tbody tr[data-atk-idx]'))
    matrixRenderedRows.set(Number(row.dataset.atkIdx), row);
  for (const cell of wrap.querySelectorAll('tbody td[data-atk-idx][data-def-idx]'))
    matrixRenderedCells.set(`${cell.dataset.atkIdx}:${cell.dataset.defIdx}`, cell);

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

