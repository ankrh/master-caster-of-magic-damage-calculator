// The calculator's global invariants, asserted once over the whole page rather
// than restated inside each feature's suite.
//
// INV-1 valid PMF, INV-3 swap involution, INV-5 no console errors, INV-6 state
// round-trip. A feature that could break one of these in a way these checks
// cannot see is a gap here, to be widened here.
const { test, expect } = require('@playwright/test');
const {
  expectClickExecuted, expectNoConsoleErrors, gameVersions, versionEnabled, portedVersions, installVersionScope,
  openCalculator, setValue,
} = require('./helpers');

// --- Result invariants ---
async function selectCustom(page) {
  await page.evaluate(() => {
    for (const p of ['a', 'b']) {
      const el = document.getElementById(p + 'Unit');
      el.value = 'custom';
      el.dispatchEvent(new Event('change'));
    }
  });
}

// On a version whose support table executes a custom melee matchup: a click the port does not
// execute renders no distribution to check.
async function midMatchup(page, version) {
  await setValue(page, 'gameVersion', version);
  await selectCustom(page);
  await setValue(page, 'aFigs', '6');
  await setValue(page, 'aAtk', '7');
  await setValue(page, 'aHP', '4');
  await setValue(page, 'aDmg', '0');
  await setValue(page, 'bFigs', '6');
  await setValue(page, 'bDef', '4');
  await setValue(page, 'bHP', '8');
  await setValue(page, 'bDmg', '0');
}

// Parse the chance percentages rendered in a result panel into fractions.
async function distProbs(page, panelId) {
  return page.evaluate((panelId) => {
    const cells = document.querySelectorAll('#' + panelId + ' .dist-table tbody tr .chance-text');
    return [...cells].map(c => parseFloat(c.textContent) / 100);
  }, panelId);
}

for (const version of portedVersions()) {
  test(`rendered distribution is a valid probability distribution (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await midMatchup(page, version);
    await expectClickExecuted(page, 'the custom mid-size matchup');

    for (const panelId of ['distA', 'distB']) {
      const probs = await distProbs(page, panelId);
      expect(probs.length, `${panelId} renders rows`).toBeGreaterThan(1);
      for (const p of probs) {
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }
      const sum = probs.reduce((a, b) => a + b, 0);
      // One-decimal percentage rounding across many rows -> loose tolerance.
      expect(sum, `${panelId} probabilities sum to ~1`).toBeGreaterThan(0.95);
      expect(sum, `${panelId} probabilities sum to ~1`).toBeLessThan(1.05);
    }
    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions()) {
  test(`swap button is involutive and exchanges the two sides (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);

    // Asymmetric configuration.
    await setValue(page, 'gameVersion', version);
    await selectCustom(page);
    await setValue(page, 'aAtk', '9');
    await setValue(page, 'aFigs', '4');
    await setValue(page, 'bDef', '6');
    await setValue(page, 'bHP', '12');
    await setValue(page, 'aAbil_firstStrike', true);
    await setValue(page, 'aCityPosition', 'wall');
    await setValue(page, 'aDosSpecial', '3');
    await setValue(page, 'aDosFlag_poison', true);

    const before = await page.evaluate(() => collectState());
    const aAtk0 = await page.locator('#aAtk').inputValue();
    const bDef0 = await page.locator('#bDef').inputValue();
    // A version without the Overland defender control keeps card B's side the strategic defender
    // across a swap; where it is offered, the side it names follows its unit (`pageStateSwap`).
    const offered = await page.evaluate(
      v => globalEnchantmentAllowedForVersion('strategicDefender', v), version);
    if (!offered) await expect(page.locator('#strategicDefenderField')).toBeHidden();
    await expect(page.locator('#strategicDefender')).toHaveValue('b');

    await page.click('#swapBtn');

    // One swap actually exchanges sides: firstStrike moved to defender, stats swapped, and the
    // strategic defender is card B's side or followed its unit.
    await expect(page.locator('#bAbil_firstStrike')).toBeChecked();
    await expect(page.locator('#aAbil_firstStrike')).not.toBeChecked();
    expect(await page.locator('#bAtk').inputValue()).toBe(aAtk0);
    expect(await page.locator('#aDef').inputValue()).toBe(bDef0);
    await expect(page.locator('#bCityPosition')).toHaveValue('wall');
    await expect(page.locator('#aCityPosition')).toHaveValue('outside');
    await expect(page.locator('#bDosSpecial')).toHaveValue('3');
    await expect(page.locator('#bDosFlag_poison')).toBeChecked();
    await expect(page.locator('#aDosFlag_poison')).not.toBeChecked();
    await expect(page.locator('#strategicDefender')).toHaveValue(offered ? 'a' : 'b');

    const once = await page.evaluate(() => collectState());
    expect(once, 'a single swap changes state').not.toEqual(before);

    // Involution: swapping again returns to the original state.
    await page.click('#swapBtn');
    const twice = await page.evaluate(() => collectState());
    expect(twice).toEqual(before);

    expectNoConsoleErrors(errors);
  });
}

