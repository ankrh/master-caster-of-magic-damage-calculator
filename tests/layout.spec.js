// The page renders usably: layout invariants, the mobile breakpoint, and touch
// tooltip behaviour. Nothing here asserts a number.
const { test, expect } = require('@playwright/test');
const {
  expectClickExecuted, expectNoConsoleErrors, gameVersions, openCalculator, setValue,
} = require('./helpers');

// --- Layout invariants ---
const VERSIONS = gameVersions();
const REALM_RANK = { '': 0, arcane: 1, life: 2, death: 3, chaos: 4, nature: 5, sorcery: 6 };

for (const version of VERSIONS) {
  test(`ench-bools is realm-ordered (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);

    // Show all so version-hidden items are the only ones excluded, then read
    // the realm rank of each visible checkbox item in DOM order.
    const ranks = await page.evaluate((rank) => {
      document.querySelectorAll('#aAbilities .toggle-abil-btn').forEach(btn => {
        if (btn.textContent === 'Show all') btn.click();
      });
      const block = document.querySelector('#aAbilities .ench-bools');
      if (!block) return null;
      return [...block.querySelectorAll('.abil-item')]
        .filter(el => !el.classList.contains('abil-hidden'))
        .map(el => ({ realm: el.dataset.realm || '', rank: rank[el.dataset.realm || ''] ?? 0 }));
    }, REALM_RANK);

    expect(ranks, '.ench-bools block exists').not.toBeNull();
    expect(ranks.length, 'block has visible checkbox items').toBeGreaterThan(1);

    // Non-decreasing realm rank down the block.
    for (let i = 1; i < ranks.length; i++) {
      expect(ranks[i].rank, `item ${i} (realm ${ranks[i].realm}) not before item ${i - 1} (realm ${ranks[i - 1].realm})`)
        .toBeGreaterThanOrEqual(ranks[i - 1].rank);
    }
    expectNoConsoleErrors(errors);
  });
}

// --- Mobile layout ---
async function childBoxes(page) {
  return page.evaluate(() => {
    // results-area has no id — grab it as the middle flex child.
    const row = document.querySelector('.four-col-row');
    const kids = [
      document.getElementById('panelA'),
      row.querySelector('.results-area'),
      document.getElementById('panelB'),
    ];
    return kids.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    });
  });
}

test('main calculator is responsive across viewport widths', async ({ page }) => {
  const errors = await openCalculator(page);

  for (const width of [360, 390, 700, 768, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    // Let layout settle.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    // (a) No horizontal document scroll.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `no horizontal scroll at ${width}px`).toBeLessThanOrEqual(0);

    // (b) At <=700 the three children stack attacker -> defender -> results.
    if (width <= 700) {
      const [a, results, b] = await childBoxes(page);
      expect(b.top, `defender below attacker at ${width}px`)
        .toBeGreaterThanOrEqual(a.bottom - 1);
      expect(results.top, `results below defender at ${width}px`)
        .toBeGreaterThanOrEqual(b.bottom - 1);
    }
  }

  // (c) At a desktop width the three are side by side (tops roughly equal).
  await page.setViewportSize({ width: 1500, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const [a, results, b] = await childBoxes(page);
  expect(Math.abs(a.top - results.top), 'attacker/results tops aligned at 1500px').toBeLessThanOrEqual(2);
  expect(Math.abs(results.top - b.top), 'results/defender tops aligned at 1500px').toBeLessThanOrEqual(2);
  // And genuinely horizontally separated.
  expect(a.right).toBeLessThanOrEqual(results.left + 1);
  expect(results.right).toBeLessThanOrEqual(b.left + 1);

  expectNoConsoleErrors(errors);
});

// The results strip is shown exactly while the results area is out of view, states the totals
// panels' published means or that no numbers are computed, and a click on it brings the results
// into view.
test('the results strip stands in for the results while they are out of view', async ({ page }) => {
  const errors = await openCalculator(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const strip = page.locator('#resultsStrip');
  const resultsInView = () => page.evaluate(() => {
    const r = document.querySelector('.results-area').getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  });

  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await resultsInView(), 'results start below the fold at 1280x800').toBe(false);
  await expect(strip).toBeVisible();
  const means = await page.evaluate(() => ['distA', 'distB']
    .map(id => document.querySelector(`#${id} > .dist-header .avg`).textContent));
  for (const mean of means) await expect(strip).toContainText(mean);

  await strip.click();
  await expect.poll(resultsInView).toBe(true);
  await expect(strip).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(strip).toBeVisible();
  await setValue(page, 'aDmg', '100');
  await expect(strip).toHaveText(/Not computed yet/);
  await setValue(page, 'aDmg', '0');
  await expect(strip).toContainText(means[0]);
  // Black Sleep leaves the attacker no movement, so the engine refuses the click.
  await setValue(page, 'aAbil_blackSleep', true);
  await expect(strip).toHaveText(/Attack refused/);
  await setValue(page, 'aAbil_blackSleep', false);
  expectNoConsoleErrors(errors);
});

