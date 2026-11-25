// The matrix view's own surfaces: its drawers, and the property list it
// assembles itself from the version select (`data-scope="page"`, so no Node
// context reaches it).
const path = require('path');
const { pathToFileURL } = require('url');
const { test, expect } = require('@playwright/test');
const {
  expectNoConsoleErrors, openCalculator, gameVersions, versionEnabled, portedVersions, setValue,
  versionEngine,
} = require('./helpers');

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
    const originalEngine = nativeEngineModule;
    nativeEngineModule = () => Promise.reject(new Error('probe failure'));
    let failedWith = null;
    try { await renderMatrixSnapshot(); } catch (error) { failedWith = error.message; }
    nativeEngineModule = originalEngine;
    const failure = { failedWith, failed: frame.classList.contains('is-failed'), label: label.textContent,
      exportDisabled: exportBtn.disabled, cellHit: staleCellHit() };
    const recovered = await run();
    tableObserver.disconnect();
    labelObserver.disconnect();
    return { first, second, cancel, failure, recovered, timing: matrixDisplayTiming };
  });
  const partial = runReport => runReport.observations.find(o => {
    const completed = Number(o.label.match(/^(\d+) \/ 256 cells$/)?.[1]);
    return o.calculating && completed > 0 && completed < 256;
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
test('matrix deadline fallback is repeatable, unmarked and fixed', async ({ page }) => {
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
    const marks = [...document.querySelectorAll('#matrixTableWrap td')].filter(td => td.textContent.includes('≈')).length;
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
  // A sampled cell is shown and exported as an exact one is (user, 2026-10-23).
  expect(sampled.every(c => !(c.note || '').includes('samples'))).toBe(true);
  expect(report.marks).toBe(0);
  expect(report.csv).not.toContain('≈');
  expect(report.csv).not.toContain('Estimated');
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
      ({ratio:cell.ratio, sampled:cell.sampled, unsupported:cell.unsupported, invalid:cell.invalid})));
    return {cancelledAsExpected, unchangedCache:matrixCache === oldCache,
      restarted:cells(restarted), repeated:cells(repeated)};
  });
  expect(report.cancelledAsExpected).toBe(true);
  expect(report.unchangedCache).toBe(true);
  expect(report.restarted).toEqual(report.repeated);
  expectNoConsoleErrors(errors);
});

// A computed cell's tooltip is built on first hover from the means behind its value; headers have
// none. A melee cell neither side damages shows 0/0, and the legend explains each cell kind.
for (const version of portedVersions()) {
  test(`matrix cells explain themselves (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    await page.evaluate(() => {
      const originalRows = predefinedMatrixUnitRows;
      predefinedMatrixUnitRows = (...args) => originalRows(...args)
        .filter(row => /^(Catapult|High Men Spearmen)$/.test(row.label));
      pageState = { ...pageState, matrix: { ...pageState.matrix,
        a: [{ key: 'bless', enabled: true, value: true }] } };
    });
    await page.click('#meleeMatrixBtn');
    await page.waitForSelector('#matrixTableWrap table');
    const hover = async locator => {
      await locator.hover();
      await expect(page.locator('#tt')).toBeVisible();
      return page.locator('#tt').textContent();
    };
    const cellOf = (attacker, defender) => page.locator(`#matrixTableWrap td[data-atk-idx="${
      attacker}"][data-def-idx="${defender}"]`);
    const indexes = await page.evaluate(() => ({
      spearmen: matrixCache.rows.findIndex(row => row.info.label === 'High Men Spearmen'),
      catapultA: matrixCache.rows.findIndex(row => row.info.label === 'Catapult'),
      catapultB: matrixCache.defenders.findIndex(row => row.label === 'Catapult'),
      spearmenB: matrixCache.defenders.findIndex(row => row.label === 'High Men Spearmen'),
    }));
    const computed = await hover(cellOf(indexes.spearmen, indexes.catapultB));
    expect(computed).toContain('High Men Spearmen attacks Catapult in melee');
    expect(computed).toMatch(/Damage to Catapult: \d+\.\d\d of \d+ HP \(/);
    expect(computed).toMatch(/Value: .* = /);
    expect(computed).not.toContain('Bless');
    const none = cellOf(indexes.catapultA, indexes.catapultB);
    await expect(none).toHaveText('0/0');
    await expect(none).toHaveClass(/matrix-cell-nodamage/);
    expect(await hover(none)).toContain('Neither side deals damage.');
    await page.locator(`#matrixTableWrap th[data-def-idx="${indexes.spearmenB}"]`).hover();
    await expect(page.locator(`#matrixTableWrap th[data-def-idx="${indexes.spearmenB}"]`))
      .not.toHaveAttribute('data-tooltip');
    await expect(page.locator('.matrix-legend')).toContainText('neither side deals damage');
    for (const item of ['invalid matchup', 'attack refused']) {
      await expect(page.locator('.matrix-legend')).toContainText(item);
    }
    await expect(page.locator('.matrix-legend')).not.toContainText('not computed');
    const csv = await page.evaluate(() => buildMatrixCsv());
    expect(csv).toContain('0/0');
    expectNoConsoleErrors(errors);
  });
}

