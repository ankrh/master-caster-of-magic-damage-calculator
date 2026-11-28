// --- UI Layer: matrix property drawer ---
// The editable Attacker, Defender and Global property lists shown in the matrix view, and their
// rows, which are the page state's (`pageState.matrix`, `page_state.js`). Each list is independent
// of the main calculator panels.

// The matrix's global rows: every global the field registry gives a matrix row (`GLOBAL_FIELDS`,
// `fields.js`), in its order, with its type and offered values. The version a global is offered in, and its
// label there, are not stated here: `globalEnchantmentAllowedForVersion` and `globalControlLabel`
// (`ability_gating.js`), the card's rule and the globals frame's label, answer them for every key
// below, and the candidate list, the reader and the rendering all ask them. `rangedOnly` is a
// matrix-mode rule, not a version rule. `shownWhen` marks a row the user does not add: it is
// stored and shown exactly while the predicate of the global rows holds, starts at the off value,
// and is dropped when the predicate fails (`normalMatrixState`), so a hidden one carries no stored
// value. A side box has such rows too (`MATRIX_CARD_SHOWN_WHEN`).
const MATRIX_GLOBAL_DEFS = GLOBAL_FIELDS.filter(field => field.matrix !== false).map(field => ({
  key: field.key,
  type: field.type,
  ...(field.type === 'select' ? { options: field.options } : {}),
  ...(field.type === 'num' ? { min: field.min, max: field.max,
    ...(field.step !== undefined ? { step: field.step } : {}) } : {}),
  ...(field.matrix === 'ranged' ? { rangedOnly: true, requiredInRanged: true } : {}),
  ...(field.matrix === 'city' ? { shownWhen: matrixGlobalsStateCity } : {}),
}));

// The card fields whose side rows are `shownWhen` rows, by key: the City position, which only a
// stated city reads (CLAUDE.md, *Rulings*: City positions). Each starts at the value
// `matrixDefaultValueForType` gives its box and stays editable while shown.
const MATRIX_CARD_SHOWN_WHEN = Object.freeze({ cityPosition: matrixGlobalsStateCity });

// The matrix rows of a saved page state (`restoredPageState`, `ui_state.js`), their only storage
// home, under the restored `version`, with the sort checkboxes (`matrixSortState`). A row whose
// key no def names is dropped, and so is any key of the saved object other than the three lists
// and `sort`, as a restore ignores a key this build no longer has. Copy rows first so restoring
// never changes the supplied payload.
function restoreMatrixPropertyState(parsed, version) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('Saved matrix state must be a property-row object.');
  }
  const copyRows = box => Array.isArray(parsed[box])
    ? parsed[box].map(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        throw new TypeError(`Saved matrix ${box} must contain property-row objects.`);
      }
      return { ...row };
    }) : [];
  const known = box => row => !!matrixPropertyDef(box, row.key, version);
  const restored = {
    a: copyRows('a').filter(known('a')),
    b: copyRows('b').filter(known('b')),
    global: copyRows('global').filter(known('global')),
  };
  assertMatrixValuesOffered(restored, 'Saved matrix state', version);
  if (parsed.sort === undefined) return restored;
  const sort = parsed.sort;
  if (!sort || typeof sort !== 'object' || Array.isArray(sort)
      || MATRIX_SORT_KEYS.some(key => sort[key] !== undefined && typeof sort[key] !== 'boolean')) {
    throw new TypeError(`Saved matrix state names sort=${JSON.stringify(sort)} `
      + `(offered: { ${MATRIX_SORT_KEYS.join(', ')} } each true or false).`);
  }
  return withMatrixSort(restored, Object.fromEntries(MATRIX_SORT_KEYS
    .map(key => [key, sort[key] !== false])));
}

// The matrix rows as the page state saves them, with the sort checkboxes where one is unticked.
function savedMatrixState(matrix) {
  return {
    a: matrix.a.map(row => ({ ...row })),
    b: matrix.b.map(row => ({ ...row })),
    global: matrix.global.map(row => ({ ...row })),
    ...(matrix.sort ? { sort: { ...matrix.sort } } : {}),
  };
}

