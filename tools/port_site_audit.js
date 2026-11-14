#!/usr/bin/env node
'use strict';

// The engine ports' write-site check, run by `npm run citations`. Every record store an engine
// module makes goes through its recorder (`native/common/record_store.c`), and every value it
// traces is listed, with the site `<routine>@<build>:<address>`. A DOS site resolves when the
// reconstruction of `<routine>` in `Reference docs/DOS reconstructed/*.c` carries, inside that
// routine's definition, an address annotation for `<build>` naming `<address>`: a single address,
// or an address inside an annotated range.
//
// A Caster site (`<routine>@com2:<address>`, the module's files under native/caster/, whose unity
// build is native/caster/engine.c and whose one build's addresses are Caster.exe's virtual
// addresses) resolves when a reference document under `Reference docs/Caster binary/` has a line
// naming an extent `$<start>..$<end>` that holds the address beside the routine, every
// `_`-separated part of the C function's name standing there as a word (`Run_SETSTAT` on the line
// of `@Scripts@Run`'s `SETSTAT` arm), and that document annotates the address itself as a `$`
// literal (`$5968CC` and `$005968CC` name one address). Its stores' causes are the Caster header's
// (native/caster/caster_native.h).
//
// Every routine site in the DOS module's C files (nativeCFiles) is collected: each use of a site
// macro (`PUT`, `PUT_AT`,
// `PUT_WORD`, `TRACE_VALUE` and the macros built on them, such as `unitcalc.c`'s `ADD` and
// `OR_BITS`), and each direct `record_put` or `record_put_copy` naming `__func__`, inside a C
// function. Its site is
// that function's name, which the macros pass as `__func__`, and its address, for each build the
// module is compiled for whose `#if BUILD` arms include the store, and whose `#if BUILD` arms of
// `native/engine.c` include its file: a hexadecimal literal, the address in every build, or
// `AT(<131>, <160>, <com1>)`, each build's; `AT(<131>, <160>)` names no CoM 1 address, and does
// not compile in CoM 1's module (native/engine.c). The function must open its own
// routine frame (`ROUTINE()` or `ROUTINE_IF`), so that the site names the frame the recorder
// checks it against while tracing. An address of another form is a site this check cannot read,
// and fails. Each site must resolve. So must every engine site the click's admission names a
// refusal or an exchange by (DOS_CLICK_SITES, `Calculator/dos_sites.js`), in each build the
// module is compiled for.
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
// The DOS module's C files: those under native/ and its subdirectories but the Caster engine's
// unity build directory (native/caster/), as paths relative to native/ with `/` separators, sorted.
const CASTER_DIRECTORY = 'caster/';
const OTHER_ENGINE_DIRECTORIES = Object.freeze([CASTER_DIRECTORY]);
function nativeCFiles() {
  const files = [];
  (function walk(dir, prefix) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const sub = `${prefix}${entry.name}/`;
        if (!OTHER_ENGINE_DIRECTORIES.includes(sub)) walk(path.join(dir, entry.name), sub);
      }
      else if (entry.isFile() && entry.name.endsWith('.c')) files.push(`${prefix}${entry.name}`);
    }
  })(nativeDir, '');
  return files.sort();
}

// The build tokens a site names, and the token the reconstruction's annotations use for them.
const BUILD_ANNOTATION = Object.freeze({ mom131: '131', mom160: '160', com1: 'com1',
  com2: 'com2' });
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
// A comment with a 131 field and no 160 field, in text CP 1.60 compiles (`cp160`), annotates its
// 131 addresses for 160 too: CP 1.60 is a same-size in-place patch of 1.31, a 1.31 address reads
// the same place in it outside the overlays it relinked, and the diff pass gives every statement
// whose CP 1.60 bytes differ a 160 field or a `#if BUILD` arm (`AGENT_WORKFLOW.md`, *Diff pass*;
// `Reference docs/DOS reconstructed/F789.cp160-diff-map.md`).
function annotationsIn(commentText, cp160) {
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
  const fields = tokens.flatMap(token => token[1].split('/'));
  if (cp160 && fields.includes('131') && !fields.includes('160')) found[160].push(...found[131]);
  return found;
}

// --- `#if BUILD` arms ---

// The build tokens of the `#if BUILD == ...` branches (`native/engine.c`; the reconstruction's
// README, *One source, three builds*), their values, and the site build each names.
const BUILD_TOKENS = Object.freeze({ MOM131: 1, CP160: 2, COM1: 3 });
const SITE_BUILD = Object.freeze({ MOM131: 'mom131', CP160: 'mom160', COM1: 'com1',
  COM2: 'com2' });