// A ticked request the engine did not apply carries a "not applied" mark and a line in its
// description, read from the preparation's published outcome; the control stays enabled and
// undimmed. A card the port does not prepare shows no mark.
test('a ticked request the engine did not apply is marked and stays enabled', async ({ page }) => {
  const errors = await openCalculator(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const item = id => page.locator(`#${id}`).locator('xpath=ancestor::*[contains(@class, "abil-item")][1]');
  const mark = id => item(id).locator('.not-applied-mark');

  // Holy Weapon on Hell Hounds: the target screen refuses it.
  await setValue(page, 'aUnit', '142');
  await setValue(page, 'aAbil_holyWeapon', true);
  await expect(mark('aAbil_holyWeapon')).toBeVisible();
  // Vertigo on Barbarian Bowmen with Resist Magic: no die passes the roll, so nothing is stored.
  await setValue(page, 'bUnit', '42');
  await setValue(page, 'bAbil_resistMagic', true);
  await setValue(page, 'bAbil_vertigo', true);
  await expect(mark('bAbil_vertigo')).toBeVisible();
  await expect(mark('bAbil_resistMagic')).toHaveCount(0);
  await expect(page.locator('#bAbil_vertigo')).toBeEnabled();
  expect(await item('bAbil_vertigo').evaluate(el => getComputedStyle(el).opacity)).toBe('1');

  await item('bAbil_vertigo').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await item('bAbil_vertigo').hover();
  await expect(page.locator('#tt')).toContainText('Not applied: the engine did not apply');

  await setValue(page, 'bAbil_resistMagic', false);
  await expect(mark('bAbil_vertigo')).toHaveCount(0);
  await setValue(page, 'bAbil_resistMagic', true);
  await expect(mark('bAbil_vertigo')).toBeVisible();

  // Card b unprepared (its stated damage is unsupported): its marks go, card a's stay.
  await setValue(page, 'bDmg', '100');
  await expect(page.locator('#panelB .not-applied-mark')).toHaveCount(0);
  await expect(mark('aAbil_holyWeapon')).toBeVisible();
  expectNoConsoleErrors(errors);
});

// --- Touch tooltips ---

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

// Fire a synthetic single-finger touch event at the center of an element.
async function touch(page, selector, type) {
  await page.evaluate(([selector, type]) => {
    const el = document.querySelector(selector);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    el.dispatchEvent(new TouchEvent(type, {
      bubbles: true, cancelable: true,
      touches: type === 'touchend' ? [] : [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })],
    }));
  }, [selector, type]);
}

test('long-press shows a tooltip; tap does not; next tap dismisses', async ({ page }) => {
  const errors = await openCalculator(page);
  const tip = page.locator('#tt');

  // Any tooltip-bearing label in the attacker panel.
  const target = '#panelA .panel-fields label[data-tooltip]';
  const expected = await page.locator(target).first().getAttribute('data-tooltip');

  // Quick tap: tooltip must NOT appear.
  await touch(page, target, 'touchstart');
  await touch(page, target, 'touchend');
  await page.waitForTimeout(700);
  await expect(tip).toBeHidden();

  // Long-press: tooltip appears with the element's text and survives release.
  await touch(page, target, 'touchstart');
  await page.waitForTimeout(700);
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(expected);
  await touch(page, target, 'touchend');
  await expect(tip).toBeVisible();

  // Tooltip stays within the viewport on a narrow screen.
  const box = await tip.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);

  // A tap elsewhere dismisses it.
  await touch(page, 'h1', 'touchstart');
  await touch(page, 'h1', 'touchend');
  await expect(tip).toBeHidden();

  expectNoConsoleErrors(errors);
});

test('inputs render at >=16px on phones so iOS does not zoom on focus', async ({ page }) => {
  const errors = await openCalculator(page);
  for (const id of ['aAtk', 'gameVersion', 'aUnitSearch']) {
    const size = await page.locator('#' + id).evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    expect(size, `#${id} font-size`).toBeGreaterThanOrEqual(16);
  }
  expectNoConsoleErrors(errors);
});

