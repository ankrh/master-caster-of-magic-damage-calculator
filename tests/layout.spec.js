// The page renders usably: layout invariants, the page columns and card fit, and touch
// tooltip behaviour. Nothing here asserts a number.
const { test, expect } = require('@playwright/test');
const {
  expectClickExecuted, expectNoConsoleErrors, gameVersions, openCalculator, portedVersions, setValue,
  versionEngine,
} = require('./helpers');

// --- Layout invariants ---
const VERSIONS = gameVersions();
// Every shown enchantment sits in the grid `enchantmentPlaceKey` names for the panel's layout, in
// both layouts the Group by realm toggle switches between, one under a realm's heading is of that
// realm, and the card's ability and enchantment subgroups stand in the order `ABILITY_SUBGROUPS`
// and `ENCHANTMENT_SUBGROUPS` state.
for (const version of VERSIONS) {
  test(`enchantments sit under their realm headings (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);

    // Show all so version-hidden items are the only ones excluded.
    const reads = await page.evaluate(() => {
      document.querySelectorAll('#aAbilities .toggle-abil-btn').forEach(btn => {
        if (btn.textContent === 'Show all') btn.click();
      });
      const read = byRealm => {
        const subgroups = [...document.querySelectorAll('#aAbilities .abil-subgroup[data-abil-group="Enchantments"]')];
        const abilitySubgroups = [...document.querySelectorAll('#aAbilities .abil-subgroup[data-abil-group="Abilities"]')];
        const shown = sub => [...sub.querySelectorAll('.abil-item')]
          .filter(el => !el.classList.contains('abil-hidden'));
        return {
          byRealm,
          abilityOrder: abilitySubgroups.map(sub => sub.querySelector('.abil-subgroup-header').textContent),
          abilityExpected: ABILITY_SUBGROUPS.map(sub => sub.heading),
          order: subgroups.map(sub => sub.dataset.heading),
          expected: ENCHANTMENT_SUBGROUPS.map(sub => sub.heading),
          misplaced: subgroups.filter(sub => sub.dataset.realm).flatMap(sub => shown(sub)
            .filter(el => el.dataset.realm !== sub.dataset.realm).map(el => el.dataset.abilKey)),
          unplaced: subgroups.flatMap(sub => shown(sub).filter(el => {
            const def = abilityUiDefs().find(d => d.uiKey === el.dataset.abilKey);
            const place = enchantmentPlace(def, document.getElementById('gameVersion').value);
            return el.closest('.abil-grid').dataset.place !== enchantmentPlaceKey(place, byRealm);
          }).map(el => el.dataset.abilKey)),
          realmItems: subgroups.reduce((n, sub) => n + shown(sub)
            .filter(el => el.dataset.realm).length, 0),
        };
      };
      const sections = read(false);
      setGroupByRealm(true);
      const realms = read(true);
      setGroupByRealm(false);
      return [sections, realms];
    });

    for (const read of reads) {
      const layout = read.byRealm ? 'grouped by realm' : 'by section';
      expect(read.abilityOrder).toEqual(read.abilityExpected);
      expect(read.order).toEqual(read.expected);
      expect(read.realmItems, `${layout}: shown items carry their realm`).toBeGreaterThan(1);
      expect(read.misplaced, `${layout}: every shown item under its own realm`).toEqual([]);
      expect(read.unplaced, `${layout}: every shown item in its own place`).toEqual([]);
    }
    expectNoConsoleErrors(errors);
  });
}

// --- Page columns and card fit ---
// The layout `style.css` states (*Page columns*): from the cards' minimum width, the column gap
// and the results column, the space at which two cards sit side by side and at which the results
// stand between them. Read from the stylesheet's own tokens, so a threshold written out of step
// with --card-min fails here.
async function layoutState(page) {
  return page.evaluate(() => {
    const px = (token) => {
      const probe = document.createElement('div');
      probe.style.width = `var(${token})`;
      document.body.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    };
    const cardMin = px('--card-min');
    const gap = px('--column-gap');
    const results = px('--two-panel-width');
    const box = el => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width };
    };
    // Every rendered descendant of a card lies inside the card, and nothing in it scrolls
    // sideways. The unit search's dropdown is an overlay and is excluded.
    const overflow = [];
    for (const id of ['panelA', 'panelB']) {
      const panel = document.getElementById(id);
      const p = panel.getBoundingClientRect();
      if (panel.scrollWidth > panel.clientWidth) overflow.push(`${id} scrolls sideways`);
      for (const el of panel.querySelectorAll('*')) {
        if (el.closest('.unit-dropdown-list') || !el.getClientRects().length) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.left < p.left - 0.5 || r.right > p.right + 0.5) {
          overflow.push(`${id} ${el.tagName.toLowerCase()}#${el.id}.${el.className} by `
            + Math.round(Math.max(p.left - r.left, r.right - p.right)) + 'px');
        }
      }
    }
    return {
      container: document.querySelector('.main-content').clientWidth,
      inner: window.innerWidth,
      docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      twoAt: 2 * cardMin + gap,
      threeAt: 2 * cardMin + results + 2 * gap,
      cardMin,
      a: box(document.getElementById('panelA')),
      results: box(document.querySelector('.results-area')),
      b: box(document.getElementById('panelB')),
      main: box(document.querySelector('.main-content')),
      overflow,
    };
  });
}