// The value of the preprocessor condition `expression` with BUILD the build `token`: an
// expression of BUILD, the build tokens, `defined(BUILD)`, comparisons, `!`, `&&`, `||` and
// parentheses. Any other condition naming BUILD halts: the arms it would select are not read.
function buildCondition(expression, token, where) {
  const text = expression.replace(/\bdefined\s*\(\s*BUILD\s*\)/g, '1')
    .replace(/\bBUILD\b/g, String(BUILD_TOKENS[token]))
    .replace(/\b(MOM131|CP160|COM1)\b/g, name => String(BUILD_TOKENS[name]));
  if (!/^[\s\d()!=&|<>]*$/.test(text)) {
    throw new Error(`port_site_audit: ${where}: the condition ${JSON.stringify(expression)} is `
      + 'not a BUILD condition this check reads.');
  }
  return !!Function(`"use strict"; return (${text});`)();
}

// For each line of the blanked text `blanked` (comments and strings blanked), the builds of
// `tokens` whose compilation includes it, as a set: every line outside a `#if BUILD` conditional,
// and a line inside one of its arms for the builds whose arm it is. A conditional that does not
// name BUILD, such as an include guard, selects no build: each of its arms includes every build.
// `where` names the file.
function buildsByLine(blanked, tokens, where) {
  const lines = blanked.split('\n');
  const result = [];
  const stack = [];
  const active = () => new Set(tokens.filter(token => stack.every(frame => frame.arm.has(token))));
  for (let i = 0; i < lines.length; i++) {
    const at = `${where}:${i + 1}`;
    let line = lines[i];
    const first = i;
    while (/\\\s*$/.test(line) && i + 1 < lines.length) {
      line = line.replace(/\\\s*$/, ' ') + lines[++i];
    }
    const directive = /^\s*#\s*(if|ifdef|ifndef|elif|else|endif)\b(.*)$/.exec(line);
    if (directive) {
      const [, kind, rest] = directive;
      const names = /\bBUILD\b/.test(rest);
      if (kind === 'if' || kind === 'ifdef' || kind === 'ifndef') {
        // BUILD is defined in every build: `#ifdef BUILD` takes its arm and `#ifndef BUILD` none.
        const build = names;
        const arm = new Set(kind === 'ifndef' && names ? [] : tokens.filter(token =>
          kind !== 'if' || !build || buildCondition(rest, token, at)));
        stack.push({ build, arm, taken: new Set(arm) });
      } else if (kind === 'elif' || kind === 'else') {
        const frame = stack[stack.length - 1];
        if (!frame) throw new Error(`port_site_audit: ${at}: #${kind} outside a conditional.`);
        if (kind === 'elif' && names !== frame.build) {
          throw new Error(`port_site_audit: ${at}: an #elif mixes BUILD and other conditions.`);
        }
        const arm = !frame.build ? new Set(tokens) : new Set(tokens.filter(token =>
          !frame.taken.has(token) && (kind === 'else' || buildCondition(rest, token, at))));
        for (const token of arm) frame.taken.add(token);
        frame.arm = arm;
      } else if (!stack.pop()) {
        throw new Error(`port_site_audit: ${at}: #endif outside a conditional.`);
      }
    }
    for (let k = first; k <= i; k++) result.push(active());
  }
  if (stack.length) throw new Error(`port_site_audit: ${where}: an #if is never closed.`);
  return result;
}

// Every function definition in the reconstruction, by name: the annotations of its whole text,
// from its signature to its closing brace. A name defined more than once (a `#if BUILD` pair,
// of whole definitions or of signatures before one body) keeps the union.
function reconstructionIndex() {
  const index = new Map();
  for (const file of fs.readdirSync(reconstructionDir).filter(f => f.endsWith('.c'))) {
    const text = fs.readFileSync(path.join(reconstructionDir, file), 'utf8');
    const { blanked, comments } = blankC(text);
    const lineBuilds = buildsByLine(blanked, Object.keys(BUILD_TOKENS), file);
    const lineOf = lineIndexer(text);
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
        const found = annotationsIn(text.slice(s, e), lineBuilds[lineOf(s)].has('CP160'));
        for (const build of Object.keys(found)) entry.ranges[build].push(...found[build]);
      }
      index.set(name, entry);
    }
  }
  return index;
}

