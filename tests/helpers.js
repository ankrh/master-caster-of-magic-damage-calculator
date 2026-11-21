// Shared helpers for the Playwright UI suite.
const { expect } = require('@playwright/test');

// The gameVersion <option> list in index.html is the authoritative set of versions, read from the
// file (`tools/calculator_sources.js`) because Playwright collects tests at module load, before
// any page exists.
const {
  defaultSelectedVersion, evalInContext, gameVersions: allGameVersions, loadCalculatorContext,
} = require('../tools/calculator_sources');

// Scope is explicit and checked in both test generation and fixture selection: one gameVersion
// option, a comma-separated list of them, or `all` when all versions are authorized.
const requestedScope = process.env.UI_TEST_VERSION;
const requestedVersions = requestedScope === 'all' ? allGameVersions()
  : (requestedScope || '').split(',').map(v => v.trim());
if (!requestedScope || requestedVersions.some(v => !allGameVersions().includes(v))
    || new Set(requestedVersions).size !== requestedVersions.length) {
  throw new Error('Set UI_TEST_VERSION to a gameVersion option, a comma-separated list of distinct '
    + 'options, or all when all versions are authorized.');
}
function gameVersions() {
  return allGameVersions().filter(v => requestedVersions.includes(v));
}
function versionEnabled(version) { return gameVersions().includes(version); }
// The selected versions the engine port executes on the page: those with a support table
// (`DOS_SUPPORT_TABLES`, `dos_translate.js`; `CASTER_SUPPORT_TABLES`, `caster_translate.js`) whose
// preparations the page publishes (`casterPagePublishes`). A test that computes a click or reads
// its traces runs once for each.
const coreContext = loadCalculatorContext();
const supportedVersions = evalInContext(coreContext,
  '[...Object.keys(DOS_SUPPORT_TABLES), ...Object.keys(CASTER_SUPPORT_TABLES).filter(casterPagePublishes)]');
function portedVersions() {
  return gameVersions().filter(v => supportedVersions.includes(v));
}
// The engine serving each version (`nativeEngineOf`, `native_module.js`): 'dos', 'caster' or null.
const versionEngines = evalInContext(coreContext,
  `Object.fromEntries(${JSON.stringify(allGameVersions())}.map(v => [v, nativeEngineOf(v)]))`);
function versionEngine(version) {
  if (!Object.hasOwn(versionEngines, version)) throw new Error('Unknown version: ' + version);
  return versionEngines[version];
}
if (!versionEnabled(defaultSelectedVersion())) {
  throw new Error('UI_TEST_VERSION must include the page startup version; other versions may not execute even during setup.');
}
function scopedPresetNames(fixtures) {
  const corpus = fixtures || evalInContext(loadCalculatorContext({ fixtures: true }), 'PRESETS');
  return Object.keys(corpus).filter(name => versionEnabled(corpus[name].version));
}

