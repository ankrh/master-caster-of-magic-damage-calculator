// --- UI Layer: the page's store ---
// The page state (`page_state.js`) the page holds, the one commit every change goes through, the
// page's own entry points onto the transitions (presets, swap, Reset), and the saved form behind
// the share link and localStorage. `runTests` runs the PRESETS suite.

// The page's one store: the state the controls show and the card computed from it. Both change
// only in `commitPageState`, and the card again when its worker answers (`commitPageCard`).
let pageState = null;
let pageCard = null;
// The commit whose card the page computes; a later commit supersedes it.
let pageCardRun = 0;
// The callers waiting for the page's card (`readCardClick`).
let pageCardWaiters = [];
// How long the result panels show the card they last rendered before they show that it is being
// calculated, in milliseconds: a card that answers sooner renders without a flash.
const CARD_CALCULATING_DELAY_MS = 200;

// Makes `next` the page's state: its cards prepared once (`pageStatePrepare`), traced for the stat
// chains; its matrix rows normalised for the open matrix mode (`normalMatrixState`,
// `ui_matrix_properties.js`); then rendered, with its no-effect marks (`pageStateNoEffectMarks`,
// `page_state.js`) and the facts its cards have that their controls do not state
// (`pageStateGrantedAbilities`), and saved. The card is computed from the same page state by its
// version's engine (`card`, `engines.js`): where the stat views are prepared and the module resolves the version's
// click, in the card's worker (`cardWorkerRequest`, `ui_card_worker.js`), which prepares the cards
// again as this commit did; else here, where it costs nothing. Until the worker answers, the
// page's card is pending: the stat views render now, and the result panels when it answers
// (`commitPageCard`). Returns the page's card once it is rendered (`readCardClick`); a card whose
// calculation fails rejects it, which a caller that does not wait for it leaves to the page as an
// unhandled rejection.
function commitPageState(next) {
  const prepared = pageStatePrepare(next, { trace: true });
  pageState = { ...next, matrix: normalMatrixState(next.matrix, next.version, activeMatrixMode) };
  const run = ++pageCardRun;
  cardWorkerSupersede(run);
  const marks = pageStateNoEffectMarks(next, prepared);
  const granted = pageStateGrantedAbilities(next, prepared);
  const engine = engineRoutines(next.version);
  const stats = engine.preparedStats(prepared);
  const inWorker = stats.supported && engine.clickSupported(next.version);
  pageCard = inWorker ? { pending: true, supported: false, stats } : engine.card(prepared);
  renderPage(pageState, pageCard, marks, granted);
  scheduleSaveState();
  const rendered = readCardClick();
  if (!inWorker) {
    settlePageCardWaiters();
    return rendered;
  }
  setTimeout(() => {
    if (run === pageCardRun && pageCard.pending) renderCardCalculating();
  }, CARD_CALCULATING_DELAY_MS);
  const module = nativeEngineServes(next.version) ? nativeEngineModule(next.version) : null;
  Promise.resolve(module)
    .then(module => cardWorkerRequest({ type: 'card', state: next, marks, engine: module }, run))
    .then(reply => {
      if (run !== pageCardRun) return;
      commitPageCard(reply.unsupported
        ? { supported: false, unsupported: reply.unsupported, invalid: reply.invalid, stats }
        : { supported: true, prepared, a: stats.a, b: stats.b, result: reply.result });
      judgeMatchupNoEffect(run, reply.id, reply.judgements, marks);
    }, error => {
      if (run !== pageCardRun) return;
      commitPageCard({ supported: false, failed: error.message, stats });
      settlePageCardWaiters(error);
    });
  return rendered;
}

// The card the worker computed for the page's state: rendered, and handed to the callers waiting
// for it.
function commitPageCard(card) {
  pageCard = card;
  renderResults(pageState, card);
  if (!card.failed) settlePageCardWaiters();
}

function settlePageCardWaiters(error) {
  const waiters = pageCardWaiters;
  pageCardWaiters = [];
  for (const waiter of waiters) {
    if (error) waiter.reject(error);
    else waiter.resolve(pageCard);
  }
}