// The 0-based line of an offset into `text`.
function lineIndexer(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return offset => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= offset) low = mid; else high = mid - 1;
    }
    return low;
  };
}

// --- The native module: every routine store, attributed to the C function it stands in ---

// The recorder's store probe (native/probes.c), which the recorder's own check drives with a
// site no reconstruction annotates; no preparation reaches it.
const PROBE_FUNCTIONS = new Set(['Probe_Store', 'native_probe_store']);

// The module's C sources: every C file under native/ and its subdirectories (the generated header
// declares no store),
// with its preprocessor lines, continuations included, blanked out of the code the stores are
// read from, and listed apart. A line's builds are those whose arms include it and whose arms of
// the unity build's `#include` of its file include that (fileBuilds).
const DIRECTIVE_RE = /^[ \t]*#(?:[^\n]*\\\n)*[^\n]*/gm;
function nativeSources() {
  const included = fileBuilds();
  return nativeCFiles().map(file => {
    const text = fs.readFileSync(path.join(nativeDir, ...file.split('/')), 'utf8');
    const { blanked } = blankC(text);
    const directives = [...blanked.matchAll(DIRECTIVE_RE)].map(m => m[0]);
    const code = blanked.replace(DIRECTIVE_RE, line => line.replace(/[^\n]/g, ' '));
    const lineIndex = lineIndexer(text);
    const builds = included.get(file) || new Set(NATIVE_BUILDS);
    const lineBuilds = buildsByLine(blanked, NATIVE_BUILDS, `native/${file}`)
      .map(set => new Set([...set].filter(build => builds.has(build))));
    return { rel: `native/${file}`, text, code, directives, functions: cFunctions(code),
      lineOf: offset => lineIndex(offset) + 1, buildsAt: offset => lineBuilds[lineIndex(offset)] };
  });
}

// The builds whose module compiles each file the unity build (native/engine.c) includes: those
// whose `#if BUILD` arms include its `#include` line. A file it does not include is compiled by
// none.
function fileBuilds() {
  const rel = 'native/engine.c';
  const text = fs.readFileSync(path.join(nativeDir, 'engine.c'), 'utf8');
  const { blanked } = blankC(text);
  const lineBuilds = buildsByLine(blanked, NATIVE_BUILDS, rel);
  const builds = new Map();
  text.split('\n').forEach((line, i) => {
    const m = /^\s*#\s*include\s+"([^"]+\.c)"/.exec(line);
    if (m) builds.set(m[1], lineBuilds[i]);
  });
  for (const file of nativeCFiles().filter(f => f !== 'engine.c')) {
    if (!builds.has(file)) builds.set(file, new Set());
  }
  return builds;
}

// The builds the engine module is compiled for: each `build` DOS_ENGINE_BUILDS names
// (`Calculator/dos_module.js`).
const NATIVE_BUILDS = (() => {
  const text = fs.readFileSync(path.join(repoRoot, 'Calculator', 'dos_module.js'), 'utf8');
  const builds = [...new Set([...text.matchAll(/\bbuild:\s*'([A-Z0-9]+)'/g)].map(m => m[1]))];
  if (!builds.length || builds.some(build => !(build in BUILD_TOKENS))) {
    throw new Error(`port_site_audit: DOS_ENGINE_BUILDS names ${builds.join(', ') || 'no build'}, `
      + `not builds of ${Object.keys(BUILD_TOKENS).join(', ')}.`);
  }
  return Object.freeze(builds);
})();