// --- Persistence ---
test('collecting the saved state preserves the live page and transient interaction', async ({ page }) => {
  const errors = await openCalculator(page);
  const observed = await page.evaluate(() => {
    const search = document.getElementById('aUnitSearch');
    search.value = 'unfinished search';
    search.focus();
    const section = document.querySelector('.abilities-section');
    ABIL_TOGGLE_GROUPS.forEach(group => section.classList.remove(groupHidingClass(group)));
    const before = collectState();
    const held = pageState;
    const records = JSON.stringify(pageState);
    const className = section.className;
    const result = document.getElementById('breakdownGrid').firstElementChild;
    const saveTimer = _saveTimer;
    const observer = new MutationObserver(() => {});
    observer.observe(document.getElementById('calcMain'), {
      subtree: true, childList: true, attributes: true, characterData: true,
    });
    const after = collectState();
    const changes = observer.takeRecords().length;
    observer.disconnect();
    return {
      before, after, changes,
      recordsUnchanged: pageState === held && records === JSON.stringify(pageState),
      resultUnchanged: result === document.getElementById('breakdownGrid').firstElementChild,
      transientUnchanged: document.activeElement === search && search.value === 'unfinished search'
        && section.className === className,
      executionUnchanged: _saveTimer === saveTimer,
    };
  });
  expect(observed.after).toEqual(observed.before);
  expect(observed.changes).toBe(0);
  expect(observed.recordsUnchanged).toBe(true);
  expect(observed.resultUnchanged).toBe(true);
  expect(observed.transientUnchanged).toBe(true);
  expect(observed.executionUnchanged).toBe(true);
  expectNoConsoleErrors(errors);
});

// Reset writes the default calculator state, and the card's reader reads back exactly that state.
for (const version of gameVersions()) {
  test(`Reset's controls hold the default calculator state for ${version}`, async ({ page }) => {
    const errors = await openCalculator(page);
    const observed = await page.evaluate((version) => {
      resetCalculatorState(version);
      const built = defaultPageState(version);
      return {
        built: { version: built.version, selections: built.selections, a: built.a, b: built.b,
          globals: built.globals },
        rendered: {
          version: document.getElementById('gameVersion').value,
          selections: { a: document.getElementById('aUnit').value, b: document.getElementById('bUnit').value },
          a: collectCardState('a'), b: collectCardState('b'),
          globals: globalsFrameFields(collectGlobals()),
        },
      };
    }, version);
    expect(observed.rendered).toEqual(observed.built);
    expectNoConsoleErrors(errors);
  });
}

async function openPersistent(page, path = '/') {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.route('**://plausible.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await installVersionScope(page);
  await installCanonicalState(page);
  await page.goto(path);
  await page.waitForFunction(() => window.calculatorReady === true);
  return errors;
}

// A state's JSON with every object's keys sorted, for comparing a stored state with a collected one.
function installCanonicalState(page) {
  return page.addInitScript(() => {
    window.canonicalState = value => JSON.stringify(value, (key, node) =>
      node && typeof node === 'object' && !Array.isArray(node)
        ? Object.fromEntries(Object.keys(node).sort().map(k => [k, node[k]])) : node);
  });
}

// The page state localStorage holds, decoded, or null.
function storedState(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem(PAGE_STATE_KEY);
    return raw ? JSON.parse(lzDecode(raw)) : null;
  });
}

