// --- Page state ---
//
// The page's whole state as one object, and the transitions that make each next state from the
// last. Everything here is pure and `data-scope="core"`: the page holds one of these objects as
// its only store (`pageState`, `ui_state.js`), renders it into the controls and computes the card
// from it, and a caller with no page builds and steps the same object.
//
// A page state:
//   version             the selected game version;
//   selections          each side's roster selection, a record id as a string or 'custom';
//   a, b                each side's card state (`card_state.js`), carrying its `prefix`;
//   globals             the globals frame's fields (`GLOBAL_FIELDS`, `fields.js`), as the controls
//                       hold them; the version and `perSide` are stated elsewhere
//                       (`pageStateGlobals`);
//   matrix              the matrix's property rows: `{ exactTimeoutMs, a, b, global }`;
//   matrixNameFilters   the matrix's two name filters, `{ attacker, defender }`.
//
// Every transition ends with the gating pass (`pageStateGated`). The ranged-mode withdrawal reads
// the prepared attacker, so it is the separate last step (`pageStateSettle`), whose preparation
// the page's card reuses.

const DEFAULT_GAME_VERSION = 'mom_1.31';

const DEFAULT_UNITS = Object.freeze({
  a: 'Hell Hounds',
  b: 'War Bears',
});

// The matrix's exact time limit per cell, in milliseconds, before it samples.
const MATRIX_EXACT_TIMEOUT_MS = 60;

function defaultMatrixState() {
  return { exactTimeoutMs: MATRIX_EXACT_TIMEOUT_MS, a: [], b: [], global: [] };
}

// The globals object the engine port takes: the version, the globals frame's fields, and the
// cross-side enchantments of each card's panel as `perSide` (`CROSS_SIDE_ENCHANTMENT_KEYS`,
// `card_state.js`).
function pageStateGlobals(state) {
  const globals = { version: state.version };
  for (const field of GLOBAL_FIELDS) globals[field.key] = state.globals[field.key];
  const perSide = { a: {}, b: {} };
  for (const def of crossSideEnchantmentDefs()) {
    for (const side of ['a', 'b']) {
      perSide[side][def.key] = !!state[side].abilities[cardStateAbilityUiKey(def)];
    }
  }
  return { ...globals, perSide };
}

// A globals object's globals frame fields alone, without the version and `perSide`.
function globalsFrameFields(globals) {
  return Object.fromEntries(GLOBAL_FIELDS.map(field => [field.key, globals[field.key]]));
}

// The gating pass over a whole state: each card's version gating (`applyVersionGating`) and the
// globals' (`applyGlobalVersionGating`), under the state's version.
function pageStateGated(state) {
  const globals = applyGlobalVersionGating({ ...state.globals, version: state.version });
  return {
    ...state,
    a: applyVersionGating(state.a, state.version),
    b: applyVersionGating(state.b, state.version),
    globals: globalsFrameFields(globals),
  };
}

// The ranged-mode withdrawal (`rangedModeHeld`, `card_state.js`) over the state, `stats` being
// its cards' prepared stat views (`portPreparedStats`, `dos_prepare.js`).
function rangedModeWithdrawn(state, stats) {
  return rangedModeHeld(state.globals.rangedCheck, stats) === state.globals.rangedCheck ? state
    : { ...state, globals: { ...state.globals, rangedCheck: false } };
}

// The state with the ranged-mode withdrawal applied, and its two cards prepared under it
// (`portPrepareCards`, `dos_prepare.js`), traced where `trace` is. The click reads the Ranged
// attack tick from the preparation's context, so a withdrawal prepares the cards again.
function pageStateSettle(state, { trace = false } = {}) {
  const prepared = portPrepareCards(state.a, state.b, pageStateGlobals(state), { trace });
  const settled = rangedModeWithdrawn(state, portPreparedStats(prepared));
  return { state: settled, prepared: settled === state ? prepared
    : portPrepareCards(settled.a, settled.b, pageStateGlobals(settled), { trace }) };
}