// The matrix's two sort checkboxes, Sort attackers and Sort defenders, are matrix state saved
// with its rows (`matrix.sort`). A fresh page has both ticked, and the state carries `sort`
// only while one is unticked, so a fresh page's matrix state is `defaultMatrixState()`'s.
const MATRIX_SORT_KEYS = Object.freeze(['attackers', 'defenders']);

function matrixSortState(matrix = pageState.matrix) {
  return Object.fromEntries(MATRIX_SORT_KEYS.map(key => [key, !matrix.sort
    || matrix.sort[key] !== false]));
}

// `matrix` with the sort checkboxes `sort`.
function withMatrixSort(matrix, sort) {
  const { sort: _, ...rest } = matrix;
  return MATRIX_SORT_KEYS.every(key => sort[key]) ? rest
    : { ...rest, sort: Object.fromEntries(MATRIX_SORT_KEYS.map(key => [key, !!sort[key]])) };
}

// Every edit of the matrix rows stores through here: the rows are normalised for the open matrix
// mode (`normalMatrixState`), checked against their controls, and saved with the page state.
// The card does not read them, so no card is computed.
function setPageMatrix(matrix) {
  const next = normalMatrixState(matrix, pageState.version, activeMatrixMode);
  assertMatrixValuesOffered(next, 'The matrix state');
  setPageMatrixState({ matrix: next });
}

// The row of `box` stated by `key`, with `patch` over it.
function editMatrixRow(box, key, patch) {
  const matrix = pageState.matrix;
  setPageMatrix({ ...matrix,
    [box]: matrix[box].map(row => (row.key === key ? { ...row, ...patch } : row)) });
}

// Returns the descriptor for a property key in a given box under `version`.
// Box-side descriptors: 'level', 'weapon', 'armor' (synthetic) or any ability control whose uiKey
// matches and which a roster record of `version` does not state (`rosterRecordStatesAbility`,
// `card_state.js`): the enchantments and the rows stating the unit's own record.
function matrixPropertyDef(box, key, version = pageState.version) {
  if (box === 'global') {
    const def = MATRIX_GLOBAL_DEFS.find(d => d.key === key);
    // A number row offers the range its field offers under `version` (`fieldNumberRange`), and
    // a select row the options (`fieldOptions`).
    const field = def && GLOBAL_FIELDS.find(row => row.key === key);
    const range = def && def.type === 'num' ? fieldNumberRange(field, version)
      : def && def.type === 'select' ? { options: fieldOptions(field, version) } : {};
    return def ? { ...def, ...range, label: globalControlLabel(key, version) } : null;
  }
  if (key === 'heroRank') return { key, label: 'Hero rank', type: 'select', hero: true,
    options: DOS_HERO_RANKS.map(def => [def.id, def.label]) };
  const heroExtra = heroExtraControlDefs().find(def => key === 'heroExtra_' + def.id);
  if (heroExtra) return { key, label: 'Extra hero ' + heroExtra.label, type: 'select',
    hero: true, heroExtra: heroExtra.id, tooltip: heroTalentTooltip(heroExtra, version),
    options: heroExtra.options.map(([value, label]) => [String(value), label]) };
  const field = CARD_FIELDS.find(row => row.matrix && row.matrix.key === key);
  if (field) return matrixCardFieldDef(field, version);
  const abil = abilityUiDefs().find(a => a.uiKey === key && !rosterRecordStatesAbility(a, version));
  if (!abil) return null;
  const type = controlType(abil, version);
  const numeric = type === 'num' || type === 'numcheck';
  return {
    key: abil.uiKey,
    label: controlLabel(abil, version),
    type,
    options: abil.options,
    ...(numeric ? abilityNumberRange(abil) : {}),
    abil,
  };
}

// A card field's matrix row (`CARD_FIELDS`, `fields.js`): its key and label there, the values its
// control offers under `version`, and the field.
function matrixCardFieldDef(field, version) {
  return {
    key: field.matrix.key,
    label: field.matrix.label,
    type: field.type,
    ...(field.type === 'select' ? { options: field.levelOptions ? field.levelOptions(version)
      : field.options } : fieldNumberRange(field, version)),
    ...(MATRIX_CARD_SHOWN_WHEN[field.matrix.key]
      ? { shownWhen: MATRIX_CARD_SHOWN_WHEN[field.matrix.key] } : {}),
    field,
  };
}

