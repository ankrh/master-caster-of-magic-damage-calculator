// --- UI Layer: calculator state ---
// Reset, swap and version switching; preset application; and the full page-state payload
// behind the share link, the URL hash and localStorage. `runTests` runs the PRESETS suite.


const DEFAULT_GAME_VERSION = 'mom_1.31';

const DEFAULT_UNITS = {
  a: 'Hell Hounds',
  b: 'War Bears',
};

// The fresh page's state, decided without rendering it. Card defaults, roster statements,
// loadout locks and version gating are the same transforms the preset and selection paths use.
// It has the saved state's shape (`collectState` below): Reset writes it with the writer a
// restore uses.
function buildDefaultCalculatorState(version) {
  const units = rosterRecordsForVersion(version);
  const states = {};
  const selections = {};
  for (const prefix of ['a', 'b']) {
    const unit = units.find(record => record.name === DEFAULT_UNITS[prefix]);
    let state = presetDefaultCardState(prefix, version);
    if (unit) state = applyRosterUnit(state, unit, version);
    const locks = cardStateLoadoutLocks(state.identity, state.abilities.spiritLink, version);
    if (locks.level) state.level = 'normal';
    if (locks.weapon) state.weapon = 'normal';
    states[prefix] = applyVersionGating(state, version);
    selections[prefix] = unit ? String(unit.id) : 'custom';
  }
  const globals = applyGlobalVersionGating(presetGlobals({ rangedCheck: true }, version, states));
  // An unprepared card publishes no attacker record, so the page keeps the ranged tick.
  // Otherwise its prepared attacker decides the same withdrawal updateTypeVisibility applies.
  const stats = portPreparedStats(portPrepareCards(states.a, states.b, globals));
  if (stats.supported && !hasConventionalRangedAttack(stats.a)) globals.rangedCheck = false;
  return { version, ...states, selections, globals,
    matrix: { a: [], b: [], global: [], _seeded: false } };
}

function resetAbilityPanelVisibility() {
  document.querySelectorAll('.abilities-section').forEach(section => {
    ABIL_TOGGLE_GROUPS.forEach(group => section.classList.add(groupHidingClass(group)));
  });
  updateAbilityVisibility();
}

function resetCalculatorState(version) {
  const state = buildDefaultCalculatorState(version || DEFAULT_GAME_VERSION);
  matrixPropertyState = state.matrix;
  writeCalculatorState(state, 'Default calculator state');
  resetAbilityPanelVisibility();
  refreshAbilityFieldVisibility();
  recalculate();
}

// The one writer of a whole calculator state, shared by Reset and a restore: the version and the
// roster lists it scopes, the globals frame, the matrix's name filters (`writeMatrixNameFilters`,
// `ui_matrix.js`), then each card's selection and card state through the card's own writer
// (`writeCardStateToControls`, `ui_card.js`). Once the version's roster lists exist, every value
// is checked against the control that will hold it before any control is written
// (`assertCalculatorStateWritable`).
function writeCalculatorState(state, source) {
  if (!isPlainStateObject(state)) {
    throw new TypeError(`${source} is not a calculator state object.`);
  }
  const versionSel = document.getElementById('gameVersion');
  const offeredVersions = Array.from(versionSel.options).map(option => option.value);
  if (!offeredVersions.includes(state.version)) {
    throw new TypeError(`${source} names gameVersion=${JSON.stringify(state.version)}, which this `
      + `build does not offer (${offeredVersions.join(', ')}).`);
  }
  const version = state.version;
  versionSel.value = version;
  _activeVersion = version;
  const units = loadUnitDatabase(version);
  populateUnitDropdown('aUnit', units);
  populateUnitDropdown('bUnit', units);
  assertCalculatorStateWritable(state, version, source);
  writeGlobalsToControls(state.globals);
  writeMatrixNameFilters(state.matrixNameFilters);
  for (const prefix of ['a', 'b']) {
    document.getElementById(prefix + 'Unit').value = state.selections[prefix];
    writeCardStateToControls(prefix, { ...state[prefix], prefix }, `${source}, side ${prefix}`);
    refreshUnitLockDom(prefix);
    syncUnitDisplay(prefix);
  }
}