// A row whose preparation halts fails its own cells, named, and the rest of the matrix computes.
test('a unit that fails to prepare fails only its cells, and names itself', async ({ page }) => {
  const errors = await openCalculator(page);
  const report = await page.evaluate(async () => {
    const originalRows = predefinedMatrixUnitRows;
    predefinedMatrixUnitRows = (prefix, ...args) => originalRows(prefix, ...args)
      .filter(row => /^High Men (Spearmen|Swordsmen)$/.test(row.label))
      .map(row => (prefix === 'b' && row.label === 'High Men Swordsmen'
        ? { ...row, state: { ...row.state, cityPosition: 'bogus' } } : row));
    document.getElementById('matrixModal').classList.add('is-open');
    const completed = await renderMatrixSnapshot();
    const failed = matrixCache.defenders.findIndex(row => row.label === 'High Men Swordsmen');
    const cells = matrixCache.rows.flatMap(row => row.cells);
    return { completed, frame: document.getElementById('matrixFrame').className,
      status: document.getElementById('matrixStatus').textContent,
      failedCells: cells.filter(cell => cell.defenderIndex === failed).map(cell =>
        [cell.error, matrixCellPresentation(cell, 'melee').text]),
      otherCells: cells.filter(cell => cell.defenderIndex !== failed).map(cell =>
        [cell.error, typeof cell.ratio]) };
  });
  expect(report.completed).toBe(true);
  expect(report.frame).not.toContain('is-failed');
  expect(report.status).toContain('High Men Swordsmen (defender) could not be prepared');
  expect(report.failedCells.length).toBe(2);
  for (const [error, text] of report.failedCells) {
    expect(error).toMatch(/^Calculation error: High Men Swordsmen \(defender\) could not be prepared: /);
    expect(text).toBe('!');
  }
  expect(report.otherCells).toEqual([[null, 'number'], [null, 'number']]);
  // The halt is reported to the console once; it is not a normal interaction's.
  expect(errors.filter(e => !/High Men Swordsmen \(defender\) could not be prepared/.test(e)))
    .toEqual([]);
});

