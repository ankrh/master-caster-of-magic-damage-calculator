'use strict';

// The translation of card state into engine state, and the support table, exercised in the
// headless core context: `portResolveCards` and `dosTranslateClick` (`Calculator/dos_run.js`,
// `dos_translate.js`, `data-scope="core"`) run on hand-built card states with no DOM and no page
// collector. The matrix's roster rows are also held here to the card's own roster statement,
// because the translation takes a card state and the matrix is a second author of one.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const { assert, assertEqual, evalInContext } = require('./assertions');
const { calculatorSources, repoRoot } = require('../calculator_sources');

// One state serving all five versions, which is only possible because the state carries no
// version and both engine families' fields are present (F260.1). The projection selects.
//
// `modernSpecialKeys` comes from the context's own `MODERN_SPECIAL_FIELDS` rather than a list
// spelled again here: the projection halts on a state missing an entry, so a hardcoded copy would
// be a second home for the same fact and would fail as a wrong test the day the real list grew.
function handBuiltCardState(prefix, modernSpecialKeys) {
  return {
    prefix,
    abilities: { enchantment_holyBonus: 0, enchantment_resistanceToAll: 0 },
    modernSpecial: Object.fromEntries(
      modernSpecialKeys.map(key => [key, { on: false, value: 0 }])),
    dosSpecial: { magnitude: 0, flags: {
      stoningTouch: false, deathTouch: false, lifeSteal: false,
      poison: false, holyBonus: false, resistanceToAll: false,
    } },
    level: 'normal', weapon: 'normal', armor: 'normal',
    figs: 6, atk: 6, rtb: 0, def: 4, res: 6, hp: 4, dmg: 0,
    toBlkMod: 0, cityPosition: 'outside', rtbType: 'none',
    modernAttacks: {
      ranged: 0, rangedType: 'none', thrown: 0, fireBreath: 0, lightningBreath: 0,
    },
    toHitMod: 0,
    hitChance: 30, hitMelee: 0, hitRanged: 0, hitThrown: 0, hitBreath: 0,
    identity: {
      templateId: null, heroTypeId: null,
      isHero: false, baseRace: 'High Men', baseFantastic: false, specialUnit: 'none',
    },
    generic: false,
  };
}

function handBuiltGlobals(version) {
  return {
    version,
    nodeAura: 'none', wallOfFire: false, trueLight: false, darkness: false, chaosSurge: 0,
    chaosSurgeHeld: false, rangedCheck: false, rangedDist: 1, warpReality: false,
    chaosConjunction: false,
    hurricane: false, poxHost: false, blazingEyes: '0', cityWalls: 'none', wallOfDarkness: false,
    strategicDefender: 'b', realmWard: 'none', spellWard: 'none', heavenlyLight: false,
    perSide: {
      a: { eternalNight: false, eyeOfHeaven: false },
      b: { eternalNight: false, eyeOfHeaven: false },
    },
  };
}

// --- The matrix's roster row is the card's roster statement (F269.2) ---
//
// `matrixRosterCardState` (`ui_matrix.js`) composes a roster row's card state from the record and
// the matrix's own settings: `applyRosterUnit` -> the settings -> `applyVersionGating`. It is held
// here to `presetToCardState`, which reaches a roster card by a different route, over every roster
// record of every version. The card states are compared whole: the translation is a pure function
// of the card state and the globals, so equal states are the stronger statement.

// The stub DOM the matrix page sources need. They read exactly one element — the version
// select — plus the drawer state, which is set to "no rows" so every side setting and global falls
// to its own default: the matrix a user who has added no property row sees. `ui_abilities.js`
// supplies the row label `matrixPropertyDef` reads.
function matrixReaderContext() {
  const state = { version: null };
  const context = {
    console,
    document: {
      getElementById: id => (id === 'gameVersion'
        ? { value: state.version, selectedOptions: [{ textContent: state.version }] } : null),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    // Page save scheduling is outside these card-state projection claims.
    _restoring: false, scheduleSaveState: () => {},
  };
  vm.createContext(context);
  const run = file => vm.runInContext(
    fs.readFileSync(path.join(repoRoot, ...file.split('/')), 'utf8'), context, { filename: file });
  for (const file of calculatorSources().core) run(file);
  for (const file of ['Calculator/ui_abilities.js', 'Calculator/ui_matrix_properties.js',
    'Calculator/ui_matrix.js']) {
    if (!calculatorSources().page.includes(file)) {
      throw new Error(`matrixReaderContext: ${file} is no longer a data-scope="page" source in `
        + 'index.html; the matrix reader this check loads has moved.');
    }
    run(file);
  }
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);
  vm.runInContext("activeMatrixMode = 'melee';", context);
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
  ['com2_1.05.11', 'Trireme', s => [s.abilities.sailing], [false]],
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
  { uiKey: 'breakthrough', presetKey: 'breakthrough', value: 'melee' },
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

  // The custom axis keeps card-owned innate fields, while the matrix supplies a complete
  // enchantment statement even with no property rows. Active card enchantments do not leak in.
  state.version = 'mom_1.31';
  context.collectCardState = prefix => read(`presetToCardState('matrix custom projection', {
    version: 'mom_1.31', ${prefix}: { abilities: { createUndead: true,
      enchantment_holyBonus: 11, enchantment_resistanceToAll: 12 } }
  }, {}).${prefix}`);
  const customInput = read('readMatrixCustomCardState');
  for (const prefix of ['a', 'b']) {
    const empty = customInput(prefix);
    assertEqual(empty.abilities.enchantment_holyBonus, 0,
      `custom matrix ${prefix} explicitly clears received Holy Bonus with no row`);
    assertEqual(empty.abilities.enchantment_resistanceToAll, 0,
      `custom matrix ${prefix} explicitly clears received Resistance to All with no row`);
    assertEqual(empty.abilities.createUndead, true,
      `custom matrix ${prefix} retains its card-owned innate ability`);
  }
  vm.runInContext('matrixPropertyState = ' + JSON.stringify({
    a: [{ key: 'enchantment_holyBonus', enabled: true, value: '7' },
      { key: 'enchantment_resistanceToAll', enabled: true, value: '8' }],
    b: [{ key: 'enchantment_holyBonus', enabled: true, value: '2' },
      { key: 'enchantment_resistanceToAll', enabled: true, value: '3' }],
    global: [], _seeded: true,
  }) + ';', context);
  const customTranslation = read('dosTranslateClick')(customInput('a'), customInput('b'),
    handBuiltGlobals('mom_1.31'));
  assert(customTranslation.supported, 'configured custom matrix received bonuses translate');
  assertEqual(JSON.stringify(customTranslation.g.receivedBattlefieldBonuses), JSON.stringify([
    { side: 'a', owner: 0, values: { holy_bonus: 7, resistance_to_all: 8 } },
    { side: 'b', owner: 1, values: { holy_bonus: 2, resistance_to_all: 3 } },
  ]), 'custom matrix received values retain each card original side');
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);

  // Matrix rank/addition settings cannot enter through a fixture: they are a second author of
  // card state. Ordinary and hero ranks have separate namespaces, and the selected custom
  // axis retains card-owned additions that no matrix row overrides.
  state.version = 'mom_1.31';
  vm.runInContext('matrixPropertyState = ' + JSON.stringify({
    a: [{ key: 'level', enabled: true, value: 'veteran' },
      { key: 'heroRank', enabled: true, value: 'commander' },
      { key: 'heroExtra_might', enabled: true, value: '2' }],
    b: [], global: [], _seeded: true,
  }) + ';', context);
  const cardHero = { rank: 'captain', extraTalents: { casting: 1 } };
  const projectedHero = read('matrixHeroState')('a', cardHero);
  assertEqual(read("matrixSideSetting('a', 'level')"), 'veteran',
    'a mixed matrix hero rank does not replace its ordinary rank');
  assertEqual(JSON.stringify(projectedHero),
    JSON.stringify({ rank: 'commander', extraTalents: { casting: 1, might: 2 } }),
    'matrix settings override hero rank/additions while preserving custom card additions');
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
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);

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
  vm.runInContext('matrixPropertyState = ' + JSON.stringify({
    a: F269_2_ENCHANTMENT_ROWS.map(row => ({ key: row.uiKey, enabled: true, value: row.value })),
    b: [], global: [], _seeded: true,
  }) + ';', context);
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
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);

  // The named witnesses, through the matrix's own row statement.
  for (const [version, name, field, expected] of F269_2_WITNESS_RECORDS) {
    state.version = version;
    const unit = Object.values(versionData[version]).find(record => record.name === name);
    assert(!!unit, `${version} ships the roster record '${name}' this check names`);
    const stated = field(matrixInput('a', unit, version));
    assertEqual(JSON.stringify(stated), JSON.stringify(expected),
      `${version} ${name}: the matrix row states the card's own roster statement`);
  }

  runBlazingEyesGlobalChecks(context, state);
  runMatrixGlobalAvailabilityChecks(context, state);
  runMatrixValueRestoreChecks(context, state);
}

