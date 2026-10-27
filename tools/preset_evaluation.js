'use strict';

// The headless evaluation of the preset corpus: one fixture, from the fixture object to the
// numbers a runner compares. `tools/preset_checks.js` (`TESTS.md` entry 1) resolves the corpus
// through it, and so do the generator that writes the standard deviations into the fixture files
// (`tools/generate_preset_stdev.js`) and the 1.31 attack instrument, so none of them carries its
// own copy of the translation. It never
// reconstructs the page's preset path: `presetToCardState` and the version's engine routines
// (`engineRoutines`: `prepareCards` and `card`) are shipped sources, and this module only calls
// them.

const { bindings, loadCalculatorContext } = require('./calculator_sources');

// The bindings an evaluation needs.
const REALM_BINDINGS = [
  'PRESETS', 'TEST_TREE', 'VERSION_DATA', 'assertPresetCorpus', 'presetToCardState',
  'engineRoutines', 'nativeTrace', 'nativeEngineRoutines',
  // The corpus's expectation reader, shared with the page's `runTests` (`Calculator/presets.js`).
  'presetExpectation',
  // The second moment, shared with the page's `renderDistPanel` (`Calculator/distributions.js`).
  'distributionStdDev', 'distributionOffset', 'distributionProbabilityAt', 'addDistProbability',
  // The per-category and healing quantities: the key list the fixture fields follow,
  // and the mean the page's own panel is rendered from.
  'COMBAT_CATEGORY_KEYS', 'expectedDamage',
  // The page's statement of an invalid matchup (`Calculator/dos_sites.js`).
  'dosInvalidMatchupMessage',
];

// The page reads its two averages out of the rendered panels:
//
//     renderDistPanel   ->  <span class="avg" data-sd="${stdDev.toFixed(3)}">${expected.toFixed(3)}</span>
//     runTests          ->  parseFloat(panels[0].textContent), parseFloat(panels[0].dataset.sd)
//
// so what the tolerance is applied to is each moment rounded to three decimals, not the exact
// value. Rounding here as well is not cosmetic: at 0.002 tolerance a fixture sitting 0.0015 off its
// expectation can pass on one side of the rounding and fail on the other.
function renderedMean(realm, dist) {
  if (!Array.isArray(dist)) {
    throw new Error('renderedMean: the distribution is ' + JSON.stringify(dist)
      + ', which is not the array the native card publishes.');
  }
  return parseFloat(realm.expectedDamage(dist).toFixed(3));
}

// The spread, through the shipped `distributionStdDev` the page's panel uses, as `renderedMean`
// borrows the page's `expectedDamage`. What is local to these two functions is the rounding.
function renderedStdDev(realm, dist) {
  return parseFloat(realm.distributionStdDev(dist).toFixed(3));
}

// --- The per-category and healing moments --------------------------------------------
//
// Each internal category distribution supplies a mean and a spread rounded to three decimals.
// The page writes the published subset into panel data attributes; `presets.js` selects which
// quantities have fixture expectations. Extra Hits remains internal.
// A result whose click was not made (a unit with no hit points left,
// `dosInvalidPreparationResult`) states no categories on either side, and has none (null).
function renderedCategoryMoments(realm, result, name) {
  if (!result.sides.a.categories && !result.sides.b.categories && result.invalid.length) return null;
  const moments = {};
  for (const [side, key] of [['A', 'a'], ['B', 'b']]) {
    const dists = result.sides[key].categories;
    if (!dists) {
      throw new Error(`renderedCategoryMoments: fixture '${name}' resolved to a card result `
        + `whose side ${key} carries no \`categories\`. Every \`dosNativeCardResult\` publishes `
        + 'them (`Calculator/dos_card.js`), so a missing one is a return path that was added '
        + 'without them, and its category expectations would silently read as absent.');
    }
    const side_moments = {};
    for (const key of realm.COMBAT_CATEGORY_KEYS) {
      const dist = dists[key];
      side_moments[key] = {
        mean: parseFloat(realm.expectedDamage(dist).toFixed(3)),
        sd: parseFloat(realm.distributionStdDev(dist).toFixed(3)),
      };
    }
    moments[side] = side_moments;
  }
  return moments;
}

// One realm per process, shared by every caller in it.
let preparedRealm = null;

// `realm` holds `REALM_BINDINGS`; `context` is the realm itself, for a caller that needs another
// binding (`bindings`, `tools/calculator_sources.js`).
function prepareRealm(startVersion) {
  if (preparedRealm) return preparedRealm;
  const context = loadCalculatorContext({ fixtures: true });
  const realm = bindings(context, REALM_BINDINGS);
  realm.assertPresetCorpus(realm.PRESETS, realm.TEST_TREE);
  if (typeof startVersion !== 'string' || !realm.VERSION_DATA[startVersion]) {
    throw new Error(`preset_evaluation: the start version is ${JSON.stringify(startVersion)}, `
      + `which names none of ${Object.keys(realm.VERSION_DATA).join(', ')}. It comes from `
      + "index.html's <option selected> in the gameVersion select.");
  }
  preparedRealm = { realm, context };
  return preparedRealm;
}

// One fixture, from the fixture object to the native card (`card`) and its result, or to the list
// of inputs the port does not execute (`pending`). An invalid matchup has a result, whose sides
// deal no damage (`card`). `prepared` is the traced pair, whose write logs
// `preset_checks.js` reads; the click's own trace is the engine module's until its next call
// (`nativeTrace`).
function resolvePreset(realm, name, preset, options) {
  const state = realm.presetToCardState(name, preset, options);
  // Traced, as the card runs it (`readCardClick`, `ui_state.js`), so a chain that throws is a
  // failure here exactly as it is a console error there.
  const engine = realm.engineRoutines(state.globals.version);
  const prepared = engine.prepareCards(state.a, state.b, state.globals, { trace: true });
  const card = engine.card(prepared);
  if (!card.supported) return { state, prepared, pending: card.unsupported };
  return { state, prepared, card, result: card.result };
}

// The four numbers the page would publish of a card result, and its category moments.
function publishedMoments(realm, name, result) {
  return {
    dmgToA: renderedMean(realm, result.sides.a.damage),
    dmgToB: renderedMean(realm, result.sides.b.damage),
    sdToA: renderedStdDev(realm, result.sides.a.damage),
    sdToB: renderedStdDev(realm, result.sides.b.damage),
    categories: renderedCategoryMoments(realm, result, name),
  };
}

// One fixture, from the fixture object to the numbers the page would publish, or its pending
// inputs, where the page publishes none.
function evaluatePreset(realm, name, preset, options) {
  const { state, result, pending } = resolvePreset(realm, name, preset, options);
  if (pending) return { state, pending };
  return { state, ...publishedMoments(realm, name, result) };
}

module.exports = {
  REALM_BINDINGS, renderedMean, renderedStdDev, renderedCategoryMoments,
  prepareRealm, resolvePreset, publishedMoments, evaluatePreset,
};