for (const version of portedVersions()) {
  test(`page state survives a reload via localStorage (${version})`, async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = await openPersistent(page);

    // A spread of control kinds distinct from defaults, on custom cards, whose stat and innate
    // controls are their own.
    await setValue(page, 'gameVersion', version);
    await selectCustom(page);
    await setValue(page, 'aAtk', '11');
    await setValue(page, 'bDef', '6');
    await setValue(page, 'aAbil_firstStrike', true);
    await setValue(page, 'aRtbType', 'missile');
    await setValue(page, 'aRtb', '5');
    await setValue(page, 'rangedCheck', true);
    await setValue(page, 'matrixAttackerNameFilter', 'Life\nBears');

    const state = await page.evaluate(() => collectState());

    // Wait for the debounced save (~250ms) to land *this* state in localStorage. Waiting on the
    // blob's existence alone returns on any earlier write: the debounce runs 250ms after the last
    // change, so a stall during setup lands a state holding only the edits made so far, and the
    // reload below would restore that instead of the state under test. Requiring the stored state
    // to equal the one just collected still fails if a write is genuinely lost — the wait times out.
    await page.waitForFunction((expected) => {
      const raw = localStorage.getItem(PAGE_STATE_KEY);
      if (!raw) return false;
      try { return canonicalState(JSON.parse(lzDecode(raw))) === canonicalState(expected); }
      catch (err) { return false; }
    }, state);

    // Real reload: the persistent opener never installed a localStorage-clearing
    // init script, so the state is read back on load.
    await page.reload();
    await page.waitForFunction(() => window.calculatorReady === true);

    const state2 = await page.evaluate(() => collectState());
    expect(state2).toEqual(state);

    // DOM spot-checks: guards against collectState/applyState colluding to ignore a control.
    await expect(page.locator('#gameVersion')).toHaveValue(version);
    await expect(page.locator('#aAtk')).toHaveValue('11');
    await expect(page.locator('#bDef')).toHaveValue('6');
    await expect(page.locator('#aAbil_firstStrike')).toBeChecked();
    await expect(page.locator('#rangedCheck')).toBeChecked();
    await expect(page.locator('#matrixAttackerNameFilter')).toHaveValue('Life\nBears');

    expectNoConsoleErrors(errors);
    await context.close();
  });
}

// The values of controls a version does not offer are held across a switch and a reload, and a
// switch back restores them; Damage Taken is kept. Needs two ported versions that differ in their
// controls: CoM 1 offers Blood Lust, Chaos Surge holders and the Overland defender, MoM 1.31 none.
test('a version switch holds the controls it hides, across a reload', async ({ browser }) => {
  test.skip(!versionEnabled('com_6.08'), 'needs CoM 6.08 beside MoM 1.31');
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = await openPersistent(page);
  await setValue(page, 'gameVersion', 'com_6.08');
  await setValue(page, 'aAbil_bloodLust', true);
  await setValue(page, 'chaosSurge', '3');
  await setValue(page, 'cityWalls', 'intact');
  await setValue(page, 'strategicDefender', 'a');
  await setValue(page, 'aDmg', '2');
  const before = await page.evaluate(() => collectState());

  await setValue(page, 'gameVersion', 'mom_1.31');
  await expect(page.locator('#aDmg')).toHaveValue('2');
  const hidden = await page.evaluate(() => ({ abilities: pageState.a.abilities.bloodLust,
    chaosSurge: pageState.globals.chaosSurge, held: collectState().held }));
  expect(hidden).toEqual({ abilities: false, chaosSurge: '0', held: {
    a: { abilities: { bloodLust: true } }, globals: { chaosSurge: '3', strategicDefender: 'a' } } });

  const saved = await page.evaluate(() => collectState());
  await page.waitForFunction((expected) => {
    const raw = localStorage.getItem(PAGE_STATE_KEY);
    try { return !!raw && canonicalState(JSON.parse(lzDecode(raw))) === canonicalState(expected); }
    catch (err) { return false; }
  }, saved);
  await page.reload();
  await page.waitForFunction(() => window.calculatorReady === true);
  expect(await page.evaluate(() => collectState())).toEqual(saved);

  await setValue(page, 'gameVersion', 'com_6.08');
  expect(await page.evaluate(() => collectState())).toEqual(before);
  expectNoConsoleErrors(errors);
  await context.close();
});

