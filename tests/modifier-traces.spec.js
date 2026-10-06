// The hover chain: the write-log chain behind every calculated stat, read back from the engine
// port (`dosStatChains`, `dos_run.js`) and formatted by `formatWriteChainTooltip` (`ui_card.js`),
// and the same presentation on the per-rider histograms.
const { test, expect } = require('@playwright/test');
const { expectNoConsoleErrors, openCalculator, setValue, versionEnabled } = require('./helpers');

// A fixture installed through the harness door `applyPreset` documents and applied by the app's
// own driver, so a renamed or version-gated control fails here rather than being bypassed.
async function applySyntheticPreset(page, name, fixture) {
  await page.evaluate(([name, fixture]) => {
    PRESETS[name] = fixture;
    applyPreset(name);
  }, [name, fixture]);
}

const NO_SPECIAL = { magnitude: 0, flags: { stoningTouch: false, deathTouch: false,
  lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } };

// Two MoM 1.31 custom cards the engine port executes: Elite and Mithril on one side, Veteran on
// the other, so the level ladder and the weapon write both reach the chains.
const LEVELLED_CARDS = {
  desc: 'modifier-traces: two levelled MoM 1.31 custom cards.',
  version: 'mom_1.31',
  a: { race: 'Barbarian', figs: 2, atk: 3, def: 2, res: 5, hp: 4, level: 'elite',
    weapon: 'mithril', dosSpecial: NO_SPECIAL },
  b: { race: 'Barbarian', figs: 3, atk: 4, def: 3, res: 6, hp: 5, level: 'veteran',
    dosSpecial: NO_SPECIAL },
  expected: { dmgToA: 0, dmgToB: 0 },
};

// The card's calculated outputs, by the chain key the port publishes (`DOS_STAT_CHAINS`,
// `dos_run.js`; `updateModifiedDisplay`, `ui_card.js`), with the editable control each one's
// chain starts from where the card has one.
const STAT_OUTPUTS = {
  figures: ['FigsMod', 'Figs'], melee: ['AtkMod', 'Atk'], sharedAttack: ['RtbMod', 'Rtb'],
  defense: ['DefMod', 'Def'], resistance: ['ResMod', 'Res'], hits: ['HPMod', 'HP'],
  toHitMelee: ['ToHitMeleeMod', null], toHitShared: ['ToHitRtbDisp', null],
  toBlock: ['ToBlkModDisp', null], race: ['RaceMod', null], fantastic: ['FantasticMod', null],
};

test('the chain formatter groups writes under their calls and numbers repeated ones', async ({ page }) => {
  const errors = await openCalculator(page);
  const result = await page.evaluate(() => {
    const write = (address, calls, from, to) => ({ site: `Inner@mom131:${address}`,
      stack: ['Outer', 'Inner'], calls, from, to });
    const chain = { base: 3, result: 6, entries: [
      write('0x10', [1, 2], 0, 3),
      write('0x20', [1, 3], 3, 5),
      { site: 'stated:card a:level', stack: [], calls: [], from: 5, to: 6 },
    ] };
    return {
      repeated: formatWriteChainTooltip(chain),
      single: formatWriteChainTooltip({ ...chain, result: 3, entries: chain.entries.slice(0, 1) }),
      percent: formatWriteChainTooltip({ unit: 'percent', base: 30, result: 40,
        entries: [write('0x30', [1, 2], 30, 40)] }),
      labelled: formatWriteChainTooltip({ baseLabel: 'Record value', resultLabel: 'Figure the roll used',
        base: 8, result: 8, entries: [] }),
      absentPercent: formatTraceValue(null, { unit: 'percent' }),
      absentPlain: formatTraceValue(undefined),
      zero: formatTraceValue(0, { unit: 'percent' }),
      boolean: formatTraceValue(false),
    };
  });
  // The path the writes share is dropped; the routine called twice is numbered per call.
  expect(result.repeated).toBe([
    'Editable base: 3',
    'Inner (call 1):', '  0x10: 0 → 3',
    'Inner (call 2):', '  0x20: 3 → 5',
    'Stated by card a:level: 5 → 6',
    'Displayed result: 6',
  ].join('\n'));
  expect(result.single).not.toContain('(call ');
  expect(result.percent).toBe('Editable base: 30%\nInner:\n  0x30: 30% → 40%\nDisplayed result: 40%');
  expect(result.labelled).toBe('Record value: 8\nFigure the roll used: 8');
  expect(result.absentPercent).toBe('Not set');
  expect(result.absentPlain).toBe('Not set');
  expect(result.zero).toBe('0%');
  expect(result.boolean).toBe('No');
  expectNoConsoleErrors(errors);
});

