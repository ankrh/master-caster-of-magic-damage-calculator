// Shared assertion helpers for the node_unit_checks suites. The assertion counter lives here
// so every suite contributes to the one total the entry point prints.

'use strict';

const vm = require('vm');

let assertionCount = 0;

// `const`/`let` at the top level of a script are global *lexical* bindings, not properties
// of the context object — later scripts see them, but `ctx.NAME` does not. Reach those
// (HALT, …) through the context's own evaluator.
function evalInContext(context, expression) {
  return vm.runInContext(expression, context);
}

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

function assertDistSumsToOne(dist, message) {
  assert(Array.isArray(dist), `${message}: result is not an array`);
  const sum = dist.reduce((acc, p) => acc + p, 0);
  assertClose(sum, 1, `${message}: probability sum`);
}

// --- Helpers for suites migrated out of Playwright (F268) ---
//
// A migrated check must make the *same* claim at the *same strength* as the `expect` it replaces,
// and the nearest-looking helper here is not always that. The three below exist because the
// F268.1 review produced a working counter-example against each of the obvious substitutions:
//
//  - `assertClose(x, 2, msg, 1e-12)` for `expect(x).toBeCloseTo(2, 12)` accepts `|d| <= 1e-12`
//    where the matcher requires `|d| < 5e-13`, and `Math.abs(NaN - e) > eps` is false, so it
//    accepts `NaN` outright. A distribution of `[1 - 7.5e-13, 7.5e-13]` and one of `[NaN]` both
//    failed the retired spec and passed the first migration.
//  - `assertSameKeyList(labels, expected)` for `expect(labels).toEqual(expected)` compares
//    `join(', ')`, which erases element type: replacing a label string with a singleton array
//    holding that string passed the first migration and failed the retired spec.
//  - `String(label).includes(...)` for `expect(label).toContain(...)` coerces the receiver, so
//    `['Wrong Melee']` passed.
//
// Use these in a migrated family wherever the retired spec used the matcher they name.

// `expect(actual).toBeCloseTo(expected, precision)`: the matcher's own predicate is
// `|expected - actual| < 10**-precision / 2`, strictly, and a non-finite actual never satisfies
// it. Counts as one assertion, like the matcher it stands for.
function assertCloseToPrecision(actual, expected, precision, message) {
  const tolerance = Math.pow(10, -precision) / 2;
  const ok = typeof actual === 'number' && Number.isFinite(actual)
    && Math.abs(expected - actual) < tolerance;
  assert(ok, `${message}: expected ${expected} to within ${tolerance} `
    + `(toBeCloseTo precision ${precision}), got ${actual}`);
}

// `expect(actual).toBeGreaterThan(expected)`: the matcher requires its receiver to be a number or
// a bigint and throws otherwise, where JavaScript's bare `>` happily compares a numeric string.
// F268.4's review built the counter-example: a `resolveCombat` wrapper that stringified
// `aLifeStealExpected` passed a whole family of `assert(x > 0)` checks and fails the matcher.
function assertGreaterThan(actual, expected, message) {
  assert(typeof actual === 'number' || typeof actual === 'bigint',
    `${message}: expected a number to compare, got ${typeof actual} ${JSON.stringify(actual)}`);
  assert(actual > expected, `${message}: expected a value greater than ${expected}, got ${actual}`);
}