for (const version of portedVersions()) {
  test(`Reset returns state to a truly-fresh-page blob from ${version}`, async ({ browser, context }) => {
    // A truly fresh page (cleared localStorage) — the reference blob.
    const freshPage = await context.newPage();
    const freshErrors = await openCalculator(freshPage);
    const freshBlob = await freshPage.evaluate(() => collectState());

    // A separate context we mutate, then Reset.
    const dirtyCtx = await browser.newContext();
    const page = await dirtyCtx.newPage();
    const errors = await openPersistent(page);

    // The colour scheme is the viewer's preference, not calculator state: a stored scheme the build
    // does not offer is discarded, a chosen one survives Reset, and the saved state the Reset
    // comparison below reads does not carry it.
    await page.evaluate(() => localStorage.setItem(COLOUR_SCHEME_KEY, 'retired-scheme'));
    await page.reload();
    await page.waitForFunction(() => window.calculatorReady === true);
    const defaultScheme = await page.evaluate(() => DEFAULT_COLOUR_SCHEME);
    await expect(page.locator('html')).toHaveAttribute('data-scheme', defaultScheme);
    expect(await page.evaluate(() => localStorage.getItem(COLOUR_SCHEME_KEY))).toBeNull();
    const otherScheme = await page.evaluate(
      () => COLOUR_SCHEMES.find(scheme => scheme.id !== DEFAULT_COLOUR_SCHEME).id);
    await page.selectOption('#colourScheme', otherScheme);

    await setValue(page, 'gameVersion', version);
    await selectCustom(page);
    await setValue(page, 'aAtk', '13');
    await setValue(page, 'bRes', '9');
    await setValue(page, 'aAbil_firstStrike', true);
    await setValue(page, 'matrixDefenderNameFilter', 'Bears');

    const dirty = await page.evaluate(() => collectState());
    expect(dirty).not.toEqual(freshBlob); // sanity: we actually changed something

    await page.click('#resetBtn');
    await page.waitForFunction(() => window.calculatorReady === true);

    const afterReset = await page.evaluate(() => collectState());
    expect(afterReset).toEqual(freshBlob);
    await expect(page.locator('#gameVersion')).toHaveValue(freshBlob.version);
    await expect(page.locator('#matrixDefenderNameFilter')).toHaveValue('');
    await expect(page.locator('html')).toHaveAttribute('data-scheme', otherScheme);
    await expect(page.locator('#colourScheme')).toHaveValue(otherScheme);
    expect(await page.evaluate(() => localStorage.getItem(COLOUR_SCHEME_KEY))).toBe(otherScheme);

    expectNoConsoleErrors(freshErrors);
    expectNoConsoleErrors(errors);
    await dirtyCtx.close();
  });
}

// Seed a saved state that is valid except for the stated paths, then reload through the real
// init path. The state is written from an init script so the outgoing page's debounced save
// cannot race it. `mutation` is a list of [path, value] pairs into the collected state; the
// value `DELETE` deletes the key.
const DELETE = '__delete__';
async function reloadWithSavedBlob(page, version, edits, mutation) {
  await setValue(page, 'gameVersion', version);
  for (const [id, value] of Object.entries(edits)) await setValue(page, id, value);
  const blob = await page.evaluate(([pairs, remove]) => {
    const seed = collectState();
    for (const [path, value] of pairs) {
      const parent = path.slice(0, -1).reduce((node, key) => node[key], seed);
      if (value === remove) delete parent[path[path.length - 1]];
      else parent[path[path.length - 1]] = value;
    }
    return seed;
  }, [mutation, DELETE]);
  const encoded = await page.evaluate((seed) => lzEncode(JSON.stringify(seed)), blob);
  await page.addInitScript((value) => {
    try { localStorage.setItem('pageState_v2', value); } catch (e) {}
  }, encoded);
  await page.reload();
  await page.waitForFunction(() => window.calculatorReady === true);
  return blob;
}

