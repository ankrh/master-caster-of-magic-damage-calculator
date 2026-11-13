// The hover chain behind every calculated stat, read back from the engine port's write log
// (`dosStatChains`, `dos_prepare.js`): its changes by cause (`formatChainByCause`, `ui_card.js`),
// on the card's outputs and on the per-rider histograms.
const { test, expect } = require('@playwright/test');
const {
  expectNoConsoleErrors, openCalculator, setValue, versionEnabled, portedVersions, versionEngine,
} = require('./helpers');

// A fixture installed through the harness door `applyPreset` documents and applied by the app's
// own driver, so a renamed or version-gated control fails here rather than being bypassed.
async function applySyntheticPreset(page, name, fixture) {
  await page.evaluate(async ([name, fixture]) => {
    PRESETS[name] = fixture;
    await applyPreset(name);
  }, [name, fixture]);
}

const NO_SPECIAL = { magnitude: 0, flags: { stoningTouch: false, deathTouch: false,
  lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } };

// Two custom cards the engine port executes: Elite and Mithril on one side, Veteran on the
// other, so the level ladder and the weapon write both reach the chains. The tests that read a
// version's traces restate it under each ported version.
const LEVELLED_CARDS = {
  desc: 'modifier-traces: two levelled MoM 1.31 custom cards.',
  version: 'mom_1.31',
  a: { figs: 2, atk: 3, def: 2, res: 5, hp: 4, level: 'elite',
    weapon: 'mithril', dosSpecial: NO_SPECIAL },
  b: { figs: 3, atk: 4, def: 3, res: 6, hp: 5, level: 'veteran',
    dosSpecial: NO_SPECIAL },
  expected: { dmgToA: 0, dmgToB: 0 },
};
// The same cards in CoM2, whose port offers no weapon material and has no DOS special block.
const LEVELLED_CARDS_CASTER = {
  desc: 'modifier-traces: two levelled CoM2 custom cards.',
  version: 'com2_1.05.11',
  a: { figs: 2, atk: 3, def: 2, res: 5, hp: 4, level: 'elite' },
  b: { figs: 3, atk: 4, def: 3, res: 6, hp: 5, level: 'veteran' },
  expected: { dmgToA: 0, dmgToB: 0 },
};
const levelledCards = version => (versionEngine(version) === 'caster'
  ? { ...LEVELLED_CARDS_CASTER, version } : { ...LEVELLED_CARDS, version });

// The card's calculated outputs, by the chain key the port publishes (`DOS_STAT_CHAINS`,
// `dos_prepare.js`; `CASTER_STAT_CHAINS`, `caster_prepare.js`; `updateModifiedDisplay`,
// `ui_card.js`), with the editable control each one's chain starts from where the card has one.
const STAT_OUTPUTS_BY_ENGINE = {
  dos: {
    figures: ['FigsMod', 'Figs'], melee: ['AtkMod', 'Atk'], sharedAttack: ['RtbMod', 'Rtb'],
    defense: ['DefMod', 'Def'], resistance: ['ResMod', 'Res'], hits: ['HPMod', 'HP'],
    toHitGeneric: ['ToHitGenDisp', null], toHitMelee: ['ToHitMeleeMod', null],
    toHitShared: ['ToHitRtbDisp', null],
    toBlock: ['ToBlkModDisp', null], race: ['RaceMod', null], fantastic: ['FantasticMod', null],
  },
  caster: {
    figures: ['FigsMod', 'Figs'], melee: ['AtkMod', 'Atk'], defense: ['DefMod', 'Def'],
    resistance: ['ResMod', 'Res'], hits: ['HPMod', 'HP'], toHitMelee: ['HitMeleeDisp', null],
    toHitRanged: ['HitRangedDisp', null], toHitThrown: ['HitThrownDisp', null], toHitBreath: ['HitBreathDisp', null],
    toBlock: ['ToBlkModDisp', null], fantastic: ['FantasticMod', null],
    'modernAttacks.ranged': ['ModernRangedMod', null],
    'modernAttacks.thrown': ['ModernThrownMod', null],
    'modernAttacks.fireBreath': ['ModernFireBreathMod', null],
    'modernAttacks.lightningBreath': ['ModernLightningBreathMod', null],
  },
};

