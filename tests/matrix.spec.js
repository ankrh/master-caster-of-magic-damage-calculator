// The matrix view's own surfaces: its drawers, and the property list it
// assembles itself from the version select (`data-scope="page"`, so no Node
// context reaches it).
const path = require('path');
const { pathToFileURL } = require('url');
const { test, expect } = require('@playwright/test');
const { expectNoConsoleErrors, openCalculator, gameVersions, versionEnabled } = require('./helpers');

// --- Matrix drawers ---
const MATRIX_ROSTER_LIMIT = 40;

test('a calculating matrix greys the one shown under a progress bar and renders once', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await openCalculator(page);
  const report = await page.evaluate(async () => {
    const originalRows = predefinedMatrixUnitRows;
    predefinedMatrixUnitRows = (...args) => originalRows(...args)
      .slice(0, 16);
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 1 });
    const options = matrixCombatOptions;
    matrixCombatOptions = mode => ({ ...options(mode), exactTimeoutMs: 0 });
    const modal = document.getElementById('matrixModal');
    modal.classList.add('is-open');
    const frame = document.getElementById('matrixFrame');
    const wrap = document.getElementById('matrixTableWrap');
    const label = frame.querySelector('.matrix-progress-label');
    const exportBtn = document.getElementById('matrixExportCsv');
    let renders = 0;
    const observations = [];
    const record = () => observations.push({ label: label.textContent,
      calculating: frame.classList.contains('is-calculating'), table: wrap.querySelector('table') });
    const tableObserver = new MutationObserver(records => {
      for (const r of records) renders += [...r.addedNodes].filter(n => n.nodeName === 'TABLE').length;
    });
    tableObserver.observe(wrap, { childList: true });
    const labelObserver = new MutationObserver(record);
    labelObserver.observe(label, { childList: true, characterData: true, subtree: true });
    // The point a stale cell occupies answers the overlay, not the cell.
    const staleCellHit = () => {
      const cell = wrap.querySelector('tbody td');
      const rect = cell.getBoundingClientRect();
      return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        === cell;
    };
    const run = async () => {
      observations.length = 0;
      renders = 0;
      const shown = wrap.querySelector('table');
      const pending = renderMatrixSnapshot();
      const during = { calculating: frame.classList.contains('is-calculating'),
        exportDisabled: exportBtn.disabled, kept: wrap.querySelector('table') === shown,
        cellHit: shown ? staleCellHit() : null };
      const result = await pending;
      return { result, during, renders, observations: observations.map(o =>
        ({ label: o.label, calculating: o.calculating, kept: o.table === shown })),
        after: { calculating: frame.classList.contains('is-calculating'),
          exportDisabled: exportBtn.disabled, cellHit: staleCellHit() } };
    };
    const first = await run();
    const second = await run();
    // A calculation cancelled by one that is not a snapshot restores the matrix shown.
    const shown = wrap.querySelector('table');
    const cancelled = renderMatrixSnapshot();
    await buildMatrixCache({}, {}, 'melee');
    const cancel = { result: await cancelled, kept: wrap.querySelector('table') !== null,
      calculating: frame.classList.contains('is-calculating'), exportDisabled: exportBtn.disabled };
    // A failed calculation leaves the matrix greyed with its error.
    const originalEngine = dosEngineModule;
    dosEngineModule = () => Promise.reject(new Error('probe failure'));
    let failedWith = null;
    try { await renderMatrixSnapshot(); } catch (error) { failedWith = error.message; }
    dosEngineModule = originalEngine;
    const failure = { failedWith, failed: frame.classList.contains('is-failed'), label: label.textContent,
      exportDisabled: exportBtn.disabled, cellHit: staleCellHit() };
    const recovered = await run();
    tableObserver.disconnect();
    labelObserver.disconnect();
    return { first, second, cancel, failure, recovered, timing: matrixDisplayTiming };
  });
  const partial = runReport => runReport.observations.find(o => {
    const completed = Number(o.label.match(/^(\d+) \/ 289 cells$/)?.[1]);
    return o.calculating && completed > 0 && completed < 289;
  });
  // The first calculation has no matrix to grey: the progress bar is over an empty frame.
  expect(report.first.during.calculating).toBe(true);
  expect(report.first.during.exportDisabled).toBe(true);
  expect(report.first.observations[0].label).toBe('Preparing units…');
  expect(partial(report.first)).toBeDefined();
  expect(report.first.result).toBe(true);
  expect(report.first.renders).toBe(1);
  expect(report.first.after).toEqual({ calculating: false, exportDisabled: false, cellHit: true });
  // A later calculation keeps the matrix shown, greyed, until the new one replaces it once.
  expect(report.second.during).toEqual({ calculating: true, exportDisabled: true, kept: true,
    cellHit: false });
  expect(partial(report.second).kept).toBe(true);
  expect(report.second.renders).toBe(1);
  expect(report.second.after).toEqual({ calculating: false, exportDisabled: false, cellHit: true });
  expect(report.cancel).toEqual({ result: false, kept: true, calculating: false,
    exportDisabled: false });
  expect(report.failure).toEqual({ failedWith: 'probe failure', failed: true,
    label: 'Matrix calculation failed: probe failure', exportDisabled: true, cellHit: false });
  expect(report.recovered.result).toBe(true);
  expect(report.recovered.after).toEqual({ calculating: false, exportDisabled: false, cellHit: true });
  expect(report.timing.completeMs).toBeGreaterThan(0);
  expectNoConsoleErrors(errors);
});