// `expect(actual).toEqual(expected)` for an array of primitives: same length, and each element
// equal *and of the same type*. `JSON.stringify` in the message keeps `'Melee'` and `['Melee']`
// distinguishable, which is the distinction the counter-example turned on.
function assertStrictArrayEqual(actual, expected, message) {
  let same = Array.isArray(actual) && actual.length === expected.length;
  if (same) {
    for (let index = 0; index < expected.length; index += 1) {
      // `index in actual` is the half `every` cannot make: it skips holes, so a sparse
      // `[0.25, <hole>, 0.25]` satisfied `every` against `[0.25, 0.5, 0.25]` and passed a whole
      // migrated family, while the `toEqual` it stands for rejects it. Found by the F268.5
      // review; a distribution missing probability mass is exactly what INV-1 exists to stop,
      // so the helper that guards PMFs must not accept one.
      if (!(index in actual) || !Object.is(actual[index], expected[index])) {
        same = false;
        break;
      }
    }
  }
  assert(same, `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// `expect(actual).toContain(needle)` where the receiver is a string. The receiver's type is part
// of the claim, so a non-string fails rather than being coerced into one.
function assertStringContains(actual, needle, message) {
  assert(typeof actual === 'string' && actual.includes(needle),
    `${message}: expected a string containing ${JSON.stringify(needle)}, `
    + `got ${JSON.stringify(actual)}`);
}

// The Node stand-in for the `expectNoConsoleErrors` tail a migrated spec carried.
//
// That tail was not only a page-load claim. `openCalculator` (`tests/helpers.js`) installs its
// listeners before navigating and leaves them installed, so the errors a spec's own
// `page.evaluate` produced were caught too — and a `console.error` raised on a path only that
// spec's synthetic probes reach is caught by nothing else in the tree. So the claim migrates
// rather than being dropped: `body` runs with the context's `console.error` recorded, and one
// assertion afterwards says nothing was recorded.
//
// Only `error` is captured. Playwright's `msg.type() === 'error'` is `console.error` alone —
// `console.warn` is `'warning'` and was never part of the tail. An uncaught throw needs no
// capture: it already fails the run, which is what `pageerror` did for the spec.
function assertNoConsoleErrors(ctx, message, body) {
  const real = ctx.console;
  const captured = [];
  const recorder = Object.create(real);
  recorder.error = (...args) => { captured.push(args.map(arg => String(arg)).join(' ')); };
  ctx.console = recorder;
  try {
    body();
  } finally {
    ctx.console = real;
  }
  assert(captured.length === 0,
    `${message}: no console errors during the checks; got ${captured.length} `
    + `[${captured.join(' | ')}]`);
}

// `expect(actual).toBe(expected)`. The matcher's predicate is `Object.is`, which is not `===`
// in two places that matter: `Object.is(NaN, NaN)` is true and `Object.is(0, -0)` is false. Using
// `!==` instead would be weaker in the second direction — a `-0` where the spec demanded `0`
// would pass — so the matcher's own predicate is used rather than the nearest-looking one.
function assertIs(actual, expected, message) {
  assert(Object.is(actual, expected),
    `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// `expect(actual).toEqual(expected)` for arbitrary plain data: recursive structural equality,
// `Object.is` at the leaves, and — as `toEqual` does — a key whose value is `undefined` is
// ignored on both sides. Arrays and objects are not interchangeable, which is the type erasure
// `assertSameKeyList` was shown to have.
function deepEquals(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (Array.isArray(expected) || Array.isArray(actual)) {
    if (!Array.isArray(expected) || !Array.isArray(actual)) return false;
    if (actual.length !== expected.length) return false;
    return actual.every((value, index) => deepEquals(value, expected[index]));
  }
  if (actual === null || expected === null) return false;
  if (typeof actual !== 'object' || typeof expected !== 'object') return false;
  const keys = object => Object.keys(object).filter(key => object[key] !== undefined);
  const actualKeys = keys(actual).sort();
  const expectedKeys = keys(expected).sort();
  if (actualKeys.length !== expectedKeys.length) return false;
  if (!actualKeys.every((key, index) => key === expectedKeys[index])) return false;
  return actualKeys.every(key => deepEquals(actual[key], expected[key]));
}

function assertDeepEqual(actual, expected, message) {
  assert(deepEquals(actual, expected),
    `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// `expect(actual).not.toEqual(expected)`. Its own assertion, not the negation of a call to the
// one above, so the counter moves once and the message says which direction failed.
function assertNotDeepEqual(actual, expected, message) {
  assert(!deepEquals(actual, expected),
    `${message}: expected a value differing from ${JSON.stringify(expected)}, but they are equal`);
}

// `expect(actual).toContain(item)` where the receiver is an ARRAY. This is a different matcher
// behaviour from the string form (`assertStringContains`): membership under SameValueZero, not a
// substring test. Substituting the string helper here would silently turn `['Exorcise']`-style
// membership into a substring match over a joined array.
function assertArrayContains(actual, item, message) {
  assert(Array.isArray(actual) && actual.some(value => value === item || Object.is(value, item)),
    `${message}: expected an array containing ${JSON.stringify(item)}, `
    + `got ${JSON.stringify(actual)}`);
}

// `expect(actual).toHaveLength(n)`: the receiver's own `length` property, strictly equal.
function assertLength(actual, expected, message) {
  assert(actual != null && actual.length === expected,
    `${message}: expected length ${expected}, got ${actual == null ? actual : actual.length}`);
}

// Set-wise list comparison that reports what moved rather than dumping both lists. Shared by
// the canonical version-scope checks and the source-manifest checks.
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

// A published unit record as the modern combat readers read it, stated directly: a check states
// the fields its reader reads and takes a plain unit's values for the rest. A modern unit adds
// `modernAttacks` (and whatever else its reader reads) in `fields`. A DOS unit is published by
// the engine port instead (`portClick131`), because its readers read the attack calls.
function publishedUnit(fields = {}) {
  return {
    figs: 1, atk: 0, rtb: 0, def: 0, displayDef: 0, res: 0, hp: 1,
    effectiveGazeRanged: 0, effectiveDoomGaze: 0, baseGazeRanged: 0, baseDoomGaze: 0,
    rtbDistPenalty: 0, toHitMelee: 0.3, toHitRtb: 0.3, toHitImmolation: 0.3, toBlock: 0.3,
    weapon: 'normal', unitType: 'normal', isHero: false, generic: false, encMagic: false,
    encMagicIndependentOfMaterial: false, baseDeathImmunity: false, unittype: null, herotype: null,
    dmg: 0, totalDamage: 0, irrecoverableDamage: 0, undeadDamage: 0, baseBonusHp: 0,
    noHealing: false, raceNoHeal: false, rangedType: 'none', thrownType: 'none', cityWallBonus: 0,
    abilities: {}, marionette: null, modifierTraces: {},
    ...fields,
  };
}

// A MoM 1.31 click through the engine port, from compact card fields. Each side is a custom card
// (`presetDefaultCardState`) with the stated fields over it: numbers as the card's text fields,
// `abilities` as control values, `dosSpecial` as the special block and `identity` over the
// card's identity. The click is traced, as the card runs it, so the rider chains are published.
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
    chaosSurge: '0', chaosSurgeHeld: false, rangedCheck: false, rangedDist: '1', warpReality: false,
    chaosConjunction: false, hurricane: false, poxHost: false, blazingEyes: '0',
    cityWalls: 'none', wallOfDarkness: false, strategicDefender: 'b', realmWard: 'none',
    spellWard: 'none', heavenlyLight: false,
    perSide: { a: { eternalNight: false, eyeOfHeaven: false },
      b: { eternalNight: false, eyeOfHeaven: false } },
    ...overrides,
  };
}

function portClick131(ctx, aFields, bFields, globals = {}) {
  const click = ctx.portResolveCards(portCard131(ctx, 'a', aFields), portCard131(ctx, 'b', bFields),
    portGlobals131(globals), { trace: true });
  if (!click.supported) {
    throw new Error(`portClick131: the port does not execute the click: ${click.unsupported.join('; ')}`);
  }
  return click;
}

// `resolveCombat` over a `portClick131` click, as the card calls it. A ranged click stands two
// squares off by default: at adjacency the engine chooses the exchange (`Battle_Unit_Attack`),
// and 1.31's distance penalty is nil below three squares.
function portResolve131(ctx, aFields, bFields, opts = {}) {
  const isRanged = !!opts.isRanged;
  const click = portClick131(ctx, aFields, bFields,
    { rangedCheck: isRanged, rangedDist: String(opts.distance || (isRanged ? 2 : 1)) });
  return ctx.resolveCombat(click.a, click.b,
    { version: 'mom_1.31', isRanged, wallOfFire: false, riderChains: opts.riderChains !== false });
}

// A primitive export would freeze at zero, so the total is read through a function.
function assertionTotal() {
  return assertionCount;
}

module.exports = {
  assertGreaterThan,
  assert, assertArrayContains, assertClose, assertCloseToPrecision, assertDeepEqual,
  assertDistSumsToOne, assertEqual, assertionTotal, assertIs, assertLength, assertNoConsoleErrors,
  assertNotDeepEqual, assertSameKeyList, assertStrictArrayEqual, assertStringContains,
  evalInContext, portCard131, portClick131, portGlobals131, portResolve131, publishedUnit,
};