// A saved value its control does not offer halts the restore, and the state is discarded rather
// than restored with a control the user never chose (CLAUDE.md, *Input/output contract*). `beam`
// on the DOS shared-slot select and `magic_c` on the modern ranged select are real selections an
// earlier build retired; the others are values no build offered. The rows whose offered set is the
// version's (the shared-slot types, a global's options, the roster, a matrix row's options) run
// for each ported version; the others test parsing that no version changes.
const perPortedVersion = (label, ...rest) => portedVersions().map(version =>
  [`${label} (${version})`, version, ...rest]);
for (const [label, version, edits, path, value, reported] of [
  ['modern ranged projectile', 'com2_1.05.11',
    { aUnit: 'custom', aModernRangedType: 'missile', aModernRanged: '5' },
    ['a', 'modernAttacks', 'rangedType'], 'magic_c', ['aModernRangedType', 'magic_c']],
  ...perPortedVersion('DOS shared-slot type', { aUnit: 'custom', aRtbType: 'missile', aRtb: '5' },
    ['a', 'rtbType'], 'beam', ['side a', 'beam']),
  ...perPortedVersion('global select value', {}, ['globals', 'cityWalls'], 'crumbled',
    ['#cityWalls', 'crumbled']),
  ...perPortedVersion('roster selection', {}, ['selections', 'b'], '99999', ['#bUnit', '99999']),
  ['card number', 'mom_1.31', { aUnit: 'custom' }, ['a', 'atk'], '7.5', ['#aAtk', '7.5']],
  ['card To hit off its step', 'mom_1.31', { aUnit: 'custom' }, ['a', 'toHitMod'], '15',
    ['#aToHitMod="15"', 'multiples of 10']],
  ['checkbox value', 'mom_1.31', { aUnit: 'custom' }, ['a', 'abilities', 'firstStrike'], 'yes',
    ['abilities.firstStrike', 'yes']],
  ...perPortedVersion('matrix row value', {}, ['matrix', 'global'],
    [{ key: 'nodeAura', enabled: true, value: 'life' }], ['global nodeAura="life"']),
  ['matrix name filter', 'mom_1.31', {}, ['matrixNameFilters'], { attacker: 'Life\r\nBears' },
    ['#matrixAttackerNameFilter', 'Life\\r\\nBears']],
]) {
  test(`a saved ${label} this build does not offer halts the restore`, async ({ browser }) => {
    test.skip(!versionEnabled(version), 'Version remains paused');
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = await openPersistent(page);
    // This context started with empty localStorage, so this is the fresh-page reference.
    const fresh = await page.evaluate(() => collectState());

    await reloadWithSavedBlob(page, version, edits, [[path, value]]);

    // Clean defaults, rather than the saved version with a blank control in it.
    const restored = await page.evaluate(() => collectState());
    expect(restored).toEqual(fresh);
    // And loud: the report names the control and the value it could not restore.
    const report = errors.join('\n');
    for (const text of reported) expect(report).toContain(text);

    await context.close();
  });
}