// The deadline is the matrix's fixed constant; a saved state from a build that let the user set it
// still restores, its retired key ignored.
test('matrix deadline fallback is repeatable, marked and fixed', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await openCalculator(page);
  const report = await page.evaluate(async () => {
    const originalRows = predefinedMatrixUnitRows;
    predefinedMatrixUnitRows = (...args) => originalRows(...args).filter(row => /High Men (Spearmen|Swordsmen)/.test(row.label));
    Object.defineProperty(navigator, 'hardwareConcurrency', {value:2});
    const options = matrixCombatOptions;
    const fixedDeadline = options('melee').exactTimeoutMs;
    matrixCombatOptions = mode => ({ ...options(mode), exactTimeoutMs: 0 });
    const first = await buildMatrixCache({}, {}, 'melee');
    const second = await buildMatrixCache({}, {}, 'melee');
    matrixCache = first;
    renderMatrixTable();
    const marks = document.querySelectorAll('.matrix-cell-sampled').length;
    const csv = buildMatrixCsv();
    matrixCombatOptions = mode => ({ ...options(mode), exactTimeoutMs: 60000 });
    const exact = await buildMatrixCache({}, {}, 'melee');
    matrixCombatOptions = options;
    const restored = restoreMatrixPropertyState(
      { exactTimeoutMs: 5, a: [], b: [], global: [] }, pageState.version);
    return {first:first.rows.flatMap(r => r.cells.map(c => ({ratio:c.ratio,sampled:c.sampled,note:c.note}))),
      second:second.rows.flatMap(r => r.cells.map(c => ({ratio:c.ratio,sampled:c.sampled,note:c.note}))),
      exactSampled:exact.rows.flatMap(r => r.cells).filter(c => c.sampled).length,
      fixedDeadline, restoredKeys:Object.keys(restored).sort().join(','),
      savedKeys:Object.keys(savedMatrixState(pageState.matrix)).sort().join(','),
      control:!!document.getElementById('matrixExactTimeout'), marks, csv};
  });
  expect(report.first.length).toBeGreaterThan(1);
  expect(report.second).toEqual(report.first);
  const sampled = report.first.filter(c => c.sampled);
  expect(sampled.length).toBeGreaterThan(0);
  expect(sampled.every(c => c.note.includes('100,000 samples'))).toBe(true);
  expect(report.marks).toBe(sampled.length);
  expect(report.csv).toContain('≈');
  expect(report.fixedDeadline).toBe(60);
  expect(report.restoredKeys).toBe('a,b,global');
  expect(report.savedKeys).toBe('a,b,global');
  expect(report.control).toBe(false);
  expect(report.exactSampled).toBe(0);
  expectNoConsoleErrors(errors);
});

test('a restarted matrix discards the cancelled worker result', async ({ page }) => {
  const errors = await openCalculator(page);
  const report = await page.evaluate(async () => {
    const originalRows = predefinedMatrixUnitRows;
    predefinedMatrixUnitRows = (...args) => originalRows(...args)
      .filter(row => /High Men (Spearmen|Swordsmen)/.test(row.label));
    Object.defineProperty(navigator, 'hardwareConcurrency', {value:2});
    const options = matrixCombatOptions;
    matrixCombatOptions = mode => ({ ...options(mode), exactTimeoutMs: 0 });
    const oldCache = matrixCache;
    const cancelled = buildMatrixCache({}, {}, 'melee').then(() => false,
      error => !!error.matrixCancelled);
    const restarted = await buildMatrixCache({}, {}, 'melee');
    const cancelledAsExpected = await cancelled;
    const repeated = await buildMatrixCache({}, {}, 'melee');
    const cells = cache => cache.rows.flatMap(row => row.cells.map(cell =>
      ({ratio:cell.ratio, sampled:cell.sampled, unsupported:cell.unsupported})));
    return {cancelledAsExpected, unchangedCache:matrixCache === oldCache,
      restarted:cells(restarted), repeated:cells(repeated)};
  });
  expect(report.cancelledAsExpected).toBe(true);
  expect(report.unchangedCache).toBe(true);
  expect(report.restarted).toEqual(report.repeated);
  expectNoConsoleErrors(errors);
});