// Judges the `count` judgements of the card the worker computed for the commit `run`, under its
// reply id `cardId` (`pageStateMatchupNoEffectJudgements`, `page_state.js`), one request at a
// time, after the card is rendered: each computes the card once more, which for an expensive
// attack takes as long as the page's own card. Each mark found is rendered beside the marks
// `marks` and those found before it (`renderNoEffectMarks`, `ui.js`). A later commit stops the run.
async function judgeMatchupNoEffect(run, cardId, count, marks) {
  const found = [...marks];
  try {
    for (let index = 0; index < count && run === pageCardRun; index++) {
      const { mark } = await cardWorkerRequest({ type: 'judge', cardId, index }, run);
      if (run !== pageCardRun) return;
      if (mark) {
        found.push(mark);
        renderNoEffectMarks(found);
      }
    }
  } catch (error) {
    if (run === pageCardRun) reportError(error);
  }
}

// A change of the matrix's own state (`matrix`, `matrixNameFilters`), which the card does not
// read: stored and saved, with no card computed.
function setPageMatrixState(patch) {
  pageState = { ...pageState, ...patch };
  scheduleSaveState();
}

// A transition's result from an edit of a control. A state equal to the page's changes nothing,
// and the controls are rendered again so they show it: an edit the transition undoes, such as
// ticking a control the version's gating clears, is undone on the page too.
function dispatchPageState(next) {
  if (JSON.stringify(next) === JSON.stringify(pageState)) {
    renderControls(pageState);
    return;
  }
  commitPageState(next);
}

// The card the page's state computes (`dosNativeCard`, `dos_card.js`): both sides' stat views and
// the click, or the reasons it is not computed. Resolves once the page has rendered it, with the
// card of the page's state at that time; rejects where its calculation fails.
function readCardClick() {
  if (!pageCard.pending) {
    return pageCard.failed ? Promise.reject(new Error(pageCard.failed)) : Promise.resolve(pageCard);
  }
  return new Promise((resolve, reject) => pageCardWaiters.push({ resolve, reject }));
}

// The fresh page's state (`defaultPageState`) under `version`. The card view is the viewer's
// preference, which Reset keeps (`setCardView`, `ui_abilities.js`).
function resetCalculatorState(version) {
  return commitPageState(defaultPageState(version || DEFAULT_GAME_VERSION));
}

function swapAttackerDefender() {
  return commitPageState(pageStateSwap(pageState));
}

// The preset `name` applied over the page (`pageStateApplyPreset`, `page_state.js`). Returns the
// page's card once it is rendered (`commitPageState`).
function applyPreset(name) {
  const preset = PRESETS[name];
  // Every caller names a key that is in `PRESETS` when the call is made, whether `definePresets`
  // merged it or a harness installed it (`CLAUDE.md`, *Architecture*, the fail-loud rule).
  if (!preset) {
    throw new Error(`applyPreset: '${name}' is not a key of PRESETS.`);
  }
  return commitPageState(pageStateApplyPreset(pageState, name, preset));
}

// --- Saved state and share links ---
//
// The saved state is the page state (`page_state.js`) without its derived parts: the version,
// each card's roster selection and saved card state (`savedCardState`), the globals frame's
// fields, the matrix property rows, the matrix's non-empty name filters and the held values where
// any is held (`savedHeldState`). A roster card's saved
// state carries none of the fields its record states, the ones its selection locks: a restore
// takes them from the record (`savedCardWithRosterStatement`), and ignores any a saved state
// carries.
//
// A key this build does not have is ignored: a field of the payload, of a card state or of the
// globals, and an ability key no def names. An ability key a saved card state lacks restores as
// that control's off value (`restoredCardState`, `page_state.js`); likewise a name filter the
// state lacks restores as empty. Any other value its control does not offer halts, and the state
// is discarded.
const PAGE_STATE_VERSION = 3;

function isPlainStateObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function collectState() {
  const state = pageState;
  const matrixNameFilters = {};
  for (const side of ['attacker', 'defender']) {
    if (state.matrixNameFilters[side]) matrixNameFilters[side] = state.matrixNameFilters[side];
  }
  return {
    v: PAGE_STATE_VERSION,
    version: state.version,
    selections: { ...state.selections },
    a: savedCardState(state.a, state.version, state.selections.a),
    b: savedCardState(state.b, state.version, state.selections.b),
    globals: { ...state.globals },
    matrix: savedMatrixState(state.matrix),
    ...(Object.keys(matrixNameFilters).length ? { matrixNameFilters } : {}),
    ...savedHeldState(state.held),
  };
}

// The saved form of the held values (`held`, `page_state.js`): `{ held }` with each part that
// holds a value, or nothing where none is held.
function savedHeldState(held) {
  const saved = {};
  for (const side of ['a', 'b']) {
    const card = held[side];
    const part = { ...(Object.keys(card.abilities).length ? { abilities: { ...card.abilities } } : {}),
      ...(card.armor !== undefined ? { armor: card.armor } : {}) };
    if (Object.keys(part).length) saved[side] = part;
  }
  if (Object.keys(held.globals).length) saved.globals = { ...held.globals };
  return Object.keys(saved).length ? { held: saved } : {};
}

