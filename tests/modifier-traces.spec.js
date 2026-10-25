// The hover chain behind every calculated stat, read back from the engine port's write log
// (`dosStatChains`, `dos_prepare.js`): its changes by cause (`formatChainByCause`, `ui_card.js`) and,
// one level down, its write log (`formatWriteChainTooltip`), and the log presentation on the
// per-rider histograms.
const { test, expect } = require('@playwright/test');
const {
  expectNoConsoleErrors, openCalculator, setValue, versionEnabled, portedVersions,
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

// The card's calculated outputs, by the chain key the port publishes (`DOS_STAT_CHAINS`,
// `dos_prepare.js`; `updateModifiedDisplay`, `ui_card.js`), with the editable control each one's
// chain starts from where the card has one.
const STAT_OUTPUTS = {
  figures: ['FigsMod', 'Figs'], melee: ['AtkMod', 'Atk'], sharedAttack: ['RtbMod', 'Rtb'],
  defense: ['DefMod', 'Def'], resistance: ['ResMod', 'Res'], hits: ['HPMod', 'HP'],
  toHitGeneric: ['ToHitGenDisp', null], toHitMelee: ['ToHitMeleeMod', null],
  toHitShared: ['ToHitRtbDisp', null],
  toBlock: ['ToBlkModDisp', null], race: ['RaceMod', null], fantastic: ['FantasticMod', null],
};

// The open tooltip of a calculated output: its view's text, then the hint naming the switch to
// the other view, for the pointer and for the keyboard.
const TO_LOG = '\nClick the value to show the write log';
const TO_CAUSES = '\nClick the value to show the changes by cause';
const KEY_TO_LOG = '\nPress Enter to show the write log';
const KEY_TO_CAUSES = '\nPress Enter to show the changes by cause';

// No line of the changes by cause names an engine routine or address.
const ENGINE_DETAIL = /0x[0-9A-F]|›|\bBU_|\bFUN_|Load_Battle_Unit|Spell_Resolve/;

test('the chain formatters: changes by cause, and the write log grouped under its calls', async ({ page }) => {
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
    const unrouted = { site: 'stated:card a:level', stack: [], calls: [], from: 5, to: 6 };
    const routed = (address, calls, from, to) => ({ site: `Inner@mom131:${address}`,
      stack: ['Outer', 'Inner'], calls, from, to });
    const plain = { base: 3, result: 6, entries: [routed('0x10', [1, 2], 0, 3),
      routed('0x20', [1, 3], 3, 5), unrouted] };
    return {
      byCause: formatChainByCause(rebuilt),
      lost: formatChainByCause(lost),
      percent: formatChainByCause({ version: 'mom_1.31', unit: 'percent', base: 30, result: 40,
        entries: [write('0x30', [1, 2], 'levelBonus', 'change', 30, 40,
          { level: { value: 1, hero: true, contributors: [] } })] }),
      log: formatWriteChainTooltip(rebuilt),
      repeated: formatWriteChainTooltip(plain),
      single: formatWriteChainTooltip({ ...plain, result: 3, entries: plain.entries.slice(0, 1) }),
      labelled: formatWriteChainTooltip({ baseLabel: 'Stored value', base: 8, result: 8,
        entries: [] }),
      offResult: [formatChainByCause, formatWriteChainTooltip].map(format => {
        try { format({ ...lost, result: 9 }); return null; } catch (e) { return e.message; }
      }),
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
  // The write log keeps every write, under its calls, with its address and cause.
  expect(result.log).toContain('Inner (call 1):\n  0x10 Unit-type value: 0 → 1\n'
    + '  0x20 Elite level (Heroism): 1 → 2');
  expect(result.log).toContain('Inner (call 2):\n  0x10 Unit-type value: 4 → 1');
  expect(result.log.split('\n').at(-1)).toBe('  0x30 Giant Strength: 3 → 4');
  // The path the writes share is dropped; the routine called twice is numbered per call. An
  // entry with no cause, as a rider chain's, names none.
  expect(result.repeated).toBe([
    'Editable base: 3',
    'Inner (call 1):', '  0x10: 0 → 3',
    'Inner (call 2):', '  0x20: 3 → 5',
    'Stated by card a:level: 5 → 6',
  ].join('\n'));
  expect(result.single).not.toContain('(call ');
  // No line repeats the result: the last value shown is it, and a chain ending elsewhere halts.
  expect(result.labelled).toBe('Stored value: 8');
  expect(result.offResult).toEqual([
    'formatChainByCause: the chain ends on 7, not on its result 9.',
    'formatWriteChainTooltip: the chain ends on 7, not on its result 9.']);
  expect(result.absentPercent).toBe('Not set');
  expect(result.absentPlain).toBe('Not set');
  expect(result.zero).toBe('0%');
  expect(result.boolean).toBe('No');
  expectNoConsoleErrors(errors);
});

test('keyboard focus shows and refreshes the changes by cause; Enter switches to the write log; Escape dismisses', async ({ page }) => {
  const errors = await openCalculator(page);
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);
  const output = page.locator('#aAtkMod');
  const tip = page.locator('#tt');
  await expect(output).toHaveAttribute('tabindex', '0');
  await output.focus();
  await expect(output).toBeFocused();
  await expect(output).toHaveAttribute('aria-describedby', 'tt');
  await expect(tip).toHaveAttribute('role', 'tooltip');
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip') + KEY_TO_LOG);

  // Update through the existing driver without moving keyboard focus off the output.
  await setValue(page, 'aLevel', 'veteran');
  await expect(output).toBeFocused();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip') + KEY_TO_LOG);

  // Enter and Space switch the view, and focus stays on the output.
  await page.keyboard.press('Enter');
  await expect(output).toBeFocused();
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip-log') + KEY_TO_CAUSES);
  await page.keyboard.press(' ');
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip') + KEY_TO_LOG);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(output).not.toHaveAttribute('aria-describedby', /\btt\b/);
  // A dismissed tooltip opens again on its short view.
  await output.blur();
  await output.focus();
  await expect(tip).toHaveText(await output.getAttribute('data-tooltip') + KEY_TO_LOG);

  // Moving focus to an authored control uses the same overlay, with its own description.
  const input = page.locator('#aAtk');
  await input.focus();
  await expect(tip).toHaveText(await input.getAttribute('data-tooltip'));
  await expect(input).toHaveAttribute('aria-describedby', 'tt');
  expectNoConsoleErrors(errors);
});

// Every tooltip follows the pointer. A click on a calculated output switches its view whether or
// not the pointer moves a pixel while the button is down, and the tooltip goes on following the
// pointer. A press on any other control hides the tooltip until the pointer moves again, so an
// opened dropdown is never covered, and a click on a label that focuses its control anchors none.
test('a click on a value switches its view, even with a 1-px drag, and the tooltip keeps following the pointer; a press on another control hides it', async ({ page }) => {
  const errors = await openCalculator(page);
  await page.setViewportSize({ width: 1280, height: 1200 });
  await applySyntheticPreset(page, 'modifierTracesLevelled', LEVELLED_CARDS);
  const output = page.locator('#aAtkMod');
  const tip = page.locator('#tt');
  const summary = await output.getAttribute('data-tooltip');
  const log = await output.getAttribute('data-tooltip-log');
  const box = await output.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const tipAt = async () => { const b = await tip.boundingBox(); return [b.x, b.y]; };

  for (const drag of [0, 1]) {
    await page.mouse.move(x, y);
    await expect(tip).toHaveText(summary + TO_LOG);
    await page.mouse.down();
    if (drag) await page.mouse.move(x + drag, y);
    await page.mouse.up();
    await expect(tip).toHaveText(log + TO_CAUSES);
    const clicked = await tipAt();
    await page.mouse.move(x + drag + 2, y + 1);
    expect(await tipAt()).toEqual([clicked[0] + 2, clicked[1] + 1]);
    await page.mouse.down();
    if (drag) await page.mouse.move(x + drag + 3, y + 1);
    await page.mouse.up();
    await expect(tip).toHaveText(summary + TO_LOG);
    // Leaving for nothing closes it, and it reopens on its changes by cause.
    await page.mouse.move(5, 5);
    await expect(tip).toBeHidden();
  }
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
  await expect(tip).toHaveText(log + TO_CAUSES);
  await page.mouse.move(5, 5);
  await page.mouse.move(x, y);
  await expect(tip).toHaveText(summary + TO_LOG);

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
  test(`every calculated stat on both cards shows its changes by cause and its write log (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Tall enough that both cards' outputs stand inside the viewport: CoM 1's cards carry more
    // controls, and a hover that has to scroll the page to its output closes the tooltip it opens.
    await page.setViewportSize({ width: 1280, height: 1200 });
    await applySyntheticPreset(page, 'modifierTracesLevelled', { ...LEVELLED_CARDS, version });

    const report = await page.evaluate(async outputs => {
      const click = await readCardClick();
      if (!click.supported) return { unsupported: [...click.unsupported, ...click.invalid] };
      const rows = [];
      for (const side of ['a', 'b']) {
        for (const [key, [output, control]] of Object.entries(outputs)) {
          const chain = click[side].modifierTraces[key];
          const el = document.getElementById(side + output);
          rows.push({
            id: side + output,
            text: el.textContent,
            tooltip: el.dataset.tooltip,
            log: el.dataset.tooltipLog,
            visible: el.classList.contains('visible'),
            control: control ? document.getElementById(side + control).value : null,
            chain: chain && chain.modified ? {
              text: formatTraceValue(chain.result, chain),
              tooltip: formatChainByCause(chain),
              log: formatWriteChainTooltip(chain),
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
        expect({ id: row.id, text: row.text, tooltip: row.tooltip, log: row.log,
          visible: row.visible })
          .toEqual({ id: row.id, text: '', tooltip: undefined, log: undefined, visible: false });
        continue;
      }
      expect(row.visible, row.id).toBe(true);
      expect(row.text, row.id).toBe(row.chain.text);
      expect(row.tooltip, row.id).toBe(row.chain.tooltip);
      expect(row.log, row.id).toBe(row.chain.log);
      // The log runs unbroken from write to write and ends on the displayed value.
      for (let k = 1; k < row.chain.steps.length; k++) {
        expect(row.chain.steps[k][0], `${row.id} step ${k}`).toBe(row.chain.steps[k - 1][1]);
      }
      if (row.chain.steps.length) expect(row.chain.steps.at(-1)[1], row.id).toBe(row.chain.result);
      const lines = row.tooltip.split('\n').map(line => line.replace(/ +/g, ' '));
      expect(lines.at(-1).endsWith(' ' + row.text), row.id).toBe(true);
      if (row.control !== null) expect(lines[0], row.id).toBe(`Editable base ${row.control}`);
      expect(row.tooltip, row.id).not.toMatch(ENGINE_DETAIL);
      const logLines = row.log.split('\n');
      expect(logLines.at(-1).endsWith(' ' + row.text), row.id).toBe(true);
      if (row.control !== null) expect(logLines[0], row.id).toBe(`Editable base: ${row.control}`);
    }

    // Elite adds two melee through the level ladder on each `BU_Construct` call the click makes,
    // and Mithril one more after it: the log keeps each call, and the changes by cause name each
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
    expect(melee.log).toContain(`BU_Apply_Level_Bonus (call 1):\n  ${ladderSite} Elite level: 3 → 4`);
    expect(melee.log).toContain(`BU_Construct (call ${constructCalls})`);
    expect(melee.log).not.toContain(`BU_Construct (call ${constructCalls + 1})`);
    expect(melee.tooltip.split('\n').map(line => line.replace(/ +/g, ' '))).toEqual([
      'Editable base 3', '+2 Elite level → 5', '+1 Weapon material → 6']);
    // Veteran adds one melee in the MoM builds and two in CoM 1's ladder.
    expect(report.rows.find(row => row.id === 'bAtkMod').text)
      .toBe(version === 'com_6.08' ? '6' : '5');

    // Pointer hover shows the changes by cause, on both cards; a click on the output switches it
    // to the write log.
    for (const selector of ['#aAtkMod', '#bAtkMod']) {
      const summary = await page.locator(selector).getAttribute('data-tooltip');
      const log = await page.locator(selector).getAttribute('data-tooltip-log');
      await page.locator(selector).hover();
      await expect(page.locator('#tt')).toBeVisible();
      await expect(page.locator('#tt')).toHaveText(summary + TO_LOG);
      await page.locator(selector).click();
      await expect(page.locator('#tt')).toHaveText(log + TO_CAUSES);
      await page.locator(selector).click();
      await expect(page.locator('#tt')).toHaveText(summary + TO_LOG);
      await page.locator(selector).blur();
    }
    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions()) {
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
    const cells = await page.evaluate(() => Object.fromEntries(['a', 'b'].flatMap(side =>
      ['ToHitGenBase', 'ToHitGenDisp', 'ToHitMeleeBase', 'ToHitMeleeMod', 'ToHitRtbBase',
        'ToHitRtbDisp', 'ToBlkBase', 'ToBlkModDisp'].map(id => {
        const el = document.getElementById(side + id);
        const collapse = text => text && text.split('\n').map(line => line.replace(/ +/g, ' '));
        return [side + id, { text: el.textContent, tooltip: collapse(el.dataset.tooltip),
          log: collapse(el.dataset.tooltipLog),
          hidden: el.closest('.card-row').classList.contains('chance-unread') }];
      }))));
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
    // are no line here, and only the write log shows them.
    expect(cells.aToHitMeleeMod.text).toBe('60%');
    expect(cells.aToHitMeleeMod.tooltip).toEqual([
      'Base 30%', "+20% Unit's To hit → 50%", '+10% Weapon material → 60%']);
    expect(cells.aToHitMeleeMod.log[0]).toBe('Base: 30%');
    // CoM 1's constructor and normalisation stand at their own addresses.
    const toHitSite = version === 'com_6.08' ? '0x8EE47' : '0x8EE1F';
    expect(cells.aToHitMeleeMod.log).toContain(` ${toHitSite} Unit's To hit: 30% → 50%`);
    const normalisation = { 'mom_cp_1.60.00': ['0x8F257', '0x8F25B'],
      'com_6.08': ['0x8F21C', '0x8F220'] }[version];
    if (normalisation) {
      expect(cells.aToHitMeleeMod.log).toEqual(expect.arrayContaining([
        ` ${normalisation[0]} To hit shared by melee and ranged attacks: 60% → 50%`,
        ` ${normalisation[1]} To hit shared by melee and ranged attacks: 50% → 60%`]));
    }
    // In MoM 1.31 the generic chance is the To hit alone: Mithril's melee To hit is not in it.
    if (genericShown) {
      expect(cells.aToHitGenDisp.text).toBe('50%');
      expect(cells.aToHitGenDisp.tooltip).toEqual(['Base 30%', "+20% Unit's To hit → 50%"]);
      expect(cells.aToHitGenDisp.log[0]).toBe('Base: 30%');
      expect(cells.aToHitGenDisp.log).toContain(` ${toHitSite} Unit's To hit: 30% → 50%`);
    } else {
      expect(cells.aToHitGenDisp.text).toBe('');
    }
    expect(cells.aToHitRtbDisp.text).toBe('');
    // A unit with To hit 0 and nothing else has no such line: nothing moved its chances from the
    // base, so they show no Modified value.
    for (const id of ['aToBlkModDisp', 'bToHitGenDisp', 'bToHitMeleeMod', 'bToHitRtbDisp',
      'bToBlkModDisp']) {
      expect({ ...cells[id], hidden: undefined }, id)
        .toEqual({ text: '', tooltip: undefined, log: undefined, hidden: undefined });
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
    await applySyntheticPreset(page, 'modifierTracesLevelled', { ...LEVELLED_CARDS, version });

    const output = page.locator('#aAtkMod');
    const tip = page.locator('#tt');
    await output.hover();
    const initial = await output.getAttribute('data-tooltip');
    await expect(tip).toHaveText(initial + TO_LOG);

    // A recalculation with the pointer stationary keeps the open tooltip on the new chain.
    await setValue(page, 'aLevel', 'veteran');
    const updated = await output.getAttribute('data-tooltip');
    expect(updated).not.toBe(initial);
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText(updated + TO_LOG);

    // Damage eliminating the starting unit is an invalid matchup: the unit shows no calculated
    // value or chain, the open tooltip closes, the results area names the invalid matchup, and
    // both totals are zero.
    await setValue(page, 'aDmg', '100');
    for (const id of Object.values(STAT_OUTPUTS).map(([suffix]) => suffix)) {
      await expect(page.locator(`#a${id}`)).not.toHaveClass(/\bvisible\b/);
      await expect(page.locator(`#a${id}`)).not.toHaveAttribute('data-tooltip', /.+/);
      await expect(page.locator(`#a${id}`)).not.toHaveAttribute('data-tooltip-log', /.+/);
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
    await applySyntheticPreset(page, 'modifierTracesLevelled', { ...LEVELLED_CARDS, version });
    for (const selector of ['#aAtk', '#aAbil_highPrayer', '#rangedCheck']) {
      const text = await page.locator(selector).getAttribute('data-tooltip');
      expect(text || '').not.toMatch(/^Editable base/m);
    }
    const misplaced = await page.locator('[data-tooltip]').evaluateAll(elements => elements
      .filter(el => (el.dataset.tooltip.startsWith('Editable base') || el.dataset.tooltipLog)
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
// The chains' changes by cause, or with `log` their write logs, each line's spaces collapsed.
async function riderChainTooltips(page, log = false) {
  return page.evaluate(log => Object.fromEntries(
    [...document.querySelectorAll('#breakdownGrid .rider-panel')].map(panel => {
      const name = panel.querySelector('.rider-name') || { dataset: {} };
      const text = log ? name.dataset.tooltipLog : name.dataset.tooltip;
      return [panel.dataset.riderKey + '|' + panel.dataset.riderSide,
        text && text.split('\n').map(line => line.replace(/(\S) +/g, '$1 ')).join('\n')];
    })), log);
}

for (const version of portedVersions()) {
  test(`each rider histogram carries its chain, headed by the realm its roll named (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Stoning Touch (Nature), Death Touch (Death) and Poison (no realm) on one attacker, against a
    // defender on a damaged wall square, which adds one defence in `BU_ProcessAttack`.
    await applySyntheticPreset(page, 'modifierTracesRiderRealms', {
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
    // One level down, the write log names the routine and address of each term, with its cause:
    // the +1 arm is `++defense_special` in MoM 1.31 and `defense_special += 1` a byte earlier in
    // CP 1.60 (`Reference docs/DOS reconstructed/combat.c`:5295, 5314).
    const wallSite = { 'mom_1.31': '0x99F4F', 'mom_cp_1.60.00': '0x99F4E',
      'com_6.08': '0x99F4E' }[version];
    const logs = await riderChainTooltips(page, true);
    expect(logs['melee|b']).toContain('Stored value: 4');
    expect(logs['melee|b'].split('\n').slice(-2)).toEqual(['BU_ProcessAttack:',
      `  ${wallSite} City walls, no intact wall on the square: 4 → 5`]);

    // And the chain the reader sees on hover is the one the attribute carries, which switches to
    // its write log.
    const name = page.locator('#breakdownGrid .rider-panel[data-rider-key="stoningTouch"] .rider-name');
    await page.locator('#breakdownGrid .breakdown-rider-band',
      { has: page.locator('.rider-panel[data-rider-key="stoningTouch"]') })
      .locator('.breakdown-rider-caption').click();
    await name.scrollIntoViewIfNeeded();
    await name.hover();
    const tip = page.locator('#tt');
    await expect(tip).toHaveText(await name.getAttribute('data-tooltip') + TO_LOG);
    await name.click();
    await expect(tip).toHaveText(await name.getAttribute('data-tooltip-log') + TO_CAUSES);

    expectNoConsoleErrors(errors);
  });
}

for (const version of portedVersions()) {
  test(`a rider that cannot land keeps its chain, which is what makes the zero readable (${version})`, async ({ page }) => {
    const errors = await openCalculator(page);
    // Stoning Touch with a save modifier of 3 against Resistance 13 leaves 10, which no petrify roll
    // can fail. The rider draws with all its mass at 0 (R5), and its chain ends on the figure it had
    // to beat.
    await applySyntheticPreset(page, 'modifierTracesStoningHighRes', {
      desc: 'modifier-traces: Stoning Touch that cannot land.',
      version,
      a: { atk: 1, hp: 10, dosSpecial: { magnitude: 3, flags: {
        stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false,
        resistanceToAll: false } } },
      b: { def: 1, res: 13, hp: 10, dosSpecial: NO_SPECIAL },
      expected: { dmgToA: 0, dmgToB: 0 },
    });
    const chains = await riderChainTooltips(page);
    expect(chains['stoningTouch|b']).toContain('Effective Resistance (defender) vs Nature');
    expect(chains['stoningTouch|b'].split('\n').slice(-2)).toEqual(['Stored value 13',
      '-3 Special value → 10']);
    // One level down, the save modifier is a term of the routine that computes it.
    expect((await riderChainTooltips(page, true))['stoningTouch|b'])
      .toMatch(/BU_ProcessAttack:\n  0x9A045 Special value: 13 → 10$/);
    expectNoConsoleErrors(errors);
  });
}