// The custom row's card state is what the matrix hands the engine port (`buildMatrixCache`,
// `ui_matrix.js`), so it is read here directly: the card supplies the innate controls and the
// special-value blocks, the matrix supplies the enchantments, the level, weapon, armor, position
// and damage, and the click's globals come from the matrix's global box.
test('custom matrix card state keeps provided and received sources independently', async ({ page }) => {
  const errors = await openCalculator(page);
  const reports = await page.evaluate((versions) => {
    const reports = [];
    const select = document.getElementById('gameVersion');
    for (const version of versions) {
      select.value = version;
      select.dispatchEvent(new Event('change'));
      const key = name => cardStateAbilityUiKey(abilityUiDefs().find(
        def => def.source === 'enchantment' && def.key === name));
      for (const prefix of ['a', 'b']) for (const mode of ['melee', 'ranged']) {
        for (const [provided, received] of [[5, 3], [2, 4]]) {
          const state = presetDefaultCardState(prefix, version);
          state.atk = '5';
          state.dmg = '0';
          state.abilities[key('holyBonus')] = 9;
          state.abilities[key('holyWeapon')] = true;
          state.abilities.holyBonus = provided;
          state.dosSpecial.magnitude = provided;
          state.dosSpecial.flags.holyBonus = true;
          pageState = { ...pageState, [prefix]: state, matrix: { a: [], b: [], global: [
            { key: 'rangedDist', enabled: true, value: 7 },
          ] } };
          const before = JSON.stringify(pageState[prefix]);
          pageState.matrix[prefix] = [
            { key: key('holyBonus'), enabled: true, value: received },
            { key: key('holyWeapon'), enabled: false, value: true },
            { key: 'damageTaken', enabled: true, value: 2 },
          ];
          const read = () => {
            const row = readMatrixCustomCardState(prefix);
            // The globals `buildMatrixCache` hands every cell of this mode.
            const globals = matrixGlobals(mode, version);
            return { innate: row.abilities.holyBonus,
              dosSpecial: { magnitude: row.dosSpecial.magnitude,
                holyBonus: row.dosSpecial.flags.holyBonus },
              marked: row.abilities[key('holyBonus')],
              weapon: !!row.abilities[key('holyWeapon')],
              damage: row.dmg, ranged: globals.rangedCheck, distance: globals.rangedDist };
          };
          const active = read();
          pageState.matrix[prefix][0].enabled = false;
          const inactive = read();
          reports.push({ version, prefix, mode, provided, received, active, inactive,
            unchanged: before === JSON.stringify(pageState[prefix]),
            // A version that offers no Holy Bonus ability row carries the provided value in the
            // special block alone, and the row reads cleared.
            innateOffered: !abilityVersionGated(abilityDefByKey('holyBonus'), version) });
        }
      }
    }
    return reports;
  }, gameVersions());
  expect(reports).toHaveLength(gameVersions().length * 8);
  for (const row of reports) {
    const label = `${row.version}/${row.prefix}/${row.mode}/${row.provided}/${row.received}`;
    const common = { innate: row.innateOffered ? row.provided : 0,
      dosSpecial: { magnitude: row.provided, holyBonus: true },
      weapon: false, damage: '2', ranged: row.mode === 'ranged',
      distance: row.mode === 'ranged' ? '7' : '2' };
    expect(row.active, label).toEqual({ ...common, marked: row.received });
    expect(row.inactive, label).toEqual({ ...common, marked: 0 });
    expect(row.unchanged, label).toBe(true);
  }
  expectNoConsoleErrors(errors);
});