// A swap moves each card's whole state to the other side through the card's own reader and writer
// (`collectCardState`/`writeCardStateToControls`, `ui_card.js`), so every control the reader
// carries is swapped without a second list of controls to keep in step. The roster selection,
// which the card state does not carry, moves beside it. The lock styling is then rebuilt for each
// side's new selection without re-applying roster values (`refreshUnitLockDom`), since a swap
// exchanges hand-edited fields too.
function swapAttackerDefender() {
  const states = { a: collectCardState('a'), b: collectCardState('b') };
  const selections = {
    a: document.getElementById('aUnit').value,
    b: document.getElementById('bUnit').value,
  };

  for (const [to, from] of [['a', 'b'], ['b', 'a']]) {
    document.getElementById(to + 'Unit').value = selections[from];
    writeCardStateToControls(to, states[from], `Swap of side ${from} onto side ${to}`);
    refreshUnitLockDom(to);
    syncUnitDisplay(to);
  }

  // The Strategic defender names a card, and the side it names follows its unit to the other
  // card. The city on the square is that side's, so the city globals stay as they are.
  const strategicDefender = document.getElementById('strategicDefender');
  strategicDefender.value = strategicDefender.value === 'a' ? 'b' : 'a';

  refreshAbilityFieldVisibility();
  recalculate();
}

// --- Version Change ---

function findMatchingUnit(units, oldUnit) {
  if (!oldUnit) return null;
  const nonHeroes = units.filter(u => u.category !== 'Heroes'
    || isMoM131Version(document.getElementById('gameVersion').value));
  const oldName = oldUnit.name;
  let match = nonHeroes.find(u => u.name === oldName);
  if (match) return match;
  const aliased = UNIT_NAME_ALIASES[oldName];
  if (aliased) {
    match = nonHeroes.find(u => u.name === aliased);
    if (match) return match;
  }
  return null;
}

function onVersionChange() {
  const version = document.getElementById('gameVersion').value;
  // The version is persisted with the rest of the page state, by the recalculate save hook.
  const aUnitSel = document.getElementById('aUnit');
  const bUnitSel = document.getElementById('bUnit');
  const oldAId = aUnitSel.value;
  const oldBId = bUnitSel.value;
  const prevDb = (_activeVersion && unitDatabases[_activeVersion]) || [];
  const oldAUnit = oldAId !== 'custom' ? (prevDb.find(u => String(u.id) === oldAId) || null) : null;
  const oldBUnit = oldBId !== 'custom' ? (prevDb.find(u => String(u.id) === oldBId) || null) : null;

  const units = loadUnitDatabase(version);
  populateUnitDropdown('aUnit', units);
  populateUnitDropdown('bUnit', units);

  for (const [prefix, oldUnit, sel] of [['a', oldAUnit, aUnitSel], ['b', oldBUnit, bUnitSel]]) {
    if (!oldUnit) continue;
    const matched = findMatchingUnit(units, oldUnit);
    sel.value = matched ? String(matched.id) : 'custom';
    syncUnitDisplay(prefix);
  }

  // Save user enchantments — updateUnitLock calls applyUnit which resets all abilities
  const savedEnch = {};
  for (const prefix of ['a', 'b']) {
    savedEnch[prefix] = {};
    for (const abil of abilityUiDefs()) {
      if (abil.source !== 'enchantment') continue;
      const val = getAbilityControlValue(prefix, abil);
      if (val !== undefined) savedEnch[prefix][abil.uiKey || abil.key] = val;
    }
  }

  // The Level select offers the version's options (`cardLevelOptions`). A level MoM 1.31 does not
  // offer is migrated (`migrateRetiredMoM131Level`), and the marks it adds are restored with the
  // saved enchantments below. The base-race select offers the version's races.
  for (const prefix of ['a', 'b']) {
    populateBaseRaceOptions(prefix, version);
    const level = document.getElementById(prefix + 'Level').value;
    const retired = isMoM131Version(version) && migrateRetiredMoM131Level(level);
    if (retired) {
      if (retired.warlordRetort) savedEnch[prefix].warlordRetort = true;
      if (retired.crusade) savedEnch[prefix].crusade = true;
    }
    populateLevelOptions(prefix, version, retired ? retired.level : level);
  }

  _activeVersion = version;
  updateUnitLock('a');
  updateUnitLock('b');

  // Restore user enchantments; updateTypeVisibility will still disable/uncheck version-incompatible ones
  for (const prefix of ['a', 'b']) {
    for (const abil of abilityUiDefs()) {
      if (abil.source !== 'enchantment') continue;
      const val = savedEnch[prefix][abil.uiKey || abil.key];
      if (val === undefined) continue;
      setAbilityControlValue(prefix, abil, val);
    }
  }

  refreshAbilityFieldVisibility();
  if (migrateRetiredMoM131MatrixLevel(matrixPropertyState, version)) saveMatrixPropertyState();
  renderAllMatrixPropLists();
  recalculate();
}

