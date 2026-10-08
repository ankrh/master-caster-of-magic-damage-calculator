#!/usr/bin/env node
'use strict';

// The engine port's write-site check, run by `npm run citations`. Every record store the native
// module makes goes through its recorder (`native/recorder.c`), and every value it traces is
// listed, with the site `<routine>@mom131:<address>`. A site resolves when the reconstruction of
// `<routine>` in `Reference docs/DOS reconstructed/*.c` carries, inside that routine's
// definition, an address annotation for `<build>` naming `<address>`: a single address, or an
// address inside an annotated range.
//
// Every routine site in `native/*.c` is collected: each use of a site macro (`PUT`, `PUT_AT`,
// `PUT_WORD`, `TRACE_VALUE` and the macros built on them, such as `unitcalc.c`'s `ADD` and
// `OR_BITS`), and each direct `record_put` naming `__func__`, inside a C function. Its site is
// that function's name, which the macros pass as `__func__`, and its address literal; the function
// must open its own routine frame (`ROUTINE()` or `ROUTINE_IF`), so that the site names the frame
// the recorder checks it against while tracing. An address that is not a hexadecimal literal is a
// site this check cannot read, and fails. Each site must resolve.
//
// Every store also states its cause (`record_put`'s `cause`; DOS_WRITE_CAUSES,
// `Calculator/dos_write_causes.js`). A C function or macro in native/ that takes a parameter named
// `cause` is passed, at each call, either an expression naming causes, every CAUSE_* token of
// which the generated header declares, or a cause handed through: a name, member or parameter
// ending in `cause`, such as the enclosing routine's own parameter or a request's
// (`request->cause`). Every CAUSE_* token in native/ is a declared cause. The recorder halts a
// store whose cause is outside the list, so a handed-through cause is checked where it is stored.
//
// The collector is also a library (`nativeSites`): `tools/preset_checks.js` holds every site the
// fixture corpus's traced runs name to the set it collects.
//
// Usage: node tools/port_site_audit.js [--list]

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const reconstructionDir = path.join(repoRoot, 'Reference docs', 'DOS reconstructed');
const nativeDir = path.join(repoRoot, 'native');

