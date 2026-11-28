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
//   matrix              the matrix's property rows: `{ a, b, global }`, and `sort`,
//                       `{ attackers, defenders }`, while a sort checkbox is unticked;
//   matrixNameFilters   the matrix's two name filters, `{ attacker, defender }`;
//   held                the values of the controls the version does not offer, kept for a switch
//                       to a version that offers them (`pageStateSetVersion`): `{ a, b, globals }`,
//                       each card's `{ abilities, armor? }` and the globals by key. No calculation
//                       reads it.
//
// Every transition ends with the gating pass (`pageStateGated`).

const DEFAULT_GAME_VERSION = 'mom_1.31';

const DEFAULT_UNITS = Object.freeze({
  a: 'Hell Hounds',
  b: 'War Bears',
});

function defaultMatrixState() {
  return { a: [], b: [], global: [] };
}

// The globals object the engine port takes: the version, the globals frame's fields, and the
// cross-side enchantments of each card's panel as `perSide` (`CROSS_SIDE_ENCHANTMENT_KEYS`,
// `card_state.js`).
function pageStateGlobals(state) {
  const globals = { version: state.version };
  for (const field of GLOBAL_FIELDS) globals[field.key] = state.globals[field.key];
  return { ...globals, perSide: cardStatesPerSide(state) };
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

// The state's two cards prepared by its version's engine (`prepareCards`, `engines.js`), traced
// where `trace` is.
function pageStatePrepare(state, { trace = false } = {}) {
  return engineRoutines(state.version).prepareCards(state.a, state.b, pageStateGlobals(state),
    { trace });
}

// The no-effect marks (`noEffectMarks`, `engines.js`) of the state's controls, given its traced
// preparation `prepared` (`pageStatePrepare`).
function pageStateNoEffectMarks(state, prepared) {
  return engineRoutines(state.version).noEffectMarks(state.a, state.b, pageStateGlobals(state),
    prepared);
}

// The facts each card has at the click that its controls do not state (`grantedAbilities`,
// `engines.js`), given the state's traced preparation `prepared` (`pageStatePrepare`).
function pageStateGrantedAbilities(state, prepared) {
  const { grantedAbilities } = engineRoutines(state.version);
  return ['a', 'b'].flatMap(side => grantedAbilities(state[side], prepared[side]));
}

// The judgements of the state's controls whose effect on its attack the page decides by computing
// its card again without them (`matchupNoEffectJudgements`, `engines.js`), given its card `card`
// (`card`) and its no-effect marks `marks` (`pageStateNoEffectMarks`).
function pageStateMatchupNoEffectJudgements(state, card, marks) {
  return engineRoutines(state.version).matchupNoEffectJudgements(state.a, state.b,
    pageStateGlobals(state), card, marks);
}

// The fresh page's state: each side the version's `DEFAULT_UNITS` record over the custom default
// card (`presetDefaultCardState`), version gating applied, the globals at their off values, and no
// matrix row or name filter.
function defaultPageState(version) {
  const units = rosterRecordsForVersion(version);
  const cards = {};
  const selections = {};
  for (const prefix of ['a', 'b']) {
    const unit = units.find(record => record.name === DEFAULT_UNITS[prefix]);
    let card = presetDefaultCardState(prefix, version);
    if (unit) card = applyRosterUnit(card, unit, version);
    cards[prefix] = applyVersionGating(card, version);
    selections[prefix] = unit ? String(unit.id) : 'custom';
  }
  const globals = applyGlobalVersionGating(presetGlobals({}, version, cards));
  return {
    version, selections, a: cards.a, b: cards.b, globals: globalsFrameFields(globals),
    matrix: defaultMatrixState(), matrixNameFilters: { attacker: '', defender: '' },
    held: emptyHeldState(),
  };
}

// --- The held values ---
//
// A version switch keeps the value of each control the new version does not offer, and a later
// switch to a version that offers it again restores it. The gating pass clears the control on the
// card (`applyVersionGating`, `applyGlobalVersionGating`), so the calculation never reads a held
// value (INV-2): it stands in `held` until a version offers its control. A held key is always one
// the state's version does not offer.

function emptyHeldState() {
  return { a: { abilities: {} }, b: { abilities: {} }, globals: {} };
}

// `card`, of roster selection `selection`, switched from `from` to `to`, with the held values
// `held` of its side: the card with each held value of a control `to` offers restored, and the
// side's held values after the switch, which add each control `to` does not offer that the card
// marks. A row the card's roster record states is the record's, and is not held. The Armor of a
// version without armor quality is held likewise.
function cardHeldAcrossVersions(card, held, selection, from, to) {
  const abilities = { ...card.abilities };
  const kept = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    if (!abilityVersionGated(abil, to)) {
      if (key in held.abilities) abilities[key] = held.abilities[key];
      continue;
    }
    if (key in held.abilities) {
      kept[key] = held.abilities[key];
    } else if (key in abilities && abilities[key] !== versionGatedClearedValue(abil, from)
        && !(selection !== 'custom' && rosterRecordStatesAbility(abil, from))) {
      kept[key] = abilities[key];
    }
  }
  const next = { ...card, abilities };
  const keptSide = { abilities: kept };
  if (versionHasArmorQuality(to)) {
    if (held.armor !== undefined) next.armor = held.armor;
  } else if (held.armor !== undefined) {
    keptSide.armor = held.armor;
  } else if (card.armor !== fieldOffValue(cardField('armor'))) {
    keptSide.armor = card.armor;
  }
  return { card: next, held: keptSide };
}