test('custom matrix card state keeps flags, attack records, aliases and matrix settings', async ({ page }) => {
  test.skip(!versionEnabled('com2_warlord_1.5.12.9'), 'Warlord coverage remains paused');
  const errors = await openCalculator(page);
  const rows = await page.evaluate(() => {
    const select = document.getElementById('gameVersion');
    select.value = 'com2_warlord_1.5.12.9';
    select.dispatchEvent(new Event('change'));
    const key = name => cardStateAbilityUiKey(abilityUiDefs().find(
      def => def.source === 'enchantment' && def.key === name));
    return [true, false].map(innate => {
      const state = presetDefaultCardState('b', select.value);
      state.abilities.magicImmunity = innate;
      state.abilities[key('magicImmunity')] = true;
      state.identity.specialUnit = 'golem';
      state.modernAttacks = { ranged: '6', rangedType: 'magic', thrown: '3',
        fireBreath: '4', lightningBreath: '2' };
      pageState = { ...pageState, b: state, matrix: { a: [], b: [
        { key: key('magicImmunity'), enabled: !innate, value: true },
        { key: key('liability'), enabled: true, value: true },
        { key: key('elementalArmor'), enabled: true, value: true },
        ...Object.entries({ level: 'veteran', weapon: 'mithril', armor: 'orihalcon',
          cityPosition: 'wall', damageTaken: 4 }).map(([key, value]) => ({ key, value, enabled: true })),
      ], global: [{ key: 'wallOfFire', enabled: true, value: true }] } };
      const row = readMatrixCustomCardState('b');
      const globals = matrixGlobals('ranged', select.value);
      return { innate: row.abilities.magicImmunity,
        marked: !!row.abilities[key('magicImmunity')], alias: row.abilities[key('liability')],
        elements: row.abilities[key('elementalArmor')],
        channels: row.modernAttacks, level: row.level,
        weapon: row.weapon, armor: row.armor, position: row.cityPosition, damage: row.dmg,
        wallOfFire: globals.wallOfFire };
    });
  });
  for (const [index, row] of rows.entries()) expect(row).toEqual({
    innate: index === 0, marked: index !== 0, alias: true, elements: true,
    channels: { ranged: '6', rangedType: 'magic', thrown: '3', fireBreath: '4', lightningBreath: '2' },
    level: 'veteran', weapon: 'mithril', armor: 'orihalcon', position: 'wall', damage: '4', wallOfFire: true,
  });
  expectNoConsoleErrors(errors);
});

async function useSmallRoster(page) {
  await page.evaluate((limit) => {
    const version = document.getElementById('gameVersion').value;
    // The matrix offers no hero row (`matrixOffersRosterEntry`), and the MoM 1.31 roster's first
    // templates are heroes, so filter before slicing or the trimmed matrix comes back short.
    unitDatabases[version] = unitDatabases[version]
      .filter(u => u.category !== 'Heroes')
      .slice(0, limit);
    populateUnitDropdown('aUnit', unitDatabases[version]);
    populateUnitDropdown('bUnit', unitDatabases[version]);
  }, MATRIX_ROSTER_LIMIT);
}

async function openMeleeMatrix(page) {
  await page.click('#meleeMatrixBtn');
  await page.waitForSelector('#matrixModal.is-open');
  await page.waitForSelector('#matrixTableWrap table');
  // Guards the trim above: a matrix too small to overflow would make the scroll assertions
  // below pass vacuously, which is the one way shrinking the roster could hide a regression.
  const overflows = await page.locator('#matrixTableWrap').evaluate(
    el => el.scrollHeight > el.clientHeight && el.scrollWidth > el.clientWidth);
  expect(overflows, 'trimmed matrix must still overflow for the scroll assertions to mean anything').toBe(true);
}