// The held values a saved state's `held` restores as under `version` (`savedHeldState`); a state
// without one holds none. A key this build does not have, or one of a control `version` offers,
// which no saved state holds, is ignored. A value no version's control offers halts: an ability's
// must be its control's value at a type some version gives it (`abilityHeldValueOffence`), the
// Armor's and a global's one their fields offer (`fieldValueOffence`, `fields.js`).
function restoredHeldState(saved, version, source) {
  const held = emptyHeldState();
  if (saved === undefined) return held;
  const offences = [];
  if (!isPlainStateObject(saved)) {
    throw new TypeError(`${source} holds ${describeStatedValue(saved)}, which is not an object.`);
  }
  for (const side of ['a', 'b']) {
    const part = saved[side];
    if (part === undefined) continue;
    if (!isPlainStateObject(part) || (part.abilities !== undefined
        && !isPlainStateObject(part.abilities))) {
      offences.push(`held.${side}=${describeStatedValue(part)} (an object of held abilities)`);
      continue;
    }
    for (const abil of abilityUiDefs()) {
      const key = cardStateAbilityUiKey(abil);
      if (!part.abilities || !(key in part.abilities) || !abilityVersionGated(abil, version)) continue;
      const offence = abilityHeldValueOffence(abil, part.abilities[key]);
      if (offence) offences.push(`held.${side}.abilities.${key}=${offence}`);
      else held[side].abilities[key] = part.abilities[key];
    }
    if (part.armor !== undefined && !versionHasArmorQuality(version)) {
      const offence = fieldValueOffence(cardField('armor'), part.armor, version,
        `held.${side}.armor`);
      if (offence) offences.push(offence);
      else held[side].armor = part.armor;
    }
  }
  if (saved.globals !== undefined) {
    if (!isPlainStateObject(saved.globals)) {
      offences.push(`held.globals=${describeStatedValue(saved.globals)} (an object)`);
    } else {
      for (const field of GLOBAL_FIELDS) {
        if (!(field.key in saved.globals) || globalEnchantmentAllowedForVersion(field.key, version)) {
          continue;
        }
        const offence = fieldValueOffence(field, saved.globals[field.key], undefined,
          `held.globals.${field.key}`);
        if (offence) offences.push(offence);
        else held.globals[field.key] = saved.globals[field.key];
      }
    }
  }
  if (offences.length) {
    throw new TypeError(`${source} holds values this build does not offer: ${offences.join('; ')}.`);
  }
  return held;
}

// Why a held value of ability control `abil` is not one its control offers at any type a version
// gives it (`controlType`, `ability_gating.js`), or null: a tick's boolean, a select's option, an
// unticked number's null or a number in its range (`abilityNumberRange`).
function abilityHeldValueOffence(abil, value) {
  if (typeof value === 'boolean' || value === null) return null;
  if (typeof value === 'string' && (abil.options || []).some(([option]) => option === value)) {
    return null;
  }
  if (typeof value === 'number' && numberControlEntry(abilityNumberRange(abil), value) !== null) {
    return null;
  }
  return describeStatedValue(value);
}

// The value checks of a restore, run before any state is made from it. A check the restored card
// state makes is not repeated here: the Level (`restoredCardState`) and the custom base race
// (`restoredCardIdentity`, `page_state.js`), the shared-slot and modern projectile selects and the
// hero rank and extra talents (`cardStateControlValues`, `ui_card.js`).
const CARD_IDS_CHECKED_BY_THEIR_WRITERS = [
  'Level', 'BaseRace', 'SpecialUnit', 'RtbType', 'ModernRangedType', 'HeroRank',
];

