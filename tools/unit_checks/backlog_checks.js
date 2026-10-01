// Control descriptions must be present for every authored ability and enchantment.

'use strict';

const { evalInContext, assert } = require('./assertions');

function runBacklogChecks(ctx) {
  for (const name of ['ABILITY_DEFS', 'ENCHANTMENT_DEFS']) {
    for (const def of evalInContext(ctx, name)) {
      assert(typeof def.tooltip === 'string' && def.tooltip.trim().length > 0,
        `${name}.${def.key} describes its control with a nonempty tooltip string`);
    }
  }
}

module.exports = { runBacklogChecks };