// No line of the changes by cause names an engine routine or address.
const ENGINE_DETAIL = /0x[0-9A-F]|›|\bBU_|\bFUN_|Load_Battle_Unit|Spell_Resolve/;

test('the chain formatter: changes by cause', async ({ page }) => {
  const errors = await openCalculator(page);
  const result = await page.evaluate(() => {
    const write = (address, calls, cause, causeKind, from, to, extra = {}) => ({
      site: `Inner@mom131:${address}`, stack: ['Outer', 'Inner'], calls, cause, causeKind, from, to,
      ...extra });
    const elite = { level: { value: 3, hero: false, contributors: [{ cause: 'heroism' }] } };
    // Two constructions: the second resets the value and rebuilds it to the same result.
    const rebuilt = { version: 'mom_1.31', base: 1, result: 4, entries: [
      write('0x10', [1, 2], 'unitType', 'reset', 0, 1),
      write('0x20', [1, 2], 'levelBonus', 'change', 1, 2, elite),
      write('0x21', [1, 2], 'levelBonus', 'change', 2, 3, elite),
      write('0x30', [1, 2], 'giantStrength', 'change', 3, 4),
      write('0x10', [1, 3], 'unitType', 'reset', 4, 1),
      write('0x20', [1, 3], 'levelBonus', 'change', 1, 2, elite),
      write('0x21', [1, 3], 'levelBonus', 'change', 2, 3, elite),
      write('0x30', [1, 3], 'giantStrength', 'change', 3, 4),
    ] };
    // A rebuild that does not repeat a step loses it, and a bound names its value only.
    const lost = { version: 'mom_1.31', base: 3, result: 7, entries: [
      write('0x10', [1, 2], 'giantStrength', 'change', 3, 5),
      write('0x11', [1, 3], 'unitType', 'reset', 5, 3),
      write('0x12', [1, 3], 'mindStorm', 'change', 3, -2),
      write('0x13', [1, 3], 'floorAtZero', 'change', -2, 0),
      { site: 'stated:card a:level', stack: [], calls: [], cause: 'card', causeKind: 'stated',
        from: 0, to: 1 },
      write('0x14', [1, 4], 'unitType', 'reset', 1, 7),
    ] };
    return {
      byCause: formatChainByCause(rebuilt),
      lost: formatChainByCause(lost),
      percent: formatChainByCause({ version: 'mom_1.31', unit: 'percent', base: 30, result: 40,
        entries: [write('0x30', [1, 2], 'levelBonus', 'change', 30, 40,
          { level: { value: 1, hero: true, contributors: [] } })] }),
      labelled: formatChainByCause({ baseLabel: 'Stored value', base: 8, result: 8,
        entries: [] }),
      offResult: (() => {
        try { formatChainByCause({ ...lost, result: 9 }); return null; } catch (e) { return e.message; }
      })(),
      absentPercent: formatTraceValue(null, { unit: 'percent' }),
      absentPlain: formatTraceValue(undefined),
      zero: formatTraceValue(0, { unit: 'percent' }),
      boolean: formatTraceValue(false),
    };
  });
  // The reset and its identical rebuild add nothing; one cause's consecutive steps are one line;
  // the level names its rank and the cause of the level's last write.
  expect(result.byCause.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
    'Editable base 1',
    '+2 Elite level (Heroism) → 3',
    '+1 Giant Strength → 4',
  ]);
  expect(result.byCause).not.toMatch(ENGINE_DETAIL);
  // Giant Strength is not rebuilt after the reset, so it is gone; the bound and the stated value
  // name their values; a reset to a value the steps never held is a step of its own.
  expect(result.lost.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
    'Editable base 3',
    '-5 Mind Storm → -2',
    'Floor at zero → 0',
    'Card → 1',
    'Unit-type value → 7',
  ]);
  expect(result.percent.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
    'Editable base 30%', '+10% Myrmidon level → 40%']);
  // No line repeats the result: the last value shown is it, and a chain ending elsewhere halts.
  expect(result.labelled.replace(/ +/g, ' ')).toBe('Stored value 8');
  expect(result.offResult).toBe('formatChainByCause: the chain ends on 7, not on its result 9.');
  expect(result.absentPercent).toBe('Not set');
  expect(result.absentPlain).toBe('Not set');
  expect(result.zero).toBe('0%');
  expect(result.boolean).toBe('No');
  expectNoConsoleErrors(errors);
});