// --- Presets ---

const PRESET_VERSIONS = {};

// The two asserts a preset takes — that the fixture states its own version's unit record, and
// that a stated ranged mode survived the page's own withdrawal — are `card_state.js`
// (`data-scope="core"`), beside the pure applier that must halt on exactly the same fixtures.
// `assertPresetRangedMode` takes the withdrawal's outcome rather than reading the control, so the
// two appliers decide it the same way: the tick survives only where side a's derived record
// carries a conventional ranged attack.

// `origin` is the caller's own statement of what it is applying: `authored` for a key of the
// merged `PRESETS` corpus — the TEST_TREE buttons, `runTests`, and the specs that install a
// synthetic fixture to drive one path — and `ablation-probe` for a harness variant derived from
// one of those. It reaches `assertPresetRangedMode` and nothing else.
function applyPreset(name, { origin = 'authored' } = {}) {
  const preset = PRESETS[name];
  // Every caller names a key that is in `PRESETS` when the call is made, whether `definePresets`
  // merged it or a harness installed it. Returning silently left the button inert and the suite
  // one assertion short with nothing reporting it (`CLAUDE.md`, *Architecture*, the fail-loud rule).
  if (!preset) {
    throw new Error(`applyPreset: '${name}' is not a key of PRESETS.`);
  }
  const versionSel = document.getElementById('gameVersion');
  // The whole preset, decided before a single control is written. What a fixture states is
  // `presetToCardState` (`card_state.js`, `data-scope="core"`) and nothing else — the version, both
  // card states and the globals object, version gating and the two fail-loud asserts included — so
  // the Test Cases drawer and a caller with no DOM cannot state the same fixture differently.
  // `base` is the card as the user left it, because a preset is applied *over* the page: the few
  // fields no fixture restates keep their values, and the version switch's loadout reset runs over
  // them (`presetDefaultCardState` names the four).
  const applied = presetToCardState(name, preset, {
    origin,
    version: versionSel.value,
    presetVersions: PRESET_VERSIONS,
    base: { a: collectCardState('a'), b: collectCardState('b') },
  });

  // The version switch's *page* work: repopulating the roster dropdowns and rebuilding the ability
  // panels and the version-scoped option lists. Its one state effect is already in `applied`, and
  // every control it disturbs is written below.
  if (versionSel.value !== applied.version) {
    versionSel.value = applied.version;
    onVersionChange();
  }

  for (const prefix of ['a', 'b']) {
    const unitName = preset[prefix + 'UnitName'];
    const select = document.getElementById(prefix + 'Unit');
    if (unitName) {
      // `presetToCardState` has already halted if the version's roster does not carry the name, so
      // the lookup here cannot miss; it is the same roster, read through the page's cache.
      // No `setRosterUnitRecords` beside it, deliberately: everything it would install is restated
      // one line later. The identity comes off the card state, and the record halt it wraps
      // (`assertRosterRecordStatable`) has already fired inside `applyRosterUnit`, which states
      // the record itself.
      select.value = String(loadUnitDatabase(applied.version).find(u => u.name === unitName).id);
    } else {
      select.value = 'custom';
    }
    writeCardStateToControls(prefix, applied[prefix], `Preset '${name}' side ${prefix}`);
    // The DOM half, after the state and never before it: the lock styling, the innate marks the
    // selection implies, the legacy token and the loadout lock row.
    // `updateUnitLock` is deliberately not called — its custom branch would reset a locked Level or
    // Weapon *after* the fixture's own, which the pure applier applies before.
    refreshUnitLockDom(prefix);
    syncUnitDisplay(prefix);
  }

  writeGlobalsToControls(applied.globals);
  // The visibility pass, last, as it was: it clears nothing the gating in `applied` has not already
  // cleared, and the ranged-mode withdrawal it performs is the `held` the applier already decided.
  refreshAbilityFieldVisibility();
  recalculate();
}