function assertCalculatorStateWritable(state, version, source) {
  const offenders = [];
  const offeredBy = (id, value) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') {
      if (typeof value !== 'boolean') offenders.push(`#${id}=${describeStatedValue(value)} (offered: true, false)`);
      return;
    }
    if (el.type === 'number') {
      const range = cardNumberRange(el);
      if (numberControlEntry(range, value) === null) {
        offenders.push(`#${id}=${describeStatedValue(value)} (offered: ${numberRangeText(range)})`);
      }
      return;
    }
    if (el.tagName !== 'SELECT') return;
    const offered = Array.from(el.options).map(option => option.value);
    if (typeof value !== 'string' || !offered.includes(value)) {
      offenders.push(`#${id}=${describeStatedValue(value)} (offered: ${offered.join(', ')})`);
    }
  };

  if (!isPlainStateObject(state.selections)) offenders.push('selections (not an object)');
  if (!isPlainStateObject(state.globals)) {
    offenders.push('globals (not an object)');
  } else {
    offenders.push(...globalsValueOffences(state.globals, version));
  }
  offenders.push(...matrixNameFilterOffences(state.matrixNameFilters));
  const offeredUnits = ['custom',
    ...rosterPickerList(loadUnitDatabase(version), version).map(unit => unit.id)];
  for (const prefix of ['a', 'b']) {
    const card = state[prefix];
    const selection = isPlainStateObject(state.selections) ? state.selections[prefix] : undefined;
    const selectionOffered = offeredUnits.includes(selection);
    if (!selectionOffered) {
      offenders.push(`#${prefix}Unit=${describeStatedValue(selection)} (a ${version} roster id or custom)`);
    }
    if (!isPlainStateObject(card)) {
      offenders.push(`card ${prefix} (not a card state object)`);
      continue;
    }
    const typeOffenders = cardStateTypeOffenders(prefix, card, version);
    offenders.push(...typeOffenders);
    if (typeOffenders.length || !selectionOffered) continue;
    const identityOffence = selection === 'custom' ? customCardIdentityOffence(prefix, card.identity)
      : null;
    if (identityOffence) offenders.push(identityOffence);
    const ids = cardStateControlValues(prefix, card, version, `${source}, side ${prefix}`);
    for (const [id, value] of Object.entries(ids)) {
      const suffix = id.slice(1);
      if (CARD_IDS_CHECKED_BY_THEIR_WRITERS.includes(suffix) || suffix.startsWith('HeroExtra_')) continue;
      // An ability control's shape is its version's, which the panels may not be built for yet;
      // its values are checked against the version above (`cardStateTypeOffenders`).
      if (suffix.startsWith('Abil_')) continue;
      // The projection writes checkboxes as booleans; their stated types are checked above.
      const el = document.getElementById(id);
      if (el && el.type === 'checkbox') continue;
      // A field whose range depends on the version is checked against the restored version's,
      // not the one its control was last rendered for (`fieldNumberRange`, `fields.js`).
      const ranged = CARD_FIELDS.find(field => field.maxIn && field.control === suffix);
      if (ranged) {
        const offence = fieldValueOffence(ranged, value, version, '#' + id);
        if (offence) offenders.push(offence);
        continue;
      }
      offeredBy(id, value);
    }
  }
  if (offenders.length) {
    throw new TypeError(`${source} states ${offenders.length} value${offenders.length === 1 ? '' : 's'} `
      + `this build does not offer: ${offenders.join('; ')}.`);
  }
}

// The stated types of a card state's fields under `version`: string scalars, a boolean for each
// checkbox, an integer or null for a ticked-or-unticked number, an integer for a number, each
// ability at its control's type there (`controlType`, `ability_gating.js`) and a number in its
// range (`abilityNumberRange`). A field of the wrong type would otherwise be coerced on its way
// into a control.
function cardStateTypeOffenders(prefix, card, version) {
  const offenders = [];
  const where = field => `card ${prefix} ${field}`;
  const string = (value, field) => {
    if (typeof value !== 'string') offenders.push(`${where(field)}=${describeStatedValue(value)} (a string)`);
  };
  for (const field of CARD_FIELDS) {
    if (field.record && !isPlainStateObject(card[field.record])) continue;
    string(cardFieldValue(card, field), field.record ? `${field.record}.${field.key}` : field.key);
  }
  for (const record of new Set(CARD_FIELDS.map(field => field.record).filter(Boolean))) {
    if (!isPlainStateObject(card[record])) offenders.push(`${where(record)} (not an object)`);
  }
  if (!isPlainStateObject(card.abilities)) {
    offenders.push(`${where('abilities')} (not an object)`);
  } else {
    for (const abil of abilityUiDefs()) {
      const key = cardStateAbilityUiKey(abil);
      if (!Object.prototype.hasOwnProperty.call(card.abilities, key)) continue;
      const value = card.abilities[key];
      const type = controlType(abil, version);
      const inRange = () => numberControlEntry(abilityNumberRange(abil), value) !== null;
      const ok = type === 'bool' ? typeof value === 'boolean'
        : type === 'select' ? typeof value === 'string'
          : type === 'numcheck' ? value === null || inRange()
            : inRange();
      if (!ok) offenders.push(`${where('abilities.' + key)}=${describeStatedValue(value)} (a ${type} value)`);
    }
  }
  const special = card.dosSpecial;
  if (!isPlainStateObject(special) || !Number.isInteger(special.magnitude)
      || !isPlainStateObject(special.flags)
      || !Object.values(special.flags).every(flag => typeof flag === 'boolean')) {
    offenders.push(`${where('dosSpecial')}=${describeStatedValue(special)} `
      + '(an integer magnitude and boolean flags)');
  }
  const identity = card.identity;
  if (!isPlainStateObject(identity) || typeof identity.isHero !== 'boolean'
      || typeof identity.baseFantastic !== 'boolean') {
    offenders.push(`${where('identity')}=${describeStatedValue(identity)} `
      + '(an identity with boolean isHero and baseFantastic)');
  }
  return offenders;
}