test('keyboard focus shows and refreshes the changes by cause; Escape dismisses', async ({ page }) => {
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
  // A dismissed tooltip opens again on focus.
  await output.blur();
  await output.focus();
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip'));

  // Moving focus to an authored control uses the same overlay, with its own description.
  const input = page.locator('#aAtk');
  await input.focus();
  await expect(tip).toHaveText(await input.getAttribute('data-tooltip'));
  await expect(input).toHaveAttribute('aria-describedby', 'tt');
  expectNoConsoleErrors(errors);
});

// Every tooltip follows the pointer, a click on a calculated output included. A press on any
// other control hides the tooltip until the pointer moves again, so an opened dropdown is never
// covered, and a click on a label that focuses its control anchors none.
test('the tooltip follows the pointer through a click; a press on a control hides it', async ({ page }) => {
  const errors = await openCalculator(page);
  await page.setViewportSize({ width: 1280, height: 1200 });
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);
  const output = page.locator('#aAtkMod');
  const tip = page.locator('#tt');
  const summary = await output.getAttribute('data-tooltip');
  const box = await output.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const tipAt = async () => { const b = await tip.boundingBox(); return [b.x, b.y]; };

  await page.mouse.move(x, y);
  await expect(tip).toHaveText(summary);
  await page.mouse.click(x, y);
  await page.mouse.move(x + 1, y);
  await expect(tip).toHaveText(summary);
  const clicked = await tipAt();
  await page.mouse.move(x + 3, y + 1);
  expect(await tipAt()).toEqual([clicked[0] + 2, clicked[1] + 1]);
  // Leaving for nothing closes it.
  await page.mouse.move(5, 5);
  await expect(tip).toBeHidden();

  // A press on a select hides the tooltip; the next move with the button up shows it again.
  const select = page.locator('#aLevel');
  await select.hover();
  await expect(tip).toHaveText(await select.getAttribute('data-tooltip'));
  const sb = await select.boundingBox();
  await page.mouse.down();
  await expect(tip).toBeHidden();
  await page.mouse.move(sb.x + sb.width / 2 + 1, sb.y + sb.height / 2);
  await expect(tip).toBeHidden();
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await page.mouse.move(sb.x + sb.width / 2 + 2, sb.y + sb.height / 2);
  await expect(tip).toHaveText(await select.getAttribute('data-tooltip'));

  // A click on a label that focuses its control follows the pointer, anchoring nothing.
  const label = page.locator('label[for="aLevel"]');
  const lb = await label.boundingBox();
  await page.mouse.click(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await expect(select).toBeFocused();
  await expect(tip).toBeHidden();
  await page.mouse.move(lb.x + lb.width / 2 + 1, lb.y + lb.height / 2);
  await expect(tip).toHaveText(await label.getAttribute('data-tooltip'));
  const followed = await tipAt();
  await page.mouse.move(lb.x + lb.width / 2 + 4, lb.y + lb.height / 2);
  expect(await tipAt()).toEqual([followed[0] + 3, followed[1]]);
  expectNoConsoleErrors(errors);
});