// The globals frame's fields `globals` switched to `to`, with the held values `held`: the fields
// with each held value of a control `to` offers restored where `to`'s control offers the value,
// and the held values after the switch.
function globalsHeldAcrossVersions(globals, held, to) {
  const next = { ...globals };
  const kept = {};
  for (const field of GLOBAL_FIELDS) {
    const { key } = field;
    if (globalEnchantmentAllowedForVersion(key, to)) {
      if (key in held && !fieldValueOffence(field, held[key], to)) next[key] = held[key];
      continue;
    }
    if (key in held) kept[key] = held[key];
    else if (next[key] !== fieldControlValue(field, fieldOffValue(field))) kept[key] = next[key];
  }
  return { globals: next, held: kept };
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
// record over the card (`applyRosterUnit`). A custom selection keeps the card's numbers and
// abilities and its four editable identity fields, the special unit clamped to the ones a custom
// card of the version offers (`specialUnitCustomAllowed`); it
// names no roster template and no display name.
function cardForSelection(card, selection, version) {
  if (selection !== 'custom') {
    const unit = pageStateRosterRecord(selection, version);
    return applyRosterUnit(card, unit, version);
  }
  const held = card.identity;
  const identity = {
    templateId: null,
    heroTypeId: null,
    isHero: !!held.isHero,
    baseFantastic: !!held.baseFantastic,
    baseRace: held.baseRace,
    specialUnit: specialUnitCustomAllowed(version, held.specialUnit, `Card ${card.prefix} identity`)
      ? (held.specialUnit || 'none') : 'none',
  };
  return { ...card, identity };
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
// name, or of its `UNIT_NAME_ALIASES` name, else custom. A hero carries over only into a version
// that offers heroes (`dosHeroesOffered`, `dos_translate.js`).
function carriedSelection(selection, from, version) {
  if (selection === 'custom') return 'custom';
  const { name } = pageStateRosterRecord(selection, from);
  const units = rosterRecordsForVersion(version)
    .filter(record => record.category !== 'Heroes' || dosHeroesOffered(version));
  const carried = units.find(record => record.name === name)
    || (UNIT_NAME_ALIASES[name] && units.find(record => record.name === UNIT_NAME_ALIASES[name]));
  return carried ? String(carried.id) : 'custom';
}

// A switch to `version`. Each roster selection carries over to its record in the new roster, or
// becomes custom where there is none; a custom card keeps its base race as `carriedBaseRace`
// (`data.js`) carries it. A Level the new version retires is converted (`migratedCardLevel`),
// its Warlord retort and Crusade marked; the matrix's level rows
// likewise (`migratedMatrixLevel`). Each side is then selected again under the new version, which
// restates a roster card from its record, and keeps its Damage Taken. The values of the controls
// the new version does not offer are held, and held values of the controls it offers are restored
// (`cardHeldAcrossVersions`, `globalsHeldAcrossVersions`). A number above the highest value the
// new version offers is stated at that value (`globalsInVersionRange`, `cardInVersionRange`,
// `matrixInVersionRange`).
function pageStateSetVersion(state, version) {
  const held = {};
  const next = { ...state, version, selections: { ...state.selections }, held };
  for (const side of ['a', 'b']) {
    const kept = cardHeldAcrossVersions(state[side], state.held[side], state.selections[side],
      state.version, version);
    held[side] = kept.held;
    const selection = carriedSelection(state.selections[side], state.version, version);
    const card = migratedCardLevel(kept.card, version);
    if (!fieldValues(cardField('level'), version).includes(card.level)) {
      throw new Error(`Page state: Level ${JSON.stringify(card.level)} is not one ${version} offers.`);
    }
    const carried = { ...card,
      identity: { ...card.identity, baseRace: carriedBaseRace(card.identity.baseRace, version) } };
    next.selections[side] = selection;
    next[side] = cardInVersionRange({ ...cardForSelection(carried, selection, version),
      dmg: card.dmg }, version);
  }
  const globals = globalsHeldAcrossVersions(state.globals, state.held.globals, version);
  next.globals = globalsInVersionRange(globals.globals, version);
  held.globals = globals.held;
  next.matrix = matrixInVersionRange(migratedMatrixLevel(state.matrix, version), version);
  return pageStateGated(next);
}

// An edit of `side`'s controls, `card` being what they hold.
function pageStateEditCard(state, side, card) {
  return pageStateGated({ ...state, [side]: { ...card, prefix: side } });
}

// An edit of the globals frame, `globals` being its fields.
function pageStateEditGlobals(state, globals) {
  return pageStateGated({ ...state, globals: globalsFrameFields(globals) });
}

// Each card's state, roster selection and held values move to the other side. The Overland
// defender names a card, so where the version offers it the side it names follows its unit, and a
// held one follows it too; a version without it keeps card B's side the strategic defender
// (CLAUDE.md, *Rulings*). The city globals stay as they are.
function pageStateSwap(state) {
  const followed = globalEnchantmentAllowedForVersion('strategicDefender', state.version);
  const otherSide = side => (side === 'a' ? 'b' : 'a');
  const heldGlobals = { ...state.held.globals };
  if ('strategicDefender' in heldGlobals) {
    heldGlobals.strategicDefender = otherSide(heldGlobals.strategicDefender);
  }
  return pageStateGated({
    ...state,
    selections: { a: state.selections.b, b: state.selections.a },
    a: { ...state.b, prefix: 'a' },
    b: { ...state.a, prefix: 'b' },
    globals: { ...state.globals, ...(followed ? {
      strategicDefender: otherSide(state.globals.strategicDefender) } : {}) },
    held: { a: state.held.b, b: state.held.a, globals: heldGlobals },
  });
}

// The matrix's swap: the cards' (`pageStateSwap`), each side's property rows and name filter, and
// the Overland defender row, which follows its side as the card's control does. The row exists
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
// version switches the matrix's level rows as a version switch does. A fixture states the whole
// state, so no value stays held.
function pageStateApplyPreset(state, name, preset) {
  const applied = presetToCardState(name, preset, { base: { a: state.a, b: state.b } });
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
    held: emptyHeldState(),
  });
}

