#!/usr/bin/env node
'use strict';

// The engine port's write-site check, run by `npm run citations`. Every record store the native
// module makes goes through its recorder (`native/recorder.c`), and every value it traces is
// listed, with the site `<routine>@mom131:<address>`. A site resolves when the reconstruction of
// `<routine>` in
// `Reference docs/DOS reconstructed/*.c` carries, inside that routine's definition, an address
// annotation for `<build>` naming `<address>`: a single address, or an address inside an
// annotated range.
//
// Two halves:
//   - Static. Every routine site in `native/*.c` is collected: each use of a site macro (`PUT`,
//     `PUT_AT`, `PUT_WORD`, `TRACE_VALUE` and the macros built on them, such as `unitcalc.c`'s
//     `ADD` and `OR_BITS`), and each direct `record_put` naming `__func__`, inside a C function.
//     Its site is that function's name, which the macros pass as `__func__`, and its address
//     literal; the function must open its own routine frame (`ROUTINE()` or `ROUTINE_IF`), so that
//     the site names the frame the recorder checks it against while tracing. An address that is
//     not a hexadecimal literal is a site this check cannot read, and fails. Each site must
//     resolve.
//   - Executed. The fixture corpus is run as the card runs it, preparation traced and the click
//     resolved by the native card (`dosNativeCard`), and every site the preparations' write logs
//     and the click's trace list must be one the static half collected. A site the static half
//     cannot see is one this check would otherwise pass without reading.
//
// Usage: node tools/port_site_audit.js [--list]

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { defaultSelectedVersion, loadPresetContext } = require('./calculator_sources');

const repoRoot = path.resolve(__dirname, '..');
const reconstructionDir = path.join(repoRoot, 'Reference docs', 'DOS reconstructed');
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

// Index just past the delimiter matching the one at `from` in blanked text `b`.
function matchPair(b, from, open, close) {
  let d = 0;
  for (let i = from; i < b.length; i++) {
    if (b[i] === open) d++;
    else if (b[i] === close) { d--; if (d === 0) return i + 1; }
  }
  return b.length;
}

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

// --- The native module: every routine store, attributed to the C function it stands in ---

// The recorder's store probe (native/probes.c), which the recorder's own check drives with a
// site no reconstruction annotates; no preparation reaches it.
const PROBE_FUNCTIONS = new Set(['Probe_Store', 'native_probe_store']);

// The module's C sources: every C file under native/ (the generated header declares no store),
// with its preprocessor lines, continuations included, blanked out of the code the stores are
// read from, and listed apart.
const DIRECTIVE_RE = /^[ \t]*#(?:[^\n]*\\\n)*[^\n]*/gm;
function nativeSources() {
  return fs.readdirSync(nativeDir).filter(f => f.endsWith('.c')).sort().map(file => {
    const text = fs.readFileSync(path.join(nativeDir, file), 'utf8');
    const { blanked } = blankC(text);
    const directives = [...blanked.matchAll(DIRECTIVE_RE)].map(m => m[0]);
    const code = blanked.replace(DIRECTIVE_RE, line => line.replace(/[^\n]/g, ' '));
    return { rel: `native/${file}`, text, code, directives, functions: cFunctions(code),
      lineOf: offset => text.slice(0, offset).split('\n').length };
  });
}

// The top-level comma-separated arguments of the call whose `(` is at `open` in `code`.
function callArguments(code, open) {
  const close = matchPair(code, open, '(', ')') - 1;
  const args = [];
  let depth = 0;
  let start = open + 1;
  for (let k = open + 1; k < close; k++) {
    const c = code[k];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === ',' && depth === 0) { args.push(code.slice(start, k).trim()); start = k + 1; }
  }
  args.push(code.slice(start, close).trim());
  return args;
}