test('custom cards remain in both matrices and CSV when roster filters exclude everything', async ({ page }) => {
  const errors = await openCalculator(page);
  await useSmallRoster(page);
  await page.evaluate(() => {
    const NativeWorker = Worker;
    window.preparationCalls = [];
    window.Worker = class extends NativeWorker {
      postMessage(message) {
        if (message.type === 'prepare') window.preparationCalls.push(message);
        super.postMessage(message);
      }
    };
    window.restorePreparationProbe = () => {
      discardMatrixWorkers();
      window.Worker = NativeWorker;
    };
  });
  // The default attacker has no conventional ranged attack. It must still have a custom row.
  for (const mode of ['melee', 'ranged']) {
    await page.evaluate(() => { window.preparationCalls.length = 0; });
    await page.click(`#${mode}MatrixBtn`);
    await page.waitForSelector('#matrixTableWrap table');
    const counts = await page.evaluate(() => {
      const messages = window.preparationCalls;
      const items = messages.flatMap(message => message.items);
      return { contexts: new Set(messages.map(message => message.context)).size,
        calls: items.length,
        distinct: new Set(items.map(item => item.side + ':' + JSON.stringify(item.state))).size };
    });
    expect(counts.contexts).toBe(1);
    expect(counts.calls).toBe(2 * (MATRIX_ROSTER_LIMIT + 1));
    expect(counts.distinct).toBe(counts.calls);
    await page.fill('#matrixAttackerNameFilter', 'no roster name matches this');
    await page.fill('#matrixDefenderNameFilter', 'no roster name matches this');
    await expect(page.locator('#matrixTableWrap tbody tr')).toHaveCount(1);
    await expect(page.locator('#matrixTableWrap tbody td')).toHaveCount(1);
    await expect(page.locator('#matrixTableWrap tbody th')).toHaveText('Custom attacker');
    await expect(page.locator('#matrixTableWrap thead th').last()).toHaveText('Custom defender');
    const csv = await page.evaluate(() => buildMatrixCsv());
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Custom defender');
    expect(lines[1]).toContain('Custom attacker');
    await page.click('#matrixClose');
  }
  await page.evaluate(() => {
    window.restorePreparationProbe();
    delete window.restorePreparationProbe;
    delete window.preparationCalls;
  });
  const healingTransport = await page.evaluate(async () => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 1 });
    const version = document.getElementById('gameVersion').value;
    unitDatabases[version] = unitDatabases[version].filter(u => !['Galley', 'Trireme', 'Warship'].includes(u.name)).slice(0, 2);
    for (const side of ['a', 'b']) populateUnitDropdown(side + 'Unit', unitDatabases[version]);
    const card = presetDefaultCardState('b', version);
    card.hp = '3'; card.atk = '1'; card.def = '0';
    card.dosSpecial.magnitude = 1;
    card.dosSpecial.flags.lifeSteal = true;
    pageState = { ...pageState, b: card };
    const NativeWorker = Worker;
    const initializations = [];
    const dispatchKeys = [];
    window.Worker = class extends NativeWorker {
      postMessage(message) {
        if (message.type === 'initialize') initializations.push(message);
        else if (message.start !== undefined) dispatchKeys.push(Object.keys(message));
        super.postMessage(message);
      }
    };
    const cache = await buildMatrixCache(matrixEnchantmentRows('a'), matrixEnchantmentRows('b'), 'melee');
    discardMatrixWorkers();
    window.Worker = NativeWorker;
    const globals = matrixGlobals('melee', version);
    let maxDifference = 0;
    let annotationsMatch = true;
    for (const row of cache.rows) for (const [index, defender] of cache.defenders.entries()) {
      const card = dosNativeCard(portPrepareCards(row.info.state, defender.state, globals));
      if (!card.supported) {
        annotationsMatch &&= JSON.stringify(row.cells[index].unsupported) === JSON.stringify(card.unsupported);
        continue;
      }
      const { refusal, sides } = card.result;
      const note = refusal ? refusal.message : null;
      annotationsMatch &&= row.cells[index].note === note;
      const share = ({ damage, remainingHp }) =>
        remainingHp > 0 ? expectedDamage(damage) / remainingHp : 0;
      const a = share(sides.a);
      const b = share(sides.b);
      // A refused attack has no ratio.
      const ratio = refusal ? null : a === 0 ? (b > 0 ? Infinity : 1) : b / a;
      const actual = row.cells[index].ratio;
      annotationsMatch &&= row.cells[index].refused === !!refusal;
      if (actual !== ratio) maxDifference = Math.max(maxDifference, Math.abs(actual - ratio));
    }
    // The worker receives the packed input region and each row's support, not a prepared unit.
    const [initialization] = initializations;
    const rows = [...initialization.attackers, ...initialization.defenders];
    return { maxDifference, annotationsMatch, initializations: initializations.length, dispatchKeys,
      initializationKeys: Object.keys(initialization).sort().join(','),
      packedInput: initialization.input.bytes instanceof ArrayBuffer
        && rows.some(row => row.supported),
      supportOnly: rows.every(row => row.supported
        ? Object.keys(row).join(',') === 'supported'
        : Object.keys(row).join(',') === 'supported,unsupported') };
  });
  expect(healingTransport.initializations).toBe(1);
  expect(healingTransport.initializationKeys).toBe('attackers,context,defenders,engine,id,input,opts,type');
  expect(healingTransport.packedInput).toBe(true);
  expect(healingTransport.supportOnly).toBe(true);
  expect(healingTransport.annotationsMatch).toBe(true);
  expect(healingTransport.dispatchKeys.every(keys => keys.sort().join(',') === 'count,id,start,type')).toBe(true);
  expect(healingTransport.maxDifference).toBeLessThan(1e-9);
  const annotations = await page.evaluate(async () => {
    const version = document.getElementById('gameVersion').value;
    unitDatabases[version] = [];
    for (const side of ['a', 'b']) populateUnitDropdown(side + 'Unit', []);
    const reports = [];
    for (const mode of ['melee', 'ranged']) for (const kind of ['unsupported', 'refusal']) {
      const a = presetDefaultCardState('a', version);
      const b = presetDefaultCardState('b', version);
      pageState = { ...pageState, a, b, matrix: { a: kind === 'unsupported'
        ? [{ key: 'damageTaken', enabled: true, value: 100 }]
        : [{ key: 'blackSleep', enabled: true, value: true }], b: [], global: [] } };
      const cache = await buildMatrixCache(matrixEnchantmentRows('a'), matrixEnchantmentRows('b'), mode);
      const cell = cache.rows[0].cells[0];
      const card = dosNativeCard(portPrepareCards(cache.rows[0].info.state,
        cache.defenders[0].state, matrixGlobals(mode, version)));
      // Either shows a dash with its reason, and leaves the unit without a sort key or mean.
      const view = matrixCellPresentation(cell, mode);
      const sortKey = mode === 'ranged' ? rangedMatrixAttackerMeanDamage(cache.rows[0].cells, [0])
        : meleeMatrixAttackerSortKey(cache.rows[0].cells, [0]);
      reports.push({ mode, kind, cell, expectedReasons: card.unsupported || null,
        expectedNote: card.supported ? card.result.refusal.message : null,
        text: view.text, tooltip: view.tooltip, sortKey });
    }
    return reports;
  });
  for (const { kind, cell, expectedReasons, expectedNote, text, tooltip, sortKey } of annotations) {
    expect(cell.unsupported).toEqual(expectedReasons);
    expect(cell.note).toEqual(expectedNote);
    expect(text).toBe('—');
    expect(tooltip).toBe(kind === 'unsupported' ? 'Not computed: ' + expectedReasons.join('; ')
      : expectedNote);
    expect(sortKey).toBeNull();
    if (kind === 'unsupported') {
      expect(cell.ratio).toBeNull();
      expect(cell.unsupported.join(' ')).toContain('Damage Taken 100');
    } else {
      expect(cell.ratio).toBeNull();
      expect(cell.refused).toBe(true);
      expect(cell.note).toContain('Attack refused');
    }
  }
  expectNoConsoleErrors(errors);
});

