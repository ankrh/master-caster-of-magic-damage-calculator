// Shared helpers for the Playwright UI suite.
const { expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// The gameVersion <option> list in index.html is the authoritative set of versions — one the
// dropdown does not offer cannot be selected. Read it instead of restating it here, so a
// version added or renamed there is covered automatically.
//
// A hardcoded copy can only fail in the direction that looks fine: miss a version and the
// suite silently tests fewer of them while still reporting green. Hence the throws below —
// returning an empty list would generate zero tests and pass.
//
// Synchronous on purpose: Playwright collects tests at module load, before any page exists,
// so this cannot read the list out of a live DOM.
function allGameVersions() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const select = html.match(/<select id="gameVersion">([\s\S]*?)<\/select>/);
  if (!select) throw new Error('helpers.gameVersions: no <select id="gameVersion"> in index.html');
  const versions = [...select[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
  if (!versions.length) throw new Error('helpers.gameVersions: gameVersion select has no <option> values');
  return versions;
}

// Scope is explicit and checked in both test generation and fixture selection.
const requestedVersion = process.env.UI_TEST_VERSION;
if (!requestedVersion || (requestedVersion !== 'all' && !allGameVersions().includes(requestedVersion))) {
  throw new Error('Set UI_TEST_VERSION to a gameVersion option (or all when all versions are authorized).');
}
function gameVersions() {
  return requestedVersion === 'all' ? allGameVersions() : [requestedVersion];
}
function versionEnabled(version) { return gameVersions().includes(version); }
if (!versionEnabled(require('../tools/calculator_sources').defaultSelectedVersion())) {
  throw new Error('UI_TEST_VERSION must include the page startup version; other versions may not execute even during setup.');
}
function scopedPresetNames(fixtures) {
  const vm = require('vm');
  const context = require('../tools/preset_derivation_inputs').loadPresetContext();
  const corpus = fixtures || vm.runInContext('PRESETS', context);
  const mapped = vm.runInContext('presetVersionsFromTestTree(TEST_TREE)', context);
  const fallback = require('../tools/calculator_sources').defaultSelectedVersion();
  return Object.keys(corpus).filter(name => versionEnabled(corpus[name].version || mapped[name] || fallback));
}

// Guard the execution boundary as well as test enumeration: direct page.evaluate loops,
// preset application and matrix cells must not silently execute another rule set.
async function installVersionScope(page) {
  const install = versions => {
    const activate = () => {
      const original = window.dosCreatePreparationContext;
      if (!original || original.uiVersionGuard) return;
      const guarded = function(a, b, globals, ...rest) {
        if (!versions.includes(globals.version)) {
          throw new Error('UI version scope violation: ' + globals.version);
        }
        return original(a, b, globals, ...rest);
      };
      guarded.uiVersionGuard = true;
      window.dosCreatePreparationContext = guarded;
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activate);
    else activate();
  };
  await page.addInitScript(install, gameVersions());
  await page.evaluate(install, gameVersions());
}

// Budget for the readiness wait, deliberately short of the 30 s test timeout so the
// diagnosis below has room to run and be reported. `page.goto` resolves on `load` and every
// calculator source is a classic blocking script, so a healthy load satisfies the predicate
// the moment `goto` returns: measured worst case is ~350 ms, and ~2 s with six cores busy.
const PAGE_READY_TIMEOUT_MS = 15_000;

// Answer "why is window.collectState missing?" before the failure is reported. Left as a
// bare timeout the symptom is undiagnosable after the fact — F155 spent a full round on one
// occurrence and could not name the cause, because Playwright cleans error-context.md on the
// next invocation and the dev server's log cannot show a request it never accepted. The
// predicate can only be false if a script did not execute, so what is worth knowing is which
// fetch failed, what the page reported, and whether the renderer is answering at all.
async function pageLoadDiagnosis(page, { errors, failedRequests, responseCount }) {
  const limited = (promise, label) => Promise.race([
    promise.catch(err => `unavailable (${String(err).split('\n')[0]})`),
    new Promise(resolve => setTimeout(() => resolve(`unavailable (${label} did not return)`), 4000)),
  ]);
  const state = await limited(page.evaluate(() => ({
    readyState: document.readyState,
    collectState: typeof window.collectState,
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
      () => typeof window.collectState === 'function', undefined,
      { timeout: PAGE_READY_TIMEOUT_MS });
  } catch (err) {
    throw new Error(
      `openCalculator: window.collectState never appeared within ${PAGE_READY_TIMEOUT_MS} ms.\n`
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
  const unsupported = await page.evaluate(() => {
    const click = readCardClick();
    return click.supported ? null : click.unsupported;
  });
  expect(unsupported, `${label}: the engine port does not execute this click, so it renders no `
    + 'result to check').toBeNull();
}

// Set an input/select value the way a user would, so the app's input/change
// listeners fire and state/recalc updates.
async function setValue(page, id, value) {
  if (id === 'gameVersion' && !versionEnabled(value)) throw new Error('Version outside UI_TEST_VERSION: ' + value);
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    if (!el) throw new Error('no element #' + id);
    if (el.type === 'checkbox') el.checked = !!value;
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, value]);
}

module.exports = {
  openCalculator, expectNoConsoleErrors, expectClickExecuted, setValue, gameVersions, versionEnabled, scopedPresetNames, installVersionScope,
};