// A key this build does not have is ignored, and an ability key the state lacks restores as the
// control's off value.
test('a saved state ignores keys this build does not have', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = await openPersistent(page);
  const seed = await reloadWithSavedBlob(page, 'mom_1.31',
    { aUnit: 'custom', aAtk: '9', aAbil_firstStrike: true, matrixDefenderNameFilter: 'Bears' }, [
    [['retiredTopLevel'], 1],
    [['a', 'retiredField'], 'x'],
    [['a', 'abilities', 'retiredAbility'], true],
    [['globals', 'retiredGlobal'], true],
    [['matrixNameFilters', 'retiredSide'], 'x'],
    [['a', 'abilities', 'firstStrike'], DELETE],
  ]);
  const restored = await page.evaluate(() => collectState());
  delete seed.retiredTopLevel;
  delete seed.a.retiredField;
  delete seed.a.abilities.retiredAbility;
  delete seed.globals.retiredGlobal;
  delete seed.matrixNameFilters.retiredSide;
  expect(restored).toEqual(seed);
  await expect(page.locator('#aAtk')).toHaveValue('9');
  await expect(page.locator('#aAbil_firstStrike')).not.toBeChecked();
  await expect(page.locator('#matrixDefenderNameFilter')).toHaveValue('Bears');
  expectNoConsoleErrors(errors);
  await context.close();
});

// A roster card's locked fields are its record's on restore, whatever the saved state carries
// for them: a state saved before an innate control existed (MoM 1.31 Flying), or holding a
// stale value, restores as a selection of the unit states the card now, through localStorage
// and through a share link, and its click computes. The saved form carries none of them.
for (const version of portedVersions()) {
  test(`a restored roster card takes its locked fields from its record (${version})`, async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = await openPersistent(page);
    await setValue(page, 'gameVersion', version);
    const ids = await page.evaluate(version => Object.fromEntries(['Chaos Spawn', 'Gorgons'].map(name =>
      [name, String(loadUnitDatabase(version).find(unit => unit.name === name).id)])), version);
    await setValue(page, 'aUnit', ids['Chaos Spawn']);
    await setValue(page, 'bUnit', ids.Gorgons);
    await setValue(page, 'aDmg', '3');
    // A globals frame value in the saved state, where the port executes it: the Caster port
    // executes no city global (`casterCreatePreparationContext`, `caster_translate.js`).
    if (await page.evaluate(version => nativeEngineOf(version) === 'dos', version)) {
      await setValue(page, 'wallOfFire', true);
    }
    const expected = await page.evaluate(() => ({ a: pageState.a, b: pageState.b,
      saved: collectState() }));
    expect(expected.a.abilities.flying, 'the Chaos Spawn row states Flying').toBe(true);
    expect(Object.keys(expected.saved.a).sort()).toEqual(
      ['abilities', 'armor', 'cityPosition', 'dmg', 'hero', 'level', 'weapon']);

    // An earlier build's saved form: each card carrying its locked fields, card a's without the
    // Flying row and with a Melee its row does not state.
    const older = await page.evaluate(() => {
      const blob = collectState();
      for (const side of ['a', 'b']) {
        const { prefix: _side, ...card } = pageState[side];
        blob[side] = { ...card, abilities: { ...card.abilities } };
      }
      delete blob.a.abilities.flying;
      blob.a.atk = String(Number(blob.a.atk) + 1);
      return blob;
    });
    const encoded = await page.evaluate((blob) => lzEncode(JSON.stringify(blob)), older);

    const check = async (target, label) => {
      const restored = await target.evaluate(() => ({ a: pageState.a, b: pageState.b,
        saved: collectState() }));
      expect(restored, label).toEqual(expected);
      await expect(target.locator('#aAbil_flying')).toBeChecked();
      await expect(target.locator('#aAtk')).toHaveValue(expected.a.atk);
      await expectClickExecuted(target, label);
    };

    await page.addInitScript((value) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('pageState_v2', value);
    }, encoded);
    await page.reload();
    await page.waitForFunction(() => window.calculatorReady === true);
    await check(page, 'restored from localStorage');

    const page2 = await context.newPage();
    const errors2 = await openPersistent(page2, '/#s=' + encoded);
    await check(page2, 'restored from a share link');

    expectNoConsoleErrors(errors);
    expectNoConsoleErrors(errors2);
    await context.close();
  });
}

