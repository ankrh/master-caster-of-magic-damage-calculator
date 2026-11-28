// Version-gating invariants.
//
// (1) For each game version, the set of ability/enchantment items the UI hides
//     (in "show all" mode, so hide-inactive doesn't muddy it) must equal exactly
//     the set the version's control table withholds, asked of the app's own
//     `abilityVersionGated` so the rule is not restated here.
// (2) A hidden ability must not leak into the calculation: enabling an ability
//     in a version where it exists, then switching to a version where it's
//     hidden, must yield the same result as never enabling it.
const { test, expect } = require('@playwright/test');
const {
  openCalculator, expectNoConsoleErrors, setValue, gameVersions, versionEnabled, portedVersions,
} = require('./helpers');

const VERSIONS = gameVersions();

// A default roster unit locks its panel (all its ability controls become
// disabled), which would confound version gating. Switch both sides to custom.
async function selectCustom(page) {
  await page.evaluate(() => {
    for (const p of ['a', 'b']) {
      const el = document.getElementById(p + 'Unit');
      el.value = 'custom';
      el.dispatchEvent(new Event('change'));
    }
    return readCardClick().then(() => undefined);
  });
}

for (const version of VERSIONS) {
  test(`hidden ability items match def gating (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    await selectCustom(page);

    // Show all inactive items in every group so visibility is driven only by version
    // gating, not by a group's hide-inactive toggle.
    await page.evaluate(() => {
      document.querySelectorAll('#aAbilities .toggle-abil-btn').forEach(btn => {
        if (btn.textContent === 'Show all') btn.click();
      });
    });

    const diff = await page.evaluate(() => {
      const version = document.getElementById('gameVersion').value;
      const mismatches = [];
      for (const abil of abilityUiDefs()) {
        const id = 'aAbil_' + (abil.uiKey || abil.key);
        const el = document.getElementById(id);
        if (!el) continue;
        const item = el.closest('.abil-item');
        if (!item) continue;
        // Ask the app's own rule rather than restating it; a copy here would drift.
        const versionGated = abilityVersionGated(abil, version);
        const hidden = item.classList.contains('abil-hidden');
        // In show-all mode a fresh page has no active/locked items, so the only
        // reason to hide is version gating.
        if (versionGated !== hidden) mismatches.push({ key: abil.uiKey || abil.key, versionGated, hidden });
      }
      return mismatches;
    });

    expect(diff, 'hidden state equals version gating for every ability item').toEqual([]);
    expectNoConsoleErrors(errors);
  });
}

// A mid melee matchup on custom cards the engine port executes.
async function configureMatchup(page) {
  await selectCustom(page);
  await setValue(page, 'aFigs', '6');
  await setValue(page, 'aAtk', '7');
  await setValue(page, 'aHP', '4');
  await setValue(page, 'bFigs', '6');
  await setValue(page, 'bDef', '3');
  await setValue(page, 'bHP', '6');
}

const meanB = page => page.locator('#distB .dist-header .avg').innerText();

// The ability each destination version hides, asked of the app's own gating.
async function expectGated(page, key, version) {
  expect(await page.evaluate(([key, version]) => abilityVersionGated(
    abilityUiDefs().find(def => (def.uiKey || def.key) === key), version), [key, version]),
  `${version} hides ${key}`).toBe(true);
}

// A carried hidden mark must be cleared when the destination version's gating runs: Supernatural,
// which the DOS versions hide, in CoM2 Dispel Evil, and in Warlord CoM2's Mislead, whose Warlord
// form is Liability. Seed the control directly so this destination-version test never executes a
// paused source version.
const HIDDEN_BOOL = { 'com2_1.05.11': 'dispelEvil', 'com2_warlord_1.5.12.9': 'mislead' };
for (const version of portedVersions()) {
  test(`a hidden ability does not leak into the result (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    const key = HIDDEN_BOOL[version] || 'supernatural';
    await expectGated(page, key, version);
    await configureMatchup(page);
    const off = await meanB(page);

    // Seed a carried hidden value into the page state, as a switch from a version offering it would
    // leave it, without executing a paused version.
    await page.evaluate(key => {
      pageState = { ...pageState,
        a: { ...pageState.a, abilities: { ...pageState.a.abilities, [key]: true } } };
      renderControls(pageState);
    }, key);
    await expect(page.locator(`#aAbil_${key}`)).toBeChecked();

    await setValue(page, 'gameVersion', version);
    await configureMatchup(page);
    expect(await page.locator(`#aAbil_${key}`).isChecked()).toBe(false);
    expect(await page.evaluate(key => collectCardState('a').abilities[key], key)).toBe(false);
    expect(await meanB(page)).toEqual(off);

    // Mutation sanity: the value the switch cleared would have moved the click, had it survived.
    const leaked = await page.evaluate(async key => {
      const state = collectCardState('a');
      state.abilities[key] = true;
      const clean = await readCardClick();
      try {
        const engine = engineRoutines(document.getElementById('gameVersion').value);
        const click = engine.card(engine.prepareCards(state, collectCardState('b'), collectGlobals()));
        const why = card => JSON.stringify([card.unsupported || null, card.invalid || null]);
        return { halted: false, same: why(click) === why(clean) && click.supported === clean.supported };
      } catch (err) {
        return { halted: true, same: false };
      }
    }, key);
    expect(leaked.halted || !leaked.same, `a carried ${key} would reach the port`).toBe(true);

    expectNoConsoleErrors(errors);
  });
}