// The build tokens a site names, and the token the reconstruction's annotations use for them.
const BUILD_ANNOTATION = Object.freeze({ mom131: '131', mom160: '160', com1: 'com1' });
const BUILDS = Object.keys(BUILD_ANNOTATION).join('|');
const SITE_RE = new RegExp(`^([A-Za-z_]\\w*)@(${BUILDS}):(0x[0-9A-F]+)$`);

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
// from its signature to its closing brace. A name defined more than once (a `#if BUILD` pair,
// of whole definitions or of signatures before one body) keeps the union.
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
      // The body follows the signature, past blank space and the preprocessor lines of a
      // `#if BUILD` signature pair (`unitcalc.c`'s BU_HitPoints).
      let k = close;
      for (;;) {
        while (k < blanked.length && /\s/.test(blanked[k])) k++;
        if (blanked[k] !== '#') break;
        while (k < blanked.length && blanked[k] !== '\n') k++;
      }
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
// Each must name its last parameter `address`; `fail` is told of one that does not. The frame
// macros name `__func__` as the frame they open, not as a site.
const FRAME_MACROS = new Set(['ROUTINE', 'ROUTINE_IF']);
function storeMacros(sources, fail) {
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
// in. `fail` is told of a site outside a function, one in a function that opens no routine frame
// of its own, and one whose address is no hexadecimal literal.
function routineStores(sources, fail) {
  const macros = storeMacros(sources, fail);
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

// --- The native module: the causes its stores state ---

// The causes the generated header declares (DOS_NATIVE_WRITE_CAUSES): every CAUSE_* enumerator.
function declaredCauses() {
  const header = fs.readFileSync(path.join(nativeDir, 'dos_native.h'), 'utf8');
  return new Set(Array.from(header.matchAll(/^\s*(CAUSE_[A-Z0-9_]+)\s*=\s*\d+,/gm), m => m[1]));
}

// A cause argument handed through: a name, a member or a parenthesised name ending in `cause`.
const HANDED_CAUSE_RE = /^\(?\s*(?:[A-Za-z_]\w*\s*(?:->|\.)\s*)*\w*cause\s*\)?$/;

// A macro definition's text with its line continuations joined.
const unfold = text => text.replace(/\\\n/g, ' ');
// The text on a line before a prototype's name: its storage class and return type.
const PROTOTYPE_PREFIX_RE = /^\s*(?:static\s+)?(?:const\s+)?\w+\s*\**\s*$/;

// The cause arguments of the module: at each call of a C function or a macro whose parameter list
// names `cause`, the argument at that position, which must name declared causes or hand one
// through; and every CAUSE_* token, which must be declared. Returns the count of cause arguments.
function causeArguments(sources, fail) {
  const declared = declaredCauses();
  if (!declared.size) fail('native/dos_native.h declares no write cause.');
  const takers = new Map();
  const noteTaker = (name, params, where) => {
    const position = params.findIndex(param => /(?:^|[\s*])cause$/.test(param.trim()));
    if (position < 0) return;
    if (takers.has(name) && takers.get(name) !== position) {
      fail(`${where}: ${name} takes its cause at another position than elsewhere.`);
    }
    takers.set(name, position);
  };
  for (const { rel, code, directives, functions, lineOf } of sources) {
    for (const f of functions) {
      const open = code.indexOf('(', f.start + code.slice(f.start).indexOf(f.name));
      noteTaker(f.name, callArguments(code, open), `${rel}:${lineOf(f.start)}`);
    }
    for (const text of directives.map(unfold)) {
      const m = /^\s*#\s*define\s+([A-Za-z_]\w*)\(([^)]*)\)/.exec(text);
      if (m) noteTaker(m[1], m[2].split(','), rel);
    }
  }
  let count = 0;
  const call = new RegExp(`\\b(${[...takers.keys()].join('|')})\\s*\\(`, 'g');
  for (const { rel, code, directives, functions, lineOf } of sources) {
    const texts = [{ text: code, at: offset => `${rel}:${lineOf(offset)}`, definitions: functions },
      ...directives.map(unfold).map(text => ({
        text: text.replace(/^\s*#\s*define\s+\w+\([^)]*\)/, ''),
        at: () => `${rel} (#define)`, definitions: [] }))];
    for (const { text, at, definitions } of texts) {
      for (const m of text.matchAll(/\bCAUSE_[A-Z0-9_]+\b/g)) {
        if (!declared.has(m[0])) fail(`${at(m.index)}: ${m[0]} is no declared write cause.`);
      }
      for (const m of text.matchAll(call)) {
        const open = m.index + m[0].length - 1;
        // A definition's or a prototype's own parameter list is no call.
        if (definitions.some(f => f.start <= m.index && open < code.indexOf('{', f.start))) {
          continue;
        }
        const prefix = text.slice(text.lastIndexOf('\n', m.index) + 1, m.index);
        if (PROTOTYPE_PREFIX_RE.test(prefix) && !/^\s*return\s*$/.test(prefix)) continue;
        const args = callArguments(text, open);
        const argument = args[takers.get(m[1])];
        count++;
        if (argument === undefined) {
          fail(`${at(m.index)}: ${m[1]} is called with no cause argument.`);
        } else if (!HANDED_CAUSE_RE.test(argument)
            && !/\bCAUSE_[A-Z0-9_]+\b/.test(argument)) {
          fail(`${at(m.index)}: ${m[1]}'s cause argument ${JSON.stringify(argument)} names no `
            + 'write cause and hands none through.');
        }
      }
    }
  }
  return count;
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

// --- The collector as a library ---

// The routine sites of `native/` (site -> [file:line, ...]). A site the collector cannot read
// halts, since the set it returns would then be short of it.
function nativeSites() {
  const unread = [];
  const sites = routineStores(nativeSources(), message => unread.push(message));
  if (unread.length) {
    throw new Error(`port_site_audit: ${unread.length} site(s) in native/ cannot be read: `
      + unread.join(' | '));
  }
  return sites;
}

function main() {
  const failures = [];
  const fail = message => failures.push(message);
  const list = process.argv.includes('--list');
  const index = reconstructionIndex();
  const sites = routineStores(nativeSources(), fail);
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
  const causes = causeArguments(nativeSources(), fail);
  console.log(`port_site_audit: ${sites.size} sites, ${resolved} resolved; ${causes} cause `
    + 'arguments.');
  if (failures.length) {
    for (const message of failures) console.error(`  FAIL ${message}`);
    console.error(`port_site_audit: ${failures.length} failure(s).`);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { nativeSites };
