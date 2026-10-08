// Recompute tools/provenance_verified_anchors.json from the VERIFIED comments in the sources.
// Run: node tools/rebind_provenance_anchors.js [--write]
//
// An anchor exists to make a change to a reviewed formula's metadata or cited source content
// deliberate rather than silent, so this is NOT a way to make the audit pass: it re-derives every
// entry from what the comments currently say. Use it only when the *identity* of a formula moved
// — a rename; a merge that regroups already-reviewed spans under one id; a split, where one
// span leaves an existing id for a new one; or the addition of a further reviewed span to an
// existing formula — and report which keys moved. Without --write it prints the difference and
// changes nothing.

'use strict';

const fs = require('fs');
const { verifiedBindings, verifiedManifestPath } = require('./provenance_audit');

const next = verifiedBindings();
const current = fs.existsSync(verifiedManifestPath)
  ? JSON.parse(fs.readFileSync(verifiedManifestPath, 'utf8')) : {};

const removed = Object.keys(current).filter(id => !(id in next));
const added = Object.keys(next).filter(id => !(id in current));
const rehashed = Object.keys(next).filter(id => id in current && current[id] !== next[id]);

console.log(`entries: ${Object.keys(current).length} before, ${Object.keys(next).length} after`);
for (const id of removed) console.log(`  - ${id}`);
for (const id of added) console.log(`  + ${id}  ${next[id].slice(0, 12)}`);
for (const id of rehashed) console.log(`  ~ ${id}  ${current[id].slice(0, 12)} -> ${next[id].slice(0, 12)}`);
if (!removed.length && !added.length && !rehashed.length) console.log('  (no change)');

if (process.argv.includes('--write')) {
  fs.writeFileSync(verifiedManifestPath, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`wrote ${verifiedManifestPath}`);
} else {
  console.log('(dry run; pass --write to apply)');
}
