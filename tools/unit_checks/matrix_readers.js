'use strict';

// The matrix's own readers (`Calculator/ui_matrix_properties.js`, `ui_matrix.js`), loaded under a
// stub DOM: the card states and globals they state from the matrix's property rows are held to
// the card's (`applyRosterUnit`, `presetToCardState`), because the matrix is a second author of
// card state.

const { assert, assertEqual } = require('./assertions');
const { evalInContext, loadCalculatorContext } = require('../calculator_sources');
const { handBuiltGlobals, haltsWith, nativeTranslation } = require('./card_state_projection');

// --- The matrix's roster row is the card's roster statement ---
//
// `matrixRosterCardState` (`ui_matrix.js`) composes a roster row's card state from the record and
// the matrix's own settings: `applyRosterUnit` -> the settings -> `applyVersionGating`. It is held
// here to `presetToCardState`, which reaches a roster card by a different route, over every roster
// record of every version. The card states are compared whole: the translation is a pure function
// of the card state and the globals, so equal states are the stronger statement.

// The matrix page sources over a page state of no cards and no rows (`pageState`, `ui_state.js`,
// which this context does not load), so every side setting and global falls to its own default:
// the matrix a user who has added no property row sees. The checks set its version, rows and
// cards directly. `ui_abilities.js` supplies the row label `matrixPropertyDef` reads. The matrix
// page sources read no element.
function matrixReaderContext() {
  const state = { version: null, matrix: { a: [], b: [], global: [] } };
  const context = loadCalculatorContext({
    page: ['Calculator/ui_abilities.js', 'Calculator/ui_units.js',
      'Calculator/ui_matrix_properties.js', 'Calculator/ui_matrix.js'],
    globals: {
      document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
      pageState: state,
      // The page's store of the matrix's own state; saving it is outside these card-state
      // projection claims.
      setPageMatrixState: patch => Object.assign(state, patch),
    },
  });
  evalInContext(context, "activeMatrixMode = 'melee';");
  return { context, state };
}

// The records whose unit a matrix reader once stated differently from the card, one per
// mechanism, named so a regression says which one came back: [version, name, field reader,
// expected]. Each reads the matrix row's card state.
const F269_2_WITNESS_RECORDS = [
  ['mom_1.31', 'Wraiths', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.lifeSteal], [3, true]],
  ['mom_1.31', 'Great Wyrm', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.poison], [15, true]],
  ['mom_1.31', 'Cockatrices', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.stoningTouch], [3, true]],
  ['mom_1.31', 'Basilisk', s => [s.rtbType, s.dosSpecial.magnitude], ['gaze_stoning', 1]],
  ['mom_1.31', 'Arch Angel', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.holyBonus], [2, true]],
  ['mom_1.31', 'Unicorns', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.resistanceToAll], [2, true]],
  ['com_6.08', 'Necromancer', s => [s.dosSpecial.magnitude, s.dosSpecial.flags.lifeSteal], [3, true]],
  ['com_6.08', 'Night Stalker', s => [s.rtbType, s.dosSpecial.magnitude], ['gaze_death', 3]],
  ['com2_1.05.11', 'Trireme', s => [s.abilities.sailing, s.abilities.transport], [true, true]],
];

function firstDifferingFields(a, b) {
  const differing = [];
  const walk = (x, y, prefix) => {
    for (const key of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
      const vx = (x || {})[key];
      const vy = (y || {})[key];
      if (JSON.stringify(vx) === JSON.stringify(vy)) continue;
      if (vx && vy && typeof vx === 'object' && typeof vy === 'object' && !Array.isArray(vx)) {
        walk(vx, vy, `${prefix}${key}.`);
      } else {
        differing.push(`${prefix}${key}: matrix ${JSON.stringify(vx)} vs card ${JSON.stringify(vy)}`);
      }
    }
  };
  walk(a, b, '');
  return differing;
}

// The enchantment overlay's own case: the drawer rows arrive keyed by `uiKey`, and
// `enchantment_holyBonus` is a different control from the record's own Holy Bonus, so a map keyed
// by `calcKey` would overwrite one with the other. Seven rows: a plain bool, a numeric
// enchantment whose `uiKey` differs from its `calcKey`, a select, a Warlord-only row, one half of
// a Warlord rename pair, and two elemental casts that must survive identity selection. The gated
// ones stay in the list on purpose: the matrix reader refuses them and `applyVersionGating`
// clears them, and the two must land in the same place.
const F269_2_ENCHANTMENT_ROWS = [
  { uiKey: 'haste', presetKey: 'haste', value: true },
  { uiKey: 'enchantment_holyBonus', presetKey: 'enchantment_holyBonus', value: 2 },
  { uiKey: 'discipline', presetKey: 'discipline', value: 'combat' },
  { uiKey: 'planewalking', presetKey: 'planewalking', value: true },
  { uiKey: 'apotheosis', presetKey: 'apotheosis', value: true },
  { uiKey: 'elementalArmor', presetKey: 'elementalArmor', value: true },
  { uiKey: 'resistElements', presetKey: 'resistElements', value: true },
];

