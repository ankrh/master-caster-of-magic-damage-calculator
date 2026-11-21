// Roster smoke test: for every game version, select every unit in the picker
// and assert the page stays healthy (no console errors / page crashes) and the
// core stat fields become real numbers. A handful of spot-checks confirm the
// selected unit's stats actually came from the units_*.js data table.
//
// This is a SMOKE test — it does not assert specific stat values for every
// unit; correctness of the numbers is the PRESETS suite's job.
const { test, expect } = require('@playwright/test');
const { openCalculator, expectNoConsoleErrors, setValue, gameVersions } = require('./helpers');

const VERSIONS = gameVersions();

for (const version of VERSIONS) {
  test(`every roster unit selects cleanly (${version})`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);

    // Drive selection the way the combobox does (set the hidden #aUnit value and
    // dispatch a real 'change'), inside one evaluate loop to avoid per-unit
    // Playwright round-trips. unitComboboxData holds the picker's flat list.
    const report = await page.evaluate(async () => {
      const list = (typeof unitComboboxData !== 'undefined' && unitComboboxData['a']) || [];
      const hidden = document.getElementById('aUnit');
      const db = unitDatabases[document.getElementById('gameVersion').value] || [];
      const num = v => v !== '' && v != null && Number.isFinite(Number(v));
      const bad = [];
      const identityBad = [];
      let supported = 0;
      for (const u of list) {
        const source = db.find(unit => String(unit.id) === u.id);
        hidden.value = u.id;
        hidden.dispatchEvent(new Event('change'));
        const figs = document.getElementById('aFigs').value;
        const hp = document.getElementById('aHP').value;
        const atk = document.getElementById('aAtk').value;
        const def = document.getElementById('aDef').value;
        const res = document.getElementById('aRes').value;
        if (!(num(figs) && num(hp) && num(atk) && num(def) && num(res)
              && Number(figs) >= 1 && Number(hp) >= 1)) {
          bad.push({ id: u.id, name: u.name, figs, hp, atk, def, res });
        }
        // The page state's identity (`pageState`, `ui_state.js`) carries the
        // record's ids. Where the engine port executes the click, the ids and the permanent
        // race and Fantastic flag it stated reach the published record: `unittype` is the
        // record's unit type row, and the race and Fantastic chains start from that row
        // (`dosStatChains`, `dos_prepare.js`; `casterStatChains`, `caster_prepare.js`, which
        // chains no race) and end, for a roster unit no marked effect converts, where they
        // started. A click the port does not execute publishes no record, and must name why.
        const identity = pageState.a.identity;
        const click = await readCardClick();
        const caster = nativeEngineOf(document.getElementById('gameVersion').value) === 'caster';
        if (click.supported) {
          supported += 1;
          const traces = click.a.modifierTraces;
          const race = caster ? null : traces.race;
          if (!(click.a.unittype === source.templateId
                && (!source.isHero || caster || (engine => !!engine.hero && engine.hero_owner === 0
                  && engine.hero_type === source.heroTypeId)(dosNativePreparation(
                  collectCardState('a'), 'a', dosCreatePreparationContext(collectCardState('a'),
                    collectCardState('b'), collectGlobals()), { engineState: true }).state))
                && (caster || (race.base === source.baseRace && race.result === source.baseRace))
                && traces.fantastic.base === source.baseFantastic
                && traces.fantastic.result === source.baseFantastic)) {
            identityBad.push({ id: u.id, name: u.name, source, unittype: click.a.unittype,
              race: race && [race.base, race.result],
              fantastic: [traces.fantastic.base, traces.fantastic.result] });
          }
        } else if (!Array.isArray(click.unsupported) || !click.unsupported.length) {
          identityBad.push({ id: u.id, name: u.name, unsupported: click.unsupported });
        }
        if (!(source
              && !Object.prototype.hasOwnProperty.call(identity, 'version')
              && identity.templateId === source.templateId
              && identity.heroTypeId === source.heroTypeId
              && identity.isHero === source.isHero
              && !Object.prototype.hasOwnProperty.call(identity, 'race')
              && !Object.prototype.hasOwnProperty.call(identity, 'fantastic')
              && !Object.prototype.hasOwnProperty.call(identity, 'chosen')
              && !Object.prototype.hasOwnProperty.call(identity, 'golem'))) {
          identityBad.push({ id: u.id, name: u.name, source, identity });
        }
      }
      hidden.value = 'custom';
      hidden.dispatchEvent(new Event('change'));
      const fantastic = document.getElementById('aBaseFantastic');
      const race = document.getElementById('aBaseRace');
      fantastic.checked = true;
      fantastic.dispatchEvent(new Event('change'));
      race.value = 'Chaos';
      race.dispatchEvent(new Event('change'));
      const fantasticIdentity = { ...pageState.a.identity };
      // The Hero row shows where the version offers heroes, and while the card states one
      // (`updateHeroIdentityVisibility`, `ui_abilities.js`).
      const hero = document.getElementById('aBaseHero');
      const heroRowShown = () => !hero.closest('.card-row').classList.contains('version-hidden');
      const heroRowBefore = heroRowShown();
      hero.checked = true;
      hero.dispatchEvent(new Event('change'));
      const heroVersion = document.getElementById('gameVersion').value;
      return { count: list.length, bad, identityBad, supported,
        ported: !!(dosSupportTable(heroVersion) || casterPagePublishes(heroVersion)),
        heroesOffered: dosHeroesOffered(heroVersion), heroRowBefore, heroRowAfter: heroRowShown(),
        fantasticIdentity, storedCustomIdentity: pageState.a.identity };
    });

    expect(report.count, 'the picker should have units for this version').toBeGreaterThan(0);
    expect(report.bad, 'every unit yields numeric core stats').toEqual([]);
    expect(report.identityBad, 'every predefined unit carries its source identity to the port').toEqual([]);
    // Where the version has a support table the identity half above must have had subjects.
    if (report.ported) {
      expect(report.supported, `${version}: the port executes roster clicks`).toBeGreaterThan(0);
    }
    expect(report.fantasticIdentity.baseRace, 'custom Fantastic realm is stored independently').toBe('Chaos');
    expect(report.fantasticIdentity.baseFantastic, 'custom Fantastic flag is synchronized').toBe(true);
    expect(report.storedCustomIdentity.templateId, 'stored custom template ID').toBeNull();
    expect(report.storedCustomIdentity.heroTypeId, 'stored custom hero-type ID').toBeNull();
    expect(report.storedCustomIdentity.isHero, 'stored custom Hero flag is synchronized').toBe(true);
    expect(report.storedCustomIdentity.baseFantastic, 'stored custom Fantastic remains independent').toBe(true);
    if (report.ported) {
      expect(report.heroRowBefore, `${version}: the Hero row shows exactly where heroes are offered`)
        .toBe(report.heroesOffered);
    }
    expect(report.heroRowAfter, 'the Hero row shows while the card states a hero').toBe(true);

    // Spot-checks: for a few units that have a melee value, the DOM must match the data-table
    // record.
    const spot = await page.evaluate(() => {
      const db = (typeof unitDatabases !== 'undefined' && unitDatabases[document.getElementById('gameVersion').value]) || [];
      const hidden = document.getElementById('aUnit');
      const withMelee = db.filter(u => u.category !== 'Heroes' && typeof u.melee === 'number' && u.melee > 0).slice(0, 4);
      const out = [];
      for (const u of withMelee) {
        hidden.value = String(u.id);
        hidden.dispatchEvent(new Event('change'));
        out.push({
          name: u.name,
          figsOk: document.getElementById('aFigs').value === String(u.figures || 1),
          hpOk: document.getElementById('aHP').value === String(u.hp),
          defOk: document.getElementById('aDef').value === String(u.defense),
          resOk: document.getElementById('aRes').value === String(u.resist),
        });
      }
      return out;
    });
    expect(spot.length, 'at least one spot-check unit exists').toBeGreaterThan(0);
    for (const s of spot) {
      expect(s.figsOk, `${s.name}: figures match roster`).toBe(true);
      expect(s.hpOk, `${s.name}: hp matches roster`).toBe(true);
      expect(s.defOk, `${s.name}: defense matches roster`).toBe(true);
      expect(s.resOk, `${s.name}: resist matches roster`).toBe(true);
    }

    // The search dropdown offers no hero; a hero the page selects still shows its name. The
    // picker list holds no hero in a version that offers none (`dosHeroesOffered`).
    const dropdown = await page.evaluate(() => {
      const list = unitComboboxData.a;
      const heroes = list.filter(u => u.hero);
      const heroesOffered = dosHeroesOffered(document.getElementById('gameVersion').value);
      const search = document.getElementById('aUnitSearch');
      search.value = '';
      search.dispatchEvent(new Event('focus'));
      const offered = [...document.querySelectorAll('#aUnitList .unit-dropdown-item')]
        .map(item => item.dataset.id);
      search.dispatchEvent(new Event('blur'));
      const hidden = document.getElementById('aUnit');
      let heroName = null;
      if (heroes.length) {
        hidden.value = heroes[0].id;
        hidden.dispatchEvent(new Event('change'));
        heroName = [heroes[0].name, search.value];
      }
      return { offered: offered.length, offeredHeroes: offered.filter(id => heroes.some(u => u.id === id)),
        nonHeroes: list.length - heroes.length, heroName, heroes: heroes.length, heroesOffered };
    });
    if (!dropdown.heroesOffered) {
      expect(dropdown.heroes, `${version}: the picker list holds no hero while heroes are not offered`).toBe(0);
    }
    expect(dropdown.offeredHeroes, 'the dropdown offers no hero').toEqual([]);
    expect(dropdown.offered, 'the dropdown offers Custom and every other unit').toBe(dropdown.nonHeroes + 1);
    if (dropdown.heroName) expect(dropdown.heroName[1], 'a selected hero shows its name').toBe(dropdown.heroName[0]);

    // The clear button stands only while a roster unit is selected, and clearing makes the card
    // what choosing Custom from the dropdown makes it.
    const unitId = await page.evaluate(() => {
      const unit = unitComboboxData.a.find(u => !u.hero);
      const hidden = document.getElementById('aUnit');
      hidden.value = unit.id;
      hidden.dispatchEvent(new Event('change'));
      return unit.id;
    });
    const clear = page.locator('#aUnitClear');
    await expect(clear).toBeVisible();
    await expect(clear).toHaveAccessibleName(/clear the roster unit/i);
    await clear.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#aUnit')).toHaveValue('custom');
    await expect(clear).toBeHidden();
    await expect(page.locator('#aUnitSearch')).toHaveValue('');
    const cleared = await page.evaluate(() => JSON.stringify(pageState));
    const viaDropdown = await page.evaluate(id => {
      const hidden = document.getElementById('aUnit');
      hidden.value = id;
      hidden.dispatchEvent(new Event('change'));
      const search = document.getElementById('aUnitSearch');
      search.value = '';
      search.dispatchEvent(new Event('focus'));
      document.querySelector('#aUnitList .unit-dropdown-item[data-id="custom"]')
        .dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      search.dispatchEvent(new Event('blur'));
      return JSON.stringify(pageState);
    }, unitId);
    expect(cleared, 'clearing equals choosing Custom').toBe(viaDropdown);

    expectNoConsoleErrors(errors);
  });
}
