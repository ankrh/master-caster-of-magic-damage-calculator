// F43 - CoM's common `0x0800` flag maps to the literal Exorcise consumer.
//
// Tag: regression.  Anchor: F43.  CoM 1 reads its literal -3 rather than the stored value, and
// the Angel's roster entry is the bare flag; every assertion below runs through that literal
// consumer.  `assertArrayContains` is membership, not substring: the two differ on an abilities
// list holding `'Exorcise=3'`.

'use strict';

const {
  assertArrayContains, assertCloseToPrecision, assertIs, assertNoConsoleErrors,
  assertStrictArrayEqual, assertStringContains, evalInContext, publishedUnit,
} = require('./assertions');

// A published CoM 1 unit: one figure of 10 HP, a certain To Hit and a certain To Block — the
// fields `resolveCombat` reads.
function makeUnit(overrides = {}) {
  return publishedUnit({ figs: 1, hp: 10, toHitMelee: 1, toHitRtb: 1, toBlock: 1, ...overrides });
}

// The CoM 1 consumer reads the literal modifier and reaches every attack channel.
function runLiteralConsumerChecks(ctx) {
  const version = 'com_6.08';
  const fail = (unitType, abilities = {}, value = 47) =>
    ctx.exorciseFailProb(5, abilities, unitType, value, version);
  // A Fantastic Nature defender with Death Immunity, so the gaze below deals no death roll.
  const fantasticNature = { unitType: 'fantastic_nature', def: 1, displayDef: 1, res: 5,
    abilities: { deathImmunity: true, baseFantastic: true, liveFantastic: true } };
  const target = () => makeUnit(fantasticNature);
  const resolve = (attacker, defender, isRanged = false) => ctx.resolveCombat(attacker, defender, {
    version, isRanged, wallOfFire: false, distance: 1,
  });
  const exorcise = { exorcise: 47 };
  const melee = resolve(makeUnit({ atk: 1, abilities: exorcise }), target());
  const ranged = resolve(makeUnit({
    rtb: 1, rangedType: 'missile', abilities: exorcise,
  }), target(), true);
  // A gaze of strength 1: the shared slot's gaze strength, with no ranged type of its own.
  const gaze = resolve(makeUnit({
    rtb: 1, effectiveGazeRanged: 1, baseGazeRanged: 1, abilities: exorcise,
  }), target());
  const twoFigure = resolve(makeUnit({ figs: 2, atk: 1, abilities: exorcise }),
    makeUnit({ ...fantasticNature, figs: 2 }));

  const versionData = evalInContext(ctx, 'VERSION_DATA');
  const angel = Object.values(versionData[version] || {}).find(unit => unit.name === 'Angel');
  const parsedAngelAbilities = ctx.parseAbilitiesFromUnit(angel);
  const angelStrike = resolve(makeUnit({
    atk: 1, abilities: { exorcise: parsedAngelAbilities.exorcise },
  }), target());

  // [F43-1] The stored value is the literal modifier, not a magnitude: -50 and 47 are the same
  // roll because the consumer reads the flag, not the number.
  assertStrictArrayEqual([fail('fantastic_nature', {}, -50), fail('fantastic_nature', {}, 47)],
    [0.8, 0.8], 'The stored Exorcise value does not change the roll');
  // [F43-4] melee
  assertCloseToPrecision(melee.totalDmgToB[10], 0.8, 12,
    'A melee Exorcise banishes the target with probability 0.8');
  // [F43-5] ranged
  assertCloseToPrecision(ranged.totalDmgToB[10], 0.8, 12,
    'A ranged Exorcise banishes the target with probability 0.8');
  // [F43-6] CoM's patched zero-strength abort means the common flag fires once with the Gaze and
  // again with the subsequent zero-strength melee call: 1 - (1 - 0.8)^2 = 0.96.
  assertCloseToPrecision(gaze.totalDmgToB[10], 0.96, 12,
    'A gaze attacker rolls Exorcise twice');
  // [F43-7] and the phase says so
  assertStringContains(gaze.phases.find(phase => phase.label.includes('Gaze'))?.label, 'Exorcise',
    'The gaze phase names Exorcise');
  // [F43-8] each figure rolls independently
  assertCloseToPrecision(twoFigure.totalDmgToB[20], 0.64, 12,
    'Two attacking figures each roll Exorcise');
  // [F43-9] The roster states the flag by name with no value, which is what makes the literal
  // reading observable at all.
  assertArrayContains(angel && angel.abilities, 'Exorcise',
    'The Angel carries the bare Exorcise flag');
  // [F43-10] and no valued form of it
  assertIs((angel && angel.abilities).some(ability => ability.startsWith('Exorcise=')), false,
    'The Angel carries no valued Exorcise entry');
  // [F43-11] so the parsed modifier is 0
  assertIs(parsedAngelAbilities.exorcise, 0, 'The parsed Angel Exorcise modifier is 0');
  // [F43-12] and a modifier of 0 rolls exactly as 47 did
  assertCloseToPrecision(angelStrike.totalDmgToB[10], 0.8, 12,
    'The Angel\'s Exorcise rolls the same as a valued one');
}

function runExorciseF43Checks(ctx) {
  // [F43-13]
  assertNoConsoleErrors(ctx, 'F43 literal Exorcise consumer', () => runLiteralConsumerChecks(ctx));
}

module.exports = { runExorciseF43Checks };