// A matrix cell opened on the card: each side takes its roster row's card state, the one the
// matrix computed the cell from, and its selection. The globals are the matrix's (`matrixGlobals`,
// `ui_matrix.js`).
function pageStateApplyMatrixCell(state, rows, globals) {
  const next = { ...state, selections: { ...state.selections },
    globals: globalsFrameFields(globals) };
  for (const side of ['a', 'b']) {
    const row = rows[side];
    next.selections[side] = row.unitId;
    next[side] = { ...row.state, prefix: side };
  }
  return pageStateGated(next);
}

// `card` with a Level `version` retires converted (`migrateRetiredLevel`, `card_state.js`): the
// card states Elite, and the owning wizard's Warlord retort, and for Champion Crusade, are marked.
// Any other card is returned as it is.
function migratedCardLevel(card, version) {
  const retired = migrateRetiredLevel(card.level, version);
  if (!retired) return card;
  const marks = { warlordRetort: retired.warlordRetort, crusade: retired.crusade };
  const abilities = { ...card.abilities };
  for (const key of ['warlordRetort', 'crusade']) if (marks[key]) abilities[key] = true;
  return { ...card, level: retired.level, abilities };
}

// A copy of the matrix's rows with each side's Level row a retired value converted under
// `version`, as the card's is (`migrateRetiredLevel`): the row states Elite, and the owning
// wizard's Warlord retort, and for Champion Crusade, get a row enabled as the level row is (an
// existing row is enabled and ticked when the level row is enabled). The matrix's own restore
// does not run this (`restoreMatrixPropertyState`, `ui_matrix_properties.js`): a page restore
// converts before it (`migratedSavedLevels`).
function migratedMatrixLevel(matrix, version) {
  let migrated = matrix;
  for (const box of ['a', 'b']) {
    if (!Array.isArray(matrix[box])) continue;
    const at = matrix[box].findIndex(row => row && row.key === 'level');
    const retired = at !== -1 && migrateRetiredLevel(matrix[box][at].value, version);
    if (!retired) continue;
    const rows = matrix[box].slice();
    const level = rows[at] = { ...rows[at], value: retired.level };
    for (const key of ['warlordRetort', 'crusade']) {
      if (!retired[key]) continue;
      const index = rows.findIndex(candidate => candidate && candidate.key === key);
      const row = index === -1 ? null : rows[index] = { ...rows[index] };
      if (!row) rows.push({ key, enabled: level.enabled, value: true });
      else if (level.enabled) Object.assign(row, { enabled: true, value: true });
    }
    migrated = { ...migrated, [box]: rows };
  }
  return migrated;
}

// The saved page state `blob` with the Level values its version retires converted, the migration
// a saved state or share link takes (CLAUDE.md, *Input/output contract*): each card's
// (`migratedCardLevel`), on its saved form, whose ability rows are the ones not at their off value
// (`savedCardState`), and the matrix's level rows (`migratedMatrixLevel`). A part that is not a
// saved object is left for the restore's checks to name.
function migratedSavedLevels(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const migrated = { ...blob };
  for (const side of ['a', 'b']) {
    const card = blob[side];
    if (isObject(card) && isObject(card.abilities)) {
      migrated[side] = migratedCardLevel(card, blob.version);
    }
  }
  if (isObject(blob.matrix)) migrated.matrix = migratedMatrixLevel(blob.matrix, blob.version);
  return migrated;
}

// `globals` with each number field outside the range `version`'s control offers
// (`fieldNumberRange`, `fields.js`) stated at the value of the range nearest it: CoM 1's Chaos
// Surge holders, whose count beyond its five wizards states that every wizard holds it, and CoM2's
// and Warlord's Ranged attack distance, whose 3 states any distance up to 3. A select's option
// `version` does not offer is stated as its row states it (`unofferedAs`): Warlord's City walls
// with Moats as the walls alone.
function globalsInVersionRange(globals, version) {
  const next = { ...globals };
  for (const field of GLOBAL_FIELDS) {
    if (field.unofferedAs && Object.hasOwn(field.unofferedAs, next[field.key])
      && !fieldValues(field, version).includes(next[field.key])) {
      next[field.key] = field.unofferedAs[next[field.key]];
    }
    if (field.type !== 'num') continue;
    const { min, max } = fieldNumberRange(field, version);
    const value = numberControlEntry(field, next[field.key]);
    if (value !== null && value > max) next[field.key] = String(max);
    if (value !== null && value < min) next[field.key] = String(min);
  }
  return next;
}