// F383: the matrix restore halts on a saved value its control does not offer, and discards the
// blob, as the card's restore does (CLAUDE.md, *Input/output contract*); a row whose key no def
// names is dropped; every save halts likewise; and the number field's entry refuses an entry
// outside its range rather than storing it.
function runMatrixValueRestoreChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const restore = saved => {
    vm.runInContext(`__removed = 0; localStorage.getItem = () => ${JSON.stringify(JSON.stringify(
      { a: [], b: [], global: [], _seeded: true, ...saved }))}; localStorage.removeItem = () => {
      __removed += 1; };`, context);
    return read('loadMatrixPropertyStateFromStorage()');
  };
  const haltsOn = (saved, pattern, what) => {
    assert(haltsWith(() => restore(saved), pattern), `the matrix restore halts on ${what}`);
    assertEqual(read('__removed'), 1, `the matrix restore discards the blob stating ${what}`);
  };
  state.version = 'com2_1.05.11';
  haltsOn({ global: [{ key: 'nodeAura', enabled: true, value: 'life' }] },
    /global nodeAura="life" \(offered: none, chaos, nature, sorcery\)/, 'a Node aura no option names');
  haltsOn({ global: [{ key: 'chaosSurge', enabled: true, value: 100 }] },
    /chaosSurge=100 \(offered: integers 0 to 99\)/, 'a count above its max');
  haltsOn({ global: [{ key: 'rangedDist', enabled: false, value: 0 }] },
    /rangedDist=0/, 'a disabled row whose number is below its min');
  haltsOn({ a: [{ key: 'damageTaken', enabled: true, value: 2.5 }] },
    /a damageTaken=2\.5/, 'a number that is not an integer');
  haltsOn({ b: [{ key: 'damageTaken', enabled: true, value: '3' }] },
    /b damageTaken="3"/, 'a number saved as a string');
  haltsOn({ a: [{ key: 'enchantment_holyBonus', enabled: true, value: 51 }] },
    /enchantment_holyBonus=51 \(offered: integers -50 to 50\)/,
    "an enchantment number outside the card field's default range");
  haltsOn({ b: [{ key: 'breakthrough', enabled: true, value: 'ranged' }] },
    /b breakthrough="ranged"/, 'an enchantment select value no option names');
  haltsOn({ a: [{ key: 'haste', enabled: 'yes', value: true }] },
    /a haste: enabled="yes"/, 'an enabled flag that is not a checkbox state');
  haltsOn({ a: [{ key: 'haste', enabled: true, value: 1 }] }, /a haste=1/,
    'a bool row whose value is not a boolean');
  haltsOn({ a: [{ key: 'level', enabled: true, value: 'legendary' }] }, /a level="legendary"/,
    'a level no option names');
  state.version = 'com2_warlord_1.5.12.9';
  haltsOn({ b: [{ key: 'godsPlayDices', enabled: true, value: -3 }] },
    /godsPlayDices=-3 \(offered: integers -2 to 2\)/, 'a Warlord number below its min');

  const kept = restore({
    a: [{ key: 'level', enabled: true, value: 'champion' }, { key: 'noSuchControl', enabled: 1 },
      { key: 'godsPlayDices', enabled: false, value: -2 }],
    b: [{ key: 'elementalArmor', enabled: false, value: false }],
    global: [{ key: 'nodeAura', enabled: true, value: 'chaos' }, { key: 'blazingEyes', enabled: true,
      value: 14 }, { key: 'noSuchGlobal', enabled: true, value: 'x' }],
  });
  assertEqual(read('__removed'), 0, 'a matrix state every control offers is not discarded');
  assertEqual(JSON.stringify([kept.a.map(row => row.key), kept.global.map(row => row.key)]),
    JSON.stringify([['level', 'godsPlayDices'], ['nodeAura', 'blazingEyes']]),
    'the matrix restore drops a row whose key no def names and keeps the others');
  state.version = 'mom_1.31';
  for (const [key, value, label] of [['doomGaze', 4, 'Doom Gaze'], ['charmed', true, 'Charmed']]) {
    haltsOn({ a: [{ key, enabled: true, value }] }, new RegExp('separate ' + label + ' control'),
      `an active obsolete ${label} control`);
    const inactive = restore({ a: [{ key, enabled: false, value }] });
    assertEqual(inactive.a.length, 0, `a disabled obsolete ${label} row is dropped`);
  }
  const emptyObsolete = restore({ b: [{ key: 'doomGaze', enabled: true, value: 0 },
    { key: 'charmed', enabled: true, value: false }],
    a: [{ key: 'heroExtra_charmed', enabled: true, value: '1' }] });
  assertEqual(emptyObsolete.b.length, 0, 'inactive obsolete matrix controls are dropped');
  assertEqual(emptyObsolete.a[0].key, 'heroExtra_charmed', 'the native Charmed talent row survives restore');
  const migrated = restore({ a: [{ key: 'level', enabled: true, value: 'champion' }] });
  assertEqual(migrated.a.find(row => row.key === 'level').value, 'elite',
    'a MoM 1.31 restore checks the level after its retired-level migration');

  vm.runInContext('matrixPropertyState = ' + JSON.stringify({ a: [], b: [],
    global: [{ key: 'chaosSurge', enabled: true, value: -1 }], _seeded: true }) + ';', context);
  assert(haltsWith(() => read('saveMatrixPropertyState()'), /The matrix state names 1 value/),
    'a save halts on a value its control does not offer');

  const entry = read('(function (box, key, text) { return matrixNumberEntry(matrixPropertyDef(box, key), text); })');
  state.version = 'com2_warlord_1.5.12.9';
  for (const [box, key, text, expected] of [
    ['global', 'chaosSurge', '99', 99], ['global', 'chaosSurge', '100', null],
    ['global', 'rangedDist', '0', null], ['global', 'rangedDist', '', null],
    ['a', 'damageTaken', '2.5', null], ['a', 'damageTaken', ' 12 ', 12],
    ['b', 'godsPlayDices', '-2', -2], ['b', 'godsPlayDices', '-3', null],
    ['a', 'enchantment_holyBonus', '-50', -50], ['a', 'enchantment_holyBonus', '51', null],
  ]) {
    assertEqual(entry(box, key, text), expected,
      `the matrix number field's entry '${text}' for ${box} ${key} states ${expected}`);
  }
  vm.runInContext('localStorage.getItem = () => null; localStorage.removeItem = () => {};', context);
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);
}

