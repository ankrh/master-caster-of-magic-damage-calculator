#!/usr/bin/env node
'use strict';

// The engine port's write-site check, run by `npm run citations`. Every record write the port
// makes goes through `put` (`Calculator/port_trace.js`) with the site `<routine>@<build>:<address>`.
// A site resolves when the reconstruction of `<routine>` in `Reference docs/DOS reconstructed/*.c`
// carries, inside that routine's definition, an address annotation for `<build>` naming
// `<address>`: a single address, or an address inside an annotated range.
//
// Two halves:
//   - Static. Every site literal in a source that defines ported routines (`portRoutine(`) is
//     collected: a whole site (`'R@b:0x..'`), or a site prefix (`'R@b:'`) and the bare address
//     literals (`'0x..'`) of the routine that declares it. Each must stand inside the routine it
//     names, and each must resolve. A bare address in a routine with no prefix, or a prefix naming
//     a routine other than the one it stands in, is a site whose form this check cannot read, and
//     fails. The native module's sites are read the same way: every `PORT_SITE_<R>_<address>` in
//     `native/*.c`, the site `R@mom131:<address>` (`DOS_NATIVE_TRACE_SITES`,
//     `Calculator/dos_native.js`), must stand inside the C function named `R` and resolve, and
//     every site the declaration lists must stand somewhere in `native/`.
//   - Executed. The fixture corpus is run as the card runs it, preparation traced and the click
//     resolved by the native card (`dosNativeCard`), and every site the preparations' write logs
//     and the click's native trace record must be one the static half collected. A write whose
//     site the static half cannot see is a site this check would otherwise pass without reading.
//
// Usage: node tools/port_site_audit.js [--list]

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { blank, matchPair } = require('./js_lexical_scan');
const { defaultSelectedVersion, loadPresetContext } = require('./calculator_sources');

const repoRoot = path.resolve(__dirname, '..');
const reconstructionDir = path.join(repoRoot, 'Reference docs', 'DOS reconstructed');
const calculatorDir = path.join(repoRoot, 'Calculator');
const nativeDir = path.join(repoRoot, 'native');

// The build tokens a site names, and the token the reconstruction's annotations use for them.
const BUILD_ANNOTATION = Object.freeze({ mom131: '131', mom160: '160', com1: 'com1' });
const BUILDS = Object.keys(BUILD_ANNOTATION).join('|');
const SITE_RE = new RegExp(`^([A-Za-z_]\\w*)@(${BUILDS}):(0x[0-9A-F]+)$`);
const PREFIX_RE = new RegExp(`^([A-Za-z_]\\w*)@(${BUILDS}):$`);
const ADDRESS_RE = /^0x[0-9A-F]+$/;

const failures = [];
const fail = message => failures.push(message);

// --- The reconstruction: each routine's annotated addresses, per build ---

// Blank C comments and string bodies, keeping offsets, and return the comment spans.
function blankC(text) {
  const out = text.split('');
  const comments = [];
  let i = 0;
  const N = text.length;
  const wipe = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  while (i < N) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const s = i; i += 2;
      while (i < N && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i = Math.min(i + 2, N);
      comments.push([s, i]); wipe(s, i); continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      const s = i; while (i < N && text[i] !== '\n') i++;
      comments.push([s, i]); wipe(s, i); continue;
    }
    if (c === '"' || c === '\'') {
      const s = i; i++;
      while (i < N && text[i] !== c && text[i] !== '\n') { if (text[i] === '\\') i++; i++; }
      i++; wipe(s + 1, i - 1); continue;
    }
    i++;
  }
  return { blanked: out.join(''), comments };
}

// A build's annotation runs from its build token (`131:`, `160:`, `com1:`, or a joined
// `131/160:`) to the next build token or the end of the comment, and annotates every address in
// it: `131:0x8EE1F`, `131:0x8EAC1,0x8EAD5,0x8EAEA`, `131:0x6C66C..0x6C679` (a range),
// `131:0x8F8FB, jump 0x8F900 -> 0x8F909, write 0x8F905`, `131:0x8F1DE, stores at 0x8F1E4 /
// 0x8F1E8`. `=` in place of an address is the build as the 131 annotation of the same comment.
// Returns per build a list of [low, high] address ranges.
const BUILD_TOKEN_RE = /\b((?:131|160|com1)(?:\/(?:131|160|com1))*):/g;
const ADDRESS_IN_ANNOTATION_RE = /0x([0-9A-Fa-f]+)(?:\.\.0x([0-9A-Fa-f]+))?/g;
function annotationsIn(commentText) {
  const found = { 131: [], 160: [], com1: [] };
  const tokens = [...commentText.matchAll(BUILD_TOKEN_RE)];
  tokens.forEach((token, k) => {
    const from = token.index + token[0].length;
    const to = k + 1 < tokens.length ? tokens[k + 1].index : commentText.length;
    const span = commentText.slice(from, to);
    const same = /^\s*=/.test(span);
    const ranges = same ? found[131].slice() : [...span.matchAll(ADDRESS_IN_ANNOTATION_RE)]
      .map(([, low, high]) => [parseInt(low, 16), parseInt(high || low, 16)]);
    for (const build of token[1].split('/')) found[build].push(...ranges);
  });
  return found;
}