// The same claim for a **numeric** control, which is the half the bool case cannot make: the
// page's clearing pass must not leave a `num`/`numcheck` value in place when the version hides the
// control. Exorcise is a `numcheck` the modern versions offer and both MoM builds hide; CoM 1, where
// it is a checkbox, is asked of Stoning Gaze, a `numcheck` the modern versions offer and every DOS
// version hides (its gaze is the shared attack slot's type there). CoM2 hides no `numcheck`, and
// is asked of the Guiding Beacon aura, a `num` hidden until heroes are supported, and so is Warlord.
const HIDDEN_NUMERIC = { 'com_6.08': 'stoningGaze', 'com2_1.05.11': 'guidingBeaconAura',
  'com2_warlord_1.5.12.9': 'guidingBeaconAura' };
for (const version of portedVersions()) {
  test(`a carried hidden numeric ability is cleared on version application (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    await setValue(page, 'gameVersion', version);
    const key = HIDDEN_NUMERIC[version] || 'exorcise';
    await expectGated(page, key, version);
    await configureMatchup(page);
    const off = await meanB(page);
    const numcheck = await page.locator(`#aAbil_${key}_on`).count() > 0;

    // Seed the carried numeric value before the version clearing pass. An edit of a `num` the
    // gating clears is undone at once (`dispatchPageState`), so its value is seeded into the page
    // state, as the hidden-ability test above seeds its mark.
    if (numcheck) {
      await setValue(page, `aAbil_${key}_on`, true);
      await setValue(page, `aAbil_${key}`, '-4');
    } else {
      await page.evaluate(key => {
        pageState = { ...pageState,
          a: { ...pageState.a, abilities: { ...pageState.a.abilities, [key]: 4 } } };
        renderControls(pageState);
      }, key);
    }
    expect(await page.locator(`#aAbil_${key}`).inputValue()).toEqual(numcheck ? '-4' : '4');

    // The control is cleared by the switch, the card still computes, and nothing reaches the
    // console.
    await setValue(page, 'gameVersion', version);
    if (numcheck) expect(await page.locator(`#aAbil_${key}_on`).isChecked()).toBe(false);
    expect(await page.evaluate(key => collectCardState('a').abilities[key], key))
      .toBe(numcheck ? null : 0);
    expect(await meanB(page)).toEqual(off);

    expectNoConsoleErrors(errors);
  });
}