// U02: the matrix's globals are offered, read and drawn by the card's version rule
// (`globalEnchantmentAllowedForVersion`), not by a matrix-only flag. Every def in every version, with
// a saved enabled row stating the def's active value:
//   - the candidate list offers the key exactly where the rule allows it (ranged mode, so the
//     `rangedOnly` row is not filtered by mode);
//   - the reader returns the row's value where allowed and the off value elsewhere;
//   - the row is drawn exactly where allowed (`matrixPropertyRowShown`);
//   - the globals object the matrix projects is already what `applyGlobalVersionGating` makes of it,
//     so the card's clearing pass would change nothing.
// Then the restoration policy: a saved row for a withheld global survives the load unchanged and
// is read again once a version offering it is active; a reader asked for an unknown key halts.
function runMatrixGlobalAvailabilityChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const defs = read('MATRIX_GLOBAL_DEFS');
  const allowed = read('globalEnchantmentAllowedForVersion');
  const activeValue = def => (def.type === 'bool' ? true
    : def.type === 'select' ? def.options[1][0] : def.key === 'rangedDist' ? 3 : 2);
  const savedRows = defs.map(def => ({ key: def.key, enabled: true, value: activeValue(def) }));
  vm.runInContext('matrixPropertyState = ' + JSON.stringify({
    a: [], b: [], global: savedRows, _seeded: true }) + ';', context);
  vm.runInContext("activeMatrixMode = 'ranged';", context);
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
    const globals = read('matrixGlobalsForSide')('a', 'ranged', version);
    const gated = read('applyGlobalVersionGating')(globals);
    if (JSON.stringify(globals) !== JSON.stringify(gated)) {
      throw new Error(`the matrix globals for ${version} carry a value the card's gating clears — `
        + firstDifferingFields(globals, gated).join('; '));
    }
  }
  // The live set of withheld cells, named so a rule change says which cell moved.
  assertEqual(withheld.sort().join(' '), [
    'blazingEyes@com_6.08', 'blazingEyes@mom_1.31', 'blazingEyes@mom_cp_1.60.00',
    'chaosConjunction@com_6.08', 'chaosConjunction@mom_1.31', 'chaosConjunction@mom_cp_1.60.00',
    'chaosSurge@mom_1.31', 'chaosSurgeHeld@com2_1.05.11', 'chaosSurgeHeld@com2_warlord_1.5.12.9',
    'chaosSurgeHeld@com_6.08', 'chaosSurgeHeld@mom_cp_1.60.00',
    'cloudOfShadow@com2_1.05.11', 'cloudOfShadow@com2_warlord_1.5.12.9', 'cloudOfShadow@com_6.08',
    'cloudOfShadow@mom_cp_1.60.00', 'heavenlyLight@mom_cp_1.60.00',
    'hurricane@com2_1.05.11', 'hurricane@com_6.08', 'hurricane@mom_1.31', 'hurricane@mom_cp_1.60.00',
    'poxHost@com2_1.05.11', 'poxHost@com_6.08', 'poxHost@mom_1.31', 'poxHost@mom_cp_1.60.00',
    'realmWard@com2_1.05.11', 'realmWard@com2_warlord_1.5.12.9', 'realmWard@mom_1.31',
    'realmWard@mom_cp_1.60.00', 'spellWard@com_6.08', 'spellWard@mom_1.31',
    'spellWard@mom_cp_1.60.00',
    'trueLight@com2_1.05.11', 'trueLight@com_6.08',
  ].join(' '), 'the matrix withholds exactly the global/version cells the card rule withholds');

  vm.runInContext(`localStorage.getItem = () => ${JSON.stringify(JSON.stringify({
    a: [], b: [], global: [{ key: 'hurricane', enabled: true, value: true }], _seeded: true,
  }))};`, context);
  const restored = read('loadMatrixPropertyStateFromStorage()');
  assertEqual(JSON.stringify(restored.global),
    JSON.stringify([{ key: 'hurricane', enabled: true, value: true }]),
    'a saved row for a global some versions withhold is restored unchanged');
  vm.runInContext('matrixPropertyState = ' + JSON.stringify(restored) + ';', context);
  state.version = 'mom_1.31';
  assertEqual(read("matrixGlobalValue('hurricane')"), false,
    'the restored Hurricane row reads off under a version withholding it');
  state.version = 'com2_warlord_1.5.12.9';
  assertEqual(read("matrixGlobalValue('hurricane')"), true,
    'the restored Hurricane row reads on again under Warlord');
  let unknownKeyHalted = false;
  try { read("matrixGlobalValue('cityPosition')"); } catch (err) { unknownKeyHalted = true; }
  assert(unknownKeyHalted, 'the matrix global reader halts on a key no global def names');
  // F474: the Strategic defender row is stored exactly while the matrix states a city, at card
  // B's side when it appears, and a save drops it once no city is stated.
  const syncedStrategic = globalRows => {
    vm.runInContext('matrixPropertyState = ' + JSON.stringify({
      a: [], b: [], global: globalRows, _seeded: true }) + '; saveMatrixPropertyState();', context);
    return JSON.stringify(read("matrixPropertyRow('global', 'strategicDefender')"));
  };
  state.version = 'mom_1.31';
  assertEqual(syncedStrategic([{ key: 'strategicDefender', enabled: true, value: 'a' }]), 'null',
    'a Strategic defender row with no city stated is dropped');
  assertEqual(syncedStrategic([{ key: 'realmWard', enabled: true, value: 'chaos' }]), 'null',
    'a city enchantment the version withholds states no city for the Strategic defender row');
  assertEqual(syncedStrategic([{ key: 'cityWalls', enabled: true, value: 'intact' }]),
    JSON.stringify({ key: 'strategicDefender', enabled: true, value: 'b' }),
    'city walls bring the Strategic defender row, at card B\'s side');
  vm.runInContext('localStorage.getItem = () => null;', context);
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);
  vm.runInContext("activeMatrixMode = 'melee';", context);
}