// Whether a row's control offers `value`: a boolean for a bool row (the checkbox's two states),
// one of a select's options, and a value its range offers for a number field. Numeric restore, save and entry share `numberControlEntry` with
// the card, so a value one of them refuses cannot reach the state through another.
function matrixValueOffered(def, value) {
  if (def.type === 'bool') return typeof value === 'boolean';
  if (def.type === 'select') return (def.options || []).some(([option]) => option === value);
  if (def.type === 'num' || def.type === 'numcheck') {
    return typeof value === 'number' && numberControlEntry(def, value) !== null;
  }
  throw new Error(`matrixValueOffered: row '${def.key}' has control type '${def.type}'.`);
}

function matrixOfferedValuesText(def) {
  if (def.type === 'bool') return 'true, false';
  if (def.type === 'select') return (def.options || []).map(([option]) => option).join(', ');
  return numberRangeText(def);
}

// The value a number field's entry states, or null where the entry is not one the field offers
// (empty, not an integer, outside its range or off its step). Nothing is rounded or clamped into the range.
function matrixNumberEntry(def, text) {
  return numberControlEntry(def, text);
}

// Halts on a row whose value its control does not offer, or whose enabled flag is not a checkbox
// state (CLAUDE.md, *Input/output contract*). A row whose key no def names is not checked: the
// load drops it, as a restore ignores a key this build no longer has. Level's options are
// `version`'s (`cardLevelOptions`).
function assertMatrixValuesOffered(state, source, version = pageState.version) {
  const offenders = [];
  for (const box of ['a', 'b', 'global']) {
    for (const row of state[box]) {
      const def = matrixPropertyDef(box, row.key, version);
      if (!def) continue;
      if (typeof row.enabled !== 'boolean') {
        offenders.push(`${box} ${row.key}: enabled=${JSON.stringify(row.enabled)} (offered: true, false)`);
      }
      if (!matrixValueOffered(def, row.value)) {
        offenders.push(`${box} ${row.key}=${JSON.stringify(row.value)} `
          + `(offered: ${matrixOfferedValuesText(def)})`);
      }
    }
  }
  if (offenders.length) {
    throw new TypeError(`${source} names ${offenders.length} value${offenders.length === 1 ? '' : 's'} `
      + `its control does not offer: ${offenders.join('; ')}.`);
  }
}

// All selectable properties for a given box (used by the search dropdown).
function matrixPropertyCandidates(box) {
  const version = pageState.version;
  if (box === 'global') {
    const isRanged = activeMatrixMode === 'ranged';
    return MATRIX_GLOBAL_DEFS
      .filter(d => !d.shownWhen)
      .filter(d => !d.rangedOnly || isRanged)
      .filter(d => globalEnchantmentAllowedForVersion(d.key, version))
      .map(d => ({ key: d.key, label: globalControlLabel(d.key, version) }));
  }
  // The card fields the version's matrix offers (`matrixCardFields`, `fields.js`). Armor quality
  // doesn't exist in MoM: `versionHasArmorQuality` (`ability_gating.js`) is the rule's one home,
  // shared with the card's row hiding and `applyVersionGating`.
  const list = matrixCardFields(version).filter(field => !MATRIX_CARD_SHOWN_WHEN[field.matrix.key])
    .map(field => ({ key: field.matrix.key, label: field.matrix.label }));
  if (dosHeroesOffered(version)) list.push({ key: 'heroRank', label: 'Hero rank' });
  // The extra talent rows are the card's Extra talent selects, under the same switch
  // (`heroTalentControlsOffered`, `ability_gating.js`), here and in the two sites below.
  if (heroTalentControlsOffered(version)) {
    for (const def of heroExtraControlDefs()) {
      list.push({ key: 'heroExtra_' + def.id, label: 'Extra hero ' + def.label });
    }
  }
  for (const abil of abilityUiDefs()) {
    if (rosterRecordStatesAbility(abil, version)) continue;
    // `abilityVersionGated` (`ability_gating.js`) is the gating test, the card's and the
    // matrix's. All three matrix sites call it, so a def the card hides cannot be
    // offered, read or rendered here.
    if (abilityVersionGated(abil, version)) continue;
    list.push({ key: abil.uiKey, label: controlLabel(abil, version) });
  }
  return list;
}