// `card` with each card number field above the highest value `version`'s control offers
// (`fieldNumberRange`, `fields.js`) stated at that value. The one such field is a DOS version's
// Damage Taken, at most 200: a card stating more was unsupported before its control was capped,
// and is clamped to 200, the whole of a unit the game can store damage for.
function cardInVersionRange(card, version) {
  let next = card;
  for (const field of CARD_FIELDS.filter(row => row.maxIn && !row.record)) {
    const { max } = fieldNumberRange(field, version);
    const value = numberControlEntry(field, card[field.key]);
    if (value !== null && value > max) next = { ...next, [field.key]: String(max) };
  }
  return next;
}

// The matrix's rows with each side's row of a card number field above the highest value
// `version`'s control offers stated at that value, as the card's is (`cardInVersionRange`), and
// the global rows as the globals are (`globalsInVersionRange`).
function matrixInVersionRange(matrix, version) {
  let next = matrix;
  const clamp = (box, key, field) => {
    if (!Array.isArray(next[box])) return;
    const { min, max } = fieldNumberRange(field, version);
    const rows = next[box].map(row => (row && row.key === key
      && typeof row.value === 'number' && numberControlEntry(field, row.value) !== null
      && (row.value > max || row.value < min)
      ? { ...row, value: row.value > max ? max : min } : row));
    if (rows.some((row, i) => row !== next[box][i])) next = { ...next, [box]: rows };
  };
  for (const field of CARD_FIELDS.filter(row => row.maxIn && row.matrix)) {
    for (const box of ['a', 'b']) clamp(box, field.matrix.key, field);
  }
  for (const field of GLOBAL_FIELDS.filter(row => (row.maxIn || row.minIn) && row.matrix !== false)) {
    clamp('global', field.key, field);
  }
  for (const field of GLOBAL_FIELDS.filter(row => row.unofferedAs && row.matrix !== false)) {
    if (!Array.isArray(next.global)) continue;
    const offered = fieldValues(field, version);
    const rows = next.global.map(row => (row && row.key === field.key
      && Object.hasOwn(field.unofferedAs, row.value) && !offered.includes(row.value)
      ? { ...row, value: field.unofferedAs[row.value] } : row));
    if (rows.some((row, i) => row !== next.global[i])) next = { ...next, global: rows };
  }
  return next;
}

// The saved page state `blob` with its globals, cards and matrix rows in the range its version's
// controls offer (`globalsInVersionRange`, `cardInVersionRange`, `matrixInVersionRange`): the
// migration of a saved state or share link from before CoM 1's Chaos Surge holders offered 0 to 5,
// from before a DOS version's Damage Taken offered 0 to 200, and from before CoM2's and Warlord's
// Ranged attack distance offered 3 to 9, whose 3 states 1 to 3 (CLAUDE.md, *Input/output
// contract*). A part that is not a saved object is left for the restore's checks.
function migratedSavedRanges(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  if (typeof blob.version !== 'string') return blob;
  const migrated = { ...blob };
  if (isObject(blob.globals)) migrated.globals = globalsInVersionRange(blob.globals, blob.version);
  for (const side of ['a', 'b']) {
    if (isObject(blob[side])) migrated[side] = cardInVersionRange(blob[side], blob.version);
  }
  if (isObject(blob.matrix)) migrated.matrix = matrixInVersionRange(blob.matrix, blob.version);
  return migrated;
}

// The Warlord creation-city ore counts that became checkboxes (`WARLORD_CREATION_ORES`,
// `enchantments.js`), each retired key with the checkbox that replaced it.
const SAVED_ORE_COUNTS_RETIRED = Object.freeze({ creationWildGameSquares: 'creationWildGame',
  creationCoalSquares: 'creationCoal', creationIronSquares: 'creationIron' });

// The saved page state `blob` with each retired ore count of `SAVED_ORE_COUNTS_RETIRED` stated
// by its checkbox, ticked where the count is above 0: on each card's ability rows, each side's
// held ability rows and each side's matrix rows. A value that is not a number is carried over
// unchanged, for the restore's checks; a part that is not a saved object is left for them too.
function migratedSavedOreChecks(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const checked = value => (typeof value === 'number' ? value > 0 : value);
  const abilities = rows => {
    if (!isObject(rows) || !Object.keys(SAVED_ORE_COUNTS_RETIRED).some(key => key in rows)) {
      return rows;
    }
    const next = {};
    for (const [key, value] of Object.entries(rows)) {
      if (key in SAVED_ORE_COUNTS_RETIRED) next[SAVED_ORE_COUNTS_RETIRED[key]] = checked(value);
      else next[key] = value;
    }
    return next;
  };
  const card = part => (isObject(part) && isObject(part.abilities)
    ? { ...part, abilities: abilities(part.abilities) } : part);
  const migrated = { ...blob };
  for (const side of ['a', 'b']) if (side in blob) migrated[side] = card(blob[side]);
  if (isObject(blob.held)) {
    migrated.held = { ...blob.held };
    for (const side of ['a', 'b']) {
      if (side in blob.held) migrated.held[side] = card(blob.held[side]);
    }
  }
  if (isObject(blob.matrix)) {
    migrated.matrix = { ...blob.matrix };
    for (const box of ['a', 'b']) {
      if (!Array.isArray(blob.matrix[box])) continue;
      migrated.matrix[box] = blob.matrix[box].map(row => (isObject(row)
        && row.key in SAVED_ORE_COUNTS_RETIRED
        ? { ...row, key: SAVED_ORE_COUNTS_RETIRED[row.key], value: checked(row.value) } : row));
    }
  }
  return migrated;
}