// The fresh page's state, settled: each side the version's `DEFAULT_UNITS` record over the custom
// default card (`presetDefaultCardState`), the loadout locks and version gating applied, the
// globals at their off values with Ranged attack ticked, and no matrix row or name filter.
function defaultPageState(version) {
  const units = rosterRecordsForVersion(version);
  const cards = {};
  const selections = {};
  for (const prefix of ['a', 'b']) {
    const unit = units.find(record => record.name === DEFAULT_UNITS[prefix]);
    let card = presetDefaultCardState(prefix, version);
    if (unit) card = applyRosterUnit(card, unit, version);
    cards[prefix] = applyVersionGating(cardLoadoutReset(card, version), version);
    selections[prefix] = unit ? String(unit.id) : 'custom';
  }
  const globals = applyGlobalVersionGating(presetGlobals({ rangedCheck: true }, version, cards));
  const state = {
    version, selections, a: cards.a, b: cards.b, globals: globalsFrameFields(globals),
    matrix: defaultMatrixState(), matrixNameFilters: { attacker: '', defender: '' },
  };
  return rangedModeWithdrawn(state,
    portPreparedStats(portPrepareCards(state.a, state.b, pageStateGlobals(state))));
}

// The card with the Level and Weapon the identity `identity` locks put back to Normal
// (`cardStateLoadoutLocks`, `card_state.js`).
function cardLoadoutReset(card, version, identity = card.identity) {
  const locks = cardStateLoadoutLocks(identity, card.abilities.spiritLink, version);
  return { ...card, ...(locks.level ? { level: 'normal' } : {}),
    ...(locks.weapon ? { weapon: 'normal' } : {}) };
}

// The record a roster selection names, in the version's roster. Halts where it names none.
function pageStateRosterRecord(selection, version) {
  const unit = rosterRecordsForVersion(version).find(record => String(record.id) === selection);
  if (!unit) {
    throw new Error(`Page state: the ${version} roster has no record ${JSON.stringify(selection)}.`);
  }
  return unit;
}

// The card a side holds once `selection` is made under `version`. A roster selection states the
// record over the card (`applyRosterUnit`), after the loadout locks of the record's identity put
// a locked Level and Weapon back to Normal. A custom selection keeps the card's numbers and
// abilities and its four editable identity fields, the special unit clamped to the version; it
// names no roster template and no display name, and its identity's locks apply.
function cardForSelection(card, selection, version) {
  if (selection !== 'custom') {
    const unit = pageStateRosterRecord(selection, version);
    return applyRosterUnit(cardLoadoutReset(card, version, createRosterUnitIdentity(version, unit)),
      unit, version);
  }
  const held = card.identity;
  const identity = {
    templateId: null,
    heroTypeId: null,
    isHero: !!held.isHero,
    baseFantastic: !!held.baseFantastic,
    baseRace: held.baseRace,
    specialUnit: specialUnitAllowed(version, held.specialUnit, `Card ${card.prefix} identity`)
      ? (held.specialUnit || 'none') : 'none',
  };
  return cardLoadoutReset({ ...card, identity }, version);
}

// --- Transitions ---

// A roster selection on `side`.
function pageStateSelectUnit(state, side, selection) {
  return pageStateGated({
    ...state,
    selections: { ...state.selections, [side]: selection },
    [side]: cardForSelection(state[side], selection, state.version),
  });
}

// The selection `selection` of `from`'s roster carried over to `version`: the record of the same
// name, or of its `UNIT_NAME_ALIASES` name, else custom. A hero carries over only into MoM 1.31.
function carriedSelection(selection, from, version) {
  if (selection === 'custom') return 'custom';
  const { name } = pageStateRosterRecord(selection, from);
  const units = rosterRecordsForVersion(version)
    .filter(record => record.category !== 'Heroes' || isMoM131Version(version));
  const carried = units.find(record => record.name === name)
    || (UNIT_NAME_ALIASES[name] && units.find(record => record.name === UNIT_NAME_ALIASES[name]));
  return carried ? String(carried.id) : 'custom';
}