// A state in a format this build does not restore — every state saved before card states — is
// reported and discarded: a stored one is removed, and a share link falls back to the
// recipient's own stored state, on load and when pasted into an open page.
test('an older saved state and share link are discarded', async ({ browser }) => {
  const older = { v: 2, ids: { gameVersion: 'mom_1.31', aAtk: '11' },
    identity: { a: {}, b: {} }, matrix: { a: [], b: [], global: [] } };
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = await openPersistent(page);
  const fresh = await page.evaluate(() => collectState());

  const encoded = await page.evaluate((blob) => lzEncode(JSON.stringify(blob)), older);
  await page.addInitScript((value) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('pageState_v2', value);
  }, encoded);
  await page.reload();
  await page.waitForFunction(() => window.calculatorReady === true);
  expect(await page.evaluate(() => collectState())).toEqual(fresh);
  expect(errors.join('\n')).toContain('this build restores format 3');
  const stored = await storedState(page);
  expect(stored === null || stored.v === 3).toBe(true);

  // The recipient's own state, then an older link on load and pasted into the open page.
  await setValue(page, 'aAtk', '13');
  const own = await page.evaluate(() => collectState());
  await page.waitForFunction((expected) => {
    const raw = localStorage.getItem(PAGE_STATE_KEY);
    return !!raw && canonicalState(JSON.parse(lzDecode(raw))) === canonicalState(expected);
  }, own);
  const link = await page.evaluate(
    (blob) => '#s=' + LZString.compressToEncodedURIComponent(JSON.stringify(blob)), older);
  const page2 = await context.newPage();
  const errors2 = await openPersistent(page2, '/' + link);
  expect(await page2.evaluate(() => collectState())).toEqual(own);
  expect(await page2.evaluate(() => location.hash)).toBe('');
  expect(errors2.join('\n')).toContain('this build restores format 3');
  await page2.close();

  errors.length = 0;
  await page.evaluate((hash) => { location.hash = hash; }, link);
  await page.waitForFunction(() => location.hash === '');
  expect(await page.evaluate(() => collectState())).toEqual(own);
  expect(errors.join('\n')).toContain('this build restores format 3');
  await context.close();
});

// Rejecting an unofferable value on the way in is only well-founded if the page never writes one
// on the way out. The modern projectile tokens reach the page through a fixture's modern Ranged
// channel and through a roster record's ranged type in the shared slot, Warlord [362] Wanderer
// being `magic`; each select has to offer what it is handed.
test('no control is left holding a value its own option list does not offer', async ({ page }) => {
  test.skip(!versionEnabled('com2_warlord_1.5.12.9'), 'Modern-version coverage remains paused');
  const errors = await openCalculator(page);
  const result = await page.evaluate(() => {
    const blanks = [];
    const check = where => {
      for (const el of document.querySelectorAll('#calcMain select')) {
        if (el.selectedIndex === -1) blanks.push(where + ':' + el.id);
      }
    };
    applyPreset('alumniOfAcademyMagicRangedWarlord');  // fixture modern Ranged 'magic'
    check('fixture');
    applyPreset('wandererRosterRangedTypeWarlord');    // roster ranged type 'magic'
    check('roster');
    let threw = null;
    try { collectState(); } catch (err) { threw = String(err.message || err); }
    return { blanks, threw };
  });
  expect(result.blanks).toEqual([]);
  expect(result.threw).toBeNull();
  expectNoConsoleErrors(errors);
});

// A saved version id this build does not offer halts: substituting another version would
// reinterpret every other saved value under a rule set the user never selected.
test('a saved version id this build does not offer halts the restore', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = await openPersistent(page);
  const fresh = await page.evaluate(() => collectState());

  await reloadWithSavedBlob(page, 'mom_1.31', { aAtk: '11' }, [[['version'], 'com2_0.9.0']]);

  const restored = await page.evaluate(() => collectState());
  expect(restored).toEqual(fresh);
  const reported = errors.join('\n');
  expect(reported).toContain('gameVersion');
  expect(reported).toContain('com2_0.9.0');
  // And the offending state is discarded, so it cannot re-throw on every reload.
  const stored = await storedState(page);
  expect(stored === null || stored.version !== 'com2_0.9.0').toBe(true);

  await context.close();
});