// The sort checkboxes are saved with the matrix state, and the stored state restores them. (The
// test opener clears storage on every load, so the restore is read from the stored blob.)
test('the matrix sort checkboxes are saved and restored', async ({ page }) => {
  const errors = await openCalculator(page);
  await page.evaluate(() => {
    const el = document.getElementById('matrixSortAttackers');
    el.checked = false;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect.poll(() => page.evaluate(() => {
    const saved = localStorage.getItem(PAGE_STATE_KEY);
    return saved && JSON.parse(lzDecode(saved)).matrix.sort;
  })).toEqual({ attackers: false, defenders: true });
  const report = await page.evaluate(() => {
    const stored = JSON.parse(lzDecode(localStorage.getItem(PAGE_STATE_KEY)));
    // Back to a fresh page's ticks, then the stored state committed as a restore commits it.
    setPageMatrix(withMatrixSort(pageState.matrix, { attackers: true, defenders: true }));
    writeMatrixSortControls();
    const fresh = [document.getElementById('matrixSortAttackers').checked, pageState.matrix.sort];
    commitPageState(restoredPageState(stored));
    return { fresh, restored: [document.getElementById('matrixSortAttackers').checked,
      document.getElementById('matrixSortDefenders').checked, matrixSortState()] };
  });
  expect(report.fresh).toEqual([true, undefined]);
  expect(report.restored).toEqual([false, true, { attackers: false, defenders: true }]);
  expectNoConsoleErrors(errors);
});

// The City position rows appear by themselves while the global rows state a city, the defender on
// a wall square and the attacker outside, editable but not removable, and go when no city is
// stated; a wall global marks itself as having no effect while the positions keep the attack off
// the walls.
for (const version of portedVersions()) {
  test(`the matrix's City position rows follow the city, and wall globals say when they leave them no effect (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    const report = await page.evaluate(() => {
      document.getElementById('matrixSidePanel').classList.add('open');
      const restore = renderMatrixSnapshot;
      renderMatrixSnapshot = async () => { renderAllMatrixPropLists(); return true; };
      const marks = () => [...document.querySelectorAll('#matrixGlobalOptions .matrix-no-effect-mark')]
        .map(mark => mark.dataset.tooltip);
      const positionRows = () => ['a', 'b'].map(box => pageState.matrix[box]
        .filter(row => row.key === 'cityPosition').map(row => [row.enabled, row.value]));
      const offered = ['a', 'b'].map(box => matrixPropertyCandidates(box)
        .some(candidate => candidate.key === 'cityPosition'));
      const before = positionRows();
      addMatrixProperty('global', 'cityWalls');
      renderAllMatrixPropLists();
      const shown = positionRows();
      const placed = marks();
      // The defender's row is drawn without the checkbox and remove button of an added row.
      const defenderRow = [...document.querySelectorAll('#matrixDefenderSettings li')]
        .find(li => li.querySelector('.matrix-prop-label')?.textContent === 'City position');
      const required = !!defenderRow && !defenderRow.querySelector('input[type=checkbox]')
        && !defenderRow.querySelector('button');
      editMatrixRow('b', 'cityPosition', { value: 'outside' });
      renderAllMatrixPropLists();
      const defenderOutside = marks();
      editMatrixRow('b', 'cityPosition', { value: 'wall' });
      editMatrixRow('a', 'cityPosition', { value: 'inner' });
      renderAllMatrixPropLists();
      const attackerInside = marks();
      // The edited rows are page state, saved and restored as they stand.
      const saved = JSON.stringify(restoredPageState(JSON.parse(JSON.stringify(collectState())))
        .matrix) === JSON.stringify(pageState.matrix);
      setPageMatrix({ ...pageState.matrix,
        global: pageState.matrix.global.filter(row => row.key !== 'cityWalls') });
      const dropped = positionRows();
      renderMatrixSnapshot = restore;
      return { offered, before, shown, placed, required, defenderOutside, attackerInside, saved,
        dropped };
    });
    expect(report.offered).toEqual([false, false]);
    expect(report.before).toEqual([[], []]);
    expect(report.shown).toEqual([[[true, 'outside']], [[true, 'wall']]]);
    expect(report.placed).toEqual([]);
    expect(report.required).toBe(true);
    // The Caster click resolves no click in a city, so its wall globals carry no mark
    // (`matrixWallBoxNoEffect`, `ui_matrix_properties.js`).
    const caster = versionEngine(version) === 'caster';
    expect(report.defenderOutside).toEqual(caster ? []
      : ['No effect: the defender stands outside the city.']);
    expect(report.attackerInside).toEqual(caster ? [] : [expect.stringMatching(
      /^No effect: the attacker stands inside the city, and .+ acts only on an attack from outside it\.$/)]);
    expect(report.dropped).toEqual([[], []]);
    expectNoConsoleErrors(errors);
  });
}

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

for (const version of portedVersions()) {
  test(`each roster row is prepared once, and the name filters can exclude every row (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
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
    for (const mode of ['melee', 'ranged']) {
      await page.evaluate(() => { window.preparationCalls.length = 0; });
      await page.click(`#${mode}MatrixBtn`);
      await page.waitForSelector('#matrixTableWrap table');
      // A row is prepared once under each class of the other side's rows, the distinct facts the
      // fixed settings read of them (`matrixContexts`).
      const counts = await page.evaluate(() => {
        const messages = window.preparationCalls;
        const items = messages.flatMap(message => message.items);
        const version = document.getElementById('gameVersion').value;
        const classes = side => new Set(predefinedMatrixUnitRows(side, matrixEnchantmentRows(side))
          .map(row => JSON.stringify(engineRoutines(version).contextFacts(row.state, side,
            version)))).size;
        return { contexts: new Set(messages.map(message => message.contexts)).size,
          calls: items.length, classes: { a: classes('a'), b: classes('b') },
          distinct: new Set(items.map(item => item.side + ':' + item.context + ':'
            + JSON.stringify(item.state))).size };
      });
      expect(counts.contexts).toBe(1);
      expect(counts.calls).toBe(MATRIX_ROSTER_LIMIT * (counts.classes.a + counts.classes.b));
      expect(counts.distinct).toBe(counts.calls);
      await page.fill('#matrixAttackerNameFilter', 'no roster name matches this');
      await page.fill('#matrixDefenderNameFilter', 'no roster name matches this');
      await expect(page.locator('#matrixTableWrap tbody tr')).toHaveCount(0);
      await expect(page.locator('#matrixTableWrap thead th')).toHaveCount(1);
      const csv = await page.evaluate(() => buildMatrixCsv());
      expect(csv.split('\r\n')).toEqual(['Attacker / Defender']);
      await page.fill('#matrixAttackerNameFilter', '');
      await page.fill('#matrixDefenderNameFilter', '');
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
      // Wraiths carry Life Steal, whose healing the cells transport. The Trireme's Sailing is a
      // fact the fixed settings read of a card (`contextFacts`, `engines.js`), so in the Caster
      // versions its pairs are prepared under another context than the others'.
      unitDatabases[version] = rosterRecordsForVersion(version)
        .filter(u => ['Wraiths', 'High Men Spearmen', 'Trireme'].includes(u.name));
      for (const side of ['a', 'b']) populateUnitDropdown(side + 'Unit', unitDatabases[version]);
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
      const engine = engineRoutines(version);
      for (const row of cache.rows) for (const [index, defender] of cache.defenders.entries()) {
        const card = engine.card(engine.prepareCards(row.info.state, defender.state, globals));
        const orNull = list => (list.length ? list : null);
        if (!card.supported) {
          annotationsMatch &&= JSON.stringify(row.cells[index].unsupported)
            === JSON.stringify(orNull(card.unsupported))
            && JSON.stringify(row.cells[index].invalid) === JSON.stringify(orNull(card.invalid));
          continue;
        }
        const { refusal, invalid, sides } = card.result;
        const note = refusal ? refusal.message : null;
        annotationsMatch &&= row.cells[index].note === note
          && JSON.stringify(row.cells[index].invalid) === JSON.stringify(orNull(invalid));
        const share = ({ damage, remainingHp }) =>
          remainingHp > 0 ? expectedDamage(damage) / remainingHp : 0;
        const a = share(sides.a);
        const b = share(sides.b);
        // A refused attack and an invalid matchup have no ratio. A side that loses no HP or gains
        // some caps it: Infinity where the attacker does and the defender does not, 0 the other way.
        const ratio = refusal || invalid.length ? null : a > 0 && b > 0 ? b / a
          : a === 0 && b === 0 ? 1 : b > a ? Infinity : 0;
        const actual = row.cells[index].ratio;
        annotationsMatch &&= row.cells[index].refused === !!refusal;
        if (actual !== ratio) maxDifference = Math.max(maxDifference, Math.abs(actual - ratio));
      }
      // The worker receives the packed input region and each preparation's support, not a
      // prepared unit.
      const [initialization] = initializations;
      const rows = [...initialization.units.a, ...initialization.units.b];
      return { maxDifference, annotationsMatch, initializations: initializations.length, dispatchKeys,
        initializationKeys: Object.keys(initialization).sort().join(','),
        contexts: initialization.contexts.flat().length,
        packedInput: initialization.input.bytes instanceof ArrayBuffer
          && rows.some(row => row.supported),
        supportOnly: rows.every(row => row.supported
          ? Object.keys(row).join(',') === 'supported'
          : Object.keys(row).join(',') === 'supported,unsupported,invalid') };
    });
    expect(healingTransport.initializations).toBe(1);
    expect(healingTransport.initializationKeys).toBe('contexts,engine,id,input,opts,rows,type,units');
    expect(healingTransport.contexts).toBe(versionEngine(version) === 'caster' ? 4 : 1);
    expect(healingTransport.packedInput).toBe(true);
    expect(healingTransport.supportOnly).toBe(true);
    expect(healingTransport.annotationsMatch).toBe(true);
    expect(healingTransport.dispatchKeys.every(keys => keys.sort().join(',') === 'count,id,start,type')).toBe(true);
    expect(healingTransport.maxDifference).toBeLessThan(1e-9);
    // The refusal each mode is asked of: in the DOS versions Black Sleep, which leaves the attacker
    // no movement, a refusal of the group whose attacker cannot attack any defender; CoM2's click
    // tests no movement, and is asked of a defender that cannot be hit, which Flight keeps from a
    // melee attacker that neither flies nor throws, breathes or gazes, and Invisibility from a
    // ranged attacker with no Illusion Immunity.
    const caster = versionEngine(version) === 'caster';
    const refusals = caster ? { ranking: 'defender',
      melee: { b: [{ key: 'enchantment_flying', enabled: true, value: true }] },
      ranged: { b: [{ key: 'enchantment_invisibility', enabled: true, value: true }] } }
      : { ranking: 'attacker', melee: { a: [{ key: 'blackSleep', enabled: true, value: true }] },
        ranged: { a: [{ key: 'blackSleep', enabled: true, value: true }] } };
    const annotations = await page.evaluate(async refusals => {
      const version = document.getElementById('gameVersion').value;
      const engine = engineRoutines(version);
      // One unit with a missile attack, so the ranged matrix has an attacker too.
      unitDatabases[version] = rosterRecordsForVersion(version)
        .filter(u => u.name === 'High Men Bowmen');
      for (const side of ['a', 'b']) populateUnitDropdown(side + 'Unit', unitDatabases[version]);
      const reports = [];
      for (const mode of ['melee', 'ranged']) for (const kind of ['invalid', 'refusal']) {
        pageState = { ...pageState, matrix: kind === 'invalid'
          ? { a: [{ key: 'damageTaken', enabled: true, value: 100 }], b: [], global: [] }
          : { a: [], b: [], global: [], ...refusals[mode] } };
        const cache = await buildMatrixCache(matrixEnchantmentRows('a'), matrixEnchantmentRows('b'), mode);
        const cell = cache.rows[0].cells[0];
        const card = engine.card(engine.prepareCards(cache.rows[0].info.state,
          cache.defenders[0].state, matrixGlobals(mode, version)));
        // Either shows a dash with its reason: Damage Taken 100 leaves the attacker no figure, an
        // invalid matchup; the refusal names its engine test.
        const view = matrixCellPresentation(cell, mode);
        const sortKey = mode === 'ranged' ? rangedMatrixAttackerMeanDamage(cache.rows[0].cells, [0])
          : meleeMatrixAttackerSortKey(cache.rows[0].cells, [0]);
        const defenderSortKey = mode === 'ranged' ? rangedMatrixDefenderMeanDamage(cache.rows, 0)
          : meleeMatrixDefenderSortKey(cache.rows, 0);
        reports.push({ mode, kind, cell,
          expectedInvalid: card.result.invalid.length ? card.result.invalid : null,
          expectedNote: card.result.refusal ? card.result.refusal.message : null,
          text: view.text, tooltip: view.tooltip, className: view.className, sortKey,
          defenderSortKey });
      }
      return reports;
    }, refusals);
    for (const { mode, kind, cell, expectedInvalid, expectedNote, text, tooltip, className,
      sortKey, defenderSortKey } of annotations) {
      expect(cell.unsupported).toBeNull();
      expect(cell.invalid).toEqual(expectedInvalid);
      expect(cell.note).toEqual(expectedNote);
      expect(text).toBe('—');
      expect(className).toBe(`matrix-cell matrix-cell-${kind === 'invalid' ? 'invalid' : 'refused'}`);
      expect(tooltip).toBe(kind === 'invalid' ? 'Invalid matchup: the Attacker has no hit points '
        + 'left: Damage Taken 100 destroys every figure.' : expectedNote);
      if (kind === 'invalid') {
        expect(defenderSortKey).toBeNull();
        expect(sortKey).toBeNull();
        expect(cell.ratio).toBeNull();
        expect(cell.invalid.map(statement => statement.reason).join(' ')).toContain('Damage Taken 100');
      } else {
        // A refusal counts in the attacker's ranking as its loss, and in the defender's ranking
        // only where the defender cannot be hit, as its win.
        expect(defenderSortKey).toEqual(refusals.ranking === 'defender'
          ? (mode === 'ranged' ? 0 : { winShare: 1, meanLog: 2 }) : null);
        expect(sortKey).toEqual(mode === 'ranged' ? 0 : { winShare: 0, meanLog: -2 });
        expect(cell.ratio).toBeNull();
        expect(cell.refused).toBe(true);
        expect(cell.refusalRanking).toBe(refusals.ranking);
        expect(cell.note).toContain('Attack refused');
      }
    }
    // An invalid matchup and each refusal group, alone in a unit's line and beside a numbered
    // cell: an invalid matchup counts in neither ranking; an attacker that cannot attack any
    // defender loses in its own ranking only; a defender that cannot be hit is the attacker's loss
    // and the defender's win.
    const groupKeys = await page.evaluate(() => Object.fromEntries(
      ['matchup', 'attacker', 'defender'].map(group => {
        const refused = group === 'matchup'
          ? { ratio: null, refused: false, refusalRanking: null, invalid: [{ reason: 'x' }] }
          : { ratio: null, refused: true, refusalRanking: group };
        const numbered = { ratio: 4, refused: false, refusalRanking: null };
        const keys = line => ({
          meleeAttacker: meleeMatrixAttackerSortKey(line, line.map((_, i) => i)),
          meleeDefender: meleeMatrixDefenderSortKey(line.map(cell => ({ cells: [cell] })), 0),
          rangedAttacker: rangedMatrixAttackerMeanDamage(line, line.map((_, i) => i)),
          rangedDefender: rangedMatrixDefenderMeanDamage(line.map(cell => ({ cells: [cell] })), 0),
        });
        return [group, { alone: keys([refused]), mixed: keys([refused, numbered]) }];
      })));
    // An invalid matchup the click reports is hatched like a unit with no hit points, and names
    // what else is not computed yet; a cell the port does not compute yet shows `?` with its
    // reasons.
    const views = await page.evaluate(() => [
      { ratio: null, refused: false, invalid: [{ reason: 'x' }], unsupported: null },
      { ratio: null, refused: false, invalid: [{ reason: 'x' }], unsupported: ['Some input'] },
      { ratio: null, refused: false, invalid: null, unsupported: ['Some input'] },
    ].map(cell => matrixCellPresentation(cell, 'melee')));
    expect(views.map(({ className, text, tooltip }) => [className, text, tooltip])).toEqual([
      ['matrix-cell matrix-cell-invalid', '—', 'Invalid matchup: x.'],
      ['matrix-cell matrix-cell-invalid', '—', 'Invalid matchup: x.\nNot computed yet: Some input'],
      ['matrix-cell matrix-cell-unsupported', '?', 'Not computed yet: Some input']]);
    const log4 = Math.log10(4);
    // The melee key ranks by the share of counted matchups won, a ratio of exactly 1 as half a
    // win: an attacker with ratios 1 and 4 has won 1.5 of 2.
    const tied = await page.evaluate(() => meleeMatrixAttackerSortKey(
      [{ ratio: 1, refused: false }, { ratio: 4, refused: false }], [0, 1]));
    expect(tied.winShare).toBe(0.75);
    expect(tied.meanLog).toBeCloseTo(log4 / 2, 12);
    for (const [group, { alone, mixed }] of Object.entries(groupKeys)) {
      const attackerCounts = group !== 'matchup';
      const defenderCounts = group === 'defender';
      expect(alone.meleeAttacker).toEqual(attackerCounts ? { winShare: 0, meanLog: -2 } : null);
      expect(alone.rangedAttacker).toBe(attackerCounts ? 0 : null);
      expect(alone.meleeDefender).toEqual(defenderCounts ? { winShare: 1, meanLog: 2 } : null);
      expect(alone.rangedDefender).toBe(defenderCounts ? 0 : null);
      expect(mixed.meleeAttacker.winShare).toBe(attackerCounts ? 0.5 : 1);
      expect(mixed.meleeAttacker.meanLog).toBeCloseTo(attackerCounts ? (-2 + log4) / 2 : log4, 12);
      expect(mixed.rangedAttacker).toBe(attackerCounts ? 2 : 4);
      expect(mixed.meleeDefender.winShare).toBe(defenderCounts ? 0.5 : 0);
      expect(mixed.meleeDefender.meanLog).toBeCloseTo(defenderCounts ? (2 - log4) / 2 : -log4, 12);
      expect(mixed.rangedDefender).toBe(defenderCounts ? 2 : 4);
    }
    expectNoConsoleErrors(errors);
  });
}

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
    // A sideways wheel scrolls the table wherever the pointer is over it: a cell, the sticky
    // headers and corner, and a point a cell's tooltip covers, since the tooltip never takes the
    // pointer.
    const sideways = async (label, point) => {
      await wrap.evaluate(el => { el.scrollLeft = 0; });
      await point();
      await page.mouse.wheel(200, 0);
      await expect.poll(() => wrap.evaluate(el => el.scrollLeft),
        { message: `a sideways wheel over ${label} scrolls the table` }).toBeGreaterThan(0);
    };
    for (const [label, selector] of [['a cell', '#matrixTableWrap tbody tr:nth-child(3) td:nth-child(4)'],
      ['a row header', '#matrixTableWrap tbody tr:nth-child(3) th'],
      ['a column header', '#matrixTableWrap thead th:nth-child(4)'],
      ['the corner', '#matrixTableWrap thead th:first-child']]) {
      await sideways(label, () => page.locator(selector).hover());
    }
    await sideways('a cell\'s tooltip', async () => {
      await page.locator('#matrixTableWrap tbody tr:nth-child(3) td:nth-child(4)').hover();
      await expect(page.locator('#tt')).toBeVisible();
      const tip = await page.locator('#tt').boundingBox();
      const table = await wrap.boundingBox();
      const x = Math.max(tip.x, table.x) + 10, y = Math.max(tip.y, table.y) + 10;
      expect(x < Math.min(tip.x + tip.width, table.x + table.width)
        && y < Math.min(tip.y + tip.height, table.y + table.height), 'the tooltip covers the table').toBe(true);
      await page.mouse.move(x, y);
    });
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

// On a phone the drawer overlays the matrix rather than squeezing it, the close button stays
// clear of the title, and the name column leaves room for the cells.
test('on a phone the matrix keeps its width under the open drawer', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await openCalculator(page);
  await useSmallRoster(page);
  await openMeleeMatrix(page);
  const measure = () => page.evaluate(() => {
    const rect = el => el.getBoundingClientRect();
    const wrap = rect(document.getElementById('matrixTableWrap'));
    const title = rect(document.getElementById('matrixTitle'));
    const close = rect(document.getElementById('matrixClose'));
    const nameColumn = rect(document.querySelector('#matrixTableWrap tbody th'));
    return { wrapWidth: wrap.width, nameShare: nameColumn.width / wrap.width,
      closeClear: close.left >= title.right || close.top >= title.bottom || close.bottom <= title.top };
  });
  const closed = await measure();
  await page.click('#matrixSideToggle');
  await expect(page.locator('#matrixSidePanel')).toHaveClass(/open/);
  await page.waitForTimeout(300);
  const open = await measure();
  expect(closed.nameShare).toBeLessThan(0.4);
  expect(open.wrapWidth).toBeCloseTo(closed.wrapWidth, 0);
  expect(closed.closeClear && open.closeClear).toBe(true);
  expectNoConsoleErrors(errors);
});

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
            dosNativePreparedUnit(dosPrepareUnit(item.state, item.side,
              message.contexts[item.context[0]][item.context[1]])));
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
            invalid: new Array(message.count).fill(null),
            notes: Array.from({ length: message.count }, (_, i) => 'note ' + (message.start + i)),
            sampled: new Array(message.count).fill(false),
            refused: new Array(message.count).fill(false),
            rankings: new Array(message.count).fill(null),
            damage: new Array(message.count).fill(null),
            errors: new Array(message.count).fill(null),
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
for (const version of portedVersions()) {
  test(`a page opened from a file computes the matrix the workers compute over http (${version})`, async ({ page, context }) => {
    test.setTimeout(90000);
    const matrixCells = async (target, url) => {
      const errors = await openCalculator(target, url);
      await setValue(target, 'gameVersion', version);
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
}