// The saved page state `blob` with a Warlord City race that names a race (`WARLORD_PLAYABLE_RACES`,
// `enchantments.js`), the control's options before it offered only the overland defender's home
// race or another, stated by the option meaning the same: 'home' where the race is the home race
// of the overland defender's card, else 'other'. The page's globals read card a's or b's Home
// race, at its off value where the saved card omits it (`savedCardState`); the matrix's global
// row reads its own Overland defender and Home race rows, each at its off value where it is not
// enabled (`matrixGlobalValue`, `ui_matrix_properties.js`). Any other value is left for the
// restore's checks, and so is a part that is not a saved object.
function migratedSavedCityRace(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const retired = value => WARLORD_PLAYABLE_RACES.some(([id]) => id === value);
  const homeRace = abilityUiDefs().find(abil => cardStateAbilityUiKey(abil) === 'homeRace');
  const homeOff = versionGatedClearedValue(homeRace, 'com2_warlord_1.5.12.9');
  const defenderOff = fieldOffValue(globalField('strategicDefender'));
  const stated = (race, home) => (race === home ? 'home' : 'other');
  const migrated = { ...blob };
  const globals = blob.globals;
  if (isObject(globals) && retired(globals.cityRace)) {
    const side = globals.strategicDefender ?? defenderOff;
    const card = isObject(blob[side]) && isObject(blob[side].abilities) ? blob[side].abilities : {};
    migrated.globals = { ...globals,
      cityRace: stated(globals.cityRace, card.homeRace ?? homeOff) };
  }
  const matrix = blob.matrix;
  if (isObject(matrix) && Array.isArray(matrix.global)) {
    const value = (rows, key, off) => {
      const row = Array.isArray(rows) && rows.find(r => isObject(r) && r.key === key);
      return row && row.enabled ? row.value : off;
    };
    const side = value(matrix.global, 'strategicDefender', defenderOff);
    const home = value(matrix[side], cardStateAbilityUiKey(homeRace), homeOff);
    if (matrix.global.some(row => isObject(row) && row.key === 'cityRace' && retired(row.value))) {
      migrated.matrix = { ...matrix, global: matrix.global.map(row => (isObject(row)
        && row.key === 'cityRace' && retired(row.value)
        ? { ...row, value: stated(row.value, home) } : row)) };
    }
  }
  return migrated;
}

// The saved page state `blob` with a Warlord Gospel of Evangelism tick, the control's form before
// it stated the city's unrest, stated by the number meaning the same: the retired City unrest
// where Gospel is ticked, else 0. In the globals the unrest is the City unrest text, '0' where the
// saved globals omit it; in the matrix it is the City unrest row's value where that row is
// enabled, else 0, and the City unrest row is dropped with it. A Gospel ticked with unrest 0
// becomes 0, which states no Gospel, and so no city unless another global states one. Any other
// value is left for the restore's checks, and so is a part that is not a saved object.
function migratedSavedGospel(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const migrated = { ...blob };
  const globals = blob.globals;
  if (isObject(globals) && typeof globals.gospelOfEvangelism === 'boolean') {
    const { cityUnrest = '0', ...rest } = globals;
    migrated.globals = { ...rest,
      gospelOfEvangelism: globals.gospelOfEvangelism ? cityUnrest : '0' };
  }
  const matrix = blob.matrix;
  if (isObject(matrix) && Array.isArray(matrix.global) && matrix.global.some(row => isObject(row)
    && row.key === 'gospelOfEvangelism' && typeof row.value === 'boolean')) {
    const unrestRow = matrix.global.find(row => isObject(row) && row.key === 'cityUnrest');
    const unrest = unrestRow && unrestRow.enabled ? unrestRow.value : 0;
    migrated.matrix = { ...matrix, global: matrix.global
      .filter(row => !(isObject(row) && row.key === 'cityUnrest'))
      .map(row => (isObject(row) && row.key === 'gospelOfEvangelism'
        && typeof row.value === 'boolean' ? { ...row, value: row.value ? unrest : 0 } : row)) };
  }
  return migrated;
}

