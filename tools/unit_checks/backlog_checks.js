// Every control a version offers carries its label and description: each version's control table
// builds, and `controlTable` (`Calculator/control_tables.js`) halts on a row without either.

'use strict';

const { evalInContext } = require('./assertions');

function runBacklogChecks(ctx) {
  for (const version of Object.keys(evalInContext(ctx, 'CONTROL_TABLES'))) {
    evalInContext(ctx, `controlTable(${JSON.stringify(version)})`);
  }
}

module.exports = { runBacklogChecks };