// The value a row of `box` starts at when added or shown. A City position row places the defender
// on a wall square, where City walls reaches it, and leaves the attacker outside the city, where
// the attack crosses the walls.
function matrixDefaultValueForType(def, box) {
  if (def.key === 'cityPosition') return box === 'b' ? 'wall' : 'outside';
  if (def.type === 'bool') return true;
  if (def.type === 'select') {
    const opts = def.options || [];
    return opts.length > 1 ? opts[1][0] : (opts[0] ? opts[0][0] : null);
  }
  if (def.type === 'numcheck' || def.type === 'num') return 1;
  return null;
}

// Whether the matrix's global rows `global` state a city under `version` (`globalsStateCity`,
// CLAUDE.md, *Rulings*): the predicate of the Overland defender row, since the city belongs to
// the strategic defender, and of the City position rows.
function matrixGlobalsStateCity(global, version) {
  const globals = {};
  for (const key of Object.keys(CITY_STATING_GLOBALS)) {
    globals[key] = matrixGlobalValue(key, { global }, version);
  }
  return globalsStateCity(globals);
}

// Whether a row of `box` is one the user cannot remove or disable in matrix mode `mode`: a
// `shownWhen` row, and a row the ranged matrix requires while it is open.
function isMatrixRowRequired(box, def, mode = activeMatrixMode) {
  return !!def.shownWhen || (box === 'global' && def.requiredInRanged && mode === 'ranged');
}

// The matrix rows `matrix` as matrix mode `mode` and `version` require them: in the ranged matrix
// each row it requires is present (at its off value where it was missing) and enabled where it
// is drawn; each global `shownWhen` row is present, enabled and at its off value exactly while its
// predicate holds under `version`, and absent otherwise; and each side `shownWhen` row
// (`MATRIX_CARD_SHOWN_WHEN`) is present and enabled exactly while its predicate holds of those
// global rows, keeping its value and starting at its box's default (`matrixDefaultValueForType`),
// and absent otherwise. Returns `matrix` itself where nothing changes.
function normalMatrixState(matrix, version, mode) {
  const global = matrix.global.map(row => ({ ...row }));
  for (const def of MATRIX_GLOBAL_DEFS) {
    if (!def.requiredInRanged || mode !== 'ranged') continue;
    const row = global.find(r => r.key === def.key);
    if (!row) global.push({ key: def.key, enabled: true, value: matrixGlobalOffValue(def, version) });
    else if (globalEnchantmentAllowedForVersion(def.key, version)) row.enabled = true;
  }
  for (const def of MATRIX_GLOBAL_DEFS) {
    if (!def.shownWhen) continue;
    const shown = globalEnchantmentAllowedForVersion(def.key, version) && def.shownWhen(global, version);
    const row = global.find(r => r.key === def.key);
    if (shown && !row) global.push({ key: def.key, enabled: true, value: matrixGlobalOffValue(def, version) });
    // A disabled row read as the off value; a shown one is required, so it states that value.
    if (shown && row && !row.enabled) Object.assign(row, { enabled: true, value: matrixGlobalOffValue(def, version) });
    if (!shown && row) global.splice(global.indexOf(row), 1);
  }
  const sides = {};
  for (const box of ['a', 'b']) {
    const rows = matrix[box].map(row => ({ ...row }));
    for (const field of matrixCardFields(version)) {
      const def = matrixCardFieldDef(field, version);
      if (!def.shownWhen) continue;
      const shown = def.shownWhen(global, version);
      const row = rows.find(r => r.key === def.key);
      if (shown && !row) rows.push({ key: def.key, enabled: true, value: matrixDefaultValueForType(def, box) });
      if (shown && row) row.enabled = true;
      if (!shown && row) rows.splice(rows.indexOf(row), 1);
    }
    sides[box] = JSON.stringify(rows) === JSON.stringify(matrix[box]) ? matrix[box] : rows;
  }
  if (JSON.stringify(global) === JSON.stringify(matrix.global) && sides.a === matrix.a
      && sides.b === matrix.b) return matrix;
  return { ...matrix, ...sides, global };
}

// Find a row in the given box by key.
function matrixPropertyRow(box, key, matrix = pageState.matrix) {
  return (matrix[box] || []).find(r => r.key === key) || null;
}

