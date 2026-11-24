// Shared assertion helpers for the node_unit_checks suites. The assertion counter lives here
// so every suite contributes to the one total the entry point prints.

'use strict';

const { evalInContext } = require('../calculator_sources');

let assertionCount = 0;

function assert(condition, message) {
  assertionCount += 1;
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message) {
  assertionCount += 1;
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

function assertClose(actual, expected, message, epsilon = 1e-12) {
  assertionCount += 1;
  if (Math.abs(actual - expected) > epsilon) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

// --- Helpers for suites hosted in Node in place of Playwright ---
//
// A hosted check must make the *same* claim at the *same strength* as the `expect` it stands for,
// and the nearest-looking helper here is not always that: `assertSameKeyList(labels, expected)`
// for `expect(labels).toEqual(expected)` compares `join(', ')`, which erases element type, so a
// label string replaced by a singleton array holding it passes. Use these in a hosted family
// wherever the claim is the matcher they name.

// `expect(actual).toEqual(expected)` for an array of primitives: same length, and each element
// equal *and of the same type*. `JSON.stringify` in the message keeps `'Melee'` and `['Melee']`
// distinguishable, which is the distinction the counter-example turned on.
function assertStrictArrayEqual(actual, expected, message) {
  let same = Array.isArray(actual) && actual.length === expected.length;
  if (same) {
    for (let index = 0; index < expected.length; index += 1) {
      // `index in actual` is the half `every` cannot make: it skips holes, so a sparse
      // `[0.25, <hole>, 0.25]` satisfies `every` against `[0.25, 0.5, 0.25]`, while the `toEqual`
      // it stands for rejects it. A distribution missing probability mass is exactly what INV-1 exists to stop,
      // so the helper that guards PMFs must not accept one.
      if (!(index in actual) || !Object.is(actual[index], expected[index])) {
        same = false;
        break;
      }
    }
  }
  assert(same, `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// `expect(actual).toBe(expected)`. The matcher's predicate is `Object.is`, which is not `===`
// in two places that matter: `Object.is(NaN, NaN)` is true and `Object.is(0, -0)` is false. Using
// `!==` instead would be weaker in the second direction — a `-0` where the spec demanded `0`
// would pass — so the matcher's own predicate is used rather than the nearest-looking one.
function assertIs(actual, expected, message) {
  assert(Object.is(actual, expected),
    `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// Set-wise list comparison that reports what moved rather than dumping both lists.
function assertSameKeyList(actual, expected, message) {
  const actualText = actual.join(', ');
  const expectedText = expected.join(', ');
  assertionCount += 1;
  if (actualText !== expectedText) {
    const added = actual.filter(key => !expected.includes(key));
    const removed = expected.filter(key => !actual.includes(key));
    throw new Error(`${message}:${added.length ? ` unexpected [${added.join(', ')}]` : ''}`
      + `${removed.length ? ` no longer present [${removed.join(', ')}]` : ''}`);
  }
}

// A MoM 1.31 card side from compact card fields. Each side is a custom card
// (`presetDefaultCardState`) with the stated fields over it: numbers as the card's text fields,
// `abilities` as control values, `dosSpecial` as the special block and `identity` over the
// card's identity.
function portCard131(ctx, prefix, fields = {}) {
  const state = evalInContext(ctx,
    `presetDefaultCardState(${JSON.stringify(prefix)}, 'mom_1.31')`);
  const { abilities, dosSpecial, identity, ...rest } = fields;
  const card = { ...state, prefix };
  for (const [key, value] of Object.entries(rest)) card[key] = String(value);
  card.abilities = { ...state.abilities, ...(abilities || {}) };
  if (dosSpecial) {
    card.dosSpecial = { magnitude: dosSpecial.magnitude || 0,
      flags: { ...state.dosSpecial.flags, ...(dosSpecial.flags || {}) } };
  }
  if (identity) card.identity = { ...state.identity, ...identity };
  return card;
}

function portGlobals131(overrides = {}) {
  return {
    version: 'mom_1.31', nodeAura: 'none', wallOfFire: false, trueLight: false, darkness: false,
    chaosSurge: '0', chaosSurgeHeld: false, eternalNightHeld: false, rangedCheck: false, rangedDist: '1', warpReality: false,
    chaosConjunction: false, hurricaneHolders: '0', poxHost: false, blazingEyes: '0',
    cityWalls: 'none', wallOfDarkness: false, strategicDefender: 'b',
    heavenlyLight: false, flyingFortress: false, cloudOfShadow: false,
    eternalNightOthers: '0', badMoon: false, natureConjunction: false, spellWardNature: false, spellWardSorcery: false, spellWardChaos: false, spellWardLife: false, spellWardDeath: false,
    goodMoon: false, defenderBlur: false, rulerOfUnderworldOther: false,
    uphillBattle: false, godsPlayDicesOption: false, disheartenProphecy: false, hillfort: false,
    fortification: false, baray: false, hiveNetwork: false, gospelOfEvangelism: false, pestilence: false,
    cityRace: '0', cityUnrest: '0', lordLiberator: false, lordLiberatorCity: false,
    combatTerrain: '4', combatCorrupted: false, combatMineral: '0',
    climate: '1', seaMap: false,
    perSide: { a: { eternalNight: false, eyeOfHeaven: false, rulerOfUnderworld: false },
      b: { eternalNight: false, eyeOfHeaven: false, rulerOfUnderworld: false } },
    ...overrides,
  };
}

// A MoM 1.31 card as the page computes it (`dosNativeCard`, `Calculator/dos_card.js`), from
// compact card fields: both cards prepared, traced as the card prepares them, and the click
// resolved by the engine module. `{ supported, prepared, a, b, result }`; a card the port does
// not compute halts.
function portClick131(ctx, aFields, bFields, globals = {}) {
  const card = ctx.dosNativeCard(ctx.portPrepareCards(portCard131(ctx, 'a', aFields),
    portCard131(ctx, 'b', bFields), portGlobals131(globals), { trace: true }));
  if (!card.supported) {
    throw new Error('portClick131: the card is not computed: '
      + `${[...card.unsupported, ...card.invalid.map(statement => statement.reason)].join('; ')}`);
  }
  return card;
}

// The full decode of a computed card's click (`dosNativeCardClick`, `Calculator/dos_card.js`),
// which the card result does not publish, from a run of the engine module on the card's own
// prepared pair (`dosNativeCardRun`).
function nativeClick131(ctx, card) {
  const run = ctx.dosNativeCardRun(card.prepared.a, card.prepared.b);
  if (run.unsupported) {
    throw new Error(`nativeClick131: the click is not computed: ${run.unsupported.join('; ')}`);
  }
  return ctx.dosNativeCardClick(run);
}

// The resolved click of a `portClick131` card. A ranged click stands two squares off by default:
// at adjacency the engine chooses the exchange (`Battle_Unit_Attack`), and a click it makes the
// other kind of attack is refused; 1.31's distance penalty is nil below three squares.
function portResolve131(ctx, aFields, bFields, opts = {}) {
  const isRanged = !!opts.isRanged;
  return portClick131(ctx, aFields, bFields,
    { rangedCheck: isRanged, rangedDist: String(opts.distance || (isRanged ? 2 : 1)) }).result;
}

// A primitive export would freeze at zero, so the total is read through a function.
function assertionTotal() {
  return assertionCount;
}

module.exports = {
  assert, assertClose, assertEqual, assertionTotal, assertIs, assertSameKeyList,
  assertStrictArrayEqual, nativeClick131, portCard131, portClick131,
  portGlobals131, portResolve131,
};