// A custom card's identity names no template or hero type; a roster card's is its record's,
// which the restore states (`savedCardWithRosterStatement`, `page_state.js`). Returns the
// offence, or null.
function customCardIdentityOffence(prefix, identity) {
  return identity.templateId == null && identity.heroTypeId == null ? null
    : `card ${prefix} identity ${describeStatedValue(identity)} names a roster template on a custom card`;
}

// The page state a saved state restores as. A Level its version retires is first converted
// (`migratedSavedLevels`, `page_state.js`), a Warlord ore count that became a checkbox restores
// as it (`migratedSavedOreChecks`, `page_state.js`), a missing later globals control restores as
// off (`migratedSavedGlobals`, `page_state.js`), a Warlord City race that names a race restores
// as the option meaning the same (`migratedSavedCityRace`, `page_state.js`), a Warlord Gospel of
// Evangelism tick restores as the city unrest it stated (`migratedSavedGospel`, `page_state.js`),
// a Warlord Moats tick restores as the City walls option with Moats (`migratedSavedMoats`,
// `page_state.js`), a CoM2 or Warlord Undead marker or Animated earlier restores as the Undead
// earlier option meaning the same (`migratedSavedUndeadEarlier`, `page_state.js`),
// a CoM2 or Warlord Combat Summoned or Lesser Demon tick restores as the Combat Summoned option
// meaning the same (`migratedSavedSummonedInCombat`, `page_state.js`), a Warlord racial
// building tick restores as the Racial building checkbox (`migratedSavedRacialBuilding`,
// `page_state.js`), and a global, a card number or a matrix row above its
// version's range at the highest value it offers (`migratedSavedRanges`, `page_state.js`). Each
// roster card then takes the fields its record states from the record
// (`savedCardWithRosterStatement`, `page_state.js`), and a hero's in a version that offers no
// heroes restores as a custom card (`savedHeroSelectionAsCustom`, `page_state.js`); its format,
// version and values are then checked before the state is made (`assertCalculatorStateWritable`), the
// matrix rows are restored through the matrix's own reader (`restoreMatrixPropertyState`) under
// the restored version, and the held values through `restoredHeldState`.
function restoredPageState(blob) {
  const source = 'Saved page state';
  if (!isPlainStateObject(blob) || blob.v !== PAGE_STATE_VERSION) {
    throw new TypeError(`Saved page state has format ${describeStatedValue(blob && blob.v)}; this `
      + `build restores format ${PAGE_STATE_VERSION}.`);
  }
  if (!isPlainStateObject(blob.matrix)) {
    throw new TypeError('Saved page state carries no matrix property rows.');
  }
  const offeredVersions = Array.from(document.getElementById('gameVersion').options)
    .map(option => option.value);
  if (!offeredVersions.includes(blob.version)) {
    throw new TypeError(`${source} names gameVersion=${JSON.stringify(blob.version)}, which this `
      + `build does not offer (${offeredVersions.join(', ')}).`);
  }
  const version = blob.version;
  blob = migratedSavedRanges(migratedSavedRacialBuilding(migratedSavedSummonedInCombat(
    migratedSavedUndeadEarlier(migratedSavedMoats(migratedSavedGospel(
    migratedSavedCityRace(migratedSavedGlobals(migratedSavedOreChecks(
      migratedSavedLevels(blob))))))))));
  const saved = isPlainStateObject(blob.selections) ? blob.selections : {};
  const sides = Object.fromEntries(['a', 'b'].map(side => [side, savedHeroSelectionAsCustom(
    saved[side], savedCardWithRosterStatement(blob[side], saved[side], version), version)]));
  const cards = { a: sides.a.card, b: sides.b.card };
  const selections = isPlainStateObject(blob.selections)
    ? { ...blob.selections, a: sides.a.selection, b: sides.b.selection } : blob.selections;
  assertCalculatorStateWritable({ ...blob, ...cards, selections }, version, source);
  const filters = blob.matrixNameFilters || {};
  return pageStateGated({
    version,
    selections: { a: selections.a, b: selections.b },
    a: restoredCardState(cards.a, 'a', version, `${source}, side a`),
    b: restoredCardState(cards.b, 'b', version, `${source}, side b`),
    globals: globalsFrameFields(blob.globals),
    matrix: restoreMatrixPropertyState(blob.matrix, version),
    matrixNameFilters: { attacker: filters.attacker || '', defender: filters.defender || '' },
    held: restoredHeldState(blob.held, version, source),
  });
}

