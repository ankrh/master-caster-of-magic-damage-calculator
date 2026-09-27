// Regression suites kept per backlog item, each pinning the behavior that item settled.

'use strict';

const {
  evalInContext, assert, assertEqual, assertClose, assertIs, publishedUnit,
} = require('./assertions');

function runF23Checks(ctx) {
  const abilityDefs = evalInContext(ctx, 'ABILITY_DEFS');
  const enchantmentDefs = evalInContext(ctx, 'ENCHANTMENT_DEFS');
  const causeFearTooltip = abilityDefs.find(def => def.label === 'Cause Fear').tooltip;
  const cloakOfFearTooltip = enchantmentDefs.find(def => def.label === 'Cloak of Fear').tooltip;
  const deathImmunityTooltip = abilityDefs.find(def => def.label === 'Death Immunity').tooltip;
  for (const [label, tooltip] of [
    ['Cause Fear', causeFearTooltip],
    ['Cloak of Fear', cloakOfFearTooltip],
  ]) {
    assert(tooltip.includes('Opponents with Magic Immunity or Righteousness are unaffected.'),
      `F23 ${label} keeps universal blockers separate from versioned Death Immunity`);
    assert(tooltip.includes('MoM 1.31 & 1.60: Death Immunity skips the roll;'),
      `F23 ${label} retains the DOS Death-Immunity skip`);
    assert(tooltip.includes('CoM 1: Death Immunity skips the −3 roll.'),
      `F23 ${label} retains the CoM 1 Death-Immunity skip`);
    assert(tooltip.includes('CoM 2: Intrinsic/base Death Immunity skips the −3 roll;'),
      `F23 ${label} documents the CoM2 base-record gate`);
    assert(tooltip.includes('Warlord: Intrinsic/base Death Immunity skips the −3 roll;'),
      `F23 ${label} documents the Warlord base-record gate`);
    assert(tooltip.includes('recalculation-only Death Immunity still rolls.'),
      `F23 ${label} documents recalculation-only grants`);
    for (const line of tooltip.split('\n')) {
      assert(line.length <= 75, `F23 ${label} tooltip line exceeds 75 characters: ${line}`);
    }
  }
  for (const token of [
    'MoM 1.31 & 1.60: Also skips Cause Fear rolls.',
    'CoM 1: Also skips Cause Fear rolls.',
    'CoM 2: Cause Fear checks intrinsic/base Death Immunity;',
    'Warlord: Cause Fear checks intrinsic/base Death Immunity;',
    'recalculation-only grants do not skip its roll.',
  ]) {
    assert(deathImmunityTooltip.includes(token),
      `F23 Death Immunity tooltip includes ${token}`);
  }
  for (const line of deathImmunityTooltip.split('\n')) {
    assert(line.length <= 75,
      `F23 Death Immunity tooltip line exceeds 75 characters: ${line}`);
  }

  const modernFeared = fields => publishedUnit({
    figs: 1, atk: 5, res: 5, hp: 10, toHitMelee: 1, modernAttacks: {}, ...fields,
  });
  const modernFearSource = publishedUnit({
    figs: 1, atk: 1, res: 5, hp: 20, modernAttacks: {}, abilities: { fear: true },
  });
  const fearPhaseChance = (feared, fearSource, version) => {
    const result = ctx.resolveCombat(feared, fearSource,
      { version, isRanged: false, wallOfFire: false, distance: 1 });
    const fearPhase = result.phases.find(phase => phase.mode === 'feared');
    assert(fearPhase, `${version}: defender Cause Fear phase is present`);
    return fearPhase.atkDist[1] || 0;
  };

  // The modern gate reads the permanent record's Death Immunity (`baseDeathImmunity`); the
  // calculated `abilities.deathImmunity` alone still reaches the -3 roll: res 5 - 3 fails 80%.
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const intrinsic = modernFeared({ baseDeathImmunity: true, abilities: { deathImmunity: true } });
    assertClose(fearPhaseChance(intrinsic, modernFearSource, version), 0,
      `F23 ${version} intrinsic Death Immunity skips Cause Fear`);

    const calculatedOnly = modernFeared({
      baseDeathImmunity: false, abilities: { deathImmunity: true },
    });
    assertClose(fearPhaseChance(calculatedOnly, modernFearSource, version), 0.8,
      `F23 ${version} calculated-only Death Immunity still rolls against Cause Fear`);

    const magicImmune = modernFeared({ abilities: { magicImmunity: true } });
    assertEqual(ctx.effectiveResistance(magicImmune, version, 'death'), 100,
      `F23 ${version} Magic Immunity assigns effective Death resistance to 100`);
    assertClose(ctx.fearFailProb(5, magicImmune.abilities, version, false), 0.8,
      `F23 ${version} fear helper does not replace the modern effective-resistance path`);
    assertClose(fearPhaseChance(magicImmune, modernFearSource, version), 0,
      `F23 ${version} Magic Immunity still blocks Cause Fear through effective resistance`);

    const transported = JSON.parse(JSON.stringify(calculatedOnly));
    assertEqual(transported.baseDeathImmunity, false,
      `F23 ${version} Matrix-style structured transport preserves base Death Immunity`);
    assertClose(fearPhaseChance(transported, JSON.parse(JSON.stringify(modernFearSource)), version),
      0.8, `F23 ${version} Matrix-style resolver path keeps calculated Death Immunity rollable`);

    // `normalizeCombatUnit` takes a unit stating no permanent flag as intrinsic.
    const direct = modernFeared({ abilities: { deathImmunity: true } });
    delete direct.baseDeathImmunity;
    assertClose(fearPhaseChance(direct, modernFearSource, version), 0,
      `F23 ${version} direct resolver callers treat supplied Death Immunity as intrinsic`);
  }

  // The DOS builds and CoM 1 read the effective ability record, whatever the permanent flag says.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    assertClose(ctx.fearFailProb(5, { deathImmunity: true }, version, false), 0,
      `F23 ${version} Cause Fear uses effective Death Immunity`);
  }
}