// Read the effective value of a per-side select property.
function matrixSideSetting(prefix, key) {
  const def = matrixPropertyDef(prefix, key);
  const row = matrixPropertyRow(prefix, key);
  const defaultValue = def && def.type === 'select' && def.options && def.options[0]
    ? def.options[0][0] : (def && def.type === 'bool' ? false : 0);
  if (!row || !row.enabled) return defaultValue;
  return row.value ?? defaultValue;
}

// A row keeps its card's additions, which for a roster row are a fresh roster card's, unless a
// matrix row overrides them. Mixed axes use universal increment choices; native legality belongs
// to dosHeroResolve for each hero. A version without the extra talent controls reads none of their
// rows.
function matrixHeroState(prefix, base) {
  const hero = base || defaultCardHeroState();
  const extraTalents = { ...hero.extraTalents };
  if (!dosHeroesOffered(pageState.version)) {
    return { rank: hero.rank, extraTalents };
  }
  for (const def of heroTalentControlsOffered(pageState.version) ? heroExtraControlDefs() : []) {
    const row = matrixPropertyRow(prefix, 'heroExtra_' + def.id);
    if (!row) continue;
    const value = Number(matrixSideSetting(prefix, row.key));
    if (!Number.isInteger(value) || !def.options.some(([option]) => option === value)) {
      throw new TypeError(`Matrix hero extra '${def.id}'=${JSON.stringify(row.value)} names no control value.`);
    }
    if (value) extraTalents[def.id] = value;
    else delete extraTalents[def.id];
  }
  return { rank: matrixSideSetting(prefix, 'heroRank'), extraTalents };
}

// The value a global property states when it has no enabled row, under `version` where one is
// given.
function matrixGlobalOffValue(def, version) {
  return fieldOffValue(globalField(def.key), version);
}

// Read the effective value of a global property of the rows `matrix` under `version`.
//
// Restoration policy: a saved global row is version-independent state, like a side
// enchantment row (`matrixEnchantmentValue` below). Switching version never rewrites the matrix
// rows but for a level the version does not offer (`migratedMatrixLevel`, `page_state.js`), and the
// restore (`restoreMatrixPropertyState`) applies no version gating, so a row for a global the
// active version withholds is kept, neither dropped nor a halt: its key is one this build has and
// its value is one the control offers in the versions that have it. It is read here as the off
// value and not rendered (`matrixPropertyRowShown`), and it comes back when a version offering it
// is chosen. A `shownWhen` row is the exception: it is derived, not restored, and follows its
// predicate under the active version (`normalMatrixState`). A key no def names halts rather than
// reading as off.
function matrixGlobalValue(key, matrix = pageState.matrix, version = pageState.version) {
  const def = MATRIX_GLOBAL_DEFS.find(d => d.key === key);
  if (!def) {
    throw new Error(`matrixGlobalValue: '${key}' is not a matrix global; expected one of `
      + MATRIX_GLOBAL_DEFS.map(d => d.key).join(', ') + '.');
  }
  if (!globalEnchantmentAllowedForVersion(key, version)) {
    return matrixGlobalOffValue(def, version);
  }
  const row = matrixPropertyRow('global', key, matrix);
  if (!row || !row.enabled) return matrixGlobalOffValue(def, version);
  return row.value;
}

// The one place a matrix enchantment row becomes a card-state value. Both readers below go
// through it, so they cannot disagree about whether a row is active.
//
// The version filter has to live here rather than in the stored state. Switching version hides a
// row but never clears the matrix rows, so a row enabled under one version survives into the next
// and stays readable. The card needs no such filter because `applyVersionGating`
// (`card_state.js`) clears version-hidden controls, and a cleared checkbox reads unchecked; the
// matrix has no equivalent cleaning step, and inheriting the card's assumption without its
// cleaning would let a Warlord-only row reach DOS matrix runs, against INV-2.
//
// `abilityValueIsActive` is the card's own predicate, so routing through it also makes the two
// views agree on what "active" means rather than restating it a third time.
function matrixEnchantmentValue(prefix, abil, version) {
  if (abilityVersionGated(abil, version)) return undefined;
  const row = matrixPropertyRow(prefix, abil.uiKey);
  if (!row || !row.enabled) return undefined;
  if (!abilityValueIsActive(abil, row.value, version)) return undefined;
  return controlType(abil, version) === 'bool' ? true : row.value;
}