// A switch to `version`. Each roster selection carries over to its record in the new roster, or
// becomes custom where there is none; a custom card keeps its base race as `carriedBaseRace`
// (`data.js`) carries it. A Level MoM 1.31 does not offer is converted on a switch into it
// (`migrateRetiredMoM131Level`), its Warlord retort and Crusade marked; the matrix's level rows
// likewise (`migratedMatrixLevel`). Each side is then selected again under the new version, which
// restates a roster card from its record and keeps every enchantment.
function pageStateSetVersion(state, version) {
  const next = { ...state, version, selections: { ...state.selections } };
  for (const side of ['a', 'b']) {
    const selection = carriedSelection(state.selections[side], state.version, version);
    const card = state[side];
    const retired = isMoM131Version(version) && migrateRetiredMoM131Level(card.level);
    const level = retired ? retired.level : card.level;
    if (!fieldValues(cardField('level'), version).includes(level)) {
      throw new Error(`Page state: Level ${JSON.stringify(level)} is not one ${version} offers.`);
    }
    const marks = retired ? { ...(retired.warlordRetort ? { warlordRetort: true } : {}),
      ...(retired.crusade ? { crusade: true } : {}) } : {};
    const carried = { ...card, level,
      identity: { ...card.identity, baseRace: carriedBaseRace(card.identity.baseRace, version) } };
    const selected = cardForSelection(carried, selection, version);
    next.selections[side] = selection;
    next[side] = { ...selected, abilities: { ...selected.abilities, ...marks } };
  }
  next.matrix = migratedMatrixLevel(state.matrix, version);
  return pageStateGated(next);
}

// An edit of `side`'s controls, `card` being what they hold. A custom card whose identity the edit
// changed takes its new identity's loadout locks.
function pageStateEditCard(state, side, card) {
  let next = { ...card, prefix: side };
  if (state.selections[side] === 'custom'
      && JSON.stringify(state[side].identity) !== JSON.stringify(next.identity)) {
    next = cardLoadoutReset(next, state.version);
  }
  return pageStateGated({ ...state, [side]: next });
}

// An edit of the globals frame, `globals` being its fields.
function pageStateEditGlobals(state, globals) {
  return pageStateGated({ ...state, globals: globalsFrameFields(globals) });
}

// Each card's state and roster selection move to the other side. The Strategic defender names a
// card, so the side it names follows its unit; the city globals stay as they are.
function pageStateSwap(state) {
  return pageStateGated({
    ...state,
    selections: { a: state.selections.b, b: state.selections.a },
    a: { ...state.b, prefix: 'a' },
    b: { ...state.a, prefix: 'b' },
    globals: { ...state.globals,
      strategicDefender: state.globals.strategicDefender === 'a' ? 'b' : 'a' },
  });
}

// The matrix's swap: the cards' (`pageStateSwap`), each side's property rows and name filter, and
// the Strategic defender row, which follows its side as the card's control does. The row exists
// only while the matrix states a city, which a swap leaves as it was.
function pageStateSwapMatrixSides(state) {
  const swapped = pageStateSwap(state);
  const { matrix, matrixNameFilters: filters } = state;
  return {
    ...swapped,
    matrix: { ...matrix, a: matrix.b, b: matrix.a,
      global: matrix.global.map(row => (row.key === 'strategicDefender'
        ? { ...row, value: row.value === 'a' ? 'b' : 'a' } : row)) },
    matrixNameFilters: { attacker: filters.defender, defender: filters.attacker },
  };
}

// A preset fixture applied over the page (`presetToCardState`, `card_state.js`, with the page's
// cards as its base). A fixture naming a roster unit selects its record. A fixture of another
// version switches the matrix's level rows as a version switch does.
function pageStateApplyPreset(state, name, preset, origin = 'authored') {
  const applied = presetToCardState(name, preset, {
    origin, version: state.version, base: { a: state.a, b: state.b },
  });
  const selections = {};
  for (const side of ['a', 'b']) {
    const unitName = preset[side + 'UnitName'];
    selections[side] = unitName
      ? String(rosterRecordsForVersion(applied.version).find(unit => unit.name === unitName).id)
      : 'custom';
  }
  return pageStateGated({
    ...state,
    version: applied.version,
    selections,
    a: applied.a,
    b: applied.b,
    globals: globalsFrameFields(applied.globals),
    matrix: applied.version === state.version ? state.matrix
      : migratedMatrixLevel(state.matrix, applied.version),
  });
}

// A matrix cell opened on the card: each side takes its row's card state, the one the matrix
// computed the cell from, and a roster row's selection; the custom row keeps the side's selection.
// The globals are the matrix's (`matrixGlobals`, `ui_matrix.js`).
function pageStateApplyMatrixCell(state, rows, globals) {
  const next = { ...state, selections: { ...state.selections },
    globals: globalsFrameFields(globals) };
  for (const side of ['a', 'b']) {
    const row = rows[side];
    if (row.unitId != null) next.selections[side] = row.unitId;
    next[side] = { ...row.state, prefix: side };
  }
  return pageStateGated(next);
}