// --- Saved state and share links ---
//
// The saved state is the calculator state in the shape Reset builds (`buildDefaultCalculatorState`):
// the version, each card's roster selection and card state, the globals frame's controls, the
// matrix property rows and the matrix's non-empty name filters. The card states are read by the
// card's own reader (`collectCardState`, `ui_card.js`) and restored by the writer Reset uses
// (`writeCalculatorState`), so the saved state carries what the controls hold and nothing is
// replayed.
//
// A key this build does not have is ignored: a field of the payload, of a card state or of the
// globals, and an ability key no def names. An ability key a saved card state lacks restores as
// that control's off value (`abilityControlValueRoundTrip`, `card_state.js`), so the saved card
// leaves those rows out; likewise a name filter the state lacks restores as empty
// (`collectMatrixNameFilters`, `ui_matrix.js`). Any other value its control does not offer halts,
// and `tryApplyState` discards the state.
const PAGE_STATE_VERSION = 3;

function isPlainStateObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

// A card state as it is saved: without its side, which the key states, and without the ability
// rows at their off value (`versionGatedClearedValue`, `card_state.js`), which restore as off.
function savedCardState(prefix) {
  const { prefix: _side, ...state } = collectCardState(prefix);
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    if (key in state.abilities && state.abilities[key] !== versionGatedClearedValue(abil)) {
      abilities[key] = state.abilities[key];
    }
  }
  return { ...state, abilities };
}

function collectState() {
  ensureMatrixPropertyStateSeeded();
  const matrixNameFilters = collectMatrixNameFilters();
  return {
    v: PAGE_STATE_VERSION,
    version: document.getElementById('gameVersion').value,
    selections: { a: document.getElementById('aUnit').value, b: document.getElementById('bUnit').value },
    a: savedCardState('a'),
    b: savedCardState('b'),
    // The globals frame's controls (`globalsControlValues`, `ui_card.js`): the version is stated
    // once, above, and `perSide` by the card states' ability rows.
    globals: globalsControlValues(collectGlobals()),
    matrix: collectMatrixPropertyState(),
    ...(Object.keys(matrixNameFilters).length ? { matrixNameFilters } : {}),
  };
}