// The versions with a Golem special unit, named so the stride pass cannot silently stop reaching
// the case: the stride visits every 25th record and Golem is not guaranteed to be one of them.
const F269_2_GOLEM_VERSIONS = ['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9'];

function runMatrixRosterParityChecks() {
  const { context, state } = matrixReaderContext();
  const read = expression => evalInContext(context, expression);
  const matrixInput = read(`(function (prefix, unit, version) {
    return matrixRosterCardState(prefix, unit, matrixEnchantmentRows(prefix), version);
  })`);
  const cardInput = read(`(function (unitName, version) {
    return presetToCardState('the matrix roster parity probe',
      { version, aUnitName: unitName }, {}).a;
  })`);
  const versionData = read('VERSION_DATA');

  // A roster row's received bonuses are the matrix's alone: with no property row they are
  // cleared, and each side's rows reach that side.
  state.version = 'mom_1.31';
  const rosterUnit = Object.values(versionData['mom_1.31']).find(u => u.name === 'Hell Hounds');
  const rowInput = prefix => matrixInput(prefix, rosterUnit, 'mom_1.31');
  for (const prefix of ['a', 'b']) {
    const empty = rowInput(prefix);
    assertEqual(empty.abilities.enchantment_holyBonus, 0,
      `matrix row ${prefix} clears received Holy Bonus with no property row`);
    assertEqual(empty.abilities.enchantment_resistanceToAll, 0,
      `matrix row ${prefix} clears received Resistance to All with no property row`);
  }
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: [{ key: 'enchantment_holyBonus', enabled: true, value: '7' },
      { key: 'enchantment_resistanceToAll', enabled: true, value: '8' }],
    b: [{ key: 'enchantment_holyBonus', enabled: true, value: '2' },
      { key: 'enchantment_resistanceToAll', enabled: true, value: '3' }],
    global: [],
  }) + ';');
  const rowContext = read('dosCreatePreparationContext')(rowInput('a'), rowInput('b'),
    handBuiltGlobals('mom_1.31'));
  const receivedFields = read('DOS_NATIVE_RECEIVED_FIELDS');
  const rowTranslated = Object.fromEntries(['a', 'b'].map(side =>
    [side, nativeTranslation(context, rowInput(side), side, rowContext)]));
  assert(rowTranslated.a.supported && rowTranslated.b.supported,
    'configured matrix received bonuses translate');
  assertEqual(JSON.stringify(['a', 'b'].map(side => {
    const { received_count, received_owner, received } = rowTranslated[side].g;
    return { count: received_count, owner: received_owner, values: Object.fromEntries(
      receivedFields.map((field, r) => [field, received[r]])) };
  })), JSON.stringify([
    { count: 1, owner: 0, values: { holy_bonus: 7, resistance_to_all: 8 } },
    { count: 1, owner: 1, values: { holy_bonus: 2, resistance_to_all: 3 } },
  ]), 'matrix received values retain each card original side');
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');

  // Matrix rank/addition settings cannot enter through a fixture: they are a second author of
  // card state. Ordinary and hero ranks have separate namespaces, and a row retains its card's
  // additions that no matrix row overrides. The addition rows are read only where the version
  // offers them (`heroTalentControlsOffered`, `ability_gating.js`), and offered and drawn exactly
  // there. No version offers heroes yet (`dosHeroesOffered`, `dos_translate.js`), so MoM 1.31
  // neither offers nor reads the hero rows; the matrix's hero code is kept, and read below with
  // the switch stated on.
  state.version = 'mom_1.31';
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: [{ key: 'heroRank', enabled: true, value: 'commander' }], b: [], global: [] }) + ';');
  const unoffered = { rank: 'captain', extraTalents: { casting: 1 } };
  assertEqual(JSON.stringify(read('matrixHeroState')('a', unoffered)), JSON.stringify(unoffered),
    'a version that offers no heroes does not read stored hero settings');
  assertEqual(read("matrixPropertyRowShown('a', {key:'heroRank'}, 'mom_1.31')"), false,
    'a version that offers no heroes hides its stored hero-rank matrix row');
  assertEqual(read("matrixPropertyCandidates('a')").some(row => row.key === 'heroRank'), false,
    'a version that offers no heroes offers no hero-rank row');
  const heroesOffered = read('dosHeroesOffered');
  evalInContext(context, "dosHeroesOffered = version => version === 'mom_1.31'");
  const extrasOffered = read("heroTalentControlsOffered('mom_1.31')");
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: [{ key: 'level', enabled: true, value: 'veteran' },
      { key: 'heroRank', enabled: true, value: 'commander' },
      { key: 'heroExtra_might', enabled: true, value: '2' }],
    b: [], global: [],
  }) + ';');
  const cardHero = { rank: 'captain', extraTalents: { casting: 1 } };
  const projectedHero = read('matrixHeroState')('a', cardHero);
  assertEqual(read("matrixSideSetting('a', 'level')"), 'veteran',
    'a mixed matrix hero rank does not replace its ordinary rank');
  assertEqual(JSON.stringify(projectedHero),
    JSON.stringify({ rank: 'commander',
      extraTalents: extrasOffered ? { casting: 1, might: 2 } : { casting: 1 } }),
    'matrix settings override hero rank, and additions where offered, while preserving the card additions');
  assertEqual(read("matrixPropertyCandidates('a')").some(row => row.key.startsWith('heroExtra_')),
    extrasOffered, 'the matrix offers the extra talent rows exactly where the version offers them');
  assertEqual(read("matrixPropertyRowShown('a', {key:'heroExtra_might'}, 'mom_1.31')"),
    extrasOffered, 'a stored extra talent row is drawn exactly where the version offers it');
  assertEqual(JSON.stringify(cardHero), JSON.stringify({ rank: 'captain', extraTalents: { casting: 1 } }),
    'matrix projection does not mutate the card-owned additions');
  state.version = 'mom_cp_1.60.00';
  assertEqual(JSON.stringify(read('matrixHeroState')('a', cardHero)), JSON.stringify(cardHero),
    'a deferred version does not read stored MoM 1.31 hero settings');
  assertEqual(read("matrixPropertyRowShown('a', {key:'heroRank'}, 'mom_cp_1.60.00')"), false,
    'a deferred version hides its stored hero-rank matrix row');
  assertEqual(JSON.stringify(read('heroStateFromControlValues')('a',
    { aHeroRank: 'commander', aHeroExtra_might: '2' })),
    JSON.stringify({ rank: 'commander', extraTalents: { might: 2 } }),
    'saved hero controls retain a globally offered addition for native per-hero validation');
  context.dosHeroesOffered = heroesOffered;
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');

  let compared = 0;
  for (const version of read('ENGINE_VERSIONS')) {
    state.version = version;
    for (const unit of Object.values(versionData[version])) {
      const fromMatrix = matrixInput('a', unit, version);
      const fromCard = cardInput(unit.name, version);
      if (JSON.stringify(fromMatrix) !== JSON.stringify(fromCard)) {
        // Name the differing fields: the state carries hundreds of keys and two JSON blobs say
        // nothing a reader can act on.
        throw new Error(`${version} roster record '${unit.name}': the matrix states a different `
          + `unit than the card — ${firstDifferingFields(fromMatrix, fromCard).join('; ')}`);
      }
      compared += 1;
    }
  }
  assert(compared > 1000,
    'every roster record of every version is stated identically by the matrix and by the card '
    + `(${compared} records)`);

  // The enchantment overlay, on a stride through each version's roster. The drawer rows and the
  // fixture's abilities state the same five controls, so the two paths must still agree.
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: F269_2_ENCHANTMENT_ROWS.map(row => ({ key: row.uiKey, enabled: true, value: row.value })),
    b: [], global: [],
  }) + ';');
  const presetAbilities = Object.fromEntries(
    F269_2_ENCHANTMENT_ROWS.map(row => [row.presetKey, row.value]));
  const cardInputWithEnchantments = read(`(function (unitName, version, abilities) {
    return presetToCardState('the matrix roster parity probe',
      { version, aUnitName: unitName, a: { abilities } }, {}).a;
  })`);
  let overlaid = 0;
  for (const version of read('ENGINE_VERSIONS')) {
    state.version = version;
    const records = Object.values(versionData[version]);
    for (let index = 0; index < records.length; index += 25) {
      const unit = records[index];
      const fromMatrix = matrixInput('a', unit, version);
      const fromCard = cardInputWithEnchantments(unit.name, version, presetAbilities);
      if (JSON.stringify(fromMatrix) !== JSON.stringify(fromCard)) {
        throw new Error(`${version} roster record '${unit.name}' under the matrix's enchantment `
          + `rows: the matrix states a different unit than the card — `
          + firstDifferingFields(fromMatrix, fromCard).join('; '));
      }
      overlaid += 1;
    }
  }
  // Golem by name: its identity cannot overwrite independently requested casts.
  for (const version of F269_2_GOLEM_VERSIONS) {
    state.version = version;
    const golem = Object.values(versionData[version])
      .find(record => read('rosterCardIdentity')(record, version).specialUnit === 'golem');
    assert(!!golem, `${version} ships the Golem roster record this check names`);
    const fromMatrix = matrixInput('a', golem, version);
    assertEqual(fromMatrix.abilities.elementalArmor, true,
      `${version} Golem: the matrix Elemental Armor request survives Golem identity`);
    if (JSON.stringify(fromMatrix) !== JSON.stringify(cardInputWithEnchantments(
      golem.name, version, presetAbilities))) {
      throw new Error(`${version} Golem under the matrix's enchantment rows: the matrix states a `
        + `different unit than the card — ` + firstDifferingFields(fromMatrix,
          cardInputWithEnchantments(golem.name, version, presetAbilities)).join('; '));
    }
    overlaid += 1;
  }
  assert(overlaid > 40,
    'the matrix\'s enchantment rows overlay a roster card the way a fixture\'s abilities do '
    + `(${overlaid} records)`);
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');

  // A row stating the unit's own record (`abilityStatesUnitRecord`, `card_state.js`) is the card's,
  // not the record's, so the matrix offers it beside the enchantments and overlays it on a roster
  // row as a fixture's abilities do; in a version whose roster record states it, it is neither.
  const unitRecordRows = read(`(function () {
    const rows = [];
    for (const version of ENGINE_VERSIONS) {
      pageState.version = version;
      for (const def of abilityUiDefs()) {
        if (def.source !== 'ability' || abilityVersionGated(def, version)) continue;
        const cardOwned = abilityStatesUnitRecord(def, version);
        const offered = matrixPropertyCandidates('a').some(c => c.key === def.uiKey);
        pageState.matrix = { a: [{ key: def.uiKey, enabled: true, value: true }], b: [], global: [] };
        const applied = Object.prototype.hasOwnProperty.call(matrixEnchantmentRows('a'), def.uiKey);
        rows.push({ version, key: def.uiKey, cardOwned, offered, applied });
      }
    }
    pageState.matrix = { a: [], b: [], global: [] };
    return rows;
  })()`);
  for (const { version, key, cardOwned, offered, applied } of unitRecordRows) {
    assertEqual(JSON.stringify({ offered, applied }), JSON.stringify({ offered: cardOwned, applied: cardOwned }),
      `${version} '${key}': the matrix offers and applies an innate row exactly where the card owns it`);
  }
  const owned = unitRecordRows.filter(row => row.cardOwned);
  assert(owned.some(row => row.version === 'mom_1.31' && row.key === 'undead'),
    'MoM 1.31 Undead states the unit\'s own record');
  state.version = 'mom_1.31';
  for (const { key } of owned.filter(row => row.version === 'mom_1.31')) {
    evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
      a: [{ key, enabled: true, value: true }], b: [], global: [] }) + ';');
    for (const unit of Object.values(versionData['mom_1.31']).filter((_, index) => index % 25 === 0)) {
      const fromMatrix = matrixInput('a', unit, 'mom_1.31');
      const fromCard = cardInputWithEnchantments(unit.name, 'mom_1.31', { [key]: true });
      assertEqual(fromMatrix.abilities[key], true,
        `mom_1.31 '${unit.name}': the matrix's '${key}' row lands on the roster card`);
      if (JSON.stringify(fromMatrix) !== JSON.stringify(fromCard)) {
        throw new Error(`mom_1.31 roster record '${unit.name}' under the matrix's '${key}' row: `
          + 'the matrix states a different unit than the card — '
          + firstDifferingFields(fromMatrix, fromCard).join('; '));
      }
    }
  }
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');

  // The named witnesses, through the matrix's own row statement.
  for (const [version, name, field, expected] of F269_2_WITNESS_RECORDS) {
    state.version = version;
    const unit = Object.values(versionData[version]).find(record => record.name === name);
    assert(!!unit, `${version} ships the roster record '${name}' this check names`);
    const stated = field(matrixInput('a', unit, version));
    assertEqual(JSON.stringify(stated), JSON.stringify(expected),
      `${version} ${name}: the matrix row states the card's own roster statement`);
  }

  runMatrixRosterRowChecks(context, state);
  runBlazingEyesGlobalChecks(context, state);
  runMatrixGlobalAvailabilityChecks(context, state);
  runMatrixValueRestoreChecks(context, state);
}