test('keyboard focus shows and refreshes the same chain; Escape dismisses it', async ({ page }) => {
  const errors = await openCalculator(page);
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);
  const output = page.locator('#aAtkMod');
  const tip = page.locator('#tt');
  await expect(output).toHaveAttribute('tabindex', '0');
  await output.focus();
  await expect(output).toBeFocused();
  await expect(output).toHaveAttribute('aria-describedby', 'tt');
  await expect(tip).toHaveAttribute('role', 'tooltip');
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip'));

  // Update through the existing driver without moving keyboard focus off the output.
  await setValue(page, 'aLevel', 'veteran');
  await expect(output).toBeFocused();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip'));
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(output).not.toHaveAttribute('aria-describedby', /\btt\b/);

  // Moving focus to an authored control uses the same overlay, with its own description.
  const input = page.locator('#aAtk');
  await input.focus();
  await expect(tip).toHaveText(await input.getAttribute('data-tooltip'));
  await expect(input).toHaveAttribute('aria-describedby', 'tt');
  expectNoConsoleErrors(errors);
});

test('every calculated stat on both cards shows its write-log chain', async ({ page }) => {
  const errors = await openCalculator(page);
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);

  const report = await page.evaluate(outputs => {
    const click = readCardClick();
    if (!click.supported) return { unsupported: click.unsupported };
    const rows = [];
    for (const side of ['a', 'b']) {
      for (const [key, [output, control]] of Object.entries(outputs)) {
        const chain = click[side].modifierTraces[key];
        const el = document.getElementById(side + output);
        rows.push({
          id: side + output,
          text: el.textContent,
          tooltip: el.dataset.tooltip,
          visible: el.classList.contains('visible'),
          control: control ? document.getElementById(side + control).value : null,
          chain: chain && chain.modified ? {
            text: formatTraceValue(chain.result, chain),
            tooltip: formatWriteChainTooltip(chain),
            steps: chain.entries.map(entry => [entry.from, entry.to]),
            result: chain.result,
          } : null,
        });
      }
    }
    return { rows };
  }, STAT_OUTPUTS);

  expect(report.unsupported, 'the port executes this click').toBeUndefined();
  for (const row of report.rows) {
    if (!row.chain) {
      // The port publishes no chain for this output (a record without a shared attack), and the
      // card shows nothing for it.
      expect({ id: row.id, text: row.text, tooltip: row.tooltip, visible: row.visible })
        .toEqual({ id: row.id, text: '', tooltip: undefined, visible: false });
      continue;
    }
    expect(row.visible, row.id).toBe(true);
    expect(row.text, row.id).toBe(row.chain.text);
    expect(row.tooltip, row.id).toBe(row.chain.tooltip);
    // The chain runs unbroken from write to write and ends on the displayed value.
    for (let k = 1; k < row.chain.steps.length; k++) {
      expect(row.chain.steps[k][0], `${row.id} step ${k}`).toBe(row.chain.steps[k - 1][1]);
    }
    if (row.chain.steps.length) expect(row.chain.steps.at(-1)[1], row.id).toBe(row.chain.result);
    const lines = row.tooltip.split('\n');
    expect(lines.at(-1), row.id).toBe(`Displayed result: ${row.text}`);
    if (row.control !== null) expect(lines[0], row.id).toBe(`Editable base: ${row.control}`);
  }

  // Elite adds two melee through the level ladder on each of the three `BU_Construct` calls the
  // click makes, and Mithril one more after it.
  const melee = report.rows.find(row => row.id === 'aAtkMod');
  expect(melee.text).toBe('6');
  expect(melee.tooltip).toContain('BU_Apply_Level_Bonus (call 1):\n  0x8FAA8: 3 → 4');
  expect(melee.tooltip).toContain('BU_Construct (call 3)');
  expect(report.rows.find(row => row.id === 'bAtkMod').text).toBe('5');

  // Pointer hover shows the chain the attribute carries, on both cards.
  for (const selector of ['#aAtkMod', '#bAtkMod']) {
    const chain = await page.locator(selector).getAttribute('data-tooltip');
    await page.locator(selector).hover();
    await expect(page.locator('#tt')).toBeVisible();
    await expect(page.locator('#tt')).toHaveText(chain);
  }
  expectNoConsoleErrors(errors);
});