// A special-unit key this build does not define halts rather than becoming `none`.
test('a saved special-unit key this build does not define halts the restore', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = await openPersistent(page);
  const fresh = await page.evaluate(() => collectState());

  await reloadWithSavedBlob(page, 'mom_1.31', { aUnit: 'custom', aAtk: '11' },
    [[['a', 'identity', 'specialUnit'], 'juggernaut']]);

  const restored = await page.evaluate(() => collectState());
  expect(restored).toEqual(fresh);
  const reported = errors.join('\n');
  expect(reported).toContain('juggernaut');

  await context.close();
});

// The other half of the same decision: a key this build *does* define, in a version that does
// not allow it, keeps its version-scoped clamp to `none`. Retirement and version scope are
// different things, and only the first is out of range.
test('an undefined special-unit key throws while a version-disallowed one still clamps', async ({ page }) => {
  test.skip(!versionEnabled('com2_1.05.11'), 'Modern-version coverage remains paused');
  const errors = await openCalculator(page);
  const result = await page.evaluate(() => {
    const select = document.getElementById('gameVersion');
    select.value = 'com2_1.05.11';
    select.dispatchEvent(new Event('change'));
    populateSpecialUnitOptions('a', 'com2_1.05.11', 'chosen');
    const allowed = document.getElementById('aSpecialUnit').value;
    // MoM has no special-unit templates at all, so a known key clamps rather than halting.
    populateSpecialUnitOptions('a', 'mom_1.31', 'chosen');
    const clamped = document.getElementById('aSpecialUnit').value;
    let threw = null;
    try {
      populateSpecialUnitOptions('a', 'com2_1.05.11', 'juggernaut');
    } catch (err) { threw = String(err.message || err); }
    let identityThrew = null;
    try {
      setIdentityControls('a', { baseRace: 'Dwarf', specialUnit: 'juggernaut' });
    } catch (err) { identityThrew = String(err.message || err); }
    return { allowed, clamped, threw, identityThrew };
  });
  expect(result.allowed).toBe('chosen');
  expect(result.clamped).toBe('none');
  expect(result.threw).toContain('juggernaut');
  expect(result.identityThrew).toContain('juggernaut');
  expectNoConsoleErrors(errors);
});

// --- Share link ---
for (const version of portedVersions()) {
  test(`share link restores the full calculator state (${version})`, async ({ page, context }) => {
    const errors = await openCalculator(page);

    // Build a state that differs from the defaults across several control
    // kinds: version select, stat inputs, ability checkbox, a global toggle. The cards are custom,
    // so their stat and innate controls are their own.
    await setValue(page, 'gameVersion', version);
    await selectCustom(page);
    await setValue(page, 'aAtk', '9');
    await setValue(page, 'bDef', '7');
    await setValue(page, 'aAbil_firstStrike', true);
    await setValue(page, 'aRtbType', 'missile');
    await setValue(page, 'aRtb', '4');
    await setValue(page, 'rangedCheck', true);
    await setValue(page, 'matrixDefenderNameFilter', 'Bears');

    const state = await page.evaluate(() => collectState());
    const shareUrl = await page.evaluate(
      () => '/#s=' + LZString.compressToEncodedURIComponent(JSON.stringify(collectState())));

    // Load the link in a fresh page (fresh localStorage via openCalculator).
    const page2 = await context.newPage();
    const errors2 = await openCalculator(page2, shareUrl);

    // Fixpoint: re-serializing the restored state must reproduce the original.
    const state2 = await page2.evaluate(() => collectState());
    expect(state2).toEqual(state);

    // And the DOM actually reflects it (guards against collectState/applyState
    // agreeing with each other while both ignoring a control).
    await expect(page2.locator('#gameVersion')).toHaveValue(version);
    await expect(page2.locator('#aAtk')).toHaveValue('9');
    await expect(page2.locator('#bDef')).toHaveValue('7');
    await expect(page2.locator('#aAbil_firstStrike')).toBeChecked();
    await expect(page2.locator('#rangedCheck')).toBeChecked();
    await expect(page2.locator('#matrixDefenderNameFilter')).toHaveValue('Bears');

    expectNoConsoleErrors(errors);
    expectNoConsoleErrors(errors2);
  });
}
