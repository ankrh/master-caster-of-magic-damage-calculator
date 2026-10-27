'use strict';

// The Node loader of the calculator sources. The <script src="Calculator/..."> tags in index.html
// are the single home for the calculator's file list and load order; Node has no DOM, so it reads
// the same tags out of the file. Every throw below exists so a manifest that stopped parsing is
// loud instead of empty: a run over a short list still reports green.
//
// Browser consumers do not need this module: ui_matrix.js queries the same tags through the DOM.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repoRoot = path.resolve(__dirname, '..');

const SCRIPT_TAG = /<script\s+src="(Calculator\/[^"]+)"([^>]*)>/g;

function readIndex() {
  return fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
}

// The `gameVersion` select: its options in document order and the one a fresh page has selected.
function versionSelect() {
  const select = /<select id="gameVersion">([\s\S]*?)<\/select>/.exec(readIndex());
  if (!select) throw new Error('calculator_sources: no <select id="gameVersion"> in index.html');
  const versions = [...select[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  if (!versions.length) throw new Error('calculator_sources: the gameVersion select has no options');
  const selected = /<option value="([^"]+)"\s+selected>/.exec(select[1]);
  if (!selected) {
    throw new Error('calculator_sources: no <option ... selected> in the gameVersion select; '
      + 'the starting version is what a Node walk of the corpus has to begin from.');
  }
  return { versions, selected: selected[1] };
}

// The versions the page offers, and the one a fresh page starts on.
const gameVersions = () => versionSelect().versions;
const defaultSelectedVersion = () => versionSelect().selected;

let cached = null;

function readManifest() {
  const entries = [];
  for (const [, file, attributes] of readIndex().matchAll(SCRIPT_TAG)) {
    const scope = /\bdata-scope="([^"]*)"/.exec(attributes);
    if (!scope || !['core', 'page', 'worker'].includes(scope[1])) {
      throw new Error(`calculatorSources: ${file} needs data-scope="core", "page" or "worker" in index.html`);
    }
    if (entries.some(entry => entry.file === file)) {
      throw new Error(`calculatorSources: ${file} is listed twice in index.html`);
    }
    if (!fs.existsSync(path.join(repoRoot, ...file.split('/')))) {
      throw new Error(`calculatorSources: index.html lists ${file}, which does not exist`);
    }
    entries.push({ file, scope: scope[1] });
  }
  if (!entries.length) {
    throw new Error('calculatorSources: no <script src="Calculator/..."> tags in index.html');
  }

  // Every Calculator/*.js is loaded by the page; there is no unlisted-source exemption, so a new
  // file that reaches only some consumers cannot exist.
  const listed = new Set(entries.map(entry => entry.file));
  for (const entry of fs.readdirSync(path.join(repoRoot, 'Calculator'), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const file = `Calculator/${entry.name}`;
    if (!listed.has(file)) {
      throw new Error(`calculatorSources: ${file} exists but is in no index.html <script> tag`);
    }
  }

  const select = scope => entries.filter(entry => entry.scope === scope).map(entry => entry.file);
  const manifest = {
    all: entries.map(entry => entry.file),
    core: select('core'),
    page: select('page'),
    // Loaded only by the matrix worker or the frame standing in for one (`matrixFrameWorker`),
    // after the core sources; the page does not execute it.
    worker: select('worker'),
  };
  if (!manifest.core.length || !manifest.page.length) {
    throw new Error('calculatorSources: index.html lists no data-scope="core" or no "page" source');
  }
  return manifest;
}

// Load order matters, so the lists stay in document order.
function calculatorSources() {
  if (!cached) cached = readManifest();
  return cached;
}

// The preset fixtures are data-scope="page" because the page is their only shipped consumer, but
// they are plain data and need no DOM. Selected by name — the `presets*.js` parts and
// `test_tree.js` — so a new part file added to the manifest is picked up without a second list.
const FIXTURE_SOURCE = /^Calculator\/(presets[^/]*|test_tree)\.js$/;

function presetFixtureSources() {
  const fixtures = calculatorSources().page.filter(file => FIXTURE_SOURCE.test(file));
  if (!fixtures.includes('Calculator/test_tree.js') || fixtures.length < 2) {
    throw new Error('presetFixtureSources: index.html lists no preset fixture sources');
  }
  return fixtures;
}

// An expression evaluated in a realm: a context from `loadCalculatorContext`, or `globalThis` for
// the process's own. A source's top-level `const` is a global *lexical* binding, not a property of
// the global object, so it is reached through the realm's evaluator rather than read off it.
function evalInContext(realm, expression, filename = 'calculator_sources expression') {
  return realm === globalThis
    ? vm.runInThisContext(expression, { filename })
    : vm.runInContext(expression, realm, { filename });
}

// The named bindings of a realm as one object. A name the sources do not define halts.
function bindings(realm, names) {
  return evalInContext(realm, `({ ${names.join(', ')} })`, 'calculator_sources bindings');
}

// `filename` is set so a throw inside a source reports that source.
function runSources(realm, files) {
  for (const file of files) {
    evalInContext(realm, fs.readFileSync(path.join(repoRoot, ...file.split('/')), 'utf8'), file);
  }
}

// The headless calculator realm: the `core` sources in manifest order, then the preset fixtures
// when `fixtures` is set, then the named `page` sources, each of which must be one.
//
// The realm is a `vm` context whose global is an ordinary object (`DONT_CONTEXTIFY`). A
// contextified sandbox's global is an interceptor, whose property lookups leave V8's fast path,
// and the calculation is nothing but such lookups: the corpus evaluates several times slower in
// one. `performance` is the engine module's deadline clock (`nativeEngineImports`, `native_module.js`),
// as the page's and the worker's realms have it; `globals` adds what a page source reads, such as
// a stub `document`.
//
// `into: globalThis` runs the same files into the process's own realm instead, for a harness that
// stubs the page around them there.
function loadCalculatorContext({ fixtures = false, page = [], globals = {}, into = null } = {}) {
  const { page: pageSources } = calculatorSources();
  for (const file of page) {
    if (!pageSources.includes(file)) {
      throw new Error(`loadCalculatorContext: ${file} is not a data-scope="page" source in index.html`);
    }
  }
  const realm = into || vm.createContext(vm.constants.DONT_CONTEXTIFY);
  if (!into) Object.assign(realm, { console, performance });
  Object.assign(realm, globals);
  runSources(realm, [...calculatorSources().core, ...(fixtures ? presetFixtureSources() : []), ...page]);
  return realm;
}

module.exports = {
  bindings, calculatorSources, defaultSelectedVersion, evalInContext, gameVersions,
  loadCalculatorContext, presetFixtureSources, repoRoot,
};