// The matrix's ability rows — the controls a roster record does not state
// (`rosterRecordStatesAbility`, `card_state.js`) — in the shape a **card state's ability map**
// takes: one entry per control, keyed by `uiKey`, holding what the control would hold. Each row overlays this onto
// its source-preserving card state. It is deliberately not folded
// onto `calcKey`: a map keyed by `calcKey` cannot hold both the record's own value and the marked one for a key two controls name.
// Whether a row is active and what it holds is `matrixEnchantmentValue`'s.
function matrixEnchantmentRows(prefix) {
  const rows = {};
  const version = pageState.version;
  for (const abil of abilityUiDefs()) {
    if (rosterRecordStatesAbility(abil, version)) continue;
    const value = matrixEnchantmentValue(prefix, abil, version);
    if (value === undefined) continue;
    rows[abil.uiKey || abil.key] = value;
  }
  return rows;
}

// True if the matrix state has the named enchantment row active for the given side.
//
// `enchKey` is the enchantment's own `key`, deliberately not its `calcKey`: several calcKeys have
// more than one contributing def, so answering through the map above would report a sibling's row
// (asking for `teleporting` would answer for Planewalking). The two callers name one row each.
function matrixHasActiveEnchantment(prefix, enchKey) {
  const abil = abilityUiDefs().find(a => a.source === 'enchantment' && a.key === enchKey);
  if (!abil) return false;
  return matrixEnchantmentValue(prefix, abil, pageState.version) !== undefined;
}

// Whether a stored row is drawn in its box under `version`. The version rules are the ones the
// candidate list and the readers ask: `globalEnchantmentAllowedForVersion` for a global,
// `abilityVersionGated` for an enchantment, `versionHasArmorQuality` for armor. A row not shown
// stays in the state (see `matrixGlobalValue`'s restoration policy).
function matrixPropertyRowShown(box, row, version) {
  const def = matrixPropertyDef(box, row.key);
  if (!def) return false;
  if (box === 'global') {
    if (def.rangedOnly && activeMatrixMode !== 'ranged') return false;
    return globalEnchantmentAllowedForVersion(def.key, version);
  }
  if (def.abil && abilityVersionGated(def.abil, version)) return false;
  if (def.hero && !dosHeroesOffered(version)) return false;
  if (def.heroExtra && !heroTalentControlsOffered(version)) return false;
  if (row.key === 'armor' && !versionHasArmorQuality(version)) return false; // no armor in MoM
  return true;
}

// The city globals the click reads only for a defender inside the city's wall box attacked from
// outside it, by the units' squares: City walls' defense bonus (BU_ProcessAttack's wall test,
// `native/attack_calls.c`, 131:0x99EFA..0x99F1A), Wall of Fire's burn
// (`Check_Wall_Of_Fire_Attack`, 131:0x9EE08..0x9EE5E) and Wall of Darkness's concealment of a
// ranged target (`native/click_admission.c`, 131:0x877EC). Where the matrix's City positions place
// the units otherwise, a marked one changes no cell, and its row carries a no-effect mark, as the
// card's control would (`renderNoEffectMarks`, `ui.js`); its tooltip is the mark's message. These
// are the DOS engine's reads; the Caster click does not resolve a click in a city
// (native/caster/click.c), so its cells there are unsupported and the rows carry no mark.
const MATRIX_WALL_BOX_GLOBALS = Object.freeze(['cityWalls', 'wallOfFire', 'wallOfDarkness']);

function matrixWallBoxNoEffect(row, version) {
  if (!MATRIX_WALL_BOX_GLOBALS.includes(row.key) || !row.enabled
      || nativeEngineOf(version) !== 'dos' || !engineRoutines(version).clickSupported(version)
      || row.value === matrixGlobalOffValue({ key: row.key })) return null;
  if (matrixSideSetting('b', 'cityPosition') === 'outside') {
    return 'No effect: the defender stands outside the city.';
  }
  if (matrixSideSetting('a', 'cityPosition') !== 'outside') {
    return `No effect: the attacker stands inside the city, and ${globalControlLabel(row.key, version)} `
      + 'acts only on an attack from outside it.';
  }
  return null;
}