// A site's address argument: a hexadecimal literal, the address in every build, or
// `AT(<131>, <160>, <com1>)` (native/engine.c), each build's; `AT(<131>, <160>)` names none
// for CoM 1.
const ADDRESS_LITERAL_RE = /^\(?\s*0x([0-9A-Fa-f]+)\s*\)?$/;
const ADDRESS_AT_RE = /^AT\(\s*0x([0-9A-Fa-f]+)\s*,\s*0x([0-9A-Fa-f]+)\s*(?:,\s*0x([0-9A-Fa-f]+)\s*)?\)$/;
function siteAddresses(address) {
  const literal = ADDRESS_LITERAL_RE.exec(address);
  if (literal) return { MOM131: literal[1], CP160: literal[1], COM1: literal[1], COM2: literal[1] };
  const at = ADDRESS_AT_RE.exec(address);
  if (at) return { MOM131: at[1], CP160: at[2], ...(at[3] ? { COM1: at[3] } : {}) };
  return null;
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

// The recorder's store functions a routine calls directly, each with the positions of its site
// and its address arguments (native/common/record_store.c).
const DIRECT_STORES = Object.freeze({ record_put: [4, 5], record_put_copy: [5, 6] });

// The routine sites of the module (site -> [file:line, ...]): each site macro's address, its last
// argument, and each direct store (DIRECT_STORES) naming `__func__`, its address argument, in the
// C function it stands in. `fail` is told of a site outside a function, one in a function that
// opens no routine frame of its own, and one whose address is no hexadecimal literal.
function routineStores(sources, fail) {
  const macros = storeMacros(sources, fail);
  const call = new RegExp(`\\b(${[...macros, ...Object.keys(DIRECT_STORES)].join('|')})\\s*\\(`,
    'g');
  const sites = new Map();
  for (const { rel, code, functions, lineOf, buildsAt: sourceBuildsAt } of sources) {
    for (const m of code.matchAll(call)) {
      const open = m.index + m[0].length - 1;
      const where = `${rel}:${lineOf(m.index)}`;
      const inside = functions.find(f => m.index > f.start && m.index < f.end);
      if (inside && (Object.hasOwn(DIRECT_STORES, inside.name)
        || PROBE_FUNCTIONS.has(inside.name))) continue;
      const args = callArguments(code, open);
      let address = args[args.length - 1];
      if (Object.hasOwn(DIRECT_STORES, m[1])) {
        // A direct store naming its caller's site (record_store) is that caller's site macro's.
        const [site, at] = DIRECT_STORES[m[1]];
        if (args[site] !== '__func__') continue;
        address = args[at];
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
      const addresses = siteAddresses(address);
      if (!addresses) {
        fail(`${where}: ${inside.name}'s ${m[1]} store names the address `
          + `${JSON.stringify(address)}, which is no hexadecimal literal or AT; its site `
          + 'cannot be read.');
        continue;
      }
      for (const build of sourceBuildsAt(m.index)) {
        if (!(build in addresses)) {
          fail(`${where}: ${inside.name}'s ${m[1]} store states no address for ${build}.`);
          continue;
        }
        const site = `${inside.name}@${SITE_BUILD[build]}:0x${addresses[build].toUpperCase()}`;
        if (!sites.has(site)) sites.set(site, []);
        sites.get(site).push(where);
      }
    }
  }
  return sites;
}

// --- The native module: the causes its stores state ---

// The causes the generated header `header` (under native/) declares (DOS_NATIVE_WRITE_CAUSES,
// CASTER_NATIVE_WRITE_CAUSES): every CAUSE_* enumerator.
function declaredCauses(headerFile) {
  const header = fs.readFileSync(path.join(nativeDir, ...headerFile.split('/')), 'utf8');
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
function causeArguments(sources, fail, headerFile = 'dos_native.h') {
  const declared = declaredCauses(headerFile);
  if (!declared.size) fail(`native/${headerFile} declares no write cause.`);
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

// --- The click's sites ---

// The engine sites the click's admission reports (DOS_NATIVE_SITES, `Calculator/dos_abi.js`,
// from DOS_CLICK_SITES, `Calculator/dos_sites.js`), which the card and the matrix name a refusal
// or an exchange by (site -> [where]): each code's label in each build the module is compiled
// for. `fail` is told of a code that names no label for one of those builds.
function clickSites(fail) {
  const { loadCalculatorContext, bindings } = require('./calculator_sources');
  const { DOS_NATIVE_SITES } = bindings(loadCalculatorContext(), ['DOS_NATIVE_SITES']);
  const sites = new Map();
  DOS_NATIVE_SITES.forEach(([name, labels]) => {
    if (!labels) return;
    const where = `DOS_CLICK_SITES ${name}`;
    for (const build of NATIVE_BUILDS) {
      const label = labels.find(text => SITE_RE.exec(text)?.[2] === SITE_BUILD[build]);
      if (!label) {
        fail(`${where}: names no site for ${SITE_BUILD[build]}.`);
        continue;
      }
      if (!sites.has(label)) sites.set(label, []);
      sites.get(label).push(where);
    }
  });
  return sites;
}

// --- The Caster module ---

// The Caster module's sources: the shared files under native/common/, whose macros its stores
// and causes are written with and which hold no site of their own, then the files under
// native/caster/ its unity build includes, each compiled for the one build, COM2.
function casterSources() {
  const common = nativeSources().filter(({ rel }) => rel.startsWith('native/common/'))
    .map(source => ({ ...source, buildsAt: () => new Set() }));
  return [...common, ...casterFiles()];
}
function casterFiles() {
  const dir = path.join(nativeDir, ...CASTER_DIRECTORY.split('/'));
  const unity = fs.readFileSync(path.join(dir, 'engine.c'), 'utf8');
  const included = new Set([...unity.matchAll(/^\s*#\s*include\s+"([^"/]+\.c)"/gm)].map(m => m[1]));
  return fs.readdirSync(dir).filter(file => file.endsWith('.c') && file !== 'engine.c').sort()
    .map(file => {
      const text = fs.readFileSync(path.join(dir, file), 'utf8');
      const { blanked } = blankC(text);
      const directives = [...blanked.matchAll(DIRECTIVE_RE)].map(m => m[0]);
      const code = blanked.replace(DIRECTIVE_RE, line => line.replace(/[^\n]/g, ' '));
      const lineIndex = lineIndexer(text);
      const builds = new Set(included.has(file) ? ['COM2'] : []);
      return { rel: `native/${CASTER_DIRECTORY}${file}`, text, code, directives,
        functions: cFunctions(code), lineOf: offset => lineIndex(offset) + 1, buildsAt: () => builds };
    });
}

// The Caster reference documents: for each, its lines and the addresses it annotates as `$`
// literals.
const CASTER_DOCS_DIR = path.join(repoRoot, 'Reference docs', 'Caster binary');
const CASTER_EXTENT_RE = /\$([0-9A-Fa-f]{5,8})\s*\.\.\s*\$([0-9A-Fa-f]{5,8})/g;
function casterDocuments() {
  return fs.readdirSync(CASTER_DOCS_DIR).filter(file => /\.(md|pas)$/.test(file)).sort()
    .map(file => {
      const text = fs.readFileSync(path.join(CASTER_DOCS_DIR, file), 'utf8');
      const annotated = new Set([...text.matchAll(/\$([0-9A-Fa-f]{5,8})\b/g)]
        .map(m => parseInt(m[1], 16)));
      return { file, lines: text.split('\n'), annotated };
    });
}

// The documents in which the site `routine` at `address` resolves.
function casterSiteFiles(documents, routine, address) {
  const parts = routine.split('_').filter(Boolean);
  const words = parts.map(part => new RegExp(`(^|[^A-Za-z0-9_])${part}($|[^A-Za-z0-9_])`));
  return documents.filter(({ lines, annotated }) => annotated.has(address)
    && lines.some(line => words.every(word => word.test(line))
      && [...line.matchAll(CASTER_EXTENT_RE)].some(m => address >= parseInt(m[1], 16)
        && address < parseInt(m[2], 16)))).map(({ file }) => file);
}

// --- The collector as a library ---

// The routine sites of `native/` (site -> [file:line, ...]). A site the collector cannot read
// halts, since the set it returns would then be short of it.
function nativeSites() {
  const unread = [];
  const sites = routineStores([...nativeSources(), ...casterSources()],
    message => unread.push(message));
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
  const clicks = clickSites(fail);
  const casterStores = routineStores(casterSources(), fail);
  const documents = casterDocuments();
  let resolved = 0;
  for (const [site, where] of [...casterStores].sort()) {
    const [, routine, , address] = SITE_RE.exec(site);
    if (!casterSiteFiles(documents, routine, parseInt(address, 16)).length) {
      fail(`${where.join(', ')}: ${site}: no document under Reference docs/Caster binary/ names `
        + `an extent holding ${address} beside ${routine} and annotates that address.`);
      continue;
    }
    resolved++;
    if (list) console.log(`${site}  ${where.join(', ')}`);
  }
  for (const [site, where] of [...sites, ...clicks].sort()) {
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
  const causes = causeArguments(nativeSources(), fail)
    + causeArguments(casterSources(), fail, `${CASTER_DIRECTORY}caster_native.h`);
  console.log(`port_site_audit: ${sites.size} DOS and ${casterStores.size} Caster store sites and `
    + `${clicks.size} click sites, ${resolved} resolved; ${causes} cause arguments.`);
  if (failures.length) {
    for (const message of failures) console.error(`  FAIL ${message}`);
    console.error(`port_site_audit: ${failures.length} failure(s).`);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { nativeSites };