// A copy of the matrix's rows with each side's Level row converted on a switch into MoM 1.31, as
// the card's is (`migrateRetiredMoM131Level`): the row states Elite, and the owning wizard's
// Warlord retort, and for Champion Crusade, get a row enabled as the level row is (an existing
// row is enabled and ticked when the level row is enabled). A restore does not run this: a
// restored level the active version does not offer halts (`assertMatrixValuesOffered`,
// `ui_matrix_properties.js`).
function migratedMatrixLevel(matrix, version) {
  if (!isMoM131Version(version)) return matrix;
  let migrated = matrix;
  for (const box of ['a', 'b']) {
    const rows = matrix[box].map(row => ({ ...row }));
    const level = rows.find(row => row.key === 'level');
    const retired = level && migrateRetiredMoM131Level(level.value);
    if (!retired) continue;
    level.value = retired.level;
    for (const key of ['warlordRetort', 'crusade']) {
      if (!retired[key]) continue;
      const row = rows.find(candidate => candidate.key === key);
      if (!row) rows.push({ key, enabled: level.enabled, value: true });
      else if (level.enabled) Object.assign(row, { enabled: true, value: true });
    }
    migrated = { ...migrated, [box]: rows };
  }
  return migrated;
}

// --- The saved form ---
//
// A saved card state is the card without its side, which the key states, and without the ability
// rows at their off value (`versionGatedClearedValue`, `card_state.js`), which restore as off.
function savedCardState(card) {
  const { prefix: _side, ...state } = card;
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    if (key in state.abilities && state.abilities[key] !== versionGatedClearedValue(abil)) {
      abilities[key] = state.abilities[key];
    }
  }
  return { ...state, abilities };
}

// The card a saved card state restores as, on side `prefix` under `version`: every ability row
// as its control holds it (`abilityControlValueRoundTrip`, an absent row at its off value), the
// special block's magnitude and each of its flags, each card field as its control's text, the
// hero's rank and nonzero additions, and the identity (`restoredCardIdentity`). The values are
// checked against their controls before this runs (`assertCalculatorStateWritable`,
// `ui_state.js`); a Level the version does not offer halts here.
function restoredCardState(card, prefix, version, source) {
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    abilities[key] = abilityControlValueRoundTrip(abil, card.abilities[key], source);
  }
  const fields = cardFieldsState(field => String(cardFieldValue(card, field)));
  const offeredLevels = fieldValues(cardField('level'), version);
  if (!offeredLevels.includes(fields.level)) {
    throw new TypeError(`${source}: Level ${JSON.stringify(fields.level)} is not one ${version} `
      + `offers (${offeredLevels.join(', ')}).`);
  }
  const hero = copyCardHeroState(card.hero === undefined ? defaultCardHeroState() : card.hero,
    source);
  return {
    prefix,
    abilities,
    dosSpecial: {
      magnitude: card.dosSpecial.magnitude,
      flags: Object.fromEntries(DOS_SPECIAL_CONSUMERS.map(key => [key, !!card.dosSpecial.flags[key]])),
    },
    ...fields,
    hero: { rank: hero.rank, extraTalents: Object.fromEntries(Object.entries(hero.extraTalents)
      .filter(([, value]) => value !== 0)) },
    identity: restoredCardIdentity(card.identity, version, source),
  };
}

// A saved identity as the card states it: a roster identity's template and hero-type ids, flags,
// base race and special unit (`createUnitIdentity`); a custom identity through
// `customCardIdentity`, its base race one the version offers and its special unit clamped to the
// version. The display name is kept.
function restoredCardIdentity(identity, version, source) {
  const named = typeof identity.name === 'string' && identity.name ? { name: identity.name } : {};
  const stated = createUnitIdentity({ ...identity, version });
  if (!Number.isInteger(stated.templateId)) return customCardIdentity(identity, version, source);
  return {
    templateId: stated.templateId,
    heroTypeId: stated.heroTypeId,
    isHero: stated.isHero,
    baseFantastic: stated.baseFantastic,
    baseRace: stated.baseRace,
    specialUnit: stated.specialUnit,
    ...named,
  };
}