// The saved page state `blob` with a Warlord Moats tick, the control's form before City walls
// stated it, stated by the City walls option meaning the same (CITY_WALLS_WITH_MOATS, `fields.js`):
// Moats with walls Damaged or Intact as that option with Moats, and Moats with walls None, which
// was refused, as Intact + Moats, the walls the refresh of the city's replaced buildings leaves
// (CLAUDE.md, *Rulings*). The tick is dropped. In the matrix a Moats row ticked and enabled
// states the City walls row so, enabled, the walls being that row's value where it is enabled,
// else None; a Moats row otherwise is dropped alone. Any other value is left for the restore's
// checks, and so is a part that is not a saved object.
function migratedSavedMoats(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  if (blob.version !== 'com2_warlord_1.5.12.9') return blob;
  const withMoats = walls => (walls === 'damaged' ? 'damaged_moats'
    : walls === 'intact' || walls === 'none' ? 'intact_moats' : walls);
  const migrated = { ...blob };
  const globals = blob.globals;
  if (isObject(globals) && 'fortification' in globals) {
    const { fortification, ...rest } = globals;
    migrated.globals = fortification === true
      ? { ...rest, cityWalls: withMoats(globals.cityWalls) } : rest;
  }
  const matrix = blob.matrix;
  if (isObject(matrix) && Array.isArray(matrix.global)
    && matrix.global.some(row => isObject(row) && row.key === 'fortification')) {
    const moats = matrix.global.some(row => isObject(row) && row.key === 'fortification'
      && row.enabled && row.value === true);
    const rest = matrix.global.filter(row => !(isObject(row) && row.key === 'fortification'));
    let global = rest;
    if (moats) {
      const walls = rest.find(row => isObject(row) && row.key === 'cityWalls');
      const stated = { key: 'cityWalls', enabled: true,
        value: withMoats(walls && walls.enabled ? walls.value : 'none') };
      global = walls ? rest.map(row => (row === walls ? { ...row, ...stated } : row))
        : [...rest, stated];
    }
    migrated.matrix = { ...matrix, global };
  }
  return migrated;
}

// The saved page state `blob` with the CoM2 and Warlord Undead marker (`undead`) and Animated
// earlier (`animatedEarlierWay`), the controls before Undead earlier (`undeadEarlier`) stated
// both, stated by the Undead earlier option meaning the same: Animated earlier's way where it
// names one, else Raised Undead where the marker is ticked, which beside a way was ignored
// (CLAUDE.md, *Rulings*). Every part renames Animated earlier, which every version's matrix and
// held values could carry; the marker is read only in a CoM2 or Warlord state, on each card and
// in each side's matrix rows, where a box with no Undead earlier row merges its Undead row into
// it: Raised Undead where that row is enabled and ticked and no enabled Animated earlier row
// names a way, else the Animated earlier row, else the Undead row's own state. Any other
// value is left for the restore's checks, and so is a part that is not a saved object.
function migratedSavedUndeadEarlier(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const modern = blob.version === 'com2_1.05.11' || blob.version === 'com2_warlord_1.5.12.9';
  const way = value => (value === undefined || value === 'none' ? null : value);
  const abilities = (rows, marker) => {
    if (!isObject(rows) || !('animatedEarlierWay' in rows || (marker && 'undead' in rows))) {
      return rows;
    }
    const { animatedEarlierWay, ...rest } = rows;
    const next = marker ? (({ undead, ...kept }) => kept)(rest) : rest;
    const stated = way(animatedEarlierWay)
      ?? (marker && rows.undead === true ? 'raised' : null);
    return stated === null ? next : { ...next, undeadEarlier: stated };
  };
  const card = (part, marker) => (isObject(part) && isObject(part.abilities)
    ? { ...part, abilities: abilities(part.abilities, marker) } : part);
  const migrated = { ...blob };
  for (const side of ['a', 'b']) if (side in blob) migrated[side] = card(blob[side], modern);
  if (isObject(blob.held)) {
    migrated.held = { ...blob.held };
    for (const side of ['a', 'b']) {
      if (side in blob.held) migrated.held[side] = card(blob.held[side], false);
    }
  }
  if (isObject(blob.matrix)) {
    migrated.matrix = { ...blob.matrix };
    for (const box of ['a', 'b']) {
      const rows = blob.matrix[box];
      if (!Array.isArray(rows)) continue;
      const keyed = key => rows.find(row => isObject(row) && row.key === key);
      const animated = keyed('animatedEarlierWay');
      const undead = modern && !keyed('undeadEarlier') ? keyed('undead') : undefined;
      if (!animated && !undead) continue;
      const marked = row => !!row && row.enabled === true;
      const raised = marked(undead) && undead.value === true
        && !(marked(animated) && way(animated.value) !== null);
      const stated = raised ? { ...undead, key: 'undeadEarlier', value: 'raised' }
        : animated ? { ...animated, key: 'undeadEarlier' }
          : { ...undead, key: 'undeadEarlier', value: undead.value === true ? 'raised' : 'none' };
      migrated.matrix[box] = rows.filter(row => row !== undead && row !== animated)
        .concat([stated]);
    }
  }
  return migrated;
}