// Warlord offers Eye of Heaven, so it is asked of CoM2's Mislead, which it hides.
const HIDDEN_MATRIX = { 'com2_warlord_1.5.12.9': 'mislead' };
for (const version of portedVersions()) {
  test(`a hidden enchantment does not leak into the matrix (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    const key = HIDDEN_MATRIX[version] || 'eyeOfHeaven';

    // The card is protected by `applyVersionGating` (`card_state.js`) clearing version-hidden
    // controls, so its readers need no version test. The matrix has no equivalent cleaning step: switching version only
    // hides a row, and nothing clears the matrix rows (`pageState.matrix`). The filter therefore has to hold in
    // the reader, which is what `matrixEnchantmentValue` is for. Eye of Heaven is Warlord-only and
    // reaches the click's globals as `perSide` (`matrixGlobals`), so a carried value would
    // reach DOS matrix runs.
    const ask = () => page.evaluate(key => ({
      active: matrixHasActiveEnchantment('b', key),
      applied: Object.prototype.hasOwnProperty.call(matrixEnchantmentRows('b'), key),
    }), key);

    await page.evaluate(key => {
      pageState.matrix.b = pageState.matrix.b.filter(r => r.key !== key);
      pageState.matrix.b.push({ key, enabled: true, value: true });
    }, key);

    // Warlord offers the row, so it must read active here — otherwise the DOS assertion below
    // would pass on a row that was never live in the first place.
    expect(await page.evaluate(key => pageState.matrix.b.some(row => row.key === key && row.enabled), key)).toBe(true);

    await setValue(page, 'gameVersion', version);

    // The row is still stored: it is the reader's filter that must refuse it, not a cleanup step.
    // If this ever goes false the test below stops proving anything.
    const stillStored = await page.evaluate(key =>
      pageState.matrix.b.some(r => r.key === key && r.enabled), key);
    expect(stillStored).toBe(true);

    expect(await ask()).toEqual({ active: false, applied: false });

    expectNoConsoleErrors(errors);
  });
}

test('the matrix reader gates on control-table membership', async ({ page }) => {
  const errors = await openCalculator(page);

  // The other half of INV-2 in the matrix. These pairs are the CoM2-named halves of a Warlord
  // rename and their Warlord-named twins: Warlord's control table offers only the twin, which
  // writes the same `calcKey`. All three matrix sites ask `abilityVersionGated`, so the check is:
  // the CoM2-named row is refused, the Warlord-named twin is not, and the drawer offers only the
  // twin.
  const PAIRS = [
    ['flameBlade', 'flameBladeWarlord'], ['landLinking', 'natureLink'],
    ['destiny', 'apotheosis'], ['mislead', 'liability'],
  ];

  // The pairs above witness the renamed twins; this loop witnesses every enchantment def in every
  // version, in both directions — a def the matrix hides while the card offers it is as much a
  // failure as the reverse — so a control table gaining or losing a row needs no edit here. Each
  // def is enabled alone, so a twin cannot mask it through their shared `calcKey`.
  for (const version of VERSIONS) {
    await setValue(page, 'gameVersion', version);
    const mismatches = await page.evaluate(() => {
      const version = document.getElementById('gameVersion').value;
      const defs = abilityUiDefs().filter(def => def.source === 'enchantment');
      const activeValue = def => {
        const type = controlType(def, version);
        if (type === 'bool') return true;
        if (type === 'select') {
          const options = def.options || [];
          return options.length > 1 ? options[1][0] : options[0][0];
        }
        return 1;
      };
      const bad = [];
      for (const def of defs) {
        pageState.matrix.b = [{ key: def.uiKey, enabled: true, value: activeValue(def) }];
        const expected = !abilityVersionGated(def, version);
        const offered = matrixPropertyCandidates('b').some(row => row.key === def.uiKey);
        const active = matrixHasActiveEnchantment('b', def.key);
        const applied = Object.prototype.hasOwnProperty.call(matrixEnchantmentRows('b'), def.uiKey);
        if (offered !== expected || active !== expected || applied !== expected) {
          bad.push(`${version}|${def.uiKey}: gate says ${expected}, `
            + `offered ${offered}, active ${active}, applied ${applied}`);
        }
      }
      return { bad, defs: defs.length };
    });
    expect(mismatches.bad).toEqual([]);
    // The sweep had subjects, and enough of them: a def list that stopped being read would make
    // the empty-mismatch assertion vacuous.
    expect(mismatches.defs).toBeGreaterThan(50);
  }


  if (!versionEnabled('com2_warlord_1.5.12.9')) {
    expectNoConsoleErrors(errors);
    return;
  }
  await setValue(page, 'gameVersion', 'com2_warlord_1.5.12.9');

  const result = await page.evaluate(pairs => {
    const value = () => true;
    // Both halves of every pair are stored and enabled, exactly as a version switch would leave
    // them: nothing clears the matrix rows, so the reader is the only filter.
    pageState.matrix.b = pairs.flatMap(([hidden, twin]) =>
      [hidden, twin].map(key => ({ key, enabled: true, value: value(key) })));
    const offered = matrixPropertyCandidates('b').map(def => def.key);
    return pairs.map(([hidden, twin]) => ({
      hidden, twin,
      hiddenActive: matrixHasActiveEnchantment('b', hidden),
      twinActive: matrixHasActiveEnchantment('b', twin),
      hiddenOffered: offered.includes(hidden),
      twinOffered: offered.includes(twin),
      // Both halves write one calcKey, and the twin's row must still reach the card state the
      // matrix states. A reader that dropped both would pass the two flags above and be wrong.
      applied: matrixEnchantmentRows('b')[
        abilityUiDefs().find(a => a.source === 'enchantment' && a.key === twin).uiKey],
    }));
  }, PAIRS);

  for (const row of result) {
    expect({ key: row.hidden, active: row.hiddenActive, offered: row.hiddenOffered })
      .toEqual({ key: row.hidden, active: false, offered: false });
    expect({ key: row.twin, active: row.twinActive, offered: row.twinOffered })
      .toEqual({ key: row.twin, active: true, offered: true });
    expect(row.applied).toEqual(row.hidden === 'discipline' ? 'combat' : true);
  }

  // The rows are still stored: it is the reader refusing them, not a cleanup step.
  const stillStored = await page.evaluate(() => pageState.matrix.b.length);
  expect(stillStored).toBe(PAIRS.length * 2);

  expectNoConsoleErrors(errors);
});

for (const version of portedVersions()) {
  test(`gaze inputs follow the selected engine record shape (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);

    // The synthetic cross-version control is gone entirely. DOS exposes gaze types in
    // the shared secondary-attack selector and binds roster strength into that slot.
    await expect(page.locator('#aAbil_gazeRanged')).toHaveCount(0);
    await setValue(page, 'gameVersion', version);
    // The roster's own strength: 1 in the MoM builds, 0 in CoM 1's; in CoM2 the Stoning Gaze
    // modifier its record states.
    const { strength, modern } = await page.evaluate((version) => {
      const gorgons = (unitDatabases[version] || []).find(u => u.name === 'Gorgons');
      if (!gorgons) throw new Error(`${version} Gorgons not found`);
      const select = document.getElementById('aUnit');
      select.value = String(gorgons.id);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      if (!isModernVersion(version)) return { strength: gorgons.ranged, modern: false };
      const gaze = gorgons.abilities.find(a => a.startsWith('Stoning Gaze='));
      if (!gaze) throw new Error(`${version} Gorgons state no Stoning Gaze`);
      return { strength: Number(gaze.slice('Stoning Gaze='.length)), modern: true };
    }, version);
    if (modern) {
      await expect(page.locator('#aRtbType')).toBeHidden();
      await expect(page.locator('#aModern_stoningGaze')).toBeVisible();
      await expect(page.locator('#aModern_stoningGaze')).toHaveValue(String(strength));
      expectNoConsoleErrors(errors);
      return;
    }
    await expect(page.locator('#aRtbType')).toHaveValue('gaze_stoning');
    await expect(page.locator('#aRtb')).toHaveValue(String(strength));
    await expect(page.locator('#aRtbType')).toBeVisible();
    await expect(page.locator('#aModern_stoningGaze')).toBeHidden();

    // Modern engines hide the DOS union and expose the independent gaze field instead.
    if (versionEnabled('com2_1.05.11')) {
      await setValue(page, 'gameVersion', 'com2_1.05.11');
      await expect(page.locator('#aRtbType')).toBeHidden();
      await expect(page.locator('#aModern_stoningGaze')).toBeVisible();
    }

    expectNoConsoleErrors(errors);
  });
}