// Ratio of the matrix table wrap width to the whole modal panel width.
function wrapRatio(page) {
  return page.evaluate(() => {
    const panel = document.querySelector('.modal-panel').getBoundingClientRect().width;
    const wrap = document.getElementById('matrixTableWrap').getBoundingClientRect().width;
    return wrap / panel;
  });
}

test('panel defaults open on a wide viewport and pushes the matrix', async ({ page }) => {
  const errors = await openCalculator(page); // default viewport 1280 wide (>= 1000)
  await useSmallRoster(page);
  await openMeleeMatrix(page);

  await expect(page.locator('#matrixSidePanel')).toHaveClass(/open/);
  // Pushed: the panel occupies real width, so the table is well short of full.
  expect(await wrapRatio(page)).toBeLessThan(0.9);

  expectNoConsoleErrors(errors);
});

test('narrow viewport defaults the panel closed and the table spans the width', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 900 });
  const errors = await openCalculator(page);
  await useSmallRoster(page);
  await openMeleeMatrix(page);

  await expect(page.locator('#matrixSidePanel')).not.toHaveClass(/open/);
  expect(await wrapRatio(page)).toBeGreaterThan(0.9);

  expectNoConsoleErrors(errors);
});

test('toggling collapses/expands the panel, reclaims width, and persists state', async ({ page }) => {
  const errors = await openCalculator(page);
  await useSmallRoster(page);
  await openMeleeMatrix(page);

  const panel = page.locator('#matrixSidePanel');
  await expect(panel).toHaveClass(/open/); // wide default

  // Collapse: table reclaims (nearly) the full width and the choice is stored.
  // Poll because the width change is a CSS transition (~0.22s).
  await page.click('#matrixSideToggle');
  await expect(panel).not.toHaveClass(/open/);
  await expect.poll(() => wrapRatio(page)).toBeGreaterThan(0.9);
  expect(await page.evaluate(() => localStorage.getItem('matrixSidePanelOpen_v1'))).toBe('0');

  // Expand again: matrix is pushed once more and the stored flag flips.
  await page.click('#matrixSideToggle');
  await expect(panel).toHaveClass(/open/);
  await expect.poll(() => wrapRatio(page)).toBeLessThan(0.9);
  expect(await page.evaluate(() => localStorage.getItem('matrixSidePanelOpen_v1'))).toBe('1');

  expectNoConsoleErrors(errors);
});

test('combined badge tracks both settings and filters', async ({ page }) => {
  const errors = await openCalculator(page);
  await useSmallRoster(page);
  await openMeleeMatrix(page);
  await expect(page.locator('#matrixSidePanel')).toHaveClass(/open/);

  const badge = page.locator('#matrixSideBadge');
  await expect(badge).toHaveText('0');

  // Add an attacker property via its dropdown.
  await page.locator('#matrixAPropSearch').click();
  const firstItem = page.locator('#matrixAPropList .unit-dropdown-item').first();
  await expect(firstItem).toBeVisible();
  const label = (await firstItem.textContent()).trim();
  await firstItem.click();
  await expect(badge).toHaveText('1');

  // A non-empty name filter counts too.
  await page.fill('#matrixAttackerNameFilter', 'Life');
  await expect(badge).toHaveText('2');

  await page.fill('#matrixAttackerNameFilter', '');
  await expect(badge).toHaveText('1');

  // Remove the property row we added.
  const row = page.locator('#matrixAttackerSettings li.matrix-prop-row', { hasText: label });
  await row.locator('.matrix-prop-del').click();
  await expect(badge).toHaveText('0');

  expectNoConsoleErrors(errors);
});