// The page state `blob` restores as, or null where it does not restore: an older format, a value
// a control no longer offers, a hand-edited link. The reason is reported.
function restoredPageStateOrNull(blob) {
  try {
    return restoredPageState(blob);
  } catch (err) {
    console.error('The saved or shared page state does not restore; it is discarded.', err);
    return null;
  }
}

// localStorage key for the persisted page state.
const PAGE_STATE_KEY = 'pageState_v2';
let _saveTimer = null;

// LZ-string (URL-safe variant) for the share-link payload and the localStorage blob. The
// JSON is very repetitive, so it compresses to a fraction of its size; the encoded form is safe
// in both a URL fragment and localStorage.
function lzEncode(str) { return LZString.compressToEncodedURIComponent(str); }
function lzDecode(s) { return LZString.decompressFromEncodedURIComponent(s); }

// Debounced persist of the current page state. Coalesces rapid edits (~250ms) into one
// write; wrapped in try/catch so a full/disabled storage never breaks recalc.
function scheduleSaveState() {
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    _saveTimer = null;
    try {
      localStorage.setItem(PAGE_STATE_KEY, lzEncode(JSON.stringify(collectState())));
    } catch (err) { /* ignore quota/availability errors */ }
  }, 250);
}

// A payload decoded from the share-link fragment or localStorage, or null where it does not
// decode to JSON at all. Which format it states is `restoredPageState`'s question.
function decodeStatePayload(payload) {
  try {
    const json = lzDecode(payload);
    return json ? JSON.parse(json) : null;
  } catch (err) {
    return null;
  }
}

// The persisted page state, or null if there is none. A stored value that does not decode is
// removed, as one that does not restore is (`initialPageState`).
function readLocalState() {
  let raw = null;
  try { raw = localStorage.getItem(PAGE_STATE_KEY); } catch (err) { return null; }
  if (!raw) return null;
  const blob = decodeStatePayload(raw);
  if (blob === null) {
    console.error('The stored page state does not decode; discarding it.');
    try { localStorage.removeItem(PAGE_STATE_KEY); } catch (err) { /* ignore */ }
  }
  return blob;
}

// Remove the #s=... hash silently (no reload, no history entry; replaceState fires no
// hashchange) after a one-shot import, so subsequent edits save to the recipient's own
// localStorage rather than the shared link.
function stripHash() {
  history.replaceState(null, '', location.pathname + location.search);
}

// The page state a share-link hash (#s=<payload>) restores as, or null where there is none or it
// does not restore. The hash is dropped either way; foreign fragments are left alone.
function sharedPageState() {
  const m = /^#s=(.*)$/.exec(location.hash);
  if (!m) return null;
  stripHash();
  const blob = decodeStatePayload(m[1]);
  if (blob === null) {
    console.error('The share link does not decode; it is ignored.');
    return null;
  }
  return restoredPageStateOrNull(blob);
}

