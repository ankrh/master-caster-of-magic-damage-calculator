// F35 / F37 — modern damage-spell resolution: the Area iteration's HP cap, and the order in
// which Magic Immunity and Black Sleep are inspected.
//
// Tag: regression.  Anchor: F35, F37.  Each assertion is marked `[F35-N]` / `[F37-N]` below.
// Every distribution comparison is `assertStrictArrayEqual` and every scalar one `assertIs`
// (`Object.is`, which rejects a `-0` where `0` was demanded).

'use strict';

const {
  assertIs, assertNoConsoleErrors, assertNotDeepEqual, assertStrictArrayEqual, publishedUnit,
} = require('./assertions');

const MODERN = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];
const DOS = ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08'];

// A published modern unit: one figure of 20 HP, Resistance 10, a certain To Hit and the
// default 30% To Block, with an empty attack-channel record — the fields `resolveCombat` reads.
function makeUnit(overrides = {}) {
  return publishedUnit({
    figs: 1, atk: 1, def: 0, displayDef: 0, res: 10, hp: 20,
    toHitMelee: 1, toHitRtb: 1, modernAttacks: {},
    ...overrides,
  });
}

// F35: a modern Area spell iterates on the full HP per figure. The DOS engines cap on the wounded
// top figure instead, which is what `calcAreaDamageDist`'s ninth argument states.
function runAreaHpCapChecks(ctx) {
  const run = version => ctx.calcDamageSpellDist(
    2, 10, 0.5, 2, 0.5, 10, 0, null, 1, version, {}, true,
  );
  const fullHpReference = ctx.calcAreaDamageDist(2, 10, 0.5, 2, 0.5, 10, 0, null);
  const woundedReference = ctx.calcAreaDamageDist(2, 10, 0.5, 2, 0.5, 10, 0, null, 1);

  // [F35-1] The two references must differ, or every check below would pass vacuously.
  assertNotDeepEqual(fullHpReference, woundedReference,
    'The full-HP and wounded-top Area references differ');
  // [F35-2, F35-3] the modern engines take the full-HP one
  for (const version of MODERN) {
    assertStrictArrayEqual(run(version), fullHpReference,
      `${version}: the modern Area spell iterates on full HP`);
  }
  // [F35-4, F35-5, F35-6] and the DOS engines keep the wounded-top cap
  for (const version of DOS) {
    assertStrictArrayEqual(run(version), woundedReference,
      `${version}: the DOS Area spell keeps the wounded-top cap`);
  }
}

// The modern half of F37, one version at a time.
function runModernOrderChecksFor(ctx, version) {
  const area = version === 'com2_1.05.11';
  const wall = abilities => ctx.buildWallOfFirePhase(true, {
    wofStr: version === 'com2_1.05.11' ? 10 : 12,
    wofToHit: 0,
    wofSingleFigure: !area,
    aDefForImm: 100,
    aToBlock: 1,
    aHP: 10,
    aInvulnBonus: 2,
    aAbilities: abilities,
    version,
  }).compute(2, 2, 17).dist;

  const target = makeUnit({ figs: 2, def: 100, displayDef: 100 });

  const noImmolationImmune = ctx.resolveCombat(
    makeUnit(), { ...target, abilities: { magicImmunity: true } },
    { version, isRanged: false, wallOfFire: false, distance: 1 },
  ).totalDmgToB;
  const noImmolationBoth = ctx.resolveCombat(
    makeUnit(),
    { ...target, abilities: { magicImmunity: true, blackSleep: true } },
    { version, isRanged: false, wallOfFire: false, distance: 1 },
  ).totalDmgToB;

  // [F37-1] Magic Immunity is inspected first, so the spell contributes nothing at all.
  assertStrictArrayEqual(
    ctx.calcDamageSpellDist(2, 10, 1, 0, 0, 10, 0, null, 3, version,
      { magicImmunity: true }, true),
    [1], `${version}: a Magic Immune target takes no damage spell`);
  // [F37-2] and Black Sleep beside it does not reopen the spell.
  assertStrictArrayEqual(
    ctx.calcDamageSpellDist(2, 10, 1, 0, 0, 10, 0, null, 3, version,
      { magicImmunity: true, blackSleep: true }, true),
    [1], `${version}: Magic Immunity is ordered before Black Sleep`);
  // [F37-3] A nonmagic spell bypasses the immunity: two 10-HP figures each take the full 10 and
  // nothing truncates the phase, so the area cases sit at 20 rather than at the caller's
  // remaining-HP figure.
  assertIs(ctx.calcDamageSpellDist(2, 10, 1, 0, 0, 10, 0, null, 3, version,
    { magicImmunity: true }, true, true)[20], 1,
  `${version}: a nonmagic spell bypasses Magic Immunity`);
  // [F37-4] Black Sleep alone turns the spell into Doom damage, Area form.
  assertIs(ctx.calcDamageSpellDist(2, 10, 0, 100, 1, 10, 2, null, 3, version,
    { blackSleep: true }, true)[20], 1,
  `${version}: Black Sleep makes the Area spell Doom damage`);
  // [F37-5] and non-Area form.
  assertIs(ctx.calcDamageSpellDist(1, 12, 0, 100, 1, 10, 2, null, 3, version,
    { blackSleep: true }, false)[12], 1,
  `${version}: Black Sleep makes the non-Area spell Doom damage`);
  // [F37-6] Wall of Fire against a Black Sleeping target is Doom damage too.
  assertIs(wall({ blackSleep: true })[version === 'com2_1.05.11' ? 20 : 12], 1,
    `${version}: Wall of Fire against a Black Sleeping target is Doom damage`);
  // [F37-7] and against a Magic Immune one it does nothing.
  assertStrictArrayEqual(wall({ magicImmunity: true }), [1],
    `${version}: Wall of Fire does nothing to a Magic Immune target`);
  const attacker = makeUnit({ abilities: { immolation: true } });
  const resolveAgainst = abilities => ctx.resolveCombat(attacker, { ...target, abilities }, {
    version, isRanged: false, wallOfFire: false, distance: 1,
  }).totalDmgToB;
  // [F37-8] Immolation against a Black Sleeping target is Doom damage.
  assertIs(resolveAgainst({ blackSleep: true })[21], 1,
    `${version}: Immolation against a Black Sleeping target is Doom damage`);
  // [F37-9] Immolation against a Magic Immune target is exactly the no-Immolation result.
  assertStrictArrayEqual(resolveAgainst({ magicImmunity: true }), noImmolationImmune,
    `${version}: Immolation adds nothing against a Magic Immune target`);
  // [F37-10] and Black Sleep beside the immunity does not change that.
  assertStrictArrayEqual(resolveAgainst({ magicImmunity: true, blackSleep: true }),
    noImmolationBoth,
    `${version}: Magic Immunity is ordered before Black Sleep in the Immolation path`);
}

function runOrderChecks(ctx) {
  for (const version of MODERN) runModernOrderChecksFor(ctx, version);
}

function runDamageSpellF35F37Checks(ctx) {
  // [F35-7]
  assertNoConsoleErrors(ctx, 'F35 modern Area spell HP cap', () => runAreaHpCapChecks(ctx));
  // [F37-11]
  assertNoConsoleErrors(ctx, 'F37 Magic Immunity before Black Sleep',
    () => runOrderChecks(ctx));
}

module.exports = { runDamageSpellF35F37Checks };