test('long-press exposes a calculated output\'s changes by cause, and its button the write log', async ({ page }) => {
  const errors = await openCalculator(page);
  await setValue(page, 'aAbil_highPrayer', true);
  const target = '#aAtkMod';
  await page.locator(target).scrollIntoViewIfNeeded();
  const summary = await page.locator(target).getAttribute('data-tooltip');
  const log = await page.locator(target).getAttribute('data-tooltip-log');
  const chain = await page.evaluate(() => {
    const click = readCardClick();
    if (!click.supported) return { unsupported: click.unsupported };
    const melee = click.a.modifierTraces.melee;
    return { summary: formatChainByCause(melee), log: formatWriteChainTooltip(melee),
      base: melee.base, result: melee.result };
  });
  expect(chain.unsupported, 'the port executes High Prayer').toBeUndefined();
  expect(chain.base).toBe(3);
  expect(chain.result).toBe(5);
  expect(summary).toBe(chain.summary);
  expect(log).toBe(chain.log);
  expect(summary).toMatch(/^\+2 High Prayer +→ 5$/m);
  expect(log).toContain('BU_Apply_Battlefield_Effects:');
  expect(log).toContain('0x902CF High Prayer: 3 → 5');

  const tip = page.locator('#tt');
  await touch(page, target, 'touchstart');
  await page.waitForTimeout(700);
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(summary + '\nShow write log');
  await touch(page, target, 'touchend');
  await expect(tip).toBeVisible();

  // A tap on the tooltip's own button switches it to the write log and back.
  await touch(page, '#tt .tt-toggle', 'touchstart');
  await touch(page, '#tt .tt-toggle', 'touchend');
  await page.locator('#tt .tt-toggle').dispatchEvent('click');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(log + '\nShow changes by cause');
  await page.locator('#tt .tt-toggle').dispatchEvent('click');
  await expect(tip).toHaveText(summary + '\nShow write log');
  expectNoConsoleErrors(errors);
});

test('long-press exposes a rider histogram\'s effective-resistance chain', async ({ page }) => {
  const errors = await openCalculator(page);
  // The rider chains hang on a span inside a scrolling histogram, which is the one place a
  // touch tooltip could be lost to the panel's own scroll handling rather than shown.
  await page.evaluate(() => { applyPreset('stoningTouchBasic'); });
  // A fixture the engine port does not execute draws no rider panel to touch.
  await expectClickExecuted(page, "fixture 'stoningTouchBasic'");
  const target = '#breakdownGrid .rider-panel[data-rider-key="stoningTouch"] .rider-name';
  await page.locator(target).scrollIntoViewIfNeeded();
  const expected = await page.locator(target).getAttribute('data-tooltip');
  expect(expected).toContain('Effective Resistance (defender) vs Nature');
  expect(expected).toContain('Record value:');
  expect(expected).toContain('Figure the roll used:');

  await touch(page, target, 'touchstart');
  await page.waitForTimeout(700);
  await expect(page.locator('#tt')).toBeVisible();
  await expect(page.locator('#tt')).toHaveText(expected);
  await touch(page, target, 'touchend');
  await expect(page.locator('#tt')).toBeVisible();

  // A tap elsewhere dismisses it, as it does for every other tooltip.
  await touch(page, 'h1', 'touchstart');
  await touch(page, 'h1', 'touchend');
  await expect(page.locator('#tt')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('a long tooltip fits the viewport and stays open while its text is scrolled', async ({ page }) => {
  const errors = await openCalculator(page);
  const target = '#aAtkMod';
  const text = Array.from({ length: 100 }, (_, i) => `Write ${i}: 3 → 4`).join('\n');
  await page.locator(target).evaluate((el, text) => {
    el.dataset.tooltip = text;
    delete el.dataset.tooltipLog;
  }, text);
  await page.locator(target).scrollIntoViewIfNeeded();
  await touch(page, target, 'touchstart');
  await page.waitForTimeout(700);
  await touch(page, target, 'touchend');
  const tip = page.locator('#tt');
  await expect(tip).toHaveText(text);
  const box = await tip.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  await touch(page, '#tt', 'touchstart');
  const scrolled = await tip.evaluate(el => {
    el.scrollTop = 50;
    el.dispatchEvent(new Event('scroll'));
    return el.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  await touch(page, '#tt', 'touchend');
  await expect(tip).toBeVisible();
  expectNoConsoleErrors(errors);
});
