#!/usr/bin/env node
'use strict';

// The provenance audit of engine claims. ENGINE-CLAIM[id] marks source-backed prose at its claim
// site, and each claim has exactly one adjacent PROVENANCE[id] comment binding it to its sources;
// code documentation without an engine claim needs no marker.
//
// Reviewed source excerpts may use `path@span:<line-count>:<sha256-prefix>`. The digest locates
// the exact 1-40-line excerpt wherever it currently lives, so unrelated insertions do not move
// the citation while an edit inside the reviewed excerpt still invalidates its manifest binding.
// VERIFIED binds the listed versions and citations to those source excerpts. It does not compare
// the adjacent calculator implementation with the source. Reviewers compare that implementation
// with the cited passage; preset fixtures check the behavior their cases cover. Code changes do
// not invalidate a source binding merely because the implementation text changed.
//
// `versions=` states calculator use: the versions whose calculator path runs the annotated code
// and uses what it produces (user, 2026-09-28). A version whose path reaches the code only to be
// turned away by a version test does not count. Source applicability is not stated here; the
// reconstructions' per-build annotations state it.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { bindings, calculatorSources, loadCalculatorContext } = require('./calculator_sources');

const repoRoot = path.resolve(__dirname, '..');
const nativeDirectory = path.join(repoRoot, 'native');
const verifiedManifestPath = path.join(__dirname, 'provenance_verified_anchors.json');
// The native engine modules' sources: every C source and header under native/ and its
// subdirectories but the headers tools/build_native.js generates.
const excludedNative = new Map([
  ['native/common/native_abi.h', 'generated from Calculator/native_abi.js by tools/build_native.js'],
  ['native/dos_native.h', 'generated from Calculator/dos_abi.js by tools/build_native.js'],
  ['native/caster/caster_native.h', 'generated from Calculator/caster_abi.js by tools/build_native.js'],
]);
function nativeFiles() {
  const files = [];
  (function walk(dir, prefix) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${prefix}${entry.name}/`);
      else if (entry.isFile() && /\.[ch]$/.test(entry.name)) files.push(`${prefix}${entry.name}`);
    }
  })(nativeDirectory, 'native/');
  return files.sort();
}
const nativeSources = nativeFiles().filter(file => !excludedNative.has(file));
// One population for source-claim comments, the citation census and quotation checks, as
// repository paths. Port record writes keep their own site audit (`tools/port_site_audit.js`);
// explicit prose claims use ENGINE-CLAIM here. The census reads the list from here. A claim
// marker in any other calculator or native source fails (`strayMarkers`).
const commentSources = [
  'Calculator/versions.js', 'Calculator/dos_records.js', 'Calculator/control_tables.js',
  'Calculator/dos_translate.js', 'Calculator/dos_sites.js', 'Calculator/dos_prepare.js',
  'Calculator/dos_card.js', 'Calculator/dos_heroes.js',
].concat(nativeSources);
const allowedImplementationRoots = [
  'Reference docs/DOS reconstructed/',
  'Reference docs/Caster binary/',
  'Reference docs/Script source/Warlord 1.5.12.9/',
  'Reference docs/Script source/CoM2 1.05.11 base/',
];
const forbiddenSourceSuffixes = [
  '.md', '.html', '.txt',
];
const provenancePattern = /^\s*\/\/\s*PROVENANCE\[([^\]]+)\]:\s*(.+?)\s*$/;
// The calculator's versions, which a `versions=` list names (`Calculator/versions.js`).
let engineVersions = null;
function knownVersions() {
  if (!engineVersions) {
    engineVersions = bindings(loadCalculatorContext(), ['ENGINE_VERSIONS']).ENGINE_VERSIONS;
  }
  return engineVersions;
}
const stableSpanPrefixLength = 24;
const sourceSnapshotCache = new Map();

function fail(message) {
  throw new Error(`provenance audit: ${message}`);
}

function normalizeRepoPath(value) {
  return value.replace(/\\/g, '/');
}

// The CAS write verbs, documented in `Reference docs/Script source/CAS reference/Scripts.TXT`.
// The paired readers (`GETSTAT`, `GETHEAB`, `GETOLENCHANTMENTFLAG`, ...) are deliberately absent,
// so a span that only reads still resolves as citing no write. The shipped scripts use two
// spellings, `VERB(U,...)` and the argument form `VERB U,...` the reference documents; requiring
// an argument either way keeps a bare mention of the verb's name out.
const casWriteVerbs = [
  'SETSTAT', 'SETENCHANTMENTFLAG', 'SETCOMBATENCHANTMENTFLAG', 'SETOLENCHANTMENTFLAG', 'SETHEAB',
];
const casWriteCall = new RegExp(`\\b(?:${casWriteVerbs.join('|')})\\s*(?:\\(|[A-Za-z_]\\w*\\s*,)`);

// A `.CAS` comment is enclosed between two `:` characters and may sit inside a line of code
// (Scripts.TXT, "Basic Information"), so a comment can carry a call-shaped write that never runs.
function stripCasComments(excerpt) {
  return excerpt.split(':').filter((part, index) => index % 2 === 0).join(' ');
}

function hasImplementationWrite(excerpt) {
  return /:=|\+=|-=|\*=|\/=|<<=|>>=|\|=|&=|\^=|\b[A-Za-z_]\w*\s*=(?!=)|(?:->|\.)[A-Za-z_]\w*\s*(?:=(?!=)|\+\+|--)|\]\s*(?:\+\+|--)|\b(?:Inc|Dec|SetStat|SetUnitStat)\s*\(|\bApply_Battle_Unit_Damage_From_Spell\s*\(/.test(excerpt)
    || casWriteCall.test(excerpt);
}

function excerptDigest(excerpt) {
  return crypto.createHash('sha256').update(excerpt).digest('hex');
}

function readSourceSnapshot(absolute) {
  const text = fs.readFileSync(absolute, 'utf8');
  const cached = sourceSnapshotCache.get(absolute);
  if (cached && cached.text === text) return cached;
  const snapshot = { text, lines: text.split(/\r?\n/), spanIndexes: new Map() };
  sourceSnapshotCache.set(absolute, snapshot);
  return snapshot;
}

function stableSpanIndex(snapshot, lineCount) {
  if (snapshot.spanIndexes.has(lineCount)) return snapshot.spanIndexes.get(lineCount);
  const index = new Map();
  for (let offset = 0; offset + lineCount <= snapshot.lines.length; offset++) {
    const excerpt = snapshot.lines.slice(offset, offset + lineCount).join('\n');
    const prefix = excerptDigest(excerpt).slice(0, stableSpanPrefixLength);
    if (!index.has(prefix)) index.set(prefix, []);
    index.get(prefix).push({ start: offset + 1, end: offset + lineCount, excerpt });
  }
  snapshot.spanIndexes.set(lineCount, index);
  return index;
}

function parseSourceCitation(citation, root = repoRoot) {
  const trimmed = citation.trim();
  const isTable = trimmed.startsWith('TABLE=');
  const value = isTable ? trimmed.slice('TABLE='.length) : trimmed;
  const stableMatch = /^(.*)@span:(\d+):([0-9a-f]{24})$/.exec(value);
  const lineMatch = /^(.*):(\d+)-(\d+)$/.exec(value);
  if (!stableMatch && !lineMatch) throw new Error(`has malformed citation "${citation}"`);

  const sourcePath = normalizeRepoPath((stableMatch || lineMatch)[1]);
  const absolute = path.join(root, ...sourcePath.split('/'));
  if (!fs.existsSync(absolute)) throw new Error(`source does not exist: ${sourcePath}`);
  const snapshot = readSourceSnapshot(absolute);
  const sourceLines = snapshot.lines;

  if (stableMatch) {
    const lineCount = Number(stableMatch[2]);
    const digestPrefix = stableMatch[3];
    if (lineCount < 1 || lineCount > 40) {
      throw new Error(`stable span must contain 1-40 lines: ${citation}`);
    }
    const matches = stableSpanIndex(snapshot, lineCount).get(digestPrefix) || [];
    if (matches.length === 0) throw new Error(`stable span was not found: ${citation}`);
    if (matches.length > 1) throw new Error(`stable span is ambiguous (${matches.length} matches): ${citation}`);
    return { isTable, sourcePath, ...matches[0] };
  }

  const start = Number(lineMatch[2]);
  const end = Number(lineMatch[3]);
  if (start < 1 || end < start || end - start > 39) {
    throw new Error(`citation must be a valid narrow range (max 40 lines): ${citation}`);
  }
  if (end > sourceLines.length) {
    throw new Error(`source range exceeds ${sourcePath} (${sourceLines.length} lines)`);
  }
  return {
    isTable, sourcePath, start, end,
    excerpt: sourceLines.slice(start - 1, end).join('\n'),
  };
}

function makeStableSpanCitation(citation, root = repoRoot) {
  const resolved = parseSourceCitation(citation, root);
  const prefix = resolved.isTable ? 'TABLE=' : '';
  const absolute = path.join(root, ...resolved.sourcePath.split('/'));
  const snapshot = readSourceSnapshot(absolute);
  let start = resolved.start;
  let end = resolved.end;
  while (end - start < 40) {
    const excerpt = snapshot.lines.slice(start - 1, end).join('\n');
    const lineCount = end - start + 1;
    const digestPrefix = excerptDigest(excerpt).slice(0, stableSpanPrefixLength);
    const matches = stableSpanIndex(snapshot, lineCount).get(digestPrefix) || [];
    if (matches.length === 1) {
      return `${prefix}${resolved.sourcePath}@span:${lineCount}:${digestPrefix}`;
    }
    // Identical one-line assignments occur in some INI tables. Expand equally around the
    // reviewed range until its local section/record context makes the selector unique.
    if (start > 1) start--;
    if (end < snapshot.lines.length && end - start < 39) end++;
    if (start === 1 && end === snapshot.lines.length) break;
  }
  throw new Error(`cannot make a unique stable span (max 40 lines): ${citation}`);
}

function discoverEngineClaimSites(file, text) {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const claim = /^\s*\/\/\s*ENGINE-CLAIM\[([^\]]+)\]\s*$/.exec(line);
    return claim ? [{ id: claim[1], kind: 'engine claim', line: index + 1, file }] : [];
  });
}

function readProvenanceComments(file, lines) {
  const comments = [];
  lines.forEach((line, index) => {
    const match = provenancePattern.exec(line);
    if (match) comments.push({ id: match[1], body: match[2], line: index + 1, file });
  });
  return comments;
}

function isReconstructedCodeFence(resolved, root = repoRoot) {
  if (!resolved.sourcePath.endsWith('.reconstruction.md')) return false;
  const lines = fs.readFileSync(path.join(root, resolved.sourcePath), 'utf8').split(/\r?\n/);
  let language = null;
  for (let i = 0; i < resolved.start - 1; i++) {
    const fence = /^\s*```(\w*)\s*$/.exec(lines[i]);
    if (fence) language = language === null ? fence[1].toLowerCase() : null;
  }
  return ['pascal', 'c'].includes(language)
    && !lines.slice(resolved.start - 1, resolved.end).some(line => /^\s*```/.test(line));
}

function validateSourceCitation(comment, citation) {
  let resolved;
  try {
    resolved = parseSourceCitation(citation);
  } catch (error) {
    fail(`${comment.file}:${comment.line} ${error.message}`);
  }
  const { isTable, sourcePath, excerpt } = resolved;
  if (!allowedImplementationRoots.some(root => sourcePath.startsWith(root))) {
    fail(`${comment.file}:${comment.line} cites non-implementation source ${sourcePath}`);
  }
  if (forbiddenSourceSuffixes.some(suffix => sourcePath.toLowerCase().endsWith(suffix))
    && !isReconstructedCodeFence(resolved)) {
    fail(`${comment.file}:${comment.line} cites prose instead of implementation: ${sourcePath}`);
  }
  // A strong implementation citation must carry the eligibility/control-flow gate and the
  // resulting write/arithmetic in the cited range. Runtime-table citations are supplemental
  // and are identified explicitly with TABLE=, so they are checked for a concrete assignment.
  if (isTable) {
    if (!/^\s*[^;#\s][^=]*=.+$/m.test(excerpt)) {
      fail(`${comment.file}:${comment.line} runtime-table range lacks an assignment: ${citation}`);
    }
    return;
  }
  // A commented-out call is not the write it looks like, so a script excerpt is read as code only.
  const code = sourcePath.toLowerCase().endsWith('.cas') ? stripCasComments(excerpt) : excerpt;
  const hasGate = /\b(if|case|while|for)\b|\?\s*[^:]+:|\b(and|or)\b/i.test(code);
  const hasWrite = hasImplementationWrite(code);
  if (!hasGate || !hasWrite) {
    fail(`${comment.file}:${comment.line} source range lacks ${!hasGate ? 'an eligibility gate' : 'a stat write/arithmetic'}: ${citation}`);
  }
}

function parseVersions(comment, list) {
  const versions = list.split(',').map(value => value.trim()).filter(Boolean);
  if (versions.length === 0) fail(`${comment.file}:${comment.line} names no versions`);
  for (const version of versions) {
    if (!knownVersions().includes(version)) {
      fail(`${comment.file}:${comment.line} names the version ${version}, which is none of `
        + `${knownVersions().join(', ')}`);
    }
  }
  return versions;
}

function validateVerifiedComment(comment) {
  const match = /^VERIFIED\s+versions=([^;]+);\s*sources=(.+)$/.exec(comment.body);
  if (!match) fail(`${comment.file}:${comment.line} has malformed VERIFIED comment`);
  const versions = parseVersions(comment, match[1]);
  const citations = match[2].split('|').map(value => value.trim()).filter(Boolean);
  if (citations.length === 0) fail(`${comment.file}:${comment.line} VERIFIED entry has no citations`);
  citations.forEach(citation => validateSourceCitation(comment, citation));
  return { versions, citations };
}

function validateUnverifiedComment(comment) {
  const match = /^UNVERIFIED\s+versions=([^;]+);\s*gap=([^;]+);\s*pointer=(.+)$/.exec(comment.body);
  if (!match) fail(`${comment.file}:${comment.line} has malformed UNVERIFIED comment`);
  if (!match[1].trim() || !match[2].trim() || !match[3].trim()) {
    fail(`${comment.file}:${comment.line} UNVERIFIED entry needs versions, gap, and strongest pointer`);
  }
  parseVersions(comment, match[1]);
  const pointer = normalizeRepoPath(match[3].trim());
  if (/^(Calculator|Manual)\//.test(pointer)) {
    fail(`${comment.file}:${comment.line} UNVERIFIED pointer cannot point back to calculator/manual prose`);
  }
}

function computeVerifiedBinding(versions, citations, root = repoRoot) {
  const sourceDigests = citations.map(citation => {
    const resolved = parseSourceCitation(citation, root);
    return excerptDigest(resolved.excerpt);
  });
  return crypto.createHash('sha256').update(JSON.stringify({ versions, citations, sourceDigests })).digest('hex');
}

// A claim marker outside `commentSources`: in a calculator source or a native source, where no
// check would read it.
const markerLine = /^\s*\/\/\s*(?:ENGINE-CLAIM|PROVENANCE)\[/;
function strayMarkers() {
  const files = [...calculatorSources().all, ...nativeFiles()];
  for (const file of files.filter(file => !commentSources.includes(file))) {
    const lines = fs.readFileSync(path.join(repoRoot, ...file.split('/')), 'utf8').split(/\r?\n/);
    const at = lines.findIndex(line => markerLine.test(line));
    if (at >= 0) fail(`${file}:${at + 1} carries a claim marker, and ${file} is not a comment source`);
  }
}

function readSourceComments() {
  const sites = [];
  const comments = [];
  for (const file of commentSources) {
    const text = fs.readFileSync(path.join(repoRoot, ...file.split('/')), 'utf8');
    sites.push(...discoverEngineClaimSites(file, text));
    comments.push(...readProvenanceComments(file, text.split(/\r?\n/)));
  }
  return { sites, comments };
}

// The binding of every VERIFIED comment, by id: what the manifest holds once each is reviewed
// (`tools/rebind_provenance_anchors.js`).
function verifiedBindings() {
  const bindingsById = {};
  for (const comment of readSourceComments().comments) {
    if (!comment.body.startsWith('VERIFIED ')) continue;
    const { versions, citations } = validateVerifiedComment(comment);
    if (Object.hasOwn(bindingsById, comment.id)) fail(`duplicate PROVENANCE[${comment.id}] comments`);
    bindingsById[comment.id] = computeVerifiedBinding(versions, citations);
  }
  return bindingsById;
}

function runAudit() {
  strayMarkers();
  const { sites, comments } = readSourceComments();
  const manifest = fs.existsSync(verifiedManifestPath)
    ? JSON.parse(fs.readFileSync(verifiedManifestPath, 'utf8')) : {};
  return validateBindings(sites, comments, manifest);
}

function validateBindings(sites, comments, manifest) {
  const sitesById = new Map();
  for (const site of sites) {
    if (!sitesById.has(site.id)) sitesById.set(site.id, []);
    sitesById.get(site.id).push(site);
  }
  const commentsById = new Map();
  for (const comment of comments) {
    if (commentsById.has(comment.id)) fail(`duplicate PROVENANCE[${comment.id}] comments`);
    commentsById.set(comment.id, comment);
  }

  for (const [id, claimSites] of sitesById) {
    if (claimSites.length !== 1) fail(`duplicate engine claim site ${id}`);
    const comment = commentsById.get(id);
    if (!comment) {
      const first = claimSites[0];
      fail(`${first.file}:${first.line} engine claim ${id} has no PROVENANCE comment`);
    }
    if (!claimSites.some(site => site.file === comment.file && Math.abs(site.line - comment.line) <= 14)) {
      fail(`${comment.file}:${comment.line} PROVENANCE[${id}] is not adjacent (within 14 lines) to its site`);
    }
  }
  const seenVerified = new Set();
  for (const [id, comment] of commentsById) {
    if (!sitesById.has(id)) fail(`${comment.file}:${comment.line} PROVENANCE[${id}] has no engine claim site`);
    if (comment.body.startsWith('VERIFIED ')) {
      const parsed = validateVerifiedComment(comment);
      const expected = manifest[id];
      if (!expected) fail(`${comment.file}:${comment.line} VERIFIED ${id} lacks a claim-specific anchor manifest entry`);
      const binding = computeVerifiedBinding(parsed.versions, parsed.citations);
      if (binding !== expected) {
        fail(`${comment.file}:${comment.line} VERIFIED ${id} metadata/source content differs from its reviewed claim-specific anchor`);
      }
      seenVerified.add(id);
    }
    else if (comment.body.startsWith('UNVERIFIED ')) validateUnverifiedComment(comment);
    else fail(`${comment.file}:${comment.line} must be VERIFIED or UNVERIFIED`);
  }
  for (const id of Object.keys(manifest)) {
    if (!seenVerified.has(id)) fail(`reviewed anchor manifest has stale/non-VERIFIED entry ${id}`);
  }

  const unverified = comments.filter(comment => comment.body.startsWith('UNVERIFIED '));

  return { claims: sitesById.size, verified: comments.length - unverified.length,
    unverified: unverified.length };
}

if (require.main === module) {
  try {
    const result = runAudit();
    console.log(`Provenance audit passed: ${result.claims} engine claims (${result.verified} verified, ${result.unverified} UNVERIFIED).`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  commentSources, computeVerifiedBinding, discoverEngineClaimSites, hasImplementationWrite,
  makeStableSpanCitation, parseSourceCitation, readProvenanceComments, runAudit, stripCasComments,
  validateBindings, verifiedBindings, verifiedManifestPath,
};