// Every function definition in the reconstruction, by name: the annotations of its whole text,
// from its signature to its closing brace. A name defined more than once (a `#if BUILD` pair)
// keeps the union.
function reconstructionIndex() {
  const index = new Map();
  for (const file of fs.readdirSync(reconstructionDir).filter(f => f.endsWith('.c'))) {
    const text = fs.readFileSync(path.join(reconstructionDir, file), 'utf8');
    const { blanked, comments } = blankC(text);
    const def = /^[A-Za-z_][^;{}()\n]*?\b([A-Za-z_]\w*)\s*\(/gm;
    let m;
    while ((m = def.exec(blanked))) {
      const name = m[1];
      const open = m.index + m[0].length - 1;
      const close = matchPair(blanked, open, '(', ')');
      let k = close;
      while (k < blanked.length && /\s/.test(blanked[k])) k++;
      if (blanked[k] !== '{') continue;
      const end = matchPair(blanked, k, '{', '}');
      const entry = index.get(name) || { files: new Set(), ranges: { 131: [], 160: [], com1: [] } };
      entry.files.add(file);
      for (const [s, e] of comments) {
        if (e < m.index || s > end) continue;
        const found = annotationsIn(text.slice(s, e));
        for (const build of Object.keys(found)) entry.ranges[build].push(...found[build]);
      }
      index.set(name, entry);
    }
  }
  return index;
}

// --- The port: every site literal, attributed to the routine it stands in ---

function portSites() {
  const sites = new Map();   // site -> [file:line, ...]
  for (const file of fs.readdirSync(calculatorDir).filter(f => f.endsWith('.js'))) {
    const rel = `Calculator/${file}`;
    const text = fs.readFileSync(path.join(calculatorDir, file), 'utf8');
    if (!/\bportRoutine\(\s*'/.test(text) || file === 'port_trace.js') continue;
    const code = blank(text, { strings: false });
    const lineOf = offset => text.slice(0, offset).split('\n').length;
    const routines = [];
    for (const m of code.matchAll(/\bportRoutine\(\s*'([A-Za-z_]\w*)'/g)) {
      const open = code.indexOf('(', m.index);
      routines.push({ name: m[1], start: m.index, end: matchPair(code, open, '(', ')'), prefixes: [] });
    }
    const routineAt = offset => routines.find(r => offset > r.start && offset < r.end);
    const literals = [...code.matchAll(/'([^'\\\n]*)'/g)].map(m => ({ value: m[1], at: m.index }));
    const record = (site, at) => {
      const where = `${rel}:${lineOf(at)}`;
      if (!sites.has(site)) sites.set(site, []);
      sites.get(site).push(where);
    };
    for (const literal of literals) {
      const prefix = PREFIX_RE.exec(literal.value);
      if (!prefix) continue;
      const routine = routineAt(literal.at);
      if (!routine || routine.name !== prefix[1]) {
        fail(`${rel}:${lineOf(literal.at)}: the site prefix '${literal.value}' stands in `
          + `${routine ? routine.name : 'no ported routine'}.`);
        continue;
      }
      routine.prefixes.push(literal.value);
    }
    for (const literal of literals) {
      const whole = SITE_RE.exec(literal.value);
      if (whole) {
        const routine = routineAt(literal.at);
        if (!routine || routine.name !== whole[1]) {
          fail(`${rel}:${lineOf(literal.at)}: the site '${literal.value}' stands in `
            + `${routine ? routine.name : 'no ported routine'}.`);
        }
        record(literal.value, literal.at);
        continue;
      }
      if (!ADDRESS_RE.test(literal.value)) continue;
      const routine = routineAt(literal.at);
      const prefixes = routine ? [...new Set(routine.prefixes)] : [];
      if (prefixes.length !== 1) {
        fail(`${rel}:${lineOf(literal.at)}: the address '${literal.value}' stands in `
          + `${routine ? routine.name : 'no ported routine'}, which declares `
          + `${prefixes.length} site prefixes; its site cannot be read.`);
        continue;
      }
      record(prefixes[0] + literal.value, literal.at);
    }
  }
  return sites;
}

// --- The native module: every site token, attributed to the C function it stands in ---

// The C function definitions of `blanked` text: name and extent, signature to closing brace.
function cFunctions(blanked) {
  const functions = [];
  const def = /^[A-Za-z_][^;{}()\n]*?\b([A-Za-z_]\w*)\s*\(/gm;
  let m;
  while ((m = def.exec(blanked))) {
    const open = m.index + m[0].length - 1;
    const close = matchPair(blanked, open, '(', ')');
    let k = close;
    while (k < blanked.length && /\s/.test(blanked[k])) k++;
    if (blanked[k] !== '{') continue;
    functions.push({ name: m[1], start: m.index, end: matchPair(blanked, k, '{', '}') });
  }
  return functions;
}

// Adds every native site to `sites` (site -> [file:line, ...]) and returns them. The module is
// MoM 1.31's, so its sites name that build.
const NATIVE_SITE_RE = /\bPORT_SITE_([A-Za-z_]\w*)_(0x[0-9A-F]+)\b/g;
function nativeSites(sites) {
  const found = new Set();
  for (const file of fs.readdirSync(nativeDir).filter(f => f.endsWith('.c')).sort()) {
    const rel = `native/${file}`;
    const text = fs.readFileSync(path.join(nativeDir, file), 'utf8');
    const { blanked } = blankC(text);
    const functions = cFunctions(blanked);
    const lineOf = offset => text.slice(0, offset).split('\n').length;
    for (const m of blanked.matchAll(NATIVE_SITE_RE)) {
      const site = `${m[1]}@mom131:${m[2]}`;
      const where = `${rel}:${lineOf(m.index)}`;
      const inside = functions.find(f => m.index > f.start && m.index < f.end);
      if (!inside || inside.name !== m[1]) {
        fail(`${where}: the site ${site} stands in ${inside ? inside.name : 'no C function'}.`);
      }
      found.add(site);
      if (!sites.has(site)) sites.set(site, []);
      sites.get(site).push(where);
    }
  }
  return found;
}

// --- The executed sites: the fixture corpus as the card runs it, traced ---
//
// The click's trace is the one native_card_resolve leaves in the routine area, read after
// dosNativeCard returns; a site code the declaration does not list halts.

function executedSites(ctx) {
  const run = expression => vm.runInContext(expression, ctx);
  const outcome = run(`(() => {
    const sites = new Set();
    let supported = 0;
    const presetVersions = presetVersionsFromTestTree(TEST_TREE);
    for (const [name, preset] of Object.entries(PRESETS)) {
      const state = presetToCardState(name, preset,
        { version: ${JSON.stringify(defaultSelectedVersion())}, presetVersions });
      const prepared = portPrepareCards(state.a, state.b, state.globals, { trace: true });
      if (!dosNativeCard(prepared).supported) continue;
      supported++;
      for (const entry of [...prepared.a.log, ...prepared.b.log]) {
        if (!entry.site.startsWith('stated:')) sites.add(entry.site);
      }
      for (const entry of dosNativeTrace(dosEngineRoutines())) {
        if (entry.kind !== DOS_NATIVE_TRACE_KIND.STORE && entry.kind !== DOS_NATIVE_TRACE_KIND.VALUE) continue;
        const site = DOS_NATIVE_TRACE_SITES[entry.site];
        if (!site) throw new Error(name + ': the native trace names site code ' + entry.site + ', which DOS_NATIVE_TRACE_SITES does not declare.');
        sites.add(site);
      }
    }
    return { sites: [...sites], supported };
  })()`);
  if (outcome.supported === 0) fail('No fixture runs through the port, so no write site was executed.');
  return outcome;
}

function main() {
  const list = process.argv.includes('--list');
  const index = reconstructionIndex();
  const sites = portSites();
  const ctx = loadPresetContext();
  const native = nativeSites(sites);
  for (const site of vm.runInContext('DOS_NATIVE_TRACE_SITES', ctx)) {
    if (!native.has(site)) {
      fail(`Calculator/dos_native.js declares the native site ${site}, which no statement in `
        + 'native/ carries.');
    }
  }
  let resolved = 0;
  for (const [site, where] of [...sites].sort()) {
    const [, routine, build, address] = SITE_RE.exec(site);
    const entry = index.get(routine);
    if (!entry) {
      fail(`${where.join(', ')}: ${site} names ${routine}, which no reconstruction defines.`);
      continue;
    }
    const value = parseInt(address, 16);
    const ranges = entry.ranges[BUILD_ANNOTATION[build]];
    if (!ranges.some(([low, high]) => value >= low && value <= high)) {
      fail(`${where.join(', ')}: ${site}: ${[...entry.files].join(', ')} annotates no `
        + `${BUILD_ANNOTATION[build]}:${address} inside ${routine}.`);
      continue;
    }
    resolved++;
    if (list) console.log(`${site}  ${where.join(', ')}`);
  }
  let executed = { sites: [], supported: 0 };
  try {
    executed = executedSites(ctx);
  } catch (err) {
    fail(`The corpus run halted: ${String((err && err.message) || err)}`);
  }
  for (const site of executed.sites) {
    if (!sites.has(site)) {
      fail(`The corpus logs a write at ${site}, which no site literal in the port states.`);
    }
  }
  console.log(`port_site_audit: ${sites.size} write sites (${native.size} native), ${resolved} resolved; `
    + `${executed.sites.length} executed over ${executed.supported} supported fixtures.`);
  if (failures.length) {
    for (const message of failures) console.error(`  FAIL ${message}`);
    console.error(`port_site_audit: ${failures.length} failure(s).`);
    process.exit(1);
  }
}

main();