// The matrix's roster rows are the picker list (`rosterPickerList`) without its heroes
// (`matrixOffersRosterEntry`), in every version. No version's list holds heroes while none offers
// them (`dosHeroesOffered`, `dos_translate.js`); with the switch stated on for MoM 1.31 its list
// holds heroes, so the filter is seen to remove some.
function runMatrixRosterRowChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const rows = read(`(function (version) {
    unitComboboxData.a = rosterPickerList(loadUnitDatabase(version), version);
    return { picker: unitComboboxData.a,
      rows: predefinedMatrixUnitRows('a', matrixEnchantmentRows('a')).map(row => row.unitId) };
  })`);
  for (const version of read('ENGINE_VERSIONS')) {
    state.version = version;
    const { picker, rows: rowIds } = rows(version);
    const expected = picker.filter(entry => !entry.hero).map(entry => entry.id);
    assertEqual(JSON.stringify(rowIds), JSON.stringify(expected),
      `${version}: the matrix's roster rows are the picker list without its heroes`);
    assertEqual(picker.length, expected.length,
      `${version}: the picker list holds no heroes while the version offers none`);
  }
  const heroesOffered = read('dosHeroesOffered');
  read("dosHeroesOffered = version => version === 'mom_1.31'");
  try {
    state.version = 'mom_1.31';
    const { picker, rows: rowIds } = rows('mom_1.31');
    const expected = picker.filter(entry => !entry.hero).map(entry => entry.id);
    assertEqual(JSON.stringify(rowIds), JSON.stringify(expected),
      "mom_1.31, heroes offered: the matrix's roster rows are the picker list without its heroes");
    assert(picker.length > expected.length,
      'mom_1.31, heroes offered: the picker list holds heroes the matrix rows leave out');
  } finally {
    context.dosHeroesOffered = heroesOffered;
  }
  read('delete unitComboboxData.a');
}