// Guard the execution boundary as well as test enumeration: direct page.evaluate loops,
// preset application and matrix cells must not silently execute another rule set.
async function installVersionScope(page) {
  const install = versions => {
    // Every engine's preparation context is created through its routine of that name
    // (`dosCreatePreparationContext`, `casterCreatePreparationContext`) or through the page's
    // dispatch (`engineRoutines`, `engines.js`).
    const activate = () => {
      for (const name of ['dosCreatePreparationContext', 'casterCreatePreparationContext']) {
        const original = window[name];
        if (!original || original.uiVersionGuard) continue;
        const guarded = function(a, b, globals, ...rest) {
          if (!versions.includes(globals.version)) {
            throw new Error('UI version scope violation: ' + globals.version);
          }
          return original(a, b, globals, ...rest);
        };
        guarded.uiVersionGuard = true;
        window[name] = guarded;
      }
      const dispatch = window.engineRoutines;
      if (dispatch && !dispatch.uiVersionGuard) {
        const guarded = function(version, ...rest) {
          if (!versions.includes(version)) throw new Error('UI version scope violation: ' + version);
          return dispatch(version, ...rest);
        };
        guarded.uiVersionGuard = true;
        window.engineRoutines = guarded;
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activate);
    else activate();
  };
  await page.addInitScript(install, gameVersions());
  await page.evaluate(install, gameVersions());
}

// Budget for the readiness wait, deliberately short of the 30 s test timeout so the
// diagnosis below has room to run and be reported. `page.goto` resolves on `load`; the page is
// ready once it has compiled and instantiated the engine module and applied its state
// (`window.calculatorReady`, `ui.js`).
const PAGE_READY_TIMEOUT_MS = 15_000;

// Answer "why is the page not ready?" before the failure is reported. Left as a
// bare timeout the symptom is undiagnosable after the fact, because Playwright cleans
// error-context.md on the next invocation and the dev server's log cannot show a request it never accepted. The
// predicate stays false if a script did not execute or the engine module did not load, so what
// is worth knowing is which fetch failed, what the page reported, and whether the renderer is
// answering at all.
async function pageLoadDiagnosis(page, { errors, failedRequests, responseCount }) {
  const limited = (promise, label) => Promise.race([
    promise.catch(err => `unavailable (${String(err).split('\n')[0]})`),
    new Promise(resolve => setTimeout(() => resolve(`unavailable (${label} did not return)`), 4000)),
  ]);
  const state = await limited(page.evaluate(() => ({
    readyState: document.readyState,
    collectState: typeof window.collectState,
    calculatorReady: window.calculatorReady,
    href: location.href,
    scripts: document.scripts.length,
  })), 'page.evaluate');
  // A live requestAnimationFrame separates a renderer that is merely missing the script from
  // one that is wedged or throttled and cannot run the wait's poller in the first place.
  const raf = await limited(page.evaluate(() => new Promise((resolve) => {
    const timer = setTimeout(() => resolve('stalled (no frame in 2 s)'), 2000);
    requestAnimationFrame(() => { clearTimeout(timer); resolve('alive'); });
  })), 'requestAnimationFrame probe');
  return [
    `page: ${JSON.stringify(state)}`,
    `requestAnimationFrame: ${JSON.stringify(raf)}`,
    `responses received: ${responseCount}`,
    `failed requests: ${failedRequests.length ? failedRequests.join('; ') : 'none'}`,
    `console errors: ${errors.length ? errors.join('; ') : 'none'}`,
  ].join('\n');
}

// Navigate to the calculator with a clean slate and console-error tracking.
// - Blocks the Plausible analytics script so test runs don't pollute stats.
// - Clears localStorage on every navigation so persisted state can't leak
//   between tests (share-link hashes still take precedence and work normally).
// - Returns an array that accumulates console errors and page crashes; call
//   expectNoConsoleErrors(errors) at the end of the test.
async function openCalculator(page, path = '/') {
  const errors = [];
  const failedRequests = [];
  let responseCount = 0;
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('requestfailed', (req) => {
    failedRequests.push(`${req.url()} :: ${(req.failure() || {}).errorText}`);
  });
  page.on('response', () => { responseCount += 1; });
  // Stub (not abort) the analytics script: aborting logs a console error,
  // which would trip expectNoConsoleErrors.
  await page.route('**://plausible.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
  });
  await installVersionScope(page);
  await page.goto(path);
  try {
    await page.waitForFunction(
      () => window.calculatorReady === true, undefined,
      { timeout: PAGE_READY_TIMEOUT_MS });
  } catch (err) {
    throw new Error(
      `openCalculator: the page was not ready within ${PAGE_READY_TIMEOUT_MS} ms.\n`
      + await pageLoadDiagnosis(page, { errors, failedRequests, responseCount }));
  }
  expect(gameVersions(), 'the loaded page stays within the selected UI version scope')
    .toContain(await page.locator('#gameVersion').inputValue());
  return errors;
}

function expectNoConsoleErrors(errors) {
  expect(errors, 'no console errors or page crashes during the test').toEqual([]);
}

// The page's current click is one the engine port executes. A click it does not execute renders
// no distribution, phase row or rider panel (`renderUnsupportedClick`, `ui.js`), so a check that
// reads any of those would otherwise fail on their absence without naming why. `label` names the
// fixture or edit that set the card up.
async function expectClickExecuted(page, label) {
  const unsupported = await page.evaluate(async () => {
    const click = await readCardClick();
    return click.supported ? null
      : [...click.unsupported, ...click.invalid.map(statement => statement.reason)];
  });
  expect(unsupported, `${label}: the engine port does not execute this click, so it renders no `
    + 'result to check').toBeNull();
}

// Set an input/select value the way a user would, so the app's input/change
// listeners fire and state/recalc updates, and wait until the page has rendered its card
// (`readCardClick`), which the page computes in its worker.
async function setValue(page, id, value) {
  if (id === 'gameVersion' && !versionEnabled(value)) throw new Error('Version outside UI_TEST_VERSION: ' + value);
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) throw new Error('no element #' + id);
    if (el.type === 'checkbox') el.checked = !!value;
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return readCardClick().then(() => undefined);
  }, [id, value]);
}

module.exports = {
  openCalculator, expectNoConsoleErrors, expectClickExecuted, setValue, gameVersions, versionEnabled, portedVersions, versionEngine, scopedPresetNames, installVersionScope,
};