test('reform controls stay editable on predefined Warlord units', async ({ page }) => {
  test.skip(!versionEnabled('com2_warlord_1.5.12.9'), 'Version outside UI_TEST_VERSION');
  const errors = await openCalculator(page);
  await setValue(page, 'gameVersion', 'com2_warlord_1.5.12.9');

  await page.evaluate(() => {
    const catapult = (unitDatabases[V_WARLORD] || []).find(u => u.name === 'Catapult');
    if (!catapult) throw new Error('Warlord Catapult not found');
    const select = document.getElementById('aUnit');
    select.value = String(catapult.id);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

  const causalControls = [
    'energyBeamWeapons',
    'explosive',
    'magitekEngineering',
    'outlanderWizard',
    'pneumaReactor',
    'psychoConverter',
  ];
  for (const key of causalControls) {
    const control = page.locator(`#aAbil_${key}`);
    await expect(control).toBeEnabled();
    expect(await control.evaluate(el => el.closest('.abil-item').dataset.abilSource))
      .toBe('enchantment');
  }

  // The marks reach the card state `readCardClick` hands the engine port.
  await setValue(page, 'aAbil_outlanderWizard', true);
  await setValue(page, 'aAbil_explosive', true);
  const marked = await page.evaluate(() => {
    const abilities = collectCardState('a').abilities;
    return { outlanderWizard: abilities.outlanderWizard, explosive: abilities.explosive };
  });
  expect(marked).toEqual({ outlanderWizard: true, explosive: true });

  // Derived labels are calculated internally, not exposed as competing UI state.
  const derivedStates = [
    'armorclad',
    'blackpowder',
    'bombsGrenades',
    'energyCannon',
    'energyWeaponry',
    'pneumaField',
    'powerEngine',
    'psychoForce',
    'temporalGravityDrive',
    'upgradedExplosive',
  ];
  for (const key of derivedStates) {
    await expect(page.locator(`#aAbil_${key}`)).toHaveCount(0);
  }

  expectNoConsoleErrors(errors);
});
