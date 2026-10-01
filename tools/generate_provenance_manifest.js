#!/usr/bin/env node
'use strict';

// Reviewer aid: prints the reviewed binding manifest after adjacent citations have been
// manually checked. It never writes the manifest; updating that trust anchor is an explicit diff.
const fs = require('fs');
const { calculatorFiles, computeVerifiedBinding } = require('./provenance_audit');

const output = {};
for (const file of calculatorFiles) {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /PROVENANCE\[([^\]]+)\]: VERIFIED\s+versions=([^;]+);\s*sources=(.+)$/.exec(line);
    if (!match) continue;
    const versions = match[2].split(',').map(value => value.trim()).filter(Boolean);
    const citations = match[3].split('|').map(value => value.trim()).filter(Boolean);
    output[match[1]] = computeVerifiedBinding(versions, citations);
  }
}
process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