// The overlay does not scroll at any size: only the table does, both ways, under its sticky
// header row and name column, with full-width scroll bars coloured apart from the page's thin ones.
for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`only the matrix table scrolls at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = await openCalculator(page);
    await useSmallRoster(page);
    await openMeleeMatrix(page);
    const wrap = page.locator('#matrixTableWrap');

    await page.locator('#matrixTableWrap tbody td').first().hover();
    await page.mouse.wheel(120, 200);
    await expect.poll(() => wrap.evaluate(el => el.scrollTop), { message: 'the wheel scrolls the table' })
      .toBeGreaterThan(0);
    await page.evaluate(() => {
      const el = document.getElementById('matrixTableWrap');
      el.scrollTop = el.scrollHeight;
      el.scrollLeft = el.scrollWidth;
    });
    const report = await page.evaluate(() => {
      const el = document.getElementById('matrixTableWrap');
      const box = el.getBoundingClientRect();
      const corner = el.querySelector('thead th').getBoundingClientRect();
      const header = document.querySelector('.modal-header').getBoundingClientRect();
      const close = document.getElementById('matrixClose').getBoundingClientRect();
      const scrollers = [document.getElementById('matrixModal'),
        ...document.querySelectorAll('#matrixModal .modal-panel, #matrixModal .matrix-main, #matrixModal .modal-body')]
        .filter(node => node.scrollTop > 0 || node.scrollLeft > 0
          || (node.scrollHeight > node.clientHeight && getComputedStyle(node).overflowY !== 'hidden'
            && getComputedStyle(node).overflowY !== 'visible'));
      return { scrolledLeft: el.scrollLeft > 0, scrolledTop: el.scrollTop > 0,
        cornerAtTopLeft: Math.abs(corner.top - box.top) < 1 && Math.abs(corner.left - box.left) < 1,
        headerInView: header.top >= 0 && header.bottom <= box.top + 1,
        wrapInView: box.bottom <= window.innerHeight && box.right <= window.innerWidth,
        closeInView: close.top >= 0 && close.right <= window.innerWidth,
        // Headless Chromium draws overlay scroll bars, so the style is read rather than measured.
        bars: { width: getComputedStyle(el).scrollbarWidth, color: getComputedStyle(el).scrollbarColor,
          page: getComputedStyle(document.body).scrollbarColor },
        scrollers: scrollers.map(node => node.className || node.id) };
    });
    expect(report.scrolledLeft && report.scrolledTop).toBe(true);
    expect(report.cornerAtTopLeft, 'the header row and name column stay in view').toBe(true);
    expect(report.headerInView, 'the matrix header stays in view').toBe(true);
    expect(report.wrapInView, 'the table area fits in the window').toBe(true);
    expect(report.closeInView).toBe(true);
    expect(report.scrollers, 'nothing outside the table scrolls').toEqual([]);
    expect(report.bars.width, 'full-width table scroll bars').toBe('auto');
    expect(report.bars.color).not.toBe(report.bars.page);

    await page.locator('#matrixClose').click();
    await expect(page.locator('#matrixModal')).not.toHaveClass(/is-open/);
    expectNoConsoleErrors(errors);
  });
}

// --- Spell Lock as a matrix defender property ---
test('the matrix offers Spell Lock as a defender property in exactly the gated versions', async ({ page }) => {
  const errors = await openCalculator(page);
  const matrixSpellLock = await page.evaluate(versions => {
    const select = document.getElementById('gameVersion');
    return versions.map(version => {
      select.value = version;
      select.dispatchEvent(new Event('change'));
      return { version, offered: matrixPropertyCandidates('b').some(def => def.key === 'spellLock') };
    });
  }, gameVersions());
  for (const row of matrixSpellLock) expect(row.offered).toBe(row.version.startsWith('com'));
  expectNoConsoleErrors(errors);
});


// The fake workers answer like `ui_matrix_worker.js`, each reply echoing its request's id. The
// second run holds worker 1's `ready` until that worker's next request, so the run completes on
// worker 0 and the late `ready` arrives just before the third run's preparation reply.
test('matrix cell batches retain identities out of order, discard late replies and reject failed transport', async ({ page }) => {
  const errors = await openCalculator(page);
  const report = await page.evaluate(async () => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 3 });
    const version = document.getElementById('gameVersion').value;
    // The matrix offers no hero row (`matrixOffersRosterEntry`), so trim past the heroes.
    unitDatabases[version] = unitDatabases[version].filter(u => !u.isHero).slice(0, 23);
    const NativeWorker = Worker;
    const workers = [];
    const arrivals = [];
    let broken = false;
    let holdReady = false;
    window.Worker = class {
      constructor() { this.initializations = 0; this.batches = []; workers.push(this); }
      terminate() { this.stopped = true; }
      postMessage(message) {
        if (this.heldReady) {
          const held = this.heldReady;
          this.heldReady = null;
          setTimeout(() => this.onmessage({ data: held }), 0);
        }
        if (message.type === 'prepare') {
          const prepared = message.items.map(item =>
            dosNativePreparedUnit(dosPrepareUnit(item.state, item.side, message.context)));
          setTimeout(() => this.onmessage({data:{id:message.id, type:'prepared', prepared}}), 0);
          return;
        }
        if (message.type === 'initialize') {
          this.initializations++;
          const ready = { id: message.id, type: 'ready' };
          if (holdReady && this === workers[1]) this.heldReady = ready;
          else setTimeout(() => this.onmessage({ data: ready }), 0);
          return;
        }
        this.batches.push(message);
        setTimeout(() => {
          if (this.stopped) return;
          if (broken) { this.onmessageerror(); return; }
          arrivals.push(message.start);
          this.onmessage({ data: { ...message,
            ratios: Array.from({ length: message.count }, (_, i) => message.start + i),
            reasons: Array.from({ length: message.count }, (_, i) => ['reason ' + (message.start + i)]),
            notes: Array.from({ length: message.count }, (_, i) => 'note ' + (message.start + i)),
            sampled: new Array(message.count).fill(false),
            refused: new Array(message.count).fill(false),
          } });
        }, message.start === 0 ? 30 : 0);
      }
    };
    const identities = cache => cache.rows.flatMap(row => row.cells).every((cell, i) =>
      cell.ratio === i && cell.unsupported[0] === 'reason ' + i && cell.note === 'note ' + i);
    try {
      const cache = await buildMatrixCache({}, {}, 'melee');
      const total = cache.rows.flatMap(row => row.cells).length;
      const batches = workers.flatMap(w => w.batches);
      const before = workers.map(w => w.batches.length);
      holdReady = true;
      const held = await buildMatrixCache({}, {}, 'melee');
      holdReady = false;
      const heldBatches = workers.map((w, i) => w.batches.length - before[i]);
      const heldPending = !!workers[1].heldReady;
      let lateFailure = null;
      let late = null;
      try { late = await buildMatrixCache({}, {}, 'melee'); } catch (error) { lateFailure = error.message; }
      const initializations = workers.map(w => w.initializations);
      broken = true;
      let failure;
      try { await buildMatrixCache({}, {}, 'melee'); } catch (error) { failure = error.message; }
      return { identities: identities(cache), heldIdentities: identities(held),
        lateIdentities: late && identities(late), lateFailure, heldPending,
        heldBatches, arrivals, initializations, batches, total,
        allStopped: workers.every(w => w.stopped), failure };
    } finally { window.Worker = NativeWorker; }
  });
  expect(report.identities).toBe(true);
  expect(report.arrivals[0]).not.toBe(0);
  expect(report.batches.reduce((sum, b) => sum + b.count, 0)).toBe(report.total);
  expect(report.batches.every(b => Object.keys(b).sort().join(',') === 'count,id,start,type')).toBe(true);
  expect(report.heldIdentities).toBe(true);
  expect(report.heldPending).toBe(true);
  expect(report.heldBatches[1]).toBe(0);
  expect(report.lateFailure).toBeNull();
  expect(report.lateIdentities).toBe(true);
  expect(report.initializations).toEqual([3, 3]);
  expect(report.allStopped).toBe(true);
  expect(report.failure).toContain('could not be deserialized');
  expectNoConsoleErrors(errors);
});

// Chrome gives the workers of a page opened from a file no source to import, so that page computes
// the matrix in a frame on its own thread (`matrixFrameWorker`). Its cells are the workers'.
test('a page opened from a file computes the matrix the workers compute over http', async ({ page, context }) => {
  test.setTimeout(90000);
  const matrixCells = async (target, url) => {
    const errors = await openCalculator(target, url);
    const report = await target.evaluate(async () => {
      const originalRows = predefinedMatrixUnitRows;
      predefinedMatrixUnitRows = (...args) => originalRows(...args).slice(0, 16);
      // No deadline, so that no cell's exactness depends on the thread's speed.
      const options = matrixCombatOptions;
      matrixCombatOptions = mode => ({ ...options(mode), exactTimeoutMs: undefined });
      document.getElementById('matrixModal').classList.add('is-open');
      const completed = await renderMatrixSnapshot();
      return { completed, inFrame: matrixInFrame(), cells: matrixCache.rows.map(row =>
        row.cells.map(cell => [cell.ratio, cell.refused, cell.sampled])) };
    });
    expectNoConsoleErrors(errors);
    return report;
  };
  const file = await matrixCells(page,
    pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
  const http = await matrixCells(await context.newPage(), '/');
  expect([file.completed, file.inFrame, http.completed, http.inFrame])
    .toEqual([true, true, true, false]);
  expect(file.cells.flat().some(([ratio]) => typeof ratio === 'number')).toBe(true);
  expect(file.cells).toEqual(http.cells);
});