test('a click the port does not execute shows no chain, and a visible chain follows the click', async ({ page }) => {
  const errors = await openCalculator(page);
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);

  const output = page.locator('#aAtkMod');
  const tip = page.locator('#tt');
  await output.hover();
  const initial = await output.getAttribute('data-tooltip');
  await expect(tip).toHaveText(initial);

  // A recalculation with the pointer stationary keeps the open tooltip on the new chain.
  await setValue(page, 'aLevel', 'veteran');
  const updated = await output.getAttribute('data-tooltip');
  expect(updated).not.toBe(initial);
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(updated);

  // Damage eliminating the starting unit is unsupported: no calculated value or chain,
  // the open tooltip closes, and the results area names the input that kept the click out.
  await setValue(page, 'aDmg', '100');
  for (const id of Object.values(STAT_OUTPUTS).map(([suffix]) => suffix)) {
    for (const side of ['a', 'b']) {
      await expect(page.locator(`#${side}${id}`)).not.toHaveClass(/\bvisible\b/);
      await expect(page.locator(`#${side}${id}`)).not.toHaveAttribute('data-tooltip', /.+/);
      await expect(page.locator(`#${side}${id}`)).not.toHaveAttribute('tabindex', /.+/);
    }
  }
  await expect(tip).toBeHidden();
  await expect(page.locator('#breakdownGrid .unsupported-click')).toContainText('Not computed yet.');
  await expect(page.locator('#breakdownGrid .unsupported-click')).toContainText('Damage Taken 100 leaves no figure standing');
  await expect(page.locator('#distA')).toBeEmpty();
  await expect(page.locator('#distB')).toBeEmpty();

  // Restoring a living unit restores the chain.
  await setValue(page, 'aDmg', '0');
  await expect(output).toHaveAttribute('data-tooltip', updated);

  if (versionEnabled('com2_warlord_1.5.12.9')) {
  // A version the port has no support table for is pending whole.
  await setValue(page, 'gameVersion', 'com2_warlord_1.5.12.9');
  await expect(page.locator('#breakdownGrid .unsupported-click'))
    .toContainText('com2_warlord_1.5.12.9 is not ported yet');
  await expect(output).not.toHaveAttribute('data-tooltip', /.+/);

  }
  // Chains belong to calculated outputs only; the controls keep their model descriptions.
  await setValue(page, 'gameVersion', 'mom_1.31');
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);
  for (const selector of ['#aAtk', '#aAbil_highPrayer', '#rangedCheck']) {
    const text = await page.locator(selector).getAttribute('data-tooltip');
    expect(text || '').not.toContain('Editable base:');
    expect(text || '').not.toContain('Displayed result:');
  }
  const misplaced = await page.locator('[data-tooltip]').evaluateAll(elements => elements
    .filter(el => el.dataset.tooltip.startsWith('Editable base:') && !el.matches('.mod-val'))
    .map(el => el.id || el.className));
  expect(misplaced, 'stat chains belong only to calculated-output spans').toEqual([]);
  expectNoConsoleErrors(errors);
});

