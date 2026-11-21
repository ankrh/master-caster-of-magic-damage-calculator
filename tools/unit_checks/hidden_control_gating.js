// INV-2's calculation half: a control hidden for a version cannot move the result. The result is
// the card's (`dosNativeCard`, `dos_card.js`), and what stands between a hidden control and the
// port is the version-gating pass (`applyVersionGating` / `applyGlobalVersionGating`,
// `card_state.js`). For every version, every hidden ability control and every disallowed global
// is set on a card state; the gating pass must clear it to its off value, and the card it
// leaves must be exactly the unset card: the same unsupported list, or — for a supported MoM
// 1.31 click — the same stat views and resolved click.
//
// No preset can reach these inputs, because the gating pass clears a version-gated control before
// anything reads it, so the check is a sweep rather than a fixture.

'use strict';

const { assert, assertEqual, assertSameKeyList } = require('./assertions');
const { evalInContext } = require('../calculator_sources');

function valuesFor(def) {
  if (def.type === 'bool') return [true];
  if (def.type === 'num' || def.type === 'numcheck') return [3];
  if (def.type === 'select' && Array.isArray(def.options)) {
    return def.options.map(option => option[0]).filter(value => value !== 'none' && value !== '');
  }
  return [];
}

// What a card is, as one comparable string: the reasons it is unsupported and its invalid
// matchup, or both stat views and the resolved click. A distribution's offset is a property of its array, which JSON drops.
function cardDigest(card) {
  const distributions = (key, value) => Array.isArray(value) && value.offset !== undefined
    ? { offset: value.offset, bins: [...value] } : value;
  return card.supported
    ? JSON.stringify({ a: card.a, b: card.b, result: card.result }, distributions)
    : JSON.stringify({ unsupported: card.unsupported, invalid: card.invalid });
}

function runHiddenControlGatingChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const versions = read('ENGINE_VERSIONS');
  const abilityVersionGated = read('abilityVersionGated');
  const cardStateAbilityUiKey = read('cardStateAbilityUiKey');
  const versionGatedClearedValue = read('versionGatedClearedValue');
  const applyVersionGating = read('applyVersionGating');
  const applyGlobalVersionGating = read('applyGlobalVersionGating');
  const globalEnchantmentAllowedForVersion = read('globalEnchantmentAllowedForVersion');
  const versionHasArmorQuality = read('versionHasArmorQuality');
  const globalFields = read('REQUIRED_GLOBAL_FIELDS').filter(field => field !== 'version');
  const globalField = read('globalField');
  const fieldOffValue = read('fieldOffValue');
  const fieldControlValue = read('fieldControlValue');

  // A card's ability key is hidden when every def stating it is gated.
  const defsByUiKey = new Map();
  for (const def of read('abilityUiDefs()')) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!defsByUiKey.has(uiKey)) defsByUiKey.set(uiKey, []);
    defsByUiKey.get(uiKey).push(def);
  }

  const leaks = [];
  const uncleared = [];
  let probes = 0;
  let supportedProbes = 0;
  for (const version of versions) {
    const card = prefix => read(`presetDefaultCardState(${JSON.stringify(prefix)}, `
      + `${JSON.stringify(version)})`);
    const states = { a: card('a'), b: card('b') };
    const globals = read(`presetGlobals({}, ${JSON.stringify(version)}, `
      + `{ a: presetDefaultCardState('a', ${JSON.stringify(version)}), `
      + `b: presetDefaultCardState('b', ${JSON.stringify(version)}) })`);
    const resolve = (a, b, g) => ctx.dosNativeCard(ctx.portPrepareCards(
      applyVersionGating(a, version), applyVersionGating(b, version), applyGlobalVersionGating(g)));
    const baseline = resolve(states.a, states.b, globals);
    const baseDigest = cardDigest(baseline);
    const probe = (label, a, b, g) => {
      probes += 1;
      const click = resolve(a, b, g);
      if (click.supported) supportedProbes += 1;
      if (cardDigest(click) !== baseDigest) leaks.push(`${version}|${label}`);
    };

    for (const [uiKey, defs] of defsByUiKey) {
      if (!defs.every(def => abilityVersionGated(def, version))) continue;
      const cleared = versionGatedClearedValue(defs[0], version);
      for (const def of defs) {
        for (const value of valuesFor(def)) {
          for (const side of ['a', 'b']) {
            const set = { ...states[side], abilities: { ...states[side].abilities, [uiKey]: value } };
            if (applyVersionGating(set, version).abilities[uiKey] !== cleared) {
              uncleared.push(`${version}|${side}|${uiKey}=${JSON.stringify(value)}`);
            }
            probe(`${side}|${uiKey}=${JSON.stringify(value)}`,
              side === 'a' ? set : states.a, side === 'b' ? set : states.b, globals);
          }
        }
      }
    }

    for (const field of globalFields) {
      if (globalEnchantmentAllowedForVersion(field, version)) continue;
      // A value off the field's off value: ticked, a select's last option, a count of 3 or the
      // field's maximum below it.
      const row = globalField(field);
      const marked = row.type === 'bool' ? true
        : row.type === 'select' ? row.options[row.options.length - 1][0] : String(Math.min(3, row.max));
      const set = { ...globals, [field]: marked };
      const off = fieldControlValue(row, fieldOffValue(row));
      if (applyGlobalVersionGating(set)[field] !== off) uncleared.push(`${version}|globals|${field}`);
      probe(`globals|${field}`, states.a, states.b, set);
    }

    if (!versionHasArmorQuality(version)) {
      for (const side of ['a', 'b']) {
        const set = { ...states[side], armor: 'mithril' };
        if (applyVersionGating(set, version).armor !== 'normal') {
          uncleared.push(`${version}|${side}|armor`);
        }
        probe(`${side}|armor`, side === 'a' ? set : states.a, side === 'b' ? set : states.b, globals);
      }
    }

    // Extra hero talent picks where the version offers no controls for them
    // (`heroTalentControlsOffered`, `ability_gating.js`): each pick on a roster Chaos Warrior,
    // whose card computes without one, leaves the card that hero computes without picks.
    const chaosWarrior = read(`rosterRecordsForVersion(${JSON.stringify(version)})`)
      .find(unit => unit.name === 'Chaos Warrior');
    if (chaosWarrior && !read(`heroTalentControlsOffered(${JSON.stringify(version)})`)) {
      const heroCard = read(`applyRosterUnit(presetDefaultCardState('b', ${JSON.stringify(version)}), `
        + `rosterRecordsForVersion(${JSON.stringify(version)}).find(unit => unit.name === `
        + `'Chaos Warrior'), ${JSON.stringify(version)})`);
      const heroDigest = cardDigest(resolve(states.a, heroCard, globals));
      for (const id of [...read('DOS_HERO_TALENTS').map(talent => talent.id), 'casting']) {
        const set = { ...heroCard, hero: { ...heroCard.hero, extraTalents: { [id]: 1 } } };
        if (Object.keys(applyVersionGating(set, version).hero.extraTalents).length) {
          uncleared.push(`${version}|b|heroExtra_${id}`);
        }
        probes += 1;
        const click = resolve(states.a, set, globals);
        if (click.supported) supportedProbes += 1;
        if (cardDigest(click) !== heroDigest) leaks.push(`${version}|b|heroExtra_${id}=1`);
      }
    }

    if (version === 'mom_1.31') {
      assertEqual(baseline.supported, true,
        'The unset MoM 1.31 default click is one the card computes, so the sweep compares '
        + 'stat views and resolved clicks there and not only unsupported lists');
    }
  }

  assert(probes > 0, 'The hidden-control sweep found hidden controls to probe');
  assert(supportedProbes > 0, 'Some hidden-control probe reached a supported click');
  assertSameKeyList(uncleared.sort(), [],
    'The version-gating pass clears every hidden ability control, disallowed global, MoM armor and '
    + 'extra hero talent pick to its off value');
  assertSameKeyList(leaks.sort(), [],
    'A control hidden for a version does not move what the card computes (INV-2)');
}

module.exports = { run: runHiddenControlGatingChecks };