// The sort checkboxes as the matrix state holds them (`matrixSortState`).
function writeMatrixSortControls() {
  const sort = matrixSortState();
  for (const [key, id] of [['attackers', 'matrixSortAttackers'], ['defenders', 'matrixSortDefenders']]) {
    const el = document.getElementById(id);
    if (el) el.checked = sort[key];
  }
}

// Render the editable list for one box.
function renderMatrixPropList(box) {
  const listId = box === 'a' ? 'matrixAttackerSettings'
              : box === 'b' ? 'matrixDefenderSettings'
              : 'matrixGlobalOptions';
  const list = document.getElementById(listId);
  if (!list) return;
  list.textContent = '';
  const version = pageState.version;
  const rows = (pageState.matrix[box] || [])
    .filter(row => matrixPropertyRowShown(box, row, version));
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'None';
    list.appendChild(empty);
    updateMatrixDrawerBadges();
    return;
  }
  for (const row of rows) {
    const def = matrixPropertyDef(box, row.key);
    if (!def) continue;
    const required = isMatrixRowRequired(box, def);
    const li = document.createElement('li');
    li.className = 'matrix-prop-row';

    if (!required) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!row.enabled;
      cb.addEventListener('change', () => {
        labelSpan.classList.toggle('disabled', !cb.checked);
        editMatrixRow(box, row.key, { enabled: cb.checked });
        void renderMatrixSnapshot();
      });
      li.appendChild(cb);
    }

    const labelSpan = document.createElement('span');
    labelSpan.className = 'matrix-prop-label';
    labelSpan.textContent = def.label;
    const tooltip = def.abil ? controlTooltip(def.abil, version)
      : box === 'global' ? globalControlTooltip(def.key, version)
        : def.heroExtra ? def.tooltip
          : conditionControlTooltip(def.field ? def.field.control : 'HeroRank', version);
    if (tooltip) labelSpan.dataset.tooltip = tooltip;
    if (def.heroExtra) labelSpan.dataset.tooltip = def.tooltip + '\n\n' + (def.heroExtra === 'casting'
      ? 'Extra casting skill above each hero’s fixed casting skill.'
      : 'Extra talent steps above each hero’s fixed talent: one adds the normal talent or '
        + 'upgrades a fixed normal talent to Super; two add a new Super talent. '
        + 'Combinations unavailable for a hero cannot be calculated.');
    if (labelSpan.dataset.tooltip) li.dataset.tooltip = labelSpan.dataset.tooltip;
    if (!row.enabled) labelSpan.classList.add('disabled');
    li.appendChild(labelSpan);
    const noEffect = box === 'global' ? matrixWallBoxNoEffect(row, version) : null;
    if (noEffect) {
      const mark = document.createElement('span');
      mark.className = 'matrix-no-effect-mark';
      mark.tabIndex = 0;
      mark.textContent = 'no effect';
      mark.dataset.tooltip = noEffect;
      li.appendChild(mark);
    }

    if (def.type === 'select') {
      const sel = document.createElement('select');
      if (def.heroExtra) sel.dataset.tooltip = labelSpan.dataset.tooltip;
      for (const [val, lbl] of def.options || []) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = lbl;
        if (val === row.value) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', () => {
        editMatrixRow(box, row.key, { value: sel.value });
        void renderMatrixSnapshot();
      });
      li.appendChild(sel);
    } else if (def.type === 'num' || def.type === 'numcheck') {
      const num = document.createElement('input');
      num.type = 'number';
      num.value = row.value;
      num.min = def.min;
      num.max = def.max;
      num.step = def.step === undefined ? 1 : def.step;
      // An entry the field does not offer is refused: the stored value stands and is shown again.
      const commit = () => {
        const entered = matrixNumberEntry(def, num.value);
        if (entered === null) {
          num.value = row.value;
          num.setCustomValidity(numberEntryPrompt(def));
          num.reportValidity();
          return;
        }
        num.setCustomValidity('');
        editMatrixRow(box, row.key, { value: entered });
        void renderMatrixSnapshot();
      };
      num.addEventListener('input', () => num.setCustomValidity(''));
      num.addEventListener('change', commit);
      li.appendChild(num);
    }

    if (!required) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'matrix-prop-del';
      del.title = 'Remove';
      del.textContent = '×';
      del.addEventListener('click', () => {
        setPageMatrix({ ...pageState.matrix,
          [box]: pageState.matrix[box].filter(candidate => candidate.key !== row.key) });
        renderMatrixPropList(box);
        void renderMatrixSnapshot();
      });
      li.appendChild(del);
    }

    list.appendChild(li);
  }
  updateMatrixDrawerBadges();
}