for (const version of portedVersions()) {
  test(`every calculated stat on both cards shows its changes by cause (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Tall enough that both cards' outputs stand inside the viewport: CoM 1's cards carry more
    // controls, and a hover that has to scroll the page to its output closes the tooltip it opens.
    await page.setViewportSize({ width: 1280, height: 1200 });
    await applySyntheticPreset(page, 'modifierTracesLevelled', levelledCards(version));

    const report = await page.evaluate(async outputs => {
      const click = await readCardClick();
      if (!click.supported) return { unsupported: [...click.unsupported, ...click.invalid] };
      const rows = [];
      for (const side of ['a', 'b']) {
        for (const [key, [output, control]] of Object.entries(outputs)) {
          const chain = key.split('.').reduce((at, part) => at && at[part],
            click[side].modifierTraces);
          const el = document.getElementById(side + output);
          rows.push({
            id: side + output,
            text: el.textContent,
            tooltip: el.dataset.tooltip,
            visible: el.classList.contains('visible'),
            control: control ? document.getElementById(side + control).value : null,
            chain: chain && chain.modified ? {
              text: formatTraceValue(chain.result, chain),
              tooltip: formatChainByCause(chain),
              baseLabel: chain.baseLabel || 'Editable base',
              entries: chain.entries.map(({ site, stack, calls, cause, from, to }) =>
                ({ site, stack, calls, cause, from, to })),
              steps: chain.entries.map(entry => [entry.from, entry.to]),
              result: chain.result,
            } : null,
          });
        }
      }
      return { rows };
    }, STAT_OUTPUTS_BY_ENGINE[versionEngine(version)]);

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
      const lines = row.tooltip.split('\n').map(line => line.replace(/ +/g, ' '));
      expect(lines.at(-1).endsWith(' ' + row.text), row.id).toBe(true);
      if (row.control !== null) {
        expect(lines[0], row.id).toBe(`${row.chain.baseLabel} ${row.control}`);
      }
      expect(row.tooltip, row.id).not.toMatch(ENGINE_DETAIL);
    }

    if (versionEngine(version) === 'caster') {
      // Elite adds two melee through `ApplyLevelBonus` on each `RecalculateUnits` call the click
      // makes, each after the call's copy of the persistent unit: the chain keeps each call, and
      // the changes by cause name the level once, from the unit template's value. The card states
      // the level, so no cause of it is named.
      const melee = report.rows.find(row => row.id === 'aAtkMod');
      expect(melee.text).toBe('5');
      const levelWrites = melee.chain.entries.filter(entry => entry.cause === 'levelBonus');
      expect(levelWrites.length).toBeGreaterThan(1);
      for (const entry of levelWrites) {
        expect([entry.stack.at(-2), entry.stack.at(-1), entry.from, entry.to])
          .toEqual(['RecalculateUnits', 'ApplyLevelBonus', 3, 5]);
      }
      const recalculations = new Set(levelWrites.map(entry => entry.calls.at(-2)));
      expect(recalculations.size).toBe(levelWrites.length);
      expect(melee.tooltip.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
        'Unit template 3', '+2 Elite level → 5']);
      for (const selector of ['#aAtkMod', '#bAtkMod']) {
        const summary = await page.locator(selector).getAttribute('data-tooltip');
        await page.locator(selector).hover();
        await expect(page.locator('#tt')).toBeVisible();
        await expect(page.locator('#tt')).toHaveText(summary);
      }
      expectNoConsoleErrors(errors);
      return;
    }

    // Elite adds two melee through the level ladder on each `BU_Construct` call the click makes,
    // and Mithril one more after it: the chain keeps each call, and the changes by cause name each
    // once. The card states the level, so no cause of it is named. MoM 1.31 makes three calls; CP
    // 1.60 runs no second preparation pass (`Reference docs/DOS reconstructed/combat.c`:8316,
    // 160:0x6B3E3), so it makes two. CoM 1 makes seven: its combat start rebuilds through
    // `Calc_Battlefield_Bonuses`' relocated tail and the cast exit (`FUN_85546`), the Ruling's
    // rebuild before the click makes one more (`Ruling_Rebuild_Before_Click`, native/prepare.c),
    // and its ladder writes each step at 0x8FABE.
    const constructCalls = { 'mom_1.31': 3, 'mom_cp_1.60.00': 2, 'com_6.08': 7 }[version];
    const ladderSite = version === 'com_6.08' ? '0x8FABE' : '0x8FAA8';
    const melee = report.rows.find(row => row.id === 'aAtkMod');
    expect(melee.text).toBe('6');
    const entries = melee.chain.entries;
    expect(entries.some(entry => entry.site.endsWith(':' + ladderSite)
      && entry.stack.at(-1) === 'BU_Apply_Level_Bonus' && entry.cause === 'levelBonus'
      && entry.from === 3 && entry.to === 4)).toBe(true);
    const constructs = new Set(entries.flatMap(entry =>
      entry.stack.flatMap((name, depth) => (name === 'BU_Construct' ? [entry.calls[depth]] : []))));
    expect(constructs.size).toBe(constructCalls);
    expect(melee.tooltip.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
      'Editable base 3', '+2 Elite level → 5', '+1 Weapon material → 6']);
    // Veteran adds one melee in the MoM builds and two in CoM 1's ladder.
    expect(report.rows.find(row => row.id === 'bAtkMod').text)
      .toBe(version === 'com_6.08' ? '6' : '5');

    // Pointer hover shows the changes by cause, on both cards.
    for (const selector of ['#aAtkMod', '#bAtkMod']) {
      const summary = await page.locator(selector).getAttribute('data-tooltip');
      await page.locator(selector).hover();
      await expect(page.locator('#tt')).toBeVisible();
      await expect(page.locator('#tt')).toHaveText(summary);
    }
    expectNoConsoleErrors(errors);
  });
}

// The chances per die start from the fixed 30% in every engine.
for (const version of portedVersions().filter(v => versionEngine(v) === 'dos')) {
  test(`the chances per die start from the fixed 30%, with the unit's own To hit as a change (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // To hit 20 and Mithril on one side, which adds its melee To hit to a unit with positive
    // melee; a plain unit on the other.
    await applySyntheticPreset(page, 'modifierTracesChances', {
      desc: 'modifier-traces: the chances per die from the fixed 30%.',
      version,
      a: { figs: 2, atk: 3, def: 2, res: 5, hp: 4, toHitMod: 20, weapon: 'mithril',
        dosSpecial: NO_SPECIAL },
      b: { figs: 3, atk: 4, def: 3, res: 6, hp: 5, dosSpecial: NO_SPECIAL },
      expected: { dmgToA: 0, dmgToB: 0 },
    });
    const { cells, writes } = await page.evaluate(async () => {
      const click = await readCardClick();
      const chain = click.a.modifierTraces.toHitMelee;
      return {
        cells: Object.fromEntries(['a', 'b'].flatMap(side =>
          ['ToHitGenBase', 'ToHitGenDisp', 'ToHitMeleeBase', 'ToHitMeleeMod', 'ToHitRtbBase',
            'ToHitRtbDisp', 'ToBlkBase', 'ToBlkModDisp'].map(id => {
            const el = document.getElementById(side + id);
            const collapse = text => text && text.split('\n').map(line => line.replace(/ +/g, ' '));
            return [side + id, { text: el.textContent, tooltip: collapse(el.dataset.tooltip),
              hidden: el.closest('.card-row').classList.contains('chance-unread') }];
          }))),
        // The melee chance's writes, each its address, cause and values.
        writes: chain.entries.map(entry => [entry.site.slice(entry.site.lastIndexOf(':') + 1),
          entry.cause, entry.from, entry.to]),
      };
    });
    // Neither unit has a ranged, thrown, breath or gaze type, so no attack reads its ranged chance
    // and that row is hidden; the generic chance is read alone only in MoM 1.31.
    const genericShown = version === 'mom_1.31';
    for (const side of ['a', 'b']) {
      for (const id of ['ToHitMeleeBase', 'ToBlkBase']) {
        expect(cells[side + id].text, side + id).toBe('30%');
      }
      expect(cells[side + 'ToHitGenBase'].text).toBe(genericShown ? '30%' : '');
      expect(cells[side + 'ToHitGenBase'].hidden).toBe(!genericShown);
      expect(cells[side + 'ToHitRtbBase'].text).toBe('');
      expect(cells[side + 'ToHitRtbBase'].hidden).toBe(true);
    }
    // The unit's To hit enters at the constructor as a change from the base, named for a fan.
    // In CP 1.60 the to-hit normalisation's two writes leave the melee chance as it was, so they
    // are no line here, though the chain keeps both writes.
    expect(cells.aToHitMeleeMod.text).toBe('60%');
    expect(cells.aToHitMeleeMod.tooltip).toEqual([
      'Base 30%', "+20% Unit's To hit → 50%", '+10% Weapon material → 60%']);
    // CoM 1's constructor and normalisation stand at their own addresses.
    const toHitSite = version === 'com_6.08' ? '0x8EE47' : '0x8EE1F';
    const sameWrite = ([site, , from, to], [s, f, t]) => site === s && from === f && to === t;
    expect(writes.some(write => sameWrite(write, [toHitSite, 30, 50]))).toBe(true);
    const normalisation = { 'mom_cp_1.60.00': ['0x8F257', '0x8F25B'],
      'com_6.08': ['0x8F21C', '0x8F220'] }[version];
    if (normalisation) {
      expect(writes.some(write => sameWrite(write, [normalisation[0], 60, 50]))).toBe(true);
      expect(writes.some(write => sameWrite(write, [normalisation[1], 50, 60]))).toBe(true);
    }
    // In MoM 1.31 the generic chance is the To hit alone: Mithril's melee To hit is not in it.
    if (genericShown) {
      expect(cells.aToHitGenDisp.text).toBe('50%');
      expect(cells.aToHitGenDisp.tooltip).toEqual(['Base 30%', "+20% Unit's To hit → 50%"]);
    } else {
      expect(cells.aToHitGenDisp.text).toBe('');
    }
    expect(cells.aToHitRtbDisp.text).toBe('');
    // A unit with To hit 0 and nothing else has no such line: nothing moved its chances from the
    // base, so they show no Modified value.
    for (const id of ['aToBlkModDisp', 'bToHitGenDisp', 'bToHitMeleeMod', 'bToHitRtbDisp',
      'bToBlkModDisp']) {
      expect({ ...cells[id], hidden: undefined }, id)
        .toEqual({ text: '', tooltip: undefined, hidden: undefined });
    }
    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions().filter(v => versionEngine(v) === 'caster')) {
  test(`each chance per die starts from the fixed 30%, with the unit's bonus as a change (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // To hit bonus 20, To block bonus 10 and Holy Weapon on one side, which adds its own melee
    // To hit; a plain unit on the other. Neither has a ranged, thrown or breath attack.
    await applySyntheticPreset(page, 'modifierTracesChances', {
      desc: 'modifier-traces: the chances per die from the fixed 30%.',
      version,
      a: { figs: 2, atk: 3, def: 2, res: 5, hp: 4, hitChance: 20, toBlkMod: 10,
        abilities: { holyWeapon: true } },
      b: { figs: 3, atk: 4, def: 3, res: 6, hp: 5 },
      expected: { dmgToA: 0, dmgToB: 0 },
    });
    const cells = await page.evaluate(() => Object.fromEntries(['a', 'b'].flatMap(side =>
      ['HitMelee', 'HitRanged', 'HitThrown', 'HitBreath'].flatMap(id => [id + 'Base', id + 'Disp'])
        .concat(['ToBlkBase', 'ToBlkModDisp'])
        .map(id => {
          const el = document.getElementById(side + id);
          const collapse = text => text && text.split('\n').map(line => line.replace(/ +/g, ' '));
          return [side + id, { text: el.textContent, tooltip: collapse(el.dataset.tooltip),
            hidden: el.closest('.card-row').classList.contains('chance-unread') }];
        }))));
    for (const side of ['a', 'b']) {
      expect(cells[side + 'HitMeleeBase'].text).toBe('30%');
      expect(cells[side + 'ToBlkBase'].text).toBe('30%');
      for (const id of ['HitRanged', 'HitThrown', 'HitBreath']) {
        expect(cells[side + id + 'Base'], side + id)
          .toEqual({ text: '', tooltip: undefined, hidden: true });
      }
    }
    expect(cells.aHitMeleeDisp.text).toBe('60%');
    expect(cells.aHitMeleeDisp.tooltip).toEqual([
      'Base 30%', "+20% Unit's To hit → 50%", '+10% Holy Weapon → 60%']);
    expect(cells.aToBlkModDisp.text).toBe('40%');
    expect(cells.aToBlkModDisp.tooltip).toEqual(['Base 30%', "+10% Unit's To block → 40%"]);
    for (const id of ['bHitMeleeDisp', 'bToBlkModDisp']) {
      expect({ ...cells[id], hidden: undefined }, id)
        .toEqual({ text: '', tooltip: undefined, hidden: undefined });
    }
    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions()) {
  test(`a click the port does not execute shows no chain, and a visible chain follows the click (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Tall enough that both cards' outputs stand inside the viewport: CoM 1's cards carry more
    // controls, and a hover that has to scroll the page to its output closes the tooltip it opens.
    await page.setViewportSize({ width: 1280, height: 1200 });
    await applySyntheticPreset(page, 'modifierTracesLevelled', levelledCards(version));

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

    // Damage eliminating the starting unit is an invalid matchup: the unit shows no calculated
    // value or chain, the open tooltip closes, the results area names the invalid matchup, and
    // both totals are zero.
    await setValue(page, 'aDmg', '100');
    for (const id of Object.values(STAT_OUTPUTS_BY_ENGINE[versionEngine(version)])
      .map(([suffix]) => suffix)) {
      await expect(page.locator(`#a${id}`)).not.toHaveClass(/\bvisible\b/);
      await expect(page.locator(`#a${id}`)).not.toHaveAttribute('data-tooltip', /.+/);
      await expect(page.locator(`#a${id}`)).not.toHaveAttribute('tabindex', /.+/);
    }
    await expect(tip).toBeHidden();
    await expect(page.locator('#breakdownGrid .unsupported-click')).toHaveText(
      'Invalid matchup: the Attacker has no hit points left: Damage Taken 100 destroys every '
      + 'figure.');
    await expect(page.locator('#distA > .dist-header .avg')).toHaveText('0.000');
    await expect(page.locator('#distB > .dist-header .avg')).toHaveText('0.000');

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
    await setValue(page, 'gameVersion', version);
    await applySyntheticPreset(page, 'modifierTracesLevelled', levelledCards(version));
    for (const selector of ['#aAtk', '#aAbil_highPrayer', '#rangedCheck']) {
      const text = await page.locator(selector).getAttribute('data-tooltip');
      expect(text || '').not.toMatch(/^Editable base/m);
    }
    const misplaced = await page.locator('[data-tooltip]').evaluateAll(elements => elements
      .filter(el => el.dataset.tooltip.startsWith('Editable base')
        && !el.matches('.mod-val, .rider-name'))
      .map(el => el.id || el.className));
    expect(misplaced, 'chains belong only to calculated-output and rider-name spans').toEqual([]);
    expectNoConsoleErrors(errors);
  });
}

// The same presentation on the per-rider histograms inside a phase row. Each rider's name
// span carries the chain of the effective resistance or effective defense its roll used
// (`dosNativeClickChains`, `dos_card.js`), headed by the realm the roll named, because one defender has one
// effective resistance per realm its attacker's riders name, and this matchup has three at once.
// The chains' changes by cause, each line's spaces collapsed.
async function riderChainTooltips(page) {
  return page.evaluate(() => Object.fromEntries(
    [...document.querySelectorAll('#breakdownGrid .rider-panel')].map(panel => {
      const name = panel.querySelector('.rider-name') || { dataset: {} };
      const text = name.dataset.tooltip;
      return [panel.dataset.riderKey + '|' + panel.dataset.riderSide,
        text && text.split('\n').map(line => line.replace(/(\S) +/g, '$1 ')).join('\n')];
    })));
}

for (const version of portedVersions()) {
  test(`each rider histogram carries its chain, headed by the realm its roll named (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Stoning Touch (Nature), Death Touch (Death) and Poison (no realm) on one attacker, against a
    // defender on a damaged wall square, which adds one defence in `BU_ProcessAttack`.
    // In CoM2, whose port executes no city, the same riders with their own save modifiers on
    // an open field.
    const caster = versionEngine(version) === 'caster';
    await applySyntheticPreset(page, 'modifierTracesRiderRealms', caster ? {
      desc: 'modifier-traces: three rider realms of one defender inside one CoM2 attack.',
      version,
      a: { atk: 4, hp: 10, abilities: { stoningTouch: -2, deathTouch: -2, poison: 2 } },
      b: { figs: 2, def: 4, res: 8, hp: 6 },
      expected: { dmgToA: 0, dmgToB: 0 },
    } : {
      desc: 'modifier-traces: three rider realms of one defender inside one attack.',
      version,
      cityWalls: 'damaged',
      a: { atk: 4, hp: 10, dosSpecial: { magnitude: 2, flags: {
        stoningTouch: true, deathTouch: true, lifeSteal: false, poison: true, holyBonus: false,
        resistanceToAll: false } } },
      b: { figs: 2, def: 4, res: 8, hp: 6, cityPosition: 'wall',
        dosSpecial: NO_SPECIAL },
      expected: { dmgToA: 0, dmgToB: 0 },
    });
    const chains = await riderChainTooltips(page);

    expect(chains['stoningTouch|b']).toContain('Effective Resistance (defender) vs Nature');
    expect(chains['deathTouch|b']).toContain('Effective Resistance (defender) vs Death');
    expect(chains['poison|b']).toContain('Effective Resistance (defender), realm-less roll');
    if (caster) {
      // Each touch's stated save modifier is the one change after the stored value; Poison's
      // roll passes the version's Poison save penalty (`ResistanceRoll(du, 0,
      // inferred_PoisonSavePenalty`, Combat.ApplyAttack.pas:533).
      expect(chains['stoningTouch|b'].split('\n').slice(-2))
        .toEqual(['Stored value 8', '-2 Stoning Touch → 6']);
      expect(chains['deathTouch|b'].split('\n').slice(-2))
        .toEqual(['Stored value 8', '-2 Death Touch → 6']);
      expect(chains['poison|b'].split('\n').at(-2)).toBe('Stored value 8');
      expect(chains['poison|b'].split('\n').at(-1)).toMatch(/Poison save/);
      expect(chains['melee|b']).toContain('Effective Defense (defender)');
      expect(chains['melee|b']).not.toContain('Effective Resistance');
      expect(chains['melee|b'].split('\n').at(-1)).toBe('Stored value 4');
      for (const key of ['stoningTouch|b', 'deathTouch|b', 'poison|b', 'melee|b']) {
        expect(chains[key], key).not.toMatch(ENGINE_DETAIL);
      }
      expectNoConsoleErrors(errors);
      return;
    }
    // Poison's load clears the shared Special value, so no roll has a save modifier, and the
    // stored value reaches each roll unchanged: it is the chain's last line. CoM 1's Poison passes
    // its own -1 as the modifier (com1:0x9A30F), the one change after the stored value.
    for (const key of ['stoningTouch|b', 'deathTouch|b', 'poison|b']) {
      const last = version === 'com_6.08' && key === 'poison|b' ? '-1 Poison → 7' : 'Stored value 8';
      expect(chains[key].split('\n').at(-1), key).toBe(last);
    }

    // The base-roll slot is scored against Defense, not resistance, and says so, with the wall
    // square's defence named by its cause rather than hidden inside the base.
    expect(chains['melee|b']).toContain('Effective Defense (defender)');
    expect(chains['melee|b']).not.toContain('Effective Resistance');
    expect(chains['melee|b'].split('\n').slice(-2)).toEqual(['Stored value 4',
      '+1 City walls, no intact wall on the square → 5']);
    expect(chains['melee|b']).not.toMatch(ENGINE_DETAIL);

    // And the chain the reader sees on hover is the one the attribute carries.
    const name = page.locator('#breakdownGrid .rider-panel[data-rider-key="stoningTouch"] .rider-name');
    await page.locator('#breakdownGrid .breakdown-rider-band',
      { has: page.locator('.rider-panel[data-rider-key="stoningTouch"]') })
      .locator('.breakdown-rider-caption').click();
    await name.scrollIntoViewIfNeeded();
    await name.hover();
    const tip = page.locator('#tt');
    await expect(tip).toHaveText(await name.getAttribute('data-tooltip'));

    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions()) {
  test(`a rider that cannot land keeps its chain, which is what makes the zero readable (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Stoning Touch with a save modifier of 3 against Resistance 13 leaves 10, which no petrify roll
    // can fail. The rider draws with all its mass at 0 (R5), and its chain ends on the figure it had
    // to beat.
    // In CoM2 the save modifier is Stoning Touch's own, and `ResistanceRoll`'s d10 cannot exceed
    // 10 (Combat.ResolutionHelpers.pas:137-139).
    const caster = versionEngine(version) === 'caster';
    await applySyntheticPreset(page, 'modifierTracesStoningHighRes', {
      desc: 'modifier-traces: Stoning Touch that cannot land.',
      version,
      a: caster ? { atk: 1, hp: 10, abilities: { stoningTouch: -3 } }
        : { atk: 1, hp: 10, dosSpecial: { magnitude: 3, flags: {
          stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false,
          resistanceToAll: false } } },
      b: caster ? { def: 1, res: 13, hp: 10 } : { def: 1, res: 13, hp: 10, dosSpecial: NO_SPECIAL },
      expected: { dmgToA: 0, dmgToB: 0 },
    });
    const chains = await riderChainTooltips(page);
    expect(chains['stoningTouch|b']).toContain('Effective Resistance (defender) vs Nature');
    expect(chains['stoningTouch|b'].split('\n').slice(-2)).toEqual(['Stored value 13',
      caster ? '-3 Stoning Touch → 10' : '-3 Special value → 10']);
    expectNoConsoleErrors(errors);
  });
}
