// Regression suites kept per backlog item, each pinning the behavior that item settled.

'use strict';

const { evalInContext, assert } = require('./assertions');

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
}

function runBacklogChecks(ctx) {
  runF23Checks(ctx);
  for (const name of ['ABILITY_DEFS', 'ENCHANTMENT_DEFS']) {
    for (const def of evalInContext(ctx, name)) {
      assert(typeof def.tooltip === 'string' && def.tooltip.trim().length > 0,
        `${name}.${def.key} describes its control with a nonempty tooltip string`);
    }
  }
}

module.exports = { runBacklogChecks };