// Live active-count badge on the combined Settings & Filters panel tab.
// Counts property rows across the three settings lists plus each non-empty name
// filter textarea (0-2).
function updateMatrixDrawerBadges() {
  const badge = document.getElementById('matrixSideBadge');
  if (!badge) return;
  const settings = ['matrixAttackerSettings', 'matrixDefenderSettings', 'matrixGlobalOptions']
    .reduce((sum, id) => {
      const ul = document.getElementById(id);
      return sum + (ul ? ul.querySelectorAll('li.matrix-prop-row').length : 0);
    }, 0);
  const filters = ['matrixAttackerNameFilter', 'matrixDefenderNameFilter']
    .reduce((sum, id) => {
      const el = document.getElementById(id);
      return sum + (el && el.value.trim() ? 1 : 0);
    }, 0);
  const n = settings + filters;
  badge.textContent = String(n);
  badge.classList.toggle('zero', n === 0);
}

function renderAllMatrixPropLists() {
  writeMatrixSortControls();
  renderMatrixPropList('a');
  renderMatrixPropList('b');
  renderMatrixPropList('global');
}

function addMatrixProperty(box, key) {
  const def = matrixPropertyDef(box, key);
  if (!def) return;
  const rows = pageState.matrix[box];
  if (rows.some(r => r.key === key)) return;
  setPageMatrix({ ...pageState.matrix,
    [box]: [...rows, { key, enabled: true, value: matrixDefaultValueForType(def, box) }] });
  renderMatrixPropList(box);
  void renderMatrixSnapshot();
}

function initMatrixPropCombobox(box) {
  const searchId = box === 'a' ? 'matrixAPropSearch'
                : box === 'b' ? 'matrixBPropSearch'
                : 'matrixGlobalPropSearch';
  const listId = box === 'a' ? 'matrixAPropList'
              : box === 'b' ? 'matrixBPropList'
              : 'matrixGlobalPropList';
  const searchEl = document.getElementById(searchId);
  const listEl = document.getElementById(listId);
  if (!searchEl || !listEl) return;
  let activeIndex = -1;

  function availableOptions(query) {
    const taken = new Set((pageState.matrix[box] || []).map(r => r.key));
    const q = query.trim().toLowerCase();
    return matrixPropertyCandidates(box)
      .filter(c => !taken.has(c.key))
      .filter(c => !q || c.label.toLowerCase().includes(q));
  }

  function render(query) {
    listEl.innerHTML = '';
    activeIndex = -1;
    const matches = availableOptions(query);
    if (!matches.length) { listEl.style.display = 'none'; return; }
    for (const c of matches) {
      const item = document.createElement('div');
      item.className = 'unit-dropdown-item';
      item.textContent = c.label;
      item.dataset.key = c.key;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        commit(c.key);
      });
      listEl.appendChild(item);
    }
    listEl.style.display = 'block';
  }

  function commit(key) {
    addMatrixProperty(box, key);
    searchEl.value = '';
    listEl.style.display = 'none';
    activeIndex = -1;
  }

  function updateActive() {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    items.forEach((item, i) => item.classList.toggle('unit-dropdown-active', i === activeIndex));
    if (activeIndex >= 0 && items[activeIndex]) items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  searchEl.addEventListener('focus', () => render(searchEl.value));
  searchEl.addEventListener('input', () => render(searchEl.value));
  searchEl.addEventListener('blur', () => {
    setTimeout(() => { listEl.style.display = 'none'; activeIndex = -1; }, 150);
  });
  searchEl.addEventListener('keydown', e => {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, items.length - 1);
      updateActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, -1);
      updateActive();
    } else if (e.key === 'Enter') {
      const target = activeIndex >= 0 ? items[activeIndex] : items[0];
      if (target) {
        commit(target.dataset.key);
        searchEl.blur();
      }
    } else if (e.key === 'Escape') {
      listEl.style.display = 'none';
      searchEl.blur();
    }
  });
}