// The matrix restore halts on a saved value its control does not offer, as the card's
// restore does (CLAUDE.md, *Input/output contract*), so the page state carrying it is discarded
// (`restoredPageStateOrNull`, `ui_state.js`); a row whose key no def names is dropped; every
// store halts likewise (`setPageMatrix`); and the number field's entry refuses an entry outside
// its range rather than storing it.
function runMatrixValueRestoreChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const restore = saved => read('restoreMatrixPropertyState')(
    { a: [], b: [], global: [], ...saved }, state.version);
  const haltsOn = (saved, pattern, what) => {
    assert(haltsWith(() => restore(saved), pattern), `the matrix restore halts on ${what}`);
  };
  state.version = 'com2_1.05.11';
  haltsOn({ global: [{ key: 'nodeAura', enabled: true, value: 'life' }] },
    /global nodeAura="life" \(offered: none, chaos, nature, sorcery\)/, 'a Node aura no option names');
  haltsOn({ global: [{ key: 'chaosSurge', enabled: true, value: 100 }] },
    /chaosSurge=100 \(offered: integers 0 to 14\)/, 'a count above its max');
  haltsOn({ global: [{ key: 'rangedDist', enabled: false, value: 0 }] },
    /rangedDist=0/, 'a disabled row whose number is below its min');
  haltsOn({ a: [{ key: 'damageTaken', enabled: true, value: 2.5 }] },
    /a damageTaken=2\.5/, 'a number that is not an integer');
  haltsOn({ b: [{ key: 'damageTaken', enabled: true, value: '3' }] },
    /b damageTaken="3"/, 'a number saved as a string');
  haltsOn({ a: [{ key: 'enchantment_holyBonus', enabled: true, value: 51 }] },
    /enchantment_holyBonus=51 \(offered: integers -50 to 50\)/,
    "an enchantment number outside the card field's default range");
  haltsOn({ b: [{ key: 'discipline', enabled: true, value: 'ranged' }] },
    /b discipline="ranged"/, 'an enchantment select value no option names');
  haltsOn({ a: [{ key: 'haste', enabled: 'yes', value: true }] },
    /a haste: enabled="yes"/, 'an enabled flag that is not a checkbox state');
  haltsOn({ a: [{ key: 'haste', enabled: true, value: 1 }] }, /a haste=1/,
    'a bool row whose value is not a boolean');
  haltsOn({ a: [{ key: 'level', enabled: true, value: 'legendary' }] }, /a level="legendary"/,
    'a level no option names');
  state.version = 'com2_warlord_1.5.12.9';
  haltsOn({ b: [{ key: 'allyGoblins', enabled: true, value: -1 }] },
    /allyGoblins=-1 \(offered: integers 0 to 99\)/, 'a Warlord number below its min');

  const kept = restore({
    a: [{ key: 'level', enabled: true, value: 'elite' }, { key: 'noSuchControl', enabled: 1 },
      { key: 'allyGoblins', enabled: false, value: 2 }],
    b: [{ key: 'elementalArmor', enabled: false, value: false }],
    global: [{ key: 'nodeAura', enabled: true, value: 'chaos' }, { key: 'blazingEyes', enabled: true,
      value: 14 }, { key: 'noSuchGlobal', enabled: true, value: 'x' }],
  });
  assertEqual(JSON.stringify([kept.a.map(row => row.key), kept.global.map(row => row.key)]),
    JSON.stringify([['level', 'allyGoblins'], ['nodeAura', 'blazingEyes']]),
    'the matrix restore drops a row whose key no def names and keeps the others');
  state.version = 'mom_1.31';
  haltsOn({ a: [{ key: 'level', enabled: true, value: 'champion' }] }, /a level="champion"/,
    'a level MoM 1.31 does not offer, which only a switch into MoM 1.31 converts');

  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({ a: [], b: [],
    global: [{ key: 'chaosSurge', enabled: true, value: -1 }] }) + ';');
  assert(haltsWith(() => read('setPageMatrix(pageState.matrix)'), /The matrix state names 1 value/),
    'a save halts on a value its control does not offer');

  const entry = read('(function (box, key, text) { return matrixNumberEntry(matrixPropertyDef(box, key), text); })');
  state.version = 'com2_warlord_1.5.12.9';
  for (const [box, key, text, expected] of [
    ['global', 'chaosSurge', '14', 14], ['global', 'chaosSurge', '15', null],
    ['global', 'rangedDist', '0', null], ['global', 'rangedDist', '', null],
    ['a', 'damageTaken', '2.5', null], ['a', 'damageTaken', ' 12 ', 12],
    ['b', 'allyGoblins', '5', 5], ['b', 'allyGoblins', '-1', null],
    ['a', 'enchantment_holyBonus', '-50', -50], ['a', 'enchantment_holyBonus', '51', null],
  ]) {
    assertEqual(entry(box, key, text), expected,
      `the matrix number field's entry '${text}' for ${box} ${key} states ${expected}`);
  }
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');
}