async function setWidth(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

// The page is in the layout its container width claims, with every column inside the page and
// every card's content inside the card.
function expectClaimedLayout(s, width) {
  const at = `at ${width}px (container ${s.container}px)`;
  expect(s.docOverflow, `no horizontal scroll ${at}`).toBeLessThanOrEqual(0);
  expect(s.overflow, `card content inside its card ${at}`).toEqual([]);
  const { a, results, b, main } = s;
  if (s.container >= s.threeAt) {
    expect(Math.abs(a.top - results.top), `attacker/results tops aligned ${at}`).toBeLessThanOrEqual(2);
    expect(Math.abs(results.top - b.top), `results/defender tops aligned ${at}`).toBeLessThanOrEqual(2);
    expect(a.right, `results right of the attacker ${at}`).toBeLessThanOrEqual(results.left + 1);
    expect(results.right, `defender right of the results ${at}`).toBeLessThanOrEqual(b.left + 1);
    expect(a.left, `attacker inside the page ${at}`).toBeGreaterThanOrEqual(main.left - 1);
    expect(b.right, `defender inside the page ${at}`).toBeLessThanOrEqual(main.right + 1);
    for (const card of [a, b]) {
      expect(card.width, `card at least --card-min ${at}`).toBeGreaterThanOrEqual(s.cardMin - 1);
    }
  } else if (s.container >= s.twoAt) {
    expect(Math.abs(a.top - b.top), `attacker/defender tops aligned ${at}`).toBeLessThanOrEqual(2);
    expect(a.right, `defender right of the attacker ${at}`).toBeLessThanOrEqual(b.left + 1);
    expect(b.right, `defender inside the page ${at}`).toBeLessThanOrEqual(main.right + 1);
    expect(results.top, `results below the cards ${at}`)
      .toBeGreaterThanOrEqual(Math.max(a.bottom, b.bottom) - 1);
    for (const card of [a, b]) {
      expect(card.width, `card at least --card-min ${at}`).toBeGreaterThanOrEqual(s.cardMin - 1);
    }
  } else {
    expect(b.top, `defender below attacker ${at}`).toBeGreaterThanOrEqual(a.bottom - 1);
    expect(results.top, `results below defender ${at}`).toBeGreaterThanOrEqual(b.bottom - 1);
  }
}

for (const version of VERSIONS) {
  test(`the page columns follow the cards' minimum width, and every card fits its content (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    // Every ability and enchantment row shown on both cards: the widest content a card carries.
    await page.evaluate(() => {
      document.querySelectorAll('.toggle-abil-btn').forEach(btn => {
        if (btn.textContent === 'Show all') btn.click();
      });
    });

    for (const width of [360, 390, 700, 900, 1100, 1280, 1500, 1920]) {
      await setWidth(page, width);
      expectClaimedLayout(await layoutState(page), width);
    }

    // Either side of each threshold: the window width whose container is exactly the threshold,
    // and one pixel narrower.
    await setWidth(page, 1500);
    const wide = await layoutState(page);
    const chrome = wide.inner - wide.container;
    for (const threshold of [wide.threeAt, wide.twoAt]) {
      for (const width of [Math.ceil(threshold + chrome), Math.ceil(threshold + chrome) - 1]) {
        await setWidth(page, width);
        const state = await layoutState(page);
        // The phone chrome is narrower; the claim is read from the container either way.
        expectClaimedLayout(state, width);
      }
    }
    await setWidth(page, Math.ceil(wide.threeAt + chrome));
    const three = await layoutState(page);
    expect(three.container, 'three columns claimed at their threshold').toBeGreaterThanOrEqual(three.threeAt);
    expect(Math.abs(three.a.top - three.results.top), 'three columns at their threshold').toBeLessThanOrEqual(2);

    expectNoConsoleErrors(errors);
  });
}

// The results strip is always shown, states the totals panels' published means or that no numbers
// are computed, and a click on it brings the results into view. At 1100px the results stand below
// the two cards.
for (const version of portedVersions()) {
  test(`the results strip states the means and brings the results into view (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    await page.setViewportSize({ width: 1100, height: 800 });
    const strip = page.locator('#resultsStrip');
    const resultsInView = () => page.evaluate(() => {
      const r = document.querySelector('.results-area').getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    });

    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await resultsInView(), 'results start below the fold at 1100x800, under the cards').toBe(false);
    await expect(strip).toBeVisible();
    const means = await page.evaluate(() => ['distA', 'distB']
      .map(id => document.querySelector(`#${id} > .dist-header .avg`).textContent));
    for (const mean of means) await expect(strip).toContainText(mean);

    await strip.click();
    await expect.poll(resultsInView).toBe(true);
    await expect(strip).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(strip).toBeVisible();
    await setValue(page, 'aDmg', '100');
    await expect(strip).toHaveText(/Invalid matchup/);
    await setValue(page, 'aDmg', '0');
    await expect(strip).toContainText(means[0]);
    // Black Sleep leaves a DOS attacker no movement, so the engine refuses the click; CoM2's
    // click tests no movement (`Meleeattackvalid`, native/caster/click.c), and refuses a ranged
    // click by an attacker with no ranged attack.
    const refuse = versionEngine(version) === 'caster' ? 'rangedCheck' : 'aAbil_blackSleep';
    await setValue(page, refuse, true);
    await expect(strip).toHaveText(/Attack refused/);
    await setValue(page, refuse, false);
    expectNoConsoleErrors(errors);
  });
}