// The value checks of `writeCalculatorState`, run once the version's roster lists exist and before
// any card or globals control is written. A check a writer already makes is not repeated here: the Level, base race
// and special-unit writers check their version-scoped option lists, the shared-slot and modern
// projectile writers theirs, and `copyCardHeroState` the hero rank and extra talents.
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
        offenders.push(`#${id}=${describeStatedValue(value)} (offered: integers ${range.min} to ${range.max})`);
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
    for (const [field, value] of Object.entries(globalsControlValues(state.globals))) {
      offeredBy(field, value);
    }
  }
  offenders.push(...matrixNameFilterOffences(state.matrixNameFilters));
  for (const prefix of ['a', 'b']) {
    const card = state[prefix];
    const selection = isPlainStateObject(state.selections) ? state.selections[prefix] : undefined;
    const offeredUnits = ['custom', ...(unitComboboxData[prefix] || []).map(unit => unit.id)];
    const selectionOffered = offeredUnits.includes(selection);
    if (!selectionOffered) {
      offenders.push(`#${prefix}Unit=${describeStatedValue(selection)} (a ${version} roster id or custom)`);
    }
    if (!isPlainStateObject(card)) {
      offenders.push(`card ${prefix} (not a card state object)`);
      continue;
    }
    const typeOffenders = cardStateTypeOffenders(prefix, card);
    offenders.push(...typeOffenders);
    if (typeOffenders.length || !selectionOffered) continue;
    const unit = selection === 'custom' ? null
      : loadUnitDatabase(version).find(record => String(record.id) === selection);
    const identityOffence = cardIdentityOffence(prefix, card.identity, unit, version);
    if (identityOffence) offenders.push(identityOffence);
    const ids = cardStateControlValues(prefix, card, version, `${source}, side ${prefix}`);
    for (const [id, value] of Object.entries(ids)) {
      const suffix = id.slice(1);
      if (CARD_IDS_CHECKED_BY_THEIR_WRITERS.includes(suffix) || suffix.startsWith('HeroExtra_')) continue;
      // The projection writes checkboxes as booleans; their stated types are checked above.
      const el = document.getElementById(id);
      if (el && el.type === 'checkbox') continue;
      offeredBy(id, value);
    }
  }
  if (offenders.length) {
    throw new TypeError(`${source} states ${offenders.length} value${offenders.length === 1 ? '' : 's'} `
      + `this build does not offer: ${offenders.join('; ')}.`);
  }
}