// The matrix's globals are offered, read and drawn by the card's version rule
// (`globalEnchantmentAllowedForVersion`), not by a matrix-only flag. Every def in every version, with
// a saved enabled row stating the def's active value:
//   - the candidate list offers the key exactly where the rule allows it (ranged mode, so the
//     `rangedOnly` row is not filtered by mode);
//   - the reader returns the row's value where allowed and the off value elsewhere;
//   - the row is drawn exactly where allowed (`matrixPropertyRowShown`);
//   - the globals object the matrix projects is already what `applyGlobalVersionGating` makes of it,
//     so the card's clearing pass would change nothing.
// Then the restoration policy: a saved row for a withheld global survives the restore unchanged and
// is read again once a version offering it is active; a reader asked for an unknown key halts.
function runMatrixGlobalAvailabilityChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const defs = read('MATRIX_GLOBAL_DEFS');
  const allowed = read('globalEnchantmentAllowedForVersion');
  const activeValue = def => (def.type === 'bool' ? true
    : def.type === 'select' ? def.options[1][0] : def.key === 'rangedDist' ? 3 : 2);
  const savedRows = defs.map(def => ({ key: def.key, enabled: true, value: activeValue(def) }));
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: [], b: [], global: savedRows }) + ';');
  evalInContext(context, "activeMatrixMode = 'ranged';");
  const withheld = [];
  for (const version of Object.keys(read('VERSION_DATA'))) {
    state.version = version;
    const offered = new Set(read("matrixPropertyCandidates('global')").map(c => c.key));
    for (const def of defs) {
      const ok = allowed(def.key, version);
      if (!ok) withheld.push(`${def.key}@${version}`);
      // A `shownWhen` row is never offered: it appears by itself while its predicate holds.
      assertEqual(offered.has(def.key), ok && !def.shownWhen,
        `the matrix offers global '${def.key}' in ${version} exactly where the card rule does`);
      assertEqual(JSON.stringify(read(`matrixGlobalValue(${JSON.stringify(def.key)})`)),
        JSON.stringify(ok ? activeValue(def) : read('matrixGlobalOffValue')(def)),
        `the matrix reads a saved '${def.key}' row in ${version} only where the card rule allows it`);
      const row = savedRows.find(r => r.key === def.key);
      assertEqual(read('matrixPropertyRowShown')('global', row, version), ok,
        `the matrix draws a saved '${def.key}' row in ${version} exactly where the card rule allows it`);
    }
    const globals = read('matrixGlobals')('ranged', version);
    const gated = read('applyGlobalVersionGating')(globals);
    if (JSON.stringify(globals) !== JSON.stringify(gated)) {
      throw new Error(`the matrix globals for ${version} carry a value the card's gating clears — `
        + firstDifferingFields(globals, gated).join('; '));
    }
  }
  // The live set of withheld cells, named so a rule change says which cell moved.
  assertEqual(withheld.sort().join(' '), [
    'badMoon@mom_1.31', 'badMoon@mom_cp_1.60.00', 'baray@com2_1.05.11', 'baray@com_6.08',
    'baray@mom_1.31', 'baray@mom_cp_1.60.00', 'blazingEyes@com_6.08', 'blazingEyes@mom_1.31',
    'blazingEyes@mom_cp_1.60.00', 'chaosConjunction@com_6.08', 'chaosConjunction@mom_1.31',
    'chaosConjunction@mom_cp_1.60.00', 'chaosSurge@mom_1.31', 'chaosSurge@mom_cp_1.60.00',
    'chaosSurgeHeld@com2_1.05.11', 'chaosSurgeHeld@com2_warlord_1.5.12.9',
    'chaosSurgeHeld@com_6.08', 'cityRace@com2_1.05.11', 'cityRace@com_6.08', 'cityRace@mom_1.31',
    'cityRace@mom_cp_1.60.00', 'cityUnrest@com2_1.05.11', 'cityUnrest@com_6.08',
    'cityUnrest@mom_1.31', 'cityUnrest@mom_cp_1.60.00',
    'climate@com2_1.05.11', 'climate@com_6.08', 'climate@mom_1.31', 'climate@mom_cp_1.60.00',
    'combatCorrupted@com2_1.05.11', 'combatCorrupted@com_6.08', 'combatCorrupted@mom_1.31', 'combatCorrupted@mom_cp_1.60.00',
    'combatMineral@com2_1.05.11', 'combatMineral@com_6.08', 'combatMineral@mom_1.31', 'combatMineral@mom_cp_1.60.00',
    'combatTerrain@com2_1.05.11', 'combatTerrain@com_6.08', 'combatTerrain@mom_1.31', 'combatTerrain@mom_cp_1.60.00',
    'defenderBlur@com_6.08', 'defenderBlur@mom_1.31',
    'defenderBlur@mom_cp_1.60.00', 'disheartenProphecy@com2_1.05.11', 'disheartenProphecy@com_6.08',
    'disheartenProphecy@mom_1.31', 'disheartenProphecy@mom_cp_1.60.00',
    'eternalNightHeld@com2_1.05.11', 'eternalNightHeld@com2_warlord_1.5.12.9',
    'eternalNightHeld@com_6.08', 'eternalNightOthers@mom_1.31', 'eternalNightOthers@mom_cp_1.60.00',
    'flyingFortress@mom_1.31', 'fortification@com2_1.05.11', 'fortification@com_6.08',
    'fortification@mom_1.31', 'fortification@mom_cp_1.60.00', 'godsPlayDicesOption@com2_1.05.11',
    'godsPlayDicesOption@com_6.08', 'godsPlayDicesOption@mom_1.31',
    'godsPlayDicesOption@mom_cp_1.60.00', 'goodMoon@com_6.08', 'goodMoon@mom_1.31',
    'goodMoon@mom_cp_1.60.00', 'gospelOfEvangelism@com2_1.05.11', 'gospelOfEvangelism@com_6.08',
    'gospelOfEvangelism@mom_1.31', 'gospelOfEvangelism@mom_cp_1.60.00', 'hillfort@com2_1.05.11', 'hillfort@com_6.08', 'hillfort@mom_1.31',
    'hillfort@mom_cp_1.60.00', 'hiveNetwork@com2_1.05.11', 'hiveNetwork@com_6.08',
    'hiveNetwork@mom_1.31', 'hiveNetwork@mom_cp_1.60.00', 'hurricaneHolders@com2_1.05.11',
    'hurricaneHolders@com_6.08', 'hurricaneHolders@mom_1.31', 'hurricaneHolders@mom_cp_1.60.00',
    'lordLiberator@com2_1.05.11', 'lordLiberator@com_6.08', 'lordLiberator@mom_1.31',
    'lordLiberator@mom_cp_1.60.00', 'lordLiberatorCity@com2_1.05.11', 'lordLiberatorCity@com_6.08',
    'lordLiberatorCity@mom_1.31', 'lordLiberatorCity@mom_cp_1.60.00',
    'natureConjunction@mom_1.31', 'natureConjunction@mom_cp_1.60.00', 'pestilence@com2_1.05.11',
    'pestilence@com_6.08', 'pestilence@mom_1.31', 'pestilence@mom_cp_1.60.00', 'poxHost@com2_1.05.11',
    'poxHost@com_6.08', 'poxHost@mom_1.31', 'poxHost@mom_cp_1.60.00',
    'rulerOfUnderworldOther@com_6.08', 'rulerOfUnderworldOther@mom_1.31',
    'rulerOfUnderworldOther@mom_cp_1.60.00', 'seaMap@com2_1.05.11', 'seaMap@com_6.08', 'seaMap@mom_1.31', 'seaMap@mom_cp_1.60.00', 'spellWardChaos@mom_1.31',
    'spellWardChaos@mom_cp_1.60.00', 'spellWardDeath@mom_1.31', 'spellWardDeath@mom_cp_1.60.00',
    'spellWardLife@mom_1.31', 'spellWardLife@mom_cp_1.60.00', 'spellWardNature@mom_1.31',
    'spellWardNature@mom_cp_1.60.00', 'spellWardSorcery@mom_1.31',
    'spellWardSorcery@mom_cp_1.60.00', 'strategicDefender@mom_1.31',
    'strategicDefender@mom_cp_1.60.00', 'trueLight@com2_1.05.11', 'trueLight@com2_warlord_1.5.12.9',
    'trueLight@com_6.08', 'uphillBattle@com2_1.05.11', 'uphillBattle@com_6.08',
    'uphillBattle@mom_1.31', 'uphillBattle@mom_cp_1.60.00',
  ].join(' '), 'the matrix withholds exactly the global/version cells the card rule withholds');

  const restored = read('restoreMatrixPropertyState')({
    a: [], b: [], global: [{ key: 'hurricaneHolders', enabled: true, value: 1 }],
  }, state.version);
  assertEqual(JSON.stringify(restored.global),
    JSON.stringify([{ key: 'hurricaneHolders', enabled: true, value: 1 }]),
    'a saved row for a global some versions withhold is restored unchanged');
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify(restored) + ';');
  state.version = 'mom_1.31';
  assertEqual(read("matrixGlobalValue('hurricaneHolders')"), 0,
    'the restored Hurricane holders row reads off under a version withholding it');
  state.version = 'com2_warlord_1.5.12.9';
  assertEqual(read("matrixGlobalValue('hurricaneHolders')"), 1,
    'the restored Hurricane holders row reads on again under Warlord');
  let unknownKeyHalted = false;
  try { read("matrixGlobalValue('cityPosition')"); } catch (err) { unknownKeyHalted = true; }
  assert(unknownKeyHalted, 'the matrix global reader halts on a key no global def names');
  // The Overland defender row is stored exactly while the version offers it and the matrix
  // states a city, at card B's side when it appears, and a save drops it once no city is stated.
  const syncedStrategic = globalRows => {
    evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
      a: [], b: [], global: globalRows }) + '; setPageMatrix(pageState.matrix);');
    return JSON.stringify(read("matrixPropertyRow('global', 'strategicDefender')"));
  };
  state.version = 'mom_1.31';
  assertEqual(syncedStrategic([{ key: 'cityWalls', enabled: true, value: 'intact' },
    { key: 'strategicDefender', enabled: true, value: 'a' }]), 'null',
  'MoM 1.31 has no Overland defender row, even in a stated city');
  state.version = 'com_6.08';
  assertEqual(syncedStrategic([{ key: 'strategicDefender', enabled: true, value: 'a' }]), 'null',
    'a Overland defender row with no city stated is dropped');
  assertEqual(syncedStrategic([{ key: 'disheartenProphecy', enabled: true, value: true }]), 'null',
    'a city enchantment the version withholds states no city for the Overland defender row');
  assertEqual(syncedStrategic([{ key: 'cityWalls', enabled: true, value: 'intact' }]),
    JSON.stringify({ key: 'strategicDefender', enabled: true, value: 'b' }),
    'city walls bring the Overland defender row, at card B\'s side');
  state.version = 'mom_1.31';
  evalInContext(context, 'pageState.matrix = { a: [], b: [], global: [] };');
  evalInContext(context, "activeMatrixMode = 'melee';");
}

