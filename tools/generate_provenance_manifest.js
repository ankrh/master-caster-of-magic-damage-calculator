#!/usr/bin/env node
'use strict';

// Reviewer aid: prints the reviewed binding manifest after adjacent citations have been
// manually checked. It never writes the manifest; updating that trust anchor is an explicit diff.
const fs = require('fs');
const { commentSources, computeVerifiedBinding, readProvenanceComments,
  validateVerifiedComment } = require('./provenance_audit');

const output = {};
for (const file of commentSources) {
  for (const comment of readProvenanceComments(file, fs.readFileSync(file, 'utf8').split(/\r?\n/))) {
    if (!comment.body.startsWith('VERIFIED ')) continue;
    const { versions, citations } = validateVerifiedComment(comment);
    if (Object.hasOwn(output, comment.id)) throw new Error(`duplicate PROVENANCE[${comment.id}]`);
    output[comment.id] = computeVerifiedBinding(versions, citations);
  }
}
process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