// The site macros: every macro defined in native/ that takes parameters and whose body names
// `__func__` (the recorder's PUT and PUT_AT, the shared routines' PUT_WORD, a traced value's
// TRACE_VALUE), and every macro whose body uses one of them (unitcalc.c's ADD, OR_BITS and INC).
// Each must name its last parameter `address`. The frame macros name `__func__` as the frame
// they open, not as a site.
const FRAME_MACROS = new Set(['ROUTINE', 'ROUTINE_IF']);
function storeMacros(sources) {
  const macros = new Set();
  const defines = sources.flatMap(({ rel, directives }) => directives.map(text => ({ rel, text })));
  for (let grew = true; grew;) {
    grew = false;
    for (const { rel, text } of defines) {
      const m = /^\s*#\s*define\s+([A-Za-z_]\w*)\(([^)]*)\)([\s\S]*)$/.exec(text);
      if (!m || macros.has(m[1]) || FRAME_MACROS.has(m[1]) || !m[2].trim()) continue;
      const calls = [...m[3].matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map(call => call[1]);
      if (!/\b__func__\b/.test(m[3]) && !calls.some(name => macros.has(name))) continue;
      const params = m[2].split(',').map(param => param.trim());
      if (params[params.length - 1] !== 'address') {
        fail(`${rel}: the site macro ${m[1]} takes no last parameter \`address\`; its sites `
          + 'cannot be read.');
        continue;
      }
      macros.add(m[1]);
      grew = true;
    }
  }
  return macros;
}

// The routine sites of the module (site -> [file:line, ...]): each site macro's address, its last
// argument, and each direct record_put naming `__func__`, its sixth, in the C function it stands
// in. Fails a site outside a function, one in a function that opens no routine frame of its own,
// and one whose address is no hexadecimal literal.
function routineStores(sources) {
  const macros = storeMacros(sources);
  const call = new RegExp(`\\b(${[...macros, 'record_put'].join('|')})\\s*\\(`, 'g');
  const sites = new Map();
  for (const { rel, code, functions, lineOf } of sources) {
    for (const m of code.matchAll(call)) {
      const open = m.index + m[0].length - 1;
      const where = `${rel}:${lineOf(m.index)}`;
      const inside = functions.find(f => m.index > f.start && m.index < f.end);
      if (inside && (inside.name === 'record_put' || PROBE_FUNCTIONS.has(inside.name))) continue;
      const args = callArguments(code, open);
      let address = args[args.length - 1];
      if (m[1] === 'record_put') {
        // A record_put naming its caller's site (record_store) is that caller's site macro's.
        if (args[4] !== '__func__') continue;
        address = args[5];
      }
      if (!inside) {
        fail(`${where}: a ${m[1]} store stands in no C function.`);
        continue;
      }
      const body = code.slice(inside.start, inside.end);
      if (!/\bROUTINE\s*\(\s*\)|\bROUTINE_IF\s*\(/.test(body)) {
        fail(`${where}: ${inside.name}'s ${m[1]} store names its site by __func__, but `
          + `${inside.name} opens no routine frame of its own (ROUTINE() or ROUTINE_IF).`);
        continue;
      }
      const literal = /^\(?\s*0x([0-9A-Fa-f]+)\s*\)?$/.exec(address);
      if (!literal) {
        fail(`${where}: ${inside.name}'s ${m[1]} store names the address `
          + `${JSON.stringify(address)}, which is no hexadecimal literal; its site cannot be read.`);
        continue;
      }
      const site = `${inside.name}@mom131:0x${literal[1].toUpperCase()}`;
      if (!sites.has(site)) sites.set(site, []);
      sites.get(site).push(where);
    }
  }
  return sites;
}

// --- The native module: its C functions ---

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

// --- The executed sites: the fixture corpus as the card runs it, traced ---
//
// The click's trace is the one native_card_resolve leaves (dosNativeTrace), read after
// dosNativeCard returns.

function executedSites(ctx) {
  const run = expression => vm.runInContext(expression, ctx);
  const outcome = run(`(() => {
    const sites = new Set();
    let supported = 0;
    assertPresetCorpus(PRESETS, TEST_TREE);
    for (const [name, preset] of Object.entries(PRESETS)) {
      const state = presetToCardState(name, preset,
        { version: ${JSON.stringify(defaultSelectedVersion())} });
      const prepared = portPrepareCards(state.a, state.b, state.globals, { trace: true });
      if (!dosNativeCard(prepared).supported) continue;
      supported++;
      for (const entry of [...prepared.a.log, ...prepared.b.log]) {
        if (!entry.site.startsWith('stated:')) sites.add(entry.site);
      }
      for (const entry of dosNativeTrace(dosEngineRoutines())) {
        if (entry.kind === 'STORE' || entry.kind === 'VALUE') sites.add(entry.site);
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
  const sources = nativeSources();
  const sites = routineStores(sources);
  const ctx = loadPresetContext();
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
      fail(`The corpus traces the site ${site}, which no site in native/ states.`);
    }
  }
  console.log(`port_site_audit: ${sites.size} sites, ${resolved} resolved; `
    + `${executed.sites.length} executed over ${executed.supported} supported fixtures.`);
  if (failures.length) {
    for (const message of failures) console.error(`  FAIL ${message}`);
    console.error(`port_site_audit: ${failures.length} failure(s).`);
    process.exit(1);
  }
}

main();