// The globals-frame Blazing Eyes holder count `blazingEyes`: a matrix global row states the same
// card state and globals as a fixture's top-level count. In this family because it already owns
// the matrix reader's context.
function runBlazingEyesGlobalChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const version = 'com2_warlord_1.5.12.9';
  state.version = version;
  const unit = Object.values(read('VERSION_DATA')[version])
    .find(record => record.name === 'Chaos Spawn');
  assert(!!unit, `${version} ships the Chaos Spawn roster record this check names`);
  evalInContext(context, 'pageState.matrix = ' + JSON.stringify({
    a: [], b: [], global: [{ key: 'blazingEyes', enabled: true, value: 2 }],
  }) + ';');
  const fromMatrix = read(`(function (prefix, unit, version) {
    return {
      state: matrixRosterCardState(prefix, unit, matrixEnchantmentRows(prefix), version),
      blazingEyes: matrixGlobals('melee', version).blazingEyes,
    };
  })`)('a', unit, version);
  const fromCard = read(`(function (unitName, version) {
    const applied = presetToCardState('the Blazing Eyes global probe',
      { version, aUnitName: unitName, blazingEyes: 2 }, {});
    return { state: applied.a, blazingEyes: applied.globals.blazingEyes };
  })`)(unit.name, version);
  assertEqual(fromMatrix.blazingEyes, '2', 'the matrix global row states two Blazing Eyes holders');
  if (JSON.stringify(fromMatrix) !== JSON.stringify(fromCard)) {
    throw new Error('the matrix Blazing Eyes global states a different unit than the fixture count — '
      + firstDifferingFields(fromMatrix, fromCard).join('; '));
  }
  // The same row under a DOS version is withheld by the card's rule; the general case, every
  // global in every version, is `runMatrixGlobalAvailabilityChecks` above.
  state.version = 'com_6.08';
  assertEqual(read("matrixGlobalValue('blazingEyes')"), 0,
    'a DOS matrix reads no Blazing Eyes holder from a saved global row');
  state.version = version;
}

module.exports = { run: runMatrixRosterParityChecks };