// The stated types of a card state's fields, as `collectCardState` reads them: string scalars, a
// boolean for each checkbox, an integer or null for a ticked-or-unticked number, an integer for a
// number. A field of the wrong type would otherwise be coerced on its way into a control.
function cardStateTypeOffenders(prefix, card) {
  const offenders = [];
  const where = field => `card ${prefix} ${field}`;
  const string = (value, field) => {
    if (typeof value !== 'string') offenders.push(`${where(field)}=${describeStatedValue(value)} (a string)`);
  };
  for (const field of [...REQUIRED_CARD_STATE_FIELDS, ...DOS_TO_HIT_FIELDS,
    ...MODERN_TO_HIT_FIELDS, 'rtbType']) string(card[field], field);
  if (!isPlainStateObject(card.modernAttacks)) {
    offenders.push(`${where('modernAttacks')} (not an object)`);
  } else {
    for (const field of ['ranged', 'rangedType', 'thrown', 'fireBreath', 'lightningBreath']) {
      string(card.modernAttacks[field], `modernAttacks.${field}`);
    }
  }
  if (!isPlainStateObject(card.abilities)) {
    offenders.push(`${where('abilities')} (not an object)`);
  } else {
    for (const abil of abilityUiDefs()) {
      const key = cardStateAbilityUiKey(abil);
      if (!Object.prototype.hasOwnProperty.call(card.abilities, key)) continue;
      const value = card.abilities[key];
      const ok = abil.type === 'bool' ? typeof value === 'boolean'
        : abil.type === 'select' ? typeof value === 'string'
          : abil.type === 'numcheck' ? value === null || Number.isInteger(value)
            : Number.isInteger(value);
      if (!ok) offenders.push(`${where('abilities.' + key)}=${describeStatedValue(value)} (a ${abil.type} value)`);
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

// A roster card's identity is its record's (`rosterCardIdentity`, `card_state.js`); a custom
// card's names no template or hero type. Returns the offence, or null.
function cardIdentityOffence(prefix, identity, unit, version) {
  const fields = ['templateId', 'heroTypeId', 'isHero', 'baseFantastic', 'baseRace', 'specialUnit', 'name'];
  if (unit) {
    const expected = rosterCardIdentity(unit, version);
    const differing = fields.filter(field => identity[field] !== expected[field]);
    return differing.length ? `card ${prefix} identity ${describeStatedValue(identity)} is not `
      + `${rosterRecordLabel(unit)}'s (differs in ${differing.join(', ')})` : null;
  }
  return identity.templateId == null && identity.heroTypeId == null ? null
    : `card ${prefix} identity ${describeStatedValue(identity)} names a roster template on a custom card`;
}

// Restore a saved state. Its version and payload are checked before anything is written, and the
// matrix rows are restored through the matrix's own reader (`restoreMatrixPropertyState`) against
// the restored version. The page state is the rows' only storage home.
function applyState(blob) {
  if (!isPlainStateObject(blob) || blob.v !== PAGE_STATE_VERSION) {
    throw new TypeError(`Saved page state has format ${describeStatedValue(blob && blob.v)}; this `
      + `build restores format ${PAGE_STATE_VERSION}.`);
  }
  if (!isPlainStateObject(blob.matrix)) {
    throw new TypeError('Saved page state carries no matrix property rows.');
  }
  const prevRestoring = _restoring;
  _restoring = true;
  try {
    writeCalculatorState(blob, 'Saved page state');
    refreshAbilityFieldVisibility();
    matrixPropertyState = restoreMatrixPropertyState(blob.matrix);
    syncMatrixDependentRows();
    renderAllMatrixPropLists();
    if (matrixCache) void renderMatrixSnapshot();
  } finally {
    _restoring = prevRestoring;
  }
  recalculate();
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
// decode to JSON at all. Which format it states is `applyState`'s question.
function decodeStatePayload(payload) {
  try {
    const json = lzDecode(payload);
    return json ? JSON.parse(json) : null;
  } catch (err) {
    return null;
  }
}

// The persisted page state, or null if there is none. A stored value that does not decode is
// removed, as one that fails to apply is (`initStateFromSources`).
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

// Apply a state during init/import, recovering instead of crashing the page. A state this build
// cannot restore — an older format, a value a control no longer offers, a hand-edited link — is
// reported, the page falls back to clean defaults, and false tells the caller to discard the
// source.
function tryApplyState(blob) {
  try {
    applyState(blob);
    return true;
  } catch (err) {
    console.error('Failed to apply persisted/shared state; falling back to defaults.', err);
    resetCalculatorState();
    return false;
  }
}

// Consume a share-link hash (#s=<payload>) if present. The hash is dropped whether or not the
// payload applies; foreign fragments are left alone. Returns true iff a state was imported, so
// that on false the caller falls back to the recipient's own stored state. Shared by the init
// path and the live hashchange handler.
function importHashState() {
  const m = /^#s=(.*)$/.exec(location.hash);
  if (!m) return false;
  stripHash();
  const blob = decodeStatePayload(m[1]);
  if (blob === null) {
    console.error('The share link does not decode; it is ignored.');
    return false;
  }
  return tryApplyState(blob);
}

// A share link pasted into an open tab, which does not reload the page. A link that does not
// apply leaves the page in the state it held.
function importHashStateLive() {
  if (!/^#s=/.test(location.hash)) return;
  const held = collectState();
  if (!importHashState()) tryApplyState(held);
}

function initStateFromSources() {
  resetCalculatorState();
  if (importHashState()) return;
  const stored = readLocalState();
  if (stored !== null && !tryApplyState(stored)) {
    // A persisted state that throws would re-throw on every reload; discard it.
    try { localStorage.removeItem(PAGE_STATE_KEY); } catch (e) {}
  }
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
// which suite carries which claim over the corpus.
function runTests(tolerance, names) {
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
  // A fixture whose click the engine port does not execute is pending: listed, neither passed
  // nor failed (`tools/preset_checks.js` is the Node twin).
  const pending = [];
  for (const name of presetNamesToRun(names)) {
    const preset = PRESETS[name];
    applyPreset(name);
    const click = readCardClick();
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
    // NaN and every one of them would pass.
    const categoryPanels = {
      A: document.getElementById('aCombatStateSummary'),
      B: document.getElementById('bCombatStateSummary'),
    };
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
    categoryComparisons += expected.categoryComparisons;
    categoryStated += expected.categoryStated;
    const categoryFailures = [];
    for (const claim of Object.values(expected.categories)) {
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