// A share link pasted into an open tab, which does not reload the page. A link that does not
// restore leaves the page in the state it held.
function importHashStateLive() {
  if (!/^#s=/.test(location.hash)) return;
  const shared = sharedPageState();
  if (!shared) return;
  commitPageState(shared);
  if (matrixCache) void renderMatrixSnapshot();
}

// The state a page loads with: a share link's, else the stored state, else the fresh page's
// (`defaultPageState`). A stored state that does not restore is removed, so it cannot fail on
// every reload.
function initialPageState() {
  const shared = sharedPageState();
  if (shared) return shared;
  const stored = readLocalState();
  if (stored !== null) {
    const restored = restoredPageStateOrNull(stored);
    if (restored) return restored;
    try { localStorage.removeItem(PAGE_STATE_KEY); } catch (err) { /* ignore */ }
  }
  return defaultPageState(DEFAULT_GAME_VERSION);
}

// --- Test Runner ---

// Which presets a `runTests` call will evaluate. Its own function because it is the whole of what
// the optional `names` argument does, and a suite can then check the unfiltered selection without
// paying for a whole-corpus evaluation to observe it: a selection returning `[]` instead of the
// corpus would make the Test Cases drawer evaluate nothing while every named run stayed green.
//
// `names` absent is the drawer's call and selects the whole corpus. Present, it selects those
// presets **in corpus order**, not in the caller's: each `applyPreset` writes over the card the
// previous one left, so the order is part of what is being run and is not the caller's to vary.
function presetNamesToRun(names) {
  const stated = name => Object.prototype.hasOwnProperty.call(PRESETS, name)
    && Boolean(PRESETS[name].expected);
  if (names == null) return Object.keys(PRESETS).filter(stated);
  const requested = [...names];
  // `in` would accept `toString` and every other inherited name.
  const absent = requested.filter(
    name => !Object.prototype.hasOwnProperty.call(PRESETS, name));
  if (absent.length) {
    throw new Error(`runTests: ${absent.length} requested preset(s) are in no fixture file `
      + `[${absent.slice(0, 8).join(', ')}]. A caller naming a preset this build does not have `
      + 'would otherwise run a shorter suite and still report green.');
  }
  const wanted = new Set(requested);
  return Object.keys(PRESETS).filter(name => wanted.has(name) && stated(name));
}

// `names` is optional and is what the Test Cases drawer never passes: with it absent the whole
// corpus runs, which is the drawer's behaviour. `tests/preset-equivalence-gate.spec.js` passes
// a derived control-path sample instead (`tools/preset_control_path_sample.js`); `TESTS.md` states
// which suite carries which claim over the corpus. Each fixture's panels are read once the page
// has rendered its card (`applyPreset`), so the run resolves with its report.
async function runTests(tolerance, names) {
  tolerance = tolerance || 0.002;
  const results = [];
  let allPassed = true;
  // Numbers actually compared, not expectation blocks present. `expected: {}` is truthy and would
  // reach the end of a run having compared nothing; the count is returned so a caller can see the
  // difference, and a run that compares nothing halts below.
  let comparisons = 0;
  // The category quantities are counted apart from the two totals and never folded into them.
  // Sixteen category numbers are compared per fixture, mostly against their defaults,
  // so adding them to `comparisons` would inflate that count. `categoryStated` is the count
  // that says what the category claims actually pin: the pairs a fixture writes out because
  // they differ from their defaults.
  let categoryComparisons = 0;
  let categoryStated = 0;
  // A fixture whose click the engine port does not execute is pending: listed, neither passed nor
  // failed (`tools/preset_checks.js` is the Node twin). An invalid matchup publishes its zero
  // damage, which is compared as a refused attack's is.
  const pending = [];
  for (const name of presetNamesToRun(names)) {
    const preset = PRESETS[name];
    const click = await applyPreset(name);
    if (!click.supported) {
      pending.push({ name, unsupported: click.unsupported });
      continue;
    }
    const panels = document.querySelectorAll('.dist-header .avg');
    const dmgToA = parseFloat(panels[0].textContent);
    const dmgToB = parseFloat(panels[1].textContent);
    // The spread is read off the same two elements the means are read off, so the four numbers
    // provably describe one panel of one render rather than a mean from this recalculation and a
    // spread from whatever the page last held. `renderDistPanel` writes it.
    const sdToA = parseFloat(panels[0].dataset.sd);
    const sdToB = parseFloat(panels[1].dataset.sd);
    if (!Number.isFinite(sdToA) || !Number.isFinite(sdToB)) {
      throw new Error(`runTests: the damage panels for '${name}' carry no \`data-sd\`, so the `
        + 'standard deviation half of every expectation would be compared against NaN and pass. '
        + '`renderDistPanel` (`ui.js`) is what writes it.');
    }
    // The four category quantities per side, off the panel `renderCombatStateSummary` wrote
    // for the same recalculation. A panel with no attributes is a halt for the same
    // reason a missing `data-sd` is: sixteen expectations would otherwise be compared against
    // NaN and every one of them would pass. A result whose click was not made (a unit with no hit
    // points left, `dosInvalidPreparationResult`) states no categories and renders no panel: its
    // unwritten pairs are not compared, and a written one fails.
    const categorized = !!click.result.sides.a.categories;
    const categoryPanels = categorized ? {
      A: document.getElementById('aCombatStateSummary'),
      B: document.getElementById('bCombatStateSummary'),
    } : {};
    const observedCategories = {};
    for (const [side, panel] of Object.entries(categoryPanels)) {
      if (!panel) {
        throw new Error(`runTests: '${name}' rendered no #${side.toLowerCase()}`
          + 'CombatStateSummary panel, so its four category expectations would be compared '
          + 'against nothing. `renderCombatStateSummary` (`ui.js`) is what writes it.');
      }
      observedCategories[side] = {};
      for (const attribute of COMBAT_CATEGORY_PANEL_ATTRIBUTES) {
        const mean = parseFloat(panel.dataset[attribute.mean]);
        const sd = parseFloat(panel.dataset[attribute.sd]);
        if (!Number.isFinite(mean) || !Number.isFinite(sd)) {
          throw new Error(`runTests: the post-combat panel for '${name}' side ${side} carries `
            + `no \`data-${attribute.mean}\`/\`data-${attribute.sd}\` pair for `
            + `${attribute.metric}, so that expectation would be compared against NaN and pass.`);
        }
        observedCategories[side][attribute.metric] = { mean, sd };
      }
    }
    const expected = presetExpectation(name, preset);
    comparisons += expected.comparisons;
    const categoryFailures = [];
    if (categorized) {
      categoryComparisons += expected.categoryComparisons;
      categoryStated += expected.categoryStated;
    } else {
      for (const field of expected.categoryStatedFields) {
        categoryFailures.push(`${field} is stated, and the result states no categories`);
      }
    }
    for (const claim of categorized ? Object.values(expected.categories) : []) {
      const observed = observedCategories[claim.side][claim.metric];
      const errMean = Math.abs(observed.mean - claim.mean);
      const errSd = Math.abs(observed.sd - claim.sd);
      if (!(errMean < tolerance) || !(errSd < tolerance)) {
        categoryFailures.push(`${claim.meanField}=${observed.mean} (exp ${claim.mean}), `
          + `${claim.sdField}=${observed.sd} (exp ${claim.sd})`);
      }
    }
    const errA = expected.comparedA ? Math.abs(dmgToA - expected.dmgToA) : 0;
    const errB = expected.comparedB ? Math.abs(dmgToB - expected.dmgToB) : 0;
    const errSdA = expected.comparedA ? Math.abs(sdToA - expected.sdDmgToA) : 0;
    const errSdB = expected.comparedB ? Math.abs(sdToB - expected.sdDmgToB) : 0;
    const pass = errA < tolerance && errB < tolerance
      && errSdA < tolerance && errSdB < tolerance && categoryFailures.length === 0;
    if (!pass) allPassed = false;
    results.push({
      name, pass,
      dmgToA, expectedA: expected.dmgToA, errA: +errA.toFixed(4),
      dmgToB, expectedB: expected.dmgToB, errB: +errB.toFixed(4),
      sdToA, expectedSdA: expected.sdDmgToA, errSdA: +errSdA.toFixed(4),
      sdToB, expectedSdB: expected.sdDmgToB, errSdB: +errSdB.toFixed(4),
      categoryFailures,
    });
  }
  const failures = results.filter(r => !r.pass);
  if (results.length > 0 && comparisons === 0) {
    throw new Error(`runTests: ${results.length} preset(s) ran and 0 numbers were compared, so `
      + 'this run reported a pass while checking nothing.');
  }
  if (pending.length) {
    console.log(`${pending.length} preset(s) pending: the engine port does not execute their inputs.`);
  }
  if (allPassed) {
    console.log(`All ${results.length} tests passed (${comparisons} numbers compared, plus `
      + `${categoryComparisons} category numbers of which ${categoryStated} pairs are stated).`);
  } else {
    console.error(`${failures.length}/${results.length} tests FAILED:`);
    failures.forEach(f => console.error(`  ${f.name}: A=${f.dmgToA} (exp ${f.expectedA}, err ${f.errA}), B=${f.dmgToB} (exp ${f.expectedB}, err ${f.errB}), sdA=${f.sdToA} (exp ${f.expectedSdA}, err ${f.errSdA}), sdB=${f.sdToB} (exp ${f.expectedSdB}, err ${f.errSdB})${f.categoryFailures.length ? '; ' + f.categoryFailures.join('; ') : ''}`));
  }
  return { allPassed, total: results.length, pending, comparisons, categoryComparisons,
    categoryStated, failures };
}