// F339: Blazing Eyes / Chaos Embrace left the unit card for the globals-frame holder count
// `blazingEyes`. Three headless halves of that move, in this family because it already owns the
// matrix reader's context; the page restore itself (`applyState`) needs a page and is not run here.
//   1. A matrix global row states the same card state and globals as a fixture's top-level count.
//   2. A saved matrix state carrying the retired side rows migrates to one global holder.
//   3. A saved page state or share link carrying the retired card ids migrates the same way
//      (`migrateRetiredBlazingEyesMarks`, `ui_state.js`, loaded alone: it reads no other symbol).
function runBlazingEyesGlobalChecks(context, state) {
  const read = expression => evalInContext(context, expression);
  const version = 'com2_warlord_1.5.12.9';
  state.version = version;
  const unit = Object.values(read('VERSION_DATA')[version])
    .find(record => record.name === 'Chaos Spawn');
  assert(!!unit, `${version} ships the Chaos Spawn roster record this check names`);
  vm.runInContext('matrixPropertyState = ' + JSON.stringify({
    a: [], b: [], global: [{ key: 'blazingEyes', enabled: true, value: 2 }], _seeded: true,
  }) + ';', context);
  const fromMatrix = read(`(function (prefix, unit, version) {
    return {
      state: matrixRosterCardState(prefix, unit, matrixEnchantmentRows(prefix), version),
      blazingEyes: matrixGlobalsForSide(prefix, 'melee', version).blazingEyes,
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
  // global in every version, is `runMatrixGlobalAvailabilityChecks` below.
  state.version = 'com_6.08';
  assertEqual(read("matrixGlobalValue('blazingEyes')"), 0,
    'a DOS matrix reads no Blazing Eyes holder from a saved global row');
  state.version = version;

  vm.runInContext(`localStorage.getItem = () => ${JSON.stringify(JSON.stringify({
    a: [{ key: 'chaosEmbrace', enabled: true, value: true }, { key: 'haste', enabled: true, value: true }],
    b: [{ key: 'blazingEyes', enabled: false, value: true }], global: [], _seeded: true,
  }))};`, context);
  const migrated = read('loadMatrixPropertyStateFromStorage()');
  assertEqual(JSON.stringify(migrated.global), JSON.stringify([{ key: 'blazingEyes', enabled: true, value: 1 }]),
    'a saved matrix state with a ticked Chaos Embrace side row migrates to one global holder');
  assertEqual(JSON.stringify(migrated.a.map(row => row.key)), JSON.stringify(['haste']),
    'the migration drops the retired side rows and keeps the others');
  assertEqual(migrated.b.length, 0, 'the retired defender row is dropped as well');
  vm.runInContext('localStorage.getItem = () => null;', context);
  vm.runInContext('matrixPropertyState = { a: [], b: [], global: [], _seeded: true };', context);

  // The page source alone, with the two core version predicates its migrations read.
  const pageContext = vm.createContext({ isDOSVersion: read('isDOSVersion'),
    isMoM131Version: read('isMoM131Version') });
  vm.runInContext(fs.readFileSync(path.join(repoRoot, 'Calculator', 'ui_state.js'), 'utf8'),
    pageContext, { filename: 'Calculator/ui_state.js' });
  const migrateIds = ids => JSON.stringify(
    evalInContext(pageContext, 'migrateRetiredBlazingEyesMarks')(ids));
  assertEqual(migrateIds({ aAbil_blazingEyes: true, bAbil_blazingEyes: false, x: 1 }),
    JSON.stringify({ x: 1, blazingEyes: '1' }),
    'a saved state with a ticked Blazing Eyes card migrates to one holder');
  assertEqual(migrateIds({ bAbil_chaosEmbrace: false }), JSON.stringify({ blazingEyes: '0' }),
    'a saved state with only unticked retired ids migrates to none');
  assertEqual(migrateIds({ aAbil_chaosEmbrace: true, blazingEyes: '3' }),
    JSON.stringify({ blazingEyes: '3' }), 'a payload already carrying the count keeps it');
  assertEqual(migrateIds({ y: 2 }), JSON.stringify({ y: 2 }),
    'a state carrying no retired id is untouched');

  // F429's retired card `City walls` values and card city enchantments (`ui_state.js`).
  const migrateWith = name => ids => {
    const copy = { ...ids };
    const added = evalInContext(pageContext, name)(copy);
    return JSON.stringify({ ...copy, ...added });
  };
  const walls = migrateWith('migrateRetiredCityWalls');
  assertEqual(walls({ bCityWalls: '3', x: 1 }),
    JSON.stringify({ x: 1, bCityPosition: 'wall', cityWalls: 'intact' }),
    'an old +3 card stands on a wall square, and the walls are intact');
  assertEqual(walls({ aCityWalls: '1', bCityWalls: 'none' }),
    JSON.stringify({ aCityPosition: 'wall', bCityPosition: 'outside', cityWalls: 'damaged' }),
    'an old +1 card stands on a wall square of damaged walls, and an old none card outside');
  assertEqual(walls({ aCityWalls: '1', bCityWalls: '3' }),
    JSON.stringify({ aCityPosition: 'wall', bCityPosition: 'wall', cityWalls: 'intact' }),
    'old +1 and +3 cards resolve to intact walls');
  assertEqual(walls({ cityWalls: '3' }), JSON.stringify({ bCityPosition: 'wall', cityWalls: 'intact' }),
    'the older global select was card B\'s');
  assertEqual(walls({ cityWalls: 'damaged', aCityPosition: 'inner' }),
    JSON.stringify({ cityWalls: 'damaged', aCityPosition: 'inner' }),
    'a payload carrying the current ids is untouched');
  assert(haltsWith(() => evalInContext(pageContext, 'migrateRetiredCityWalls')({ bCityWalls: '2' }),
    /cityWalls='2'/), 'a value the retired select never offered halts');
  const marks = migrateWith('migrateRetiredCityEnchantmentMarks');
  assertEqual(marks({ aAbil_spellWard: 'chaos', bAbil_spellWard: 'life', aAbil_heavenlyLight: true }),
    JSON.stringify({ spellWard: 'life', heavenlyLight: true }),
    'card city enchantments become the globals, card B\'s ward first');
  assertEqual(marks({ aAbil_realmWard: 'none', spellWard: 'death', bAbil_spellWard: 'life' }),
    JSON.stringify({ spellWard: 'death' }), 'a payload carrying the global keeps it');

  // F410's DOS To hit, DOS To block and MoM 1.31 Chaos Surge migrations (`ui_state.js`), over a
  // merged map, the blob's own map and the version's defaults.
  const chance = (ids, version, defaults = { aToHitMod: '0', bToHitMod: '0', aToBlkMod: '0',
    bToBlkMod: '0', chaosSurge: '0', chaosSurgeHeld: false }) => JSON.stringify(
    evalInContext(pageContext, 'migrateRetiredDosChanceControls')({ ...defaults, ...ids }, ids,
      defaults, version));
  const base131 = { aToHitMod: '0', bToHitMod: '0', aToBlkMod: '0', bToBlkMod: '0',
    chaosSurge: '0', chaosSurgeHeld: false };
  assertEqual(chance({ aToHitMod: '20', aToHitRtbMod: '20' }, 'mom_1.31'),
    JSON.stringify({ ...base131, aToHitMod: '20' }), 'equal DOS To hit values migrate to one');
  assert(haltsWith(() => chance({ aToHitMod: '20', aToHitRtbMod: '40' }, 'mom_1.31'),
    /To hit melee 20 and To hit rng\/thr\/breath 40 differ/), 'unequal DOS To hit values halt');
  for (const version of ['mom_1.31', 'com_6.08']) {
    assertEqual(chance({ bToHitMod: '20' }, version), JSON.stringify({ ...base131, bToHitMod: '20' }),
      `${version}: a state stating only a non-default To hit (the current shape) passes unchanged`);
  }
  assertEqual(chance({ aToHitRtbMod: '40' }, 'com2_1.05.11'), JSON.stringify(base131),
    'off the DOS versions the retired control is dropped');
  assertEqual(chance({ aToBlkMod: '0' }, 'mom_1.31'), JSON.stringify(base131),
    'a DOS To block of 0 is dropped');
  assert(haltsWith(() => chance({ bToBlkMod: '20' }, 'mom_cp_1.60.00'), /To block 20/),
    'a DOS To block other than 0 halts');
  assertEqual(chance({ aToBlkMod: '20' }, 'com2_1.05.11'),
    JSON.stringify({ ...base131, aToBlkMod: '20' }), 'the modern To Block is kept');
  assertEqual(chance({ chaosSurge: '2' }, 'mom_1.31'),
    JSON.stringify({ ...base131, chaosSurgeHeld: true }), 'a 1.31 Chaos Surge count migrates to true');
  assertEqual(chance({ chaosSurge: '2' }, 'mom_cp_1.60.00'),
    JSON.stringify({ ...base131, chaosSurge: '2' }), 'a 1.60 Chaos Surge count is kept');
}

// Whether `run` halts with a message matching `pattern`.
function haltsWith(run, pattern) {
  try {
    run();
  } catch (error) {
    return pattern.test(String((error && error.message) || error));
  }
  return false;
}

// Prepared matrix records must compose like fresh native entries, without leaking writes
// from a previous click. Comparing full views also reaches attack queries and healing tables.
function runPreparedMatrixChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const resolve = read('portResolveCards');
  const makeCache = read('dosCreatePreparationCache');
  const makeStates = read(`(function(side) {
    const version = 'mom_1.31';
    const names = ['High Men Spearmen', 'War Bears', 'Galley', 'Sprites', 'Skeletons',
      'Ghouls', 'High Men Magicians', 'Hydra'];
    const roster = rosterRecordsForVersion(version);
    const states = names.map(name => applyVersionGating(applyRosterUnit(
      presetDefaultCardState(side, version), roster.find(row => row.name === name), version), version));
    const custom = presetDefaultCardState(side, version);
    custom.identity = { ...custom.identity, baseFantastic: true, baseRace: 'Death' };
    states.push(applyVersionGating(custom, version));
    return states;
  })`);
  const signature = result => JSON.stringify({ supported: result.supported,
    unsupported: result.unsupported, a: result.a, b: result.b,
    requests: result.run && result.run.requests });
  for (const changes of [{}, { strategicDefender: 'a' }, { heavenlyLight: true },
    { cityWalls: 'damaged', wallOfFire: true, rangedCheck: true, rangedDist: 3 }]) {
    const globals = { ...handBuiltGlobals('mom_1.31'), ...changes };
    const cache = makeCache();
    cache.checkGlobals(globals);
    const attackers = makeStates('a');
    const defenders = makeStates('b');
    // Unequal off-card bonuses and wizard grants exercise restoring each side's own records.
    attackers[0].abilities.enchantment_holyBonus = 2;
    defenders[0].abilities.enchantment_resistanceToAll = 3;
    attackers[0].abilities.wraithForm = true;
    defenders[3].abilities.bless = true;
    attackers[1].abilities.crusade = true;
    defenders[1].abilities.holyArms = true;
    attackers[4].abilities.prayer = true;
    defenders[4].abilities.blackPrayer = true;
    for (const attacker of attackers) {
      for (const defender of defenders) {
        if (changes.heavenlyLight || changes.wallOfFire) {
          // City placement can enumerate many refused squares; compare the preparation frame
          // directly here, since this check owns cache composition rather than placement.
          const fresh = read('dosPrepareClick')(read('dosTranslateClick')(attacker, defender, globals));
          const prepared = cache.prepare(read('dosTranslateClick')(attacker, defender, globals, cache));
          const frame = run => JSON.stringify({ bu: run.g.BATTLE_UNIT, units: run.g._UNITS,
            globals: run.g.DGROUP, enchantments: run.g.combat_enchantments,
            holy: run.g.holy_bonus, resistance: run.g.resistance_to_all,
            leadership: run.g.leadership_bonus, unsupported: run.unsupported, requests: run.requests,
            entryRefusal: run.entryRefusal });
          assertEqual(frame(prepared), frame(fresh), 'prepared city/water frame equals native entry');
          assertEqual(frame(cache.prepare(read('dosTranslateClick')(attacker, defender, globals, cache))),
            frame(fresh), 'a repeated prepared city/water frame preserves every native field');
        } else {
          const fresh = resolve(attacker, defender, globals);
          const prepared = resolve(attacker, defender, globals, { preparationCache: cache });
          assertEqual(signature(prepared), signature(fresh), 'prepared views/requests equal the fresh click');
          assertEqual(signature(resolve(attacker, defender, globals, { preparationCache: cache })),
            signature(fresh), 'a repeated click cannot mutate its prepared records');
        }
      }
    }
    assert(cache.counts.hits > cache.counts.preparations,
      'matrix preparation is reused across opposing roster units');
    assert(haltsWith(() => resolve(attackers[0], defenders[0],
      { ...globals, rangedDist: 4 }, { preparationCache: cache }), /globals changed/),
    'a preparation cache cannot cross changed matrix globals');
  }
  const wraith = read("rosterRecordsForVersion('mom_1.31').find(row => row.name === 'Wraiths')");
  const attacker = read('applyVersionGating')(read('applyRosterUnit')(
    read('presetDefaultCardState')('a', 'mom_1.31'), wraith, 'mom_1.31'), 'mom_1.31');
  const defenders = makeStates('b').slice(0, 3);
  const globals = handBuiltGlobals('mom_1.31');
  const cache = makeCache();
  for (const defender of defenders) {
    const fresh = signature(resolve(attacker, defender, globals));
    resolve(attacker, defender, globals, { preparationCache: cache });
    assertEqual(signature(resolve(attacker, defender, globals, { preparationCache: cache })), fresh,
      'Life Steal heal tables use the actual defender resistance after prepared-record reuse');
  }
  const a = makeStates('a')[1], b = makeStates('b')[1];
  resolve(a, b, globals, { preparationCache: cache });
  const inactive = resolve(a, b, globals, { preparationCache: cache }).run.g.BATTLE_UNIT[2];
  assert(Object.isFrozen(inactive), 'cached unused battle slots are shared read-only');
  assert(haltsWith(() => read('putStated')(inactive, 'status', 0, 'probe'), /read only|read-only/),
    'the recorder refuses a write to a shared unused preparation slot');
}

function runStandalonePreparationChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const prepare = read('dosPrepareUnit');
  const context = read('dosCreatePreparationContext');
  const make = read(`(name, side) => applyVersionGating(applyRosterUnit(
    presetDefaultCardState(side, 'mom_1.31'),
    rosterRecordsForVersion('mom_1.31').find(r => r.name === name), 'mom_1.31'), 'mom_1.31')`);
  for (const strategicDefender of ['a', 'b']) {
    const globals = { ...handBuiltGlobals('mom_1.31'), strategicDefender };
    const a = make('War Bears', 'a');
    a.dmg = 1;
    a.abilities.bless = true;
    a.abilities.prayer = true;
    const b = make('High Men Spearmen', 'b');
    b.abilities.blackPrayer = true;
    const fixed = context(a, b, globals);
    for (const side of ['a', 'b']) {
      const own = side === 'a' ? a : b;
      const prepared = prepare(own, side, fixed, { trace: true });
      assert(prepared.supported, 'a standalone native preparation is supported');
      assertEqual(prepared.g.DGROUP._combat_total_unit_count, 1,
        'standalone preparation constructs exactly one actual battle unit');
      assert(Object.isFrozen(prepared.battle) && Object.isFrozen(prepared.g.unit_types_bytes),
        'prepared native records and private type bytes are immutable');
      const combined = read('dosRunClick')(read('dosTranslateClick')(a, b, globals), { trace: true });
      const native = combined.g.BATTLE_UNIT[combined.click.units[side]];
      for (const field of ['melee', 'ranged', 'defense', 'resist', 'hits', 'Cur_Figures',
        'Abilities', 'Combat_Effects', 'enchantments', 'front_figure_damage', 'damage']) {
        assertEqual(JSON.stringify(prepared.battle[field]), JSON.stringify(native[field]),
          `standalone ${side} preserves native ${field}`);
      }
      const other = make('Galley', side === 'a' ? 'b' : 'a');
      other.abilities = { ...other.abilities,
        ...(side === 'a' ? { blackPrayer: true } : { prayer: true }), mindStorm: true };
      const changed = side === 'a' ? context(a, other, globals) : context(other, b, globals);
      assertEqual(JSON.stringify(prepare(own, side, changed, { trace: true })),
        JSON.stringify(prepared), 'changing the opponent identity and unit requests preserves all preparation');
      const trace = prepared.log.filter(e => e.record === prepared.battle);
      assert(trace.some(e => e.stack.includes('Load_Battle_Unit')),
        'standalone preparation preserves the native loader trace');
      assert(trace.some(e => e.stack.includes('FUN_6C5C7')),
        'standalone preparation preserves the native repeated stat passes');
    }
  }
  const a = make('Galley', 'a'), b = make('War Bears', 'b');
  a.abilities.prayer = true;
  const globals = { ...handBuiltGlobals('mom_1.31'), heavenlyLight: true };
  const prepared = prepare(a, 'a', context(a, b, globals), { trace: true });
  assert(prepared.supported && prepared.requests.some(r => r.key === 'prayer' && r.stored),
    'Sailing in a stated city still executes preparation and combat requests');
  assertEqual(prepared.g.DGROUP.g_9284, 1, 'Sailing never suppresses the fixed preparation city');
  assert(prepared.entry.battle.Combat_Effects === 0
    && prepared.requests.length > 0 && Object.isFrozen(prepared.entry.battle),
  'the immutable participation snapshot precedes the combat requests');
  const ordinary = make('War Bears', 'a');
  ordinary.abilities.blackSleep = true;
  const sleeping = prepare(ordinary, 'a', context(ordinary, b, handBuiltGlobals('mom_1.31')));
  assert(sleeping.entry.battle.Combat_Effects !== sleeping.battle.Combat_Effects,
    'participation reads the loaded record rather than a later landed combat curse');
  for (const [side, fantastic] of [['a', false], ['b', false], ['a', true], ['b', true]]) {
    const own = read('presetDefaultCardState')(side, 'mom_1.31');
    own.identity = { ...own.identity, baseFantastic: fantastic,
      baseRace: fantastic ? 'Death' : 'High Men' };
    const fixed = context(own, own, handBuiltGlobals('mom_1.31'));
    const custom = prepare(own, side, fixed, { trace: true });
    for (const name of ['Skeletons', 'Ghouls']) {
      const other = make(name, side === 'a' ? 'b' : 'a');
      const changed = side === 'a'
        ? context(own, other, handBuiltGlobals('mom_1.31'))
        : context(other, own, handBuiltGlobals('mom_1.31'));
      assertEqual(JSON.stringify(prepare(own, side, changed, { trace: true })), JSON.stringify(custom),
        'custom identity and private type bytes remain stable beside either candidate roster row');
    }
  }
}

function runCardStateProjectionChecks(ctx) {
  // `const` declarations in a vm script live in the context's lexical scope, not on the context
  // object, so every symbol below is read by evaluating its name.
  const read = expression => evalInContext(ctx, expression);
  const portResolveCards = read('portResolveCards');
  const dosTranslateClick = read('dosTranslateClick');

  const migrateSpecial = read('migrateRetiredDosSpecialIds');
  for (const [id, value, label] of [['aAbil_doomGaze', '4', 'Doom Gaze'],
    ['bAbil_charmed', true, 'Charmed']]) {
    assert(haltsWith(() => migrateSpecial({ [id]: value, aDosSpecial: '0' }, 'mom_1.31'),
      new RegExp('separate ' + label + ' control')),
    `an obsolete active saved ${label} halts even beside an explicit native special block`);
  }
  const inactiveSpecial = migrateSpecial({ aAbil_doomGaze: '0', bAbil_charmed: false,
    bHeroExtra_charmed: '1', aRtbType: 'gaze_multiple', aRtb: '4' }, 'mom_1.31');
  assert(!('aAbil_doomGaze' in inactiveSpecial) && !('bAbil_charmed' in inactiveSpecial),
    'inactive obsolete saved card controls are dropped');
  assertEqual(inactiveSpecial.bHeroExtra_charmed, '1', 'the native saved Charmed talent is retained');
  assertEqual(`${inactiveSpecial.aRtbType}/${inactiveSpecial.aRtb}`, 'gaze_multiple/4',
    'the native saved Multiple Gaze attack is retained');
  assertEqual(migrateSpecial({ bAbil_charmed: true }, 'mom_cp_1.60.00').bAbil_charmed, true,
    'the 1.31 Charmed retirement preserves the other MoM build');

  // The symbols the translation reads, named individually so a partial regression says which.
  for (const symbol of ['abilityUiDefs', 'modernAttackRecord', 'abilityVersionGated',
    'subgroupAllowedForVersion', 'globalEnchantmentAllowedForVersion', 'versionGatedClearedValue',
    'portResolveCards', 'dosTranslateClick']) {
    assertEqual(read(`typeof ${symbol}`), 'function',
      `${symbol} is callable in the core context (data-scope="core")`);
  }
  const modernSpecialKeys = read('MODERN_SPECIAL_FIELDS').map(([key]) => key);
  const cardState = (prefix, overrides = {}) => ({
    ...handBuiltCardState(prefix, modernSpecialKeys), ...overrides,
  });

  // Every version either executes the click or names why not, and MoM 1.31 executes this one.
  for (const version of read('ENGINE_VERSIONS')) {
    const click = portResolveCards(cardState('a'), cardState('b'), handBuiltGlobals(version));
    if (version === 'mom_1.31') {
      assertEqual(click.supported, true, 'a plain custom click is inside the MoM 1.31 support table');
      assertEqual(click.a.hp, 4, "the published attacker carries the card's hit points");
      assertEqual(click.b.def, 4, 'side b translates and publishes as well as side a');
    } else {
      assertEqual(click.supported, false, `${version} has no support table yet`);
      assertEqual(JSON.stringify(click.unsupported), JSON.stringify([`${version} is not ported yet`]),
        `${version}'s click names the version as the unsupported input`);
    }
  }

  // Content, not just shape: each stated value lands in the engine field the translation names.
  const stated = cardState('a', {
    atk: '5', def: '3', res: '7', hp: '9', figs: '4', rtbType: 'missile', rtb: '2',
    toHitMod: '30', level: 'veteran', weapon: 'mithril', dmg: '3',
    identity: { templateId: null, heroTypeId: null, isHero: false, baseRace: 'Nature',
      baseFantastic: true, specialUnit: 'none' },
  });
  const translation = dosTranslateClick(stated, cardState('b'), handBuiltGlobals('mom_1.31'));
  assertEqual(translation.supported, true, 'the stated card is inside the MoM 1.31 support table');
  const unit = translation.g._UNITS[0];
  const row = translation.g.unit_types[unit.type];
  // A custom card overwrites a shipped row on its side of Magic Spirit's (0x9A), by its Fantastic
  // control (CLAUDE.md, *Rulings*), and never the other card's row.
  assertEqual(unit.type, 165, "side a's Fantastic custom card is on the Skeletons row");
  assertEqual(translation.g._UNITS[1].type, 87, "side b's non-Fantastic custom card is on a Settlers row");
  const beside = dosTranslateClick(cardState('a'), cardState('b'), handBuiltGlobals('mom_1.31'));
  assertEqual(`${beside.g._UNITS[0].type}/${beside.g._UNITS[1].type}`, '44/87',
    'two non-Fantastic cards take the two Settlers rows');
  const fantastic = (prefix) => cardState(prefix, {
    identity: { ...cardState(prefix).identity, baseRace: 'Death', baseFantastic: true },
  });
  const skeletons = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Skeletons' }, {})");
  const taken = dosTranslateClick(skeletons.a, fantastic('b'), handBuiltGlobals('mom_1.31'));
  assertEqual(`${taken.g._UNITS[0].type}/${taken.g._UNITS[1].type}`, '165/166',
    "side b's Fantastic custom card keeps its row when side a's roster card is on the other");
  const swapped = dosTranslateClick(fantastic('a'), { ...skeletons.a }, handBuiltGlobals('mom_1.31'));
  assertEqual(`${swapped.g._UNITS[0].type}/${swapped.g._UNITS[1].type}`, '166/165',
    "side a's Fantastic custom card takes the other row when side b's roster card is on its own");
  assertEqual(JSON.stringify(Array.from(swapped.g.unit_types_bytes.subarray(165 * 0x24, 166 * 0x24))),
    JSON.stringify(read('MOM131_UNIT_TYPES')[165].bytes), "the roster card's row keeps its own bytes");
  for (const [field, expected] of [['Melee', 5], ['Defense', 3], ['Resist', 7], ['Hits', 9],
    ['Figures', 4], ['Ranged', 2], ['ranged_type', 20], ['To_Hit', 3], ['race', 16],
    ['Abilities', 0x0001]]) {
    assertEqual(row[field], expected, `the stated card's unit_types.${field}`);
  }
  assertEqual(unit.Level, 2, 'Veteran states _UNITS.Level 2');
  assertEqual(unit.XP, 60, "Veteran states _UNITS.XP 60, its band's least (TBL_Experience[2])");
  assertEqual(unit.mutations, 2, 'Mithril states weapon quality 2 in _UNITS.mutations');
  assertEqual(unit.Damage, 0, 'the unit enters the combat undamaged');
  assertEqual(translation.clickDamage.a, 3, 'Damage Taken is the damage at the click');
  assertEqual(unit.owner_idx, 0, "card a is player 0's unit");
  assertEqual(translation.g._UNITS[1].owner_idx, 1, "card b is player 1's unit");

  // The support table: an input outside it is listed, not thrown.
  const refused = (overrides, globals, pattern, what) => {
    const click = portResolveCards(cardState('a', overrides), cardState('b'),
      { ...handBuiltGlobals('mom_1.31'), ...globals });
    assert(!click.supported && click.unsupported.some(reason => pattern.test(reason)),
      `${what} is unsupported and named (${JSON.stringify(click.unsupported)})`);
  };
  refused({ unstatableInputs: ['To block modifier 70'] }, {},
    /Attacker: To block modifier 70: no DOS card states it/,
    'a fixture input no DOS card states');
  // Player 0 is card a's side; 1.31 reads its Chaos Surge byte for both sides' units.
  const surge = dosTranslateClick(cardState('a'), cardState('b'),
    { ...handBuiltGlobals('mom_1.31'), chaosSurgeHeld: true });
  assertEqual(`${surge.g.players[0].Globals[0x0A]}/${surge.g.players[1].Globals[0x0A]}`, '1/0',
    "Player 0 holds Chaos Surge states player 0's Globals[OE_CHAOS_SURGE] alone");
  refused({ identity: { ...cardState('a').identity, isHero: true } }, {},
    /hero: no predefined native hero type/, 'a custom hero without a native template');
  refused({}, { hurricane: true }, /Globals: hurricane/, 'a global the port does not execute');
  // A globals-frame combat enchantment is cast by player 0, card a's wizard (CLAUDE.md,
  // *Rulings*): the store takes the odd byte when that player is not the attacker (131:0x827DB).
  for (const [defender, slots] of [['b', '1/0'], ['a', '0/1']]) {
    const lit = portResolveCards(cardState('a'), cardState('b'),
      { ...handBuiltGlobals('mom_1.31'), trueLight: true, strategicDefender: defender });
    assertEqual(`${lit.run.g.combat_enchantments.CE[0]}/${lit.run.g.combat_enchantments.CE[1]}`,
      slots, `True Light with card ${defender} the strategic defender fills player 0's byte`);
  }
  refused({ hp: '200' }, {}, /Hits 200 does not fit/, 'a value the engine byte cannot hold');
  // Damage Taken is the damage at the click (CLAUDE.md, *Rulings*): the unit loads undamaged, the
  // preparation passes' Regeneration heal (`Battle_Unit_Heal`, 131:0x6CB4D) finds nothing to
  // heal, and `BU_ApplyDamage` then applies the card's damage.
  const hydra = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Hydra' }, {})");
  const hydraClick = portResolveCards({ ...hydra.a, dmg: '89' }, cardState('b'),
    handBuiltGlobals('mom_1.31'), { trace: true });
  assertEqual(hydraClick.supported, true, 'a regenerating unit at maximum HP - 1 is executed');
  assertEqual(hydraClick.run.g._UNITS[0].Damage, 0, 'the unit enters the combat undamaged');
  const hydraBu = hydraClick.run.g.BATTLE_UNIT[0];
  assertEqual(`${hydraBu.Cur_Figures}/${hydraBu.front_figure_damage}/${hydraClick.a.dmg}`, '1/9/89',
    "the record holds the card's Damage Taken at the click: one figure with 1 hit point");
  assertEqual(hydraClick.run.log.filter(entry => entry.record === hydraBu && entry.field === 'damage'
    && entry.index === 0 && entry.before !== entry.after)
    .map(entry => `${entry.site} ${entry.before}>${entry.after}`).join(),
  'BU_ApplyDamage@mom131:0x8743F 0>89', 'the one damage write is the ported BU_ApplyDamage');
  refused({ figs: '2', hp: '5', dmg: '10' }, {}, /Attacker: Damage Taken 10 leaves no figure standing/,
    'Damage Taken of the whole unit');
  refused({ figs: '9', hp: '30', dmg: '201' }, {}, /Damage Taken 201 is more than the 200/,
    "Damage Taken beyond the battle record's damage byte");
  // The innate controls state the row's bits; a roster card's controls must agree with its row.
  const innate = dosTranslateClick(cardState('a', { abilities: { ...cardState('a').abilities,
    firstStrike: true, magicImmunity: true, largeShield: true, undead: true } }), cardState('b'),
  handBuiltGlobals('mom_1.31'));
  assertEqual(innate.supported, true, 'innate ability controls are inside the support table');
  const innateRow = innate.g.unit_types[innate.g._UNITS[0].type];
  assertEqual(innateRow.attack_attributes, 0x0002, 'First Strike states attack_attributes 0x0002');
  assertEqual(innateRow.Attribs_1, 0x0020, 'Magic Immunity states Attribs_1 0x0020');
  assertEqual(innateRow.Abilities, 0x0002, 'Large Shield states Abilities 0x0002');
  assertEqual(innate.g._UNITS[0].mutations, 0x20, 'Undead states _UNITS.mutations 0x20');
  const paladins = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Paladins' }, {})");
  const unmarked = portResolveCards({ ...paladins.a, abilities: { ...paladins.a.abilities,
    firstStrike: false } }, cardState('b'), handBuiltGlobals('mom_1.31'));
  assert(!unmarked.supported && unmarked.unsupported.some(r => /differs from the Paladins row's/.test(r)),
    'a roster card whose innate controls differ from its row is unsupported and named');
  const bears = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'War Bears' }, {})");
  assertEqual(portResolveCards(bears.a, cardState('b'), handBuiltGlobals('mom_1.31')).supported,
    true, 'a roster row inside the support table is executed');
  const edited = portResolveCards({ ...bears.a, atk: '9' }, cardState('b'),
    handBuiltGlobals('mom_1.31'));
  assert(!edited.supported && edited.unsupported.some(r => /Melee 9 differs/.test(r)),
    'a roster card whose numbers differ from its row is unsupported and named');

  // Fail-loud: a value outside what its control offers halts rather than reading as unsupported.
  assert(haltsWith(() => portResolveCards(cardState('a', { toBlkMod: '70' }), cardState('b'),
    handBuiltGlobals('mom_1.31')), /To block 70, which no DOS card offers/),
  'a DOS To block other than the 0 the gating pass states halts');
  assert(haltsWith(() => portResolveCards(cardState('a', { level: 'legendary' }), cardState('b'),
    handBuiltGlobals('mom_1.31')), /level "legendary"/), 'an unknown level halts');
  const broken = handBuiltGlobals('mom_1.31');
  delete broken.version;
  assert(haltsWith(() => portResolveCards(cardState('a'), cardState('b'), broken), /no version/),
    'globals stating no version halt');

  runMatrixRosterParityChecks();
  runPreparedMatrixChecks(ctx);
  runStandalonePreparationChecks(ctx);
}

module.exports = { runCardStateProjectionChecks };