// The saved page state `blob` with the CoM2 and Warlord Combat Summoned checkbox
// (`combatSummoned`) and Lesser Demon (`lesserDemon`), the controls before Combat Summoned's
// select (`summonedInCombat`) stated both, stated by the option meaning the same: Yes, by a Demon
// Lord where Lesser Demon is ticked, which stated the summon alone, else Yes where Combat
// Summoned is ticked. Lesser Demon, which only those versions offered, is renamed in every
// version's held values; the checkbox, which every version offered, is read only in a CoM2 or
// Warlord state, on each card and in each side's matrix rows, where a box with no select row
// merges the two rows into it: by a Demon Lord where the Lesser Demon row is enabled and ticked,
// else Yes where the Combat Summoned row is, else the Lesser Demon row's state, else the Combat
// Summoned row's. Any other value is left for the restore's checks, and so is a part that is
// not a saved object.
function migratedSavedSummonedInCombat(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const modern = blob.version === 'com2_1.05.11' || blob.version === 'com2_warlord_1.5.12.9';
  const abilities = (rows, checkbox) => {
    if (!isObject(rows) || !('lesserDemon' in rows || (checkbox && 'combatSummoned' in rows))) {
      return rows;
    }
    const { lesserDemon, ...rest } = rows;
    const next = checkbox ? (({ combatSummoned, ...kept }) => kept)(rest) : rest;
    const stated = lesserDemon === true ? 'demonLord'
      : checkbox && rows.combatSummoned === true ? 'yes' : null;
    return stated === null ? next : { ...next, summonedInCombat: stated };
  };
  const card = (part, checkbox) => (isObject(part) && isObject(part.abilities)
    ? { ...part, abilities: abilities(part.abilities, checkbox) } : part);
  const migrated = { ...blob };
  for (const side of ['a', 'b']) if (side in blob) migrated[side] = card(blob[side], modern);
  if (isObject(blob.held)) {
    migrated.held = { ...blob.held };
    for (const side of ['a', 'b']) {
      if (side in blob.held) migrated.held[side] = card(blob.held[side], false);
    }
  }
  if (modern && isObject(blob.matrix)) {
    migrated.matrix = { ...blob.matrix };
    for (const box of ['a', 'b']) {
      const rows = blob.matrix[box];
      if (!Array.isArray(rows)) continue;
      const keyed = key => rows.find(row => isObject(row) && row.key === key);
      if (keyed('summonedInCombat')) continue;
      const lesser = keyed('lesserDemon');
      const summoned = keyed('combatSummoned');
      if (!lesser && !summoned) continue;
      const ticked = row => !!row && row.enabled === true && row.value === true;
      const as = (row, value) => ({ ...row, key: 'summonedInCombat', value });
      const stated = ticked(lesser) ? as(lesser, 'demonLord')
        : ticked(summoned) ? as(summoned, 'yes')
          : lesser ? as(lesser, lesser.value === true ? 'demonLord' : 'none')
            : as(summoned, summoned.value === true ? 'yes' : 'none');
      migrated.matrix[box] = rows.filter(row => row !== lesser && row !== summoned)
        .concat([stated]);
    }
  }
  return migrated;
}

// The Warlord creation-city racial buildings that became the Racial building checkbox
// (`creationRacialBuilding`, `enchantments.js`), each by its retired key.
const SAVED_RACIAL_BUILDINGS_RETIRED = Object.freeze(['creationLavaSmelter',
  'creationMilitaryWorkshop', 'creationBaray', 'creationAltarOfStorm', 'creationIdolOfDivineBull',
  'creationPoolOfRepentance', 'creationDragonMound', 'creationLudusAgoge', 'creationAltarOfTheSun',
  'creationAltarOfTheMoon', 'creationFrostClubHall', 'creationSanctaBasilica',
  'creationMotherFungus', 'creationAcademy', 'creationTreeOfMagic']);

// The saved page state `blob` with the retired racial-building ticks of
// `SAVED_RACIAL_BUILDINGS_RETIRED` stated by the Racial building checkbox, ticked where any of
// them is ticked: a tick of a building the creation city's race forbids, which was refused,
// restores as that race's own building. On each card's ability rows and each side's held ability
// rows the retired keys are dropped; in each side's matrix rows, where the box has no Racial
// building row, they become one: enabled and ticked where one of them is, else the first's state,
// ticked where any is. A value that is not a checkbox state is carried over, for the restore's
// checks, and so is a part that is not a saved object.
function migratedSavedRacialBuilding(blob) {
  const isObject = value => Object.prototype.toString.call(value) === '[object Object]';
  const retired = key => SAVED_RACIAL_BUILDINGS_RETIRED.includes(key);
  const abilities = rows => {
    if (!isObject(rows) || !Object.keys(rows).some(retired)) return rows;
    const ticks = Object.entries(rows).filter(([key]) => retired(key)).map(([, value]) => value);
    const odd = ticks.find(value => typeof value !== 'boolean');
    const stated = odd !== undefined ? odd : ticks.some(value => value);
    const next = Object.fromEntries(Object.entries(rows).filter(([key]) => !retired(key)));
    return 'creationRacialBuilding' in next ? next : { ...next, creationRacialBuilding: stated };
  };
  const card = part => (isObject(part) && isObject(part.abilities)
    ? { ...part, abilities: abilities(part.abilities) } : part);
  const migrated = { ...blob };
  for (const side of ['a', 'b']) if (side in blob) migrated[side] = card(blob[side]);
  if (isObject(blob.held)) {
    migrated.held = { ...blob.held };
    for (const side of ['a', 'b']) {
      if (side in blob.held) migrated.held[side] = card(blob.held[side]);
    }
  }
  if (isObject(blob.matrix)) {
    migrated.matrix = { ...blob.matrix };
    for (const box of ['a', 'b']) {
      const rows = blob.matrix[box];
      if (!Array.isArray(rows)) continue;
      const old = rows.filter(row => isObject(row) && retired(row.key));
      if (!old.length) continue;
      const kept = rows.filter(row => !old.includes(row));
      if (kept.some(row => isObject(row) && row.key === 'creationRacialBuilding')) {
        migrated.matrix[box] = kept;
        continue;
      }
      const ticked = old.find(row => row.enabled === true && row.value === true);
      const stated = ticked ? { ...ticked, key: 'creationRacialBuilding' }
        : { ...old[0], key: 'creationRacialBuilding',
          value: old.some(row => row.value === true) || old[0].value };
      migrated.matrix[box] = kept.concat([stated]);
    }
  }
  return migrated;
}