// F222.5: the same presentation on the per-rider histograms inside a phase row. Each rider's name
// span carries the chain of the effective resistance or effective defense its roll used
// (`dosNativeClickChains`, `dos_native.js`), headed by the realm the roll named, because one defender has one
// effective resistance per realm its attacker's riders name, and this matchup has three at once.
async function riderChainTooltips(page) {
  return page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('#breakdownGrid .rider-panel')].map(panel => [
      panel.dataset.riderKey + '|' + panel.dataset.riderSide,
      (panel.querySelector('.rider-name') || {}).dataset.tooltip,
    ])));
}

test('each rider histogram carries its chain, headed by the realm its roll named', async ({ page }) => {
  const errors = await openCalculator(page);
  // Stoning Touch (Nature), Death Touch (Death) and Poison (no realm) on one attacker, against a
  // defender on a damaged wall square, which adds one defence in `BU_ProcessAttack`.
  await applySyntheticPreset(page, 'modifierTracesRiderRealms', {
    desc: 'modifier-traces: three rider realms of one defender inside one attack.',
    version: 'mom_1.31',
    cityWalls: 'damaged',
    a: { race: 'Barbarian', atk: 4, hp: 10, dosSpecial: { magnitude: 2, flags: {
      stoningTouch: true, deathTouch: true, lifeSteal: false, poison: true, holyBonus: false,
      resistanceToAll: false } } },
    b: { race: 'Barbarian', figs: 2, def: 4, res: 8, hp: 6, cityPosition: 'wall',
      dosSpecial: NO_SPECIAL },
    expected: { dmgToA: 0, dmgToB: 0 },
  });
  const chains = await riderChainTooltips(page);

  expect(chains['stoningTouch|def']).toContain('Effective Resistance (defender) vs Nature');
  expect(chains['deathTouch|def']).toContain('Effective Resistance (defender) vs Death');
  expect(chains['poison|def']).toContain('Effective Resistance (defender), realm-less roll');
  for (const key of ['stoningTouch|def', 'deathTouch|def', 'poison|def']) {
    expect(chains[key].split('\n'), key).toContain('Record value: 8');
    expect(chains[key].split('\n'), key).toContain('Figure the roll used: 8');
  }

  // The base-roll slot is scored against Defense, not resistance, and says so, with the wall
  // square's defence named as its own write rather than hidden inside the base.
  expect(chains['melee|def']).toContain('Effective Defense (defender)');
  expect(chains['melee|def']).not.toContain('Effective Resistance');
  expect(chains['melee|def']).toContain('Record value: 4');
  expect(chains['melee|def']).toContain('BU_ProcessAttack:\n  0x99F4F: 4 → 5');
  expect(chains['melee|def']).toContain('Figure the roll used: 5');

  // And the chain the reader sees on hover is the one the attribute carries.
  const name = page.locator('#breakdownGrid .rider-panel[data-rider-key="stoningTouch"] .rider-name');
  await name.scrollIntoViewIfNeeded();
  await name.hover();
  await expect(page.locator('#tt')).toHaveText(chains['stoningTouch|def']);

  expectNoConsoleErrors(errors);
});

test('a rider that cannot land keeps its chain, which is what makes the zero readable', async ({ page }) => {
  const errors = await openCalculator(page);
  // Stoning Touch with a save modifier of 3 against Resistance 13 leaves 10, which no petrify roll
  // can fail. The rider draws with all its mass at 0 (R5), and its chain names the figure it had
  // to beat.
  await applySyntheticPreset(page, 'modifierTracesStoningHighRes', {
    desc: 'modifier-traces: Stoning Touch that cannot land.',
    version: 'mom_1.31',
    a: { race: 'Barbarian', atk: 1, hp: 10, dosSpecial: { magnitude: 3, flags: {
      stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false,
      resistanceToAll: false } } },
    b: { race: 'Barbarian', def: 1, res: 13, hp: 10, dosSpecial: NO_SPECIAL },
    expected: { dmgToA: 0, dmgToB: 0 },
  });
  const chains = await riderChainTooltips(page);
  expect(chains['stoningTouch|def']).toContain('Effective Resistance (defender) vs Nature');
  expect(chains['stoningTouch|def']).toContain('Figure the roll used: 13');
  expectNoConsoleErrors(errors);
});