// The combat half of R9-G1e: each modern channel's own To-Hit is what the resolver rolls, so a
// material bonus on the independent Thrown and Ranged channels reaches the result.
function runR9G1eChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const target = publishedUnit({ hp: 10, modernAttacks: {} });
    const thrownAttacker = publishedUnit({
      atk: 1, hp: 10, toHitMelee: 0.4,
      modernAttacks: { thrown: { strength: 1, type: 'thrown', toHit: 0.4 } },
    });
    const thrownResult = ctx.resolveCombat(thrownAttacker, target,
      { version, isRanged: false, wallOfFire: false, distance: 1 });
    assertClose(thrownResult.totalDmgToB[0], 0.36,
      `R9-G1e ${version} combat consumes both 40% material melee and Thrown chances`);
    assertClose(thrownResult.totalDmgToB[1], 0.48,
      `R9-G1e ${version} combat combines the material melee and Thrown channels`);
    assertClose(thrownResult.totalDmgToB[2], 0.16,
      `R9-G1e ${version} combat retains independent material melee and Thrown hits`);

    const rangedAttacker = publishedUnit({
      hp: 10, modernAttacks: { ranged: { strength: 1, type: 'missile', toHit: 0.4 } },
    });
    const rangedResult = ctx.resolveCombat(rangedAttacker, target,
      { version, isRanged: true, wallOfFire: false, distance: 1 });
    assertClose(rangedResult.totalDmgToB[0], 0.6,
      `R9-G1e ${version} combat consumes the 40% material Ranged miss chance`);
    assertClose(rangedResult.totalDmgToB[1], 0.4,
      `R9-G1e ${version} combat consumes the 40% material Ranged hit chance`);
  }
}

// --- priority-prerequisites (F7) ---
//
// Supernatural's moddable minimum-damage formula, asserted on the helper directly.
function runPriorityPrerequisitesChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);

  // [PP-1] F7's moddable half.  `supernaturalMinDamageForHits` takes MODDING.INI's
  // SupernaturalStarts and SupernaturalRatio as a third argument, and **no code in `Calculator/`
  // passes it** — `supernaturalMinDamageFn` is the only caller and it calls with two arguments.
  // So the shipped tables are the only values any fixture can reach, and hardcoding 0/34 in place
  // of the argument passes the whole tree.  That the formula is the moddable one rather than the
  // shipped constants is `combat_abilities.js`' stated claim, so it is asserted here rather than
  // left to a parameter nothing exercises.
  assertIs(read('supernaturalMinDamageForHits')(15, 'com2_1.05.11', { starts: 5, ratio: 25 }), 2,
    '[PP-1] F7 Supernatural applies MODDING.INI starts and ratio rather than the shipped 0/34');
}

module.exports = {
  runF23Checks, runR9G1eChecks, runPriorityPrerequisitesChecks,
};