// The globals controls added after saved states were first kept: a saved state or share link from
// before one restores with it at its off value (CLAUDE.md, *Input/output contract*).
const SAVED_GLOBALS_ADDED = Object.freeze(['eternalNightHeld', 'flyingFortress',
  'rulerOfUnderworldOther', 'goodMoon', 'defenderBlur']);

// The saved page state `blob` with each of `SAVED_GLOBALS_ADDED` its globals object lacks stated
// at its off value (`fieldOffValue`, `fields.js`). A stated value, whatever it is, is left for the
// restore's checks.
function migratedSavedGlobals(blob) {
  const globals = blob.globals;
  if (Object.prototype.toString.call(globals) !== '[object Object]') return blob;
  const missing = SAVED_GLOBALS_ADDED.filter(key => !(key in globals));
  if (!missing.length) return blob;
  return { ...blob, globals: { ...globals, ...Object.fromEntries(missing.map(key =>
    [key, fieldControlValue(globalField(key), fieldOffValue(globalField(key)))])) } };
}

// --- The saved form ---
//
// A saved card state is the card of roster selection `selection` without its side, which the key
// states, without the ability rows at their off value under `version` (`versionGatedClearedValue`,
// `card_state.js`), which restore as off, and, on a roster card, without every field its record
// states (`rosterRecordStatement`, `card_state.js`), which a restore takes from the record
// (`savedCardWithRosterStatement`).
function savedCardState(card, version, selection) {
  const { prefix: _side, ...state } = card;
  const stated = selection === 'custom' ? null
    : rosterRecordStatement(pageStateRosterRecord(selection, version), version);
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    if (stated && key in stated.abilities) continue;
    if (key in state.abilities && state.abilities[key] !== versionGatedClearedValue(abil, version)) {
      abilities[key] = state.abilities[key];
    }
  }
  if (stated) {
    for (const key of Object.keys(stated)) delete state[key];
  }
  return { ...state, abilities };
}

// The card a saved card state of selection `selection` is restored from. A roster card takes
// every field its record states from the record (`withRosterRecordStatement`, `card_state.js`),
// whatever the saved state carries for it, so a state saved by a build whose record statement
// differed restores as the record states the card now. Where the selection names no record of
// the version, or the card or its ability rows are not objects, the saved card is returned as it
// is, for the restore's checks to report (`assertCalculatorStateWritable`, `ui_state.js`).
function savedCardWithRosterStatement(card, selection, version) {
  if (typeof selection !== 'string' || selection === 'custom') return card;
  const unit = rosterRecordsForVersion(version).find(record => String(record.id) === selection);
  if (!unit || Object.prototype.toString.call(card) !== '[object Object]'
      || Object.prototype.toString.call(card.abilities) !== '[object Object]') return card;
  return withRosterRecordStatement(card, unit, version);
}

// Side `{ selection, card }` of a saved state restored under `version`, `card` already carrying
// its record's statement (`savedCardWithRosterStatement`). A roster selection of a hero in a
// version that offers no heroes (`dosHeroesOffered`, `dos_translate.js`), which its picker does
// not list, restores as the custom card a version switch carries such a hero to
// (`carriedSelection`, `cardForSelection`): the record's numbers under a custom identity that
// still states the hero, which the card is unsupported for and whose Hero row shows so that it
// can be unticked. Any other side is returned as it is.
function savedHeroSelectionAsCustom(selection, card, version) {
  if (typeof selection !== 'string' || selection === 'custom' || dosHeroesOffered(version)) {
    return { selection, card };
  }
  const unit = rosterRecordsForVersion(version).find(record => String(record.id) === selection);
  if (!unit || unit.category !== 'Heroes'
      || Object.prototype.toString.call(card) !== '[object Object]'
      || Object.prototype.toString.call(card.identity) !== '[object Object]') {
    return { selection, card };
  }
  return { selection: 'custom', card: cardForSelection(card, 'custom', version) };
}

// The card a saved card state restores as, on side `prefix` under `version`: every ability row
// as its control holds it (`abilityControlValueRoundTrip`, an absent row at its off value), the
// special block's magnitude and each of its flags, each card field as its control's text, the
// hero's rank and nonzero additions, and the identity (`restoredCardIdentity`). A roster card
// arrives with its record's statement over it (`savedCardWithRosterStatement`). The values are
// checked against their controls before this runs (`assertCalculatorStateWritable`,
// `ui_state.js`); a Level the version does not offer halts here.
function restoredCardState(card, prefix, version, source) {
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const key = cardStateAbilityUiKey(abil);
    abilities[key] = abilityControlValueRoundTrip(abil, card.abilities[key], version, source);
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
