// F29 — combat phase ORDER, and casualties recomputed between phases.
//
// Tag: regression.  Anchor: F29.  The modern opening only: the DOS opening is carried by the
// `mom_1.31` fixtures `wallOfFireAfterThrown`, `wallOfFireAfterGazeCounter` and
// `wallOfFireAfterThrownAndGaze`.  Each assertion is marked `[F29-N]` below.

'use strict';

// `assert` still stands for the two `toBeLessThan` calls: `a < b` is exactly that matcher's
// predicate, and it rejects `NaN` on either side the same way.
const {
  assert, assertCloseToPrecision, assertNoConsoleErrors, assertStrictArrayEqual,
  assertStringContains, publishedUnit,
} = require('./assertions');

// A published modern unit: a certain To Hit, no To Block, no attack channels — the fields
// `resolveCombat` reads. A secondary attack is one `modernAttacks` channel at a certain To Hit.
function makeUnit(overrides = {}) {
  return publishedUnit({ toHitMelee: 1, toHitRtb: 1, toBlock: 0, modernAttacks: {}, ...overrides });
}
const channel = (strength, type) => ({ baseStrength: strength, strength, type, toHit: 1 });

const mean = dist => dist.reduce((sum, probability, damage) => sum + probability * damage, 0);

// The full modern opening, in order, before any melee exchange.
const MODERN_OPENING = [
  'Wall of Fire',
  'Attacker Stoning Gaze',
  'Attacker Death Gaze',
  'Attacker Doom Gaze',
  'Defender Stoning Gaze',
  'Defender Death Gaze',
  'Defender Doom Gaze',
  'Lightning Breath',
  'Fire Breath',
  'Thrown',
];

// F29, modern half: every opening phase is ordered, and casualties taken in an earlier phase are
// recomputed before a later attack rather than the later attack running against the figure count
// its side entered the sequence with.
function runModernPhaseOrderChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    // Every gaze at once: Stoning and Death at modifier 0, Doom at strength 1.
    const gazes = { effectiveDoomGaze: 1, baseDoomGaze: 1,
      abilities: { stoningGaze: 0, deathGaze: 0, doomGaze: 1 } };
    const allAttacker = makeUnit({
      figs: 2, atk: 1, hp: 20, res: 100, ...gazes,
      modernAttacks: {
        lightningBreath: channel(1, 'lightning'),
        fireBreath: channel(1, 'fire'),
        thrown: channel(1, 'thrown'),
      },
    });
    const allDefender = makeUnit({ figs: 2, atk: 1, hp: 20, res: 100, ...gazes });
    const ordered = ctx.resolveCombat(allAttacker, allDefender, {
      version, isRanged: false, wallOfFire: true, distance: 1,
    });

    // The retaliation gaze resolves before Lightning Breath. Its deterministic Stoning failures
    // remove both one-HP attacker figures, so the later attack contributes zero instead of the
    // two damage produced without that gaze.
    const breathAttacker = makeUnit({
      figs: 2, atk: 1, hp: 1,
      modernAttacks: { lightningBreath: channel(1, 'lightning') },
    });
    const plainDefender = makeUnit({ figs: 2, hp: 20 });
    const gazeDefender = makeUnit({ figs: 2, hp: 20, abilities: { stoningGaze: -10 } });
    const baseline = ctx.resolveCombat(breathAttacker, plainDefender, {
      version, isRanged: false, wallOfFire: false, distance: 1,
    });
    const afterCasualties = ctx.resolveCombat(breathAttacker, gazeDefender, {
      version, isRanged: false, wallOfFire: false, distance: 1,
    });
    const afterWallCasualties = ctx.resolveCombat(breathAttacker, plainDefender, {
      version, isRanged: false, wallOfFire: true, distance: 1,
    });
    const lightning = result => result.phases.find(phase => phase.label === 'Lightning Breath');

    const labels = ordered.phases.map(phase => phase.label);
    const casualtyLabels = afterCasualties.phases.map(phase => phase.label);
    const baselineLightning = mean(lightning(baseline).defDist);
    const casualtyLightning = mean(lightning(afterCasualties).defDist);
    const wallCasualtyLightning = mean(lightning(afterWallCasualties).defDist);

    // [F29-1] the opening, in order
    assertStrictArrayEqual(labels.slice(0, MODERN_OPENING.length), MODERN_OPENING,
      `${version}: the modern opening phases resolve in order`);
    // [F29-2] melee closes the sequence
    assertStringContains(labels.at(-1), 'Melee',
      `${version}: the last phase is a Melee phase`);
    // [F29-3] the retaliation gaze is resolved before the breath that reads its casualties
    assert(
      casualtyLabels.indexOf('Defender Stoning Gaze') < casualtyLabels.indexOf('Lightning Breath'),
      `${version}: Defender Stoning Gaze resolves before Lightning Breath`);
    // [F29-4] the undisturbed breath's mean
    assertCloseToPrecision(baselineLightning, 2, 12,
      `${version}: Lightning Breath with both attacker figures alive`);
    // [F29-5] gaze casualties are recomputed before the breath, which then contributes nothing
    assertCloseToPrecision(casualtyLightning, 0, 12,
      `${version}: Lightning Breath after the retaliation gaze killed both attacker figures`);
    // [F29-6] Wall of Fire casualties reach the same later phase
    assert(wallCasualtyLightning < baselineLightning,
      `${version}: Wall of Fire casualties reduce the later Lightning Breath `
      + `(${wallCasualtyLightning} is not below ${baselineLightning})`);
  }
}

function runPhaseOrderF29Checks(ctx) {
  // [F29-7]
  assertNoConsoleErrors(ctx, 'F29 modern phase order',
    () => runModernPhaseOrderChecks(ctx));
}

module.exports = { runPhaseOrderF29Checks };