// A marked control with no effect carries a "no effect" mark whose own tooltip, by pointer or
// keyboard, gives the reason in one plain sentence, naming no engine routine or address: for a
// refused or unstored request, why; for any other, that the attack's results are the same
// without it. The control's tooltip does not, and the
// control stays enabled and undimmed. A card the port does not prepare shows no mark.
for (const version of portedVersions().filter(v => versionEngine(v) === 'dos')) {
  test(`a ticked control with no effect is marked and stays enabled (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    // A normal unit that Resist Magic leaves no die of Vertigo's roll to fail: Barbarian Bowmen in
    // the MoM builds; in CoM 1, whose Vertigo lands on them, Hammerhands.
    const resistant = version === 'com_6.08' ? 'Hammerhands' : 'Barbarian Bowmen';
    const ids = await page.evaluate(([version, resistant]) => Object.fromEntries(
      ['Hell Hounds', resistant].map(name =>
        [name, String(loadUnitDatabase(version).find(unit => unit.name === name).id)])),
    [version, resistant]);
    await page.setViewportSize({ width: 1280, height: 800 });
    const item = id => page.locator(`#${id}`).locator('xpath=ancestor::*[contains(@class, "abil-item")][1]');
    const mark = id => item(id).locator('.no-effect-mark');
    // Keyboard focus: a focus tooltip opens only when the last input was a key (`initTooltip`).
    const keyFocus = async locator => { await page.keyboard.press('Shift'); await locator.focus(); };

    // Holy Weapon on Hell Hounds: the target screen refuses it.
    await setValue(page, 'aUnit', ids['Hell Hounds']);
    await setValue(page, 'aAbil_holyWeapon', true);
    await expect(mark('aAbil_holyWeapon')).toBeVisible();
    // Vertigo on that unit with Resist Magic: no die passes the roll, so nothing is stored.
    await setValue(page, 'bUnit', ids[resistant]);
    await setValue(page, 'bAbil_resistMagic', true);
    await setValue(page, 'bAbil_vertigo', true);
    await expect(mark('bAbil_vertigo')).toBeVisible();
    await expect(mark('bAbil_resistMagic')).toHaveCount(0);
    await expect(page.locator('#bAbil_vertigo')).toBeEnabled();
    expect(await item('bAbil_vertigo').evaluate(el => getComputedStyle(el).opacity)).toBe('1');

    const tip = page.locator('#tt');
    await item('aAbil_holyWeapon').scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await item('aAbil_holyWeapon').locator('.row-name').hover();
    await expect(tip).toBeVisible();
    await expect(tip).not.toContainText('No effect');
    await mark('aAbil_holyWeapon').hover();
    // CP 1.60's normal-unit test also refuses a Chaos Channels outcome, and CoM 1's tests the unit
    // type (`dos_sites.js`, B323B, B323A).
    const notNormal = { 'mom_1.31': 'this unit is Fantastic or Undead',
      'mom_cp_1.60.00': 'this unit is Fantastic, Undead or Chaos Channeled',
      'com_6.08': "this unit's type is not a normal unit type" }[version];
    await expect(tip).toHaveText('No effect: only normal units may have this spell cast on them, '
      + `and ${notNormal}.`);
    // A click on the mark leaves its checkbox ticked.
    await mark('aAbil_holyWeapon').click();
    await expect(page.locator('#aAbil_holyWeapon')).toBeChecked();
    await keyFocus(mark('bAbil_vertigo'));
    await expect(tip).toContainText('No effect: no roll of the die can let this curse land');

    await setValue(page, 'bAbil_resistMagic', false);
    await expect(mark('bAbil_vertigo')).toHaveCount(0);
    await setValue(page, 'bAbil_resistMagic', true);
    await expect(mark('bAbil_vertigo')).toBeVisible();

    // Holy Arms on Hell Hounds is admitted and changes nothing; a battlefield global changes
    // neither card: True Light, or in CoM 1, which has none, the Life ward, which reaches only Life
    // units.
    await setValue(page, 'aAbil_holyArms', true);
    await keyFocus(mark('aAbil_holyArms'));
    await expect(tip).toContainText('No effect on this attack: its results are the same without '
      + 'Holy Arms.');
    const [global, globalLabel] = version === 'com_6.08' ? ['spellWardLife', 'Spell Ward: Life']
      : ['trueLight', 'True Light'];
    await setValue(page, global, true);
    const globalMark = page.locator(`#${global}Field .no-effect-mark`);
    await keyFocus(globalMark);
    await expect(tip).toHaveText('No effect on this attack: its results are the same without '
      + `${globalLabel}.`);
    await setValue(page, global, false);
    await expect(globalMark).toHaveCount(0);

    // Marks of this attack, judged after the page renders: Guardian Wind on the defender of a unit
    // with no missile attack, and city walls no square of the click crosses.
    await setValue(page, 'bAbil_guardianWind', true);
    await keyFocus(mark('bAbil_guardianWind'));
    await expect(tip).toContainText('No effect on this attack: its results are the same without '
      + 'Guardian Wind.');
    await setValue(page, 'cityWalls', 'intact');
    const wallMark = page.locator('#cityWallsField .no-effect-mark');
    await keyFocus(wallMark);
    await expect(tip).toContainText('its results are the same with City walls at None.');
    await setValue(page, 'cityWalls', 'none');
    await expect(wallMark).toHaveCount(0);
    await expect(mark('bAbil_guardianWind')).toBeVisible();

    // Card b unprepared (its stated damage leaves it no figure, an invalid matchup): its marks go,
    // card a's stay.
    await setValue(page, 'bDmg', '100');
    await expect(page.locator('#panelB .no-effect-mark')).toHaveCount(0);
    await expect(mark('aAbil_holyWeapon')).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}

// CoM2 marks the requests and card fields its preparation refuses (`casterNoEffectMarks`,
// `caster_prepare.js`), and judges no other control.
for (const version of portedVersions().filter(v => versionEngine(v) === 'caster')) {
  test(`a refused request or field is marked and stays enabled (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    const ids = await page.evaluate(version => Object.fromEntries(
      ['Hell Hounds', 'Fire Elemental'].map(name =>
        [name, String(loadUnitDatabase(version).find(unit => unit.name === name).id)])), version);
    await page.setViewportSize({ width: 1280, height: 800 });
    const item = id => page.locator(`#${id}`).locator('xpath=ancestor::*[contains(@class, "abil-item")][1]');
    const mark = id => item(id).locator('.no-effect-mark');
    const levelMark = page.locator('#aLevel').locator('xpath=ancestor::*[contains(@class, "card-row")][1]')
      .locator('.no-effect-mark');
    const keyFocus = async locator => { await page.keyboard.press('Shift'); await locator.focus(); };
    const tip = page.locator('#tt');

    // Holy Weapon on Hell Hounds: the target screen refuses it (`ValidUnitSpellTarget`).
    await setValue(page, 'aUnit', ids['Hell Hounds']);
    await setValue(page, 'aAbil_holyWeapon', true);
    await expect(mark('aAbil_holyWeapon')).toBeVisible();
    await expect(page.locator('#aAbil_holyWeapon')).toBeEnabled();
    expect(await item('aAbil_holyWeapon').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
    await keyFocus(mark('aAbil_holyWeapon'));
    await expect(tip).toHaveText('No effect: only normal units may have Holy Weapon cast on them, '
      + "and this unit's type is Fantastic.");
    await mark('aAbil_holyWeapon').click();
    await expect(page.locator('#aAbil_holyWeapon')).toBeChecked();

    // Vertigo on a custom unit whose resistance no face of the die exceeds: refused.
    await setValue(page, 'bUnit', 'custom');
    await setValue(page, 'bRes', '50');
    await setValue(page, 'bAbil_vertigo', true);
    await expect(mark('bAbil_vertigo')).toBeVisible();
    await keyFocus(mark('bAbil_vertigo'));
    await expect(tip).toContainText('No effect: no roll of the die can let this curse land');
    await setValue(page, 'bRes', '5');
    await expect(mark('bAbil_vertigo')).toHaveCount(0);
    await setValue(page, 'bRes', '50');
    await expect(mark('bAbil_vertigo')).toBeVisible();

    // A combat-summoned Fire Elemental: the summon creates it with no experience, so its Level
    // row is marked while it states a level above Normal.
    await setValue(page, 'aUnit', ids['Fire Elemental']);
    await setValue(page, 'aAbil_summonedInCombat', 'yes');
    await setValue(page, 'aLevel', 'veteran');
    await expect(levelMark).toBeVisible();
    await expect(page.locator('#aLevel')).toBeEnabled();
    await keyFocus(levelMark);
    await expect(tip).toContainText('No effect: the summon creates the unit with no experience');
    await setValue(page, 'aLevel', 'normal');
    await expect(levelMark).toHaveCount(0);
    await setValue(page, 'aLevel', 'veteran');
    await expect(levelMark).toBeVisible();

    // Card b unprepared (its stated damage leaves it no figure, an invalid matchup): its marks go,
    // card a's stay.
    await setValue(page, 'bDmg', '100');
    await expect(page.locator('#panelB .no-effect-mark')).toHaveCount(0);
    await expect(mark('aAbil_holyWeapon')).toBeVisible();
    await expect(levelMark).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}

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

  // Any tooltip-bearing label in the attacker panel's shown rows.
  const target = '#panelA .panel-fields .card-row:not(.version-hidden) label[data-tooltip]:not(.version-hidden)';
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

test('long-press exposes a calculated output\'s changes by cause', async ({ page }) => {
  const errors = await openCalculator(page);
  await setValue(page, 'aAbil_highPrayer', true);
  const target = '#aAtkMod';
  await page.locator(target).scrollIntoViewIfNeeded();
  const summary = await page.locator(target).getAttribute('data-tooltip');
  const chain = await page.evaluate(async () => {
    const click = await readCardClick();
    if (!click.supported) return { unsupported: [...click.unsupported, ...click.invalid] };
    const melee = click.a.modifierTraces.melee;
    return { summary: formatChainByCause(melee), base: melee.base, result: melee.result };
  });
  expect(chain.unsupported, 'the port executes High Prayer').toBeUndefined();
  expect(chain.base).toBe(3);
  expect(chain.result).toBe(5);
  expect(summary).toBe(chain.summary);
  expect(summary).toMatch(/^\+2 High Prayer +→ 5$/m);

  const tip = page.locator('#tt');
  await touch(page, target, 'touchstart');
  await page.waitForTimeout(700);
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(summary);
  await touch(page, target, 'touchend');
  await expect(tip).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('long-press exposes a rider histogram\'s effective-resistance chain', async ({ page }) => {
  const errors = await openCalculator(page);
  // The rider chains hang on a span inside a scrolling histogram, which is the one place a
  // touch tooltip could be lost to the panel's own scroll handling rather than shown.
  await page.evaluate(() => applyPreset('stoningTouchBasic').then(() => undefined));
  // A fixture the engine port does not execute draws no rider panel to touch.
  await expectClickExecuted(page, "fixture 'stoningTouchBasic'");
  const target = '#breakdownGrid .rider-panel[data-rider-key="stoningTouch"] .rider-name';
  await page.locator('#breakdownGrid .breakdown-rider-band',
    { has: page.locator('.rider-panel[data-rider-key="stoningTouch"]') })
    .locator('.breakdown-rider-caption').click();
  await page.locator(target).scrollIntoViewIfNeeded();
  const expected = await page.locator(target).getAttribute('data-tooltip');
  expect(expected).toContain('Effective Resistance (defender) vs Nature');
  expect(expected).toContain('Stored value');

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
  await page.locator(target).evaluate((el, text) => { el.dataset.tooltip = text; }, text);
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
