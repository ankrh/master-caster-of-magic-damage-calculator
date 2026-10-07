// INSTRUMENT: feature-ablation measurements and pending inputs. Read by fixture authors adjudicating vacuity findings.
'use strict';

// Preset vacuity sweep — the feature-ablation harness (F61).
//
// Why it exists: a green PRESETS suite proves the expectations still hold, not that any preset
// still exercises the rule its name claims. A preset is a regression test only if its expected
// result changes when the feature is removed. This runs that control for every preset: remove one
// configured feature at a time, re-measure, and record whether the number moved.
//
// It drives the browser: applyPreset() drives the real controls and the rendered averages are read
// back out, so the DOM and calcKey layers are inside the measurement. Ablated variants are
// registered under one throwaway PRESETS key and applied through that same path, so an ablation
// run and a suite run differ only in the fixture. Node never reconstructs the calculation.
//
// Server and browser configuration come from playwright.config.js so there is one home for both.
//
// Usage:
//   node tools/preset_vacuity_sweep.js [--out report.json] [--only <substring>] [--limit N]
//                                      [--keys key1,key2] [--interactions]
//                                      [--structural-only] [--no-cap-lift]
//
// The exit code is 0 for a completed sweep; findings are reported, not asserted. This is a
// diagnostic sweep, not a suite: it is deliberately not wired into `npm test`.

const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const { loadPresetContext } = require('./calculator_sources');
const { evalInContext } = require('./unit_checks/assertions');

// Browser dependencies are loaded only for the numerical sweep.
let playwrightConfig;
let BASE_URL;

// --- Shared vocabulary -------------------------------------------------------------------
// camelCase preset keys are the only machine-readable statement of what a preset claims to test,
// so the sweep binds a feature to a preset by tokenising both and looking for the feature's tokens
// as a contiguous run inside the key's. `fireImmunityAfterArmorPiercing` names `fireImmunity` and
// `armorPiercing`; it does not name `illusion`.
function camelTokens(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function containsRun(haystack, needle) {
  if (!needle.length || needle.length > haystack.length) return false;
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    let hit = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) { hit = false; break; }
    }
    if (hit) return true;
  }
  return false;
}

// --- The fixture's own verdict -----------------------------------------------------------
// A preset whose claim is an exclusion ("Fire Immunity does NOT apply to thrown") is expected to be
// ablation-inert: removing the ability changes nothing, and that is the assertion. Arithmetic
// cannot tell such a preset from a broken one, and neither can wording -- the regex this replaced
// was measured wrong on 6 of a 12-preset sample, missing every genuine absence claim in it.
//
// So the fixture says. `vacuity` is a flat map from one of this sweep's own findings to the reason
// an adjudicator settled it: the key is either a preset-level bucket name (`no-ablatable-feature`,
// `every-feature-inert`, `name-binds-nothing`) or the candidate id of an inert named feature
// (`a.ability.longRange`, `a.unitType=hero`, `combat.chaosSurge`). A declared finding is cleared
// and not reported; an undeclared one is reported as before. A bare candidate id clears only the
// two findings that say the feature moves nothing; `roster-shadowed` and `hp-cap-hides` name a
// defect rather than a deliberate absence and are cleared only in full, as `declarationKeyFor`
// below sets out.
//
// It fails loud in both directions. A newly inert feature has no declaration, so it surfaces. A
// declaration that no longer matches any finding is reported as `stale-declaration`, so a fixture
// cannot go on claiming to have settled something the sweep has stopped seeing.
const PRESET_LEVEL_BUCKETS = new Set([
  'no-ablatable-feature', 'every-feature-inert', 'name-binds-nothing',
]);

function readVacuityDeclaration(key, preset) {
  const declared = preset.vacuity;
  if (declared === undefined) return {};
  if (declared === null || typeof declared !== 'object' || Array.isArray(declared)) {
    throw new Error(`preset_vacuity_sweep: preset '${key}' has a 'vacuity' that is not an object.`);
  }
  for (const [finding, reason] of Object.entries(declared)) {
    if (typeof reason !== 'string' || !reason.trim()) {
      throw new Error(
        `preset_vacuity_sweep: preset '${key}' declares '${finding}' with no reason. `
        + `Every 'vacuity' entry states why the finding is settled.`);
    }
  }
  return declared;
}

// The finding a declaration key would have to name to clear this bucket. Preset-level buckets are
// their own name.
//
// `named-feature-inert` is cleared by the bare candidate id: the named feature moves no number
// at this measured operating point. Pending comparisons cannot settle or stale a declaration.
//
// `roster-shadowed` and `hp-cap-hides` are not that claim. The first says the ability is written
// and then overwritten before the calculation ever sees it; the second says the HP-lift control
// moved the number. They require separate adjudication, so each is cleared only by a declaration
// naming it in full, and a reason written about arithmetic inertness cannot silence one that
// appears later.
const INERTNESS_BUCKETS = ['named-feature-inert'];

function declarationKeyFor(bucket) {
  if (PRESET_LEVEL_BUCKETS.has(bucket)) return bucket;
  for (const prefix of INERTNESS_BUCKETS) {
    if (bucket.startsWith(`${prefix}:`)) return bucket.slice(prefix.length + 1);
  }
  return bucket;
}

// --- Structural detectors (no browser) ---------------------------------------------------
// Two vacuity modes leave a mark in the fixture data itself, so they are cheaper to read than to
// measure, and they name the reason where the ablation run only reports "inert".

// Mode 4's group-level symptom. A version-difference subgroup exists to show that two engines
// answer differently; if every member expects the same pair of numbers, the group demonstrates
// nothing about versions whatever the arithmetic does.
function versionDifferenceGroups(presets, tree) {
  const findings = [];
  for (const group of tree) {
    if (!/version differ/i.test(group.name || '')) continue;
    for (const sub of group.subs || []) {
      const members = (sub.keys || []).filter(key => presets[key] && presets[key].expected);
      if (members.length < 2) continue;
      const signature = key => {
        const e = presets[key].expected;
        return `${e.dmgToA == null ? 'null' : e.dmgToA}/${e.dmgToB == null ? 'null' : e.dmgToB}`;
      };
      const distinct = new Set(members.map(signature));
      if (distinct.size === 1) {
        findings.push({ group: group.name, sub: sub.name, keys: members, expectation: [...distinct][0] });
      }
    }
  }
  return findings;
}

// A roster-selected side takes its abilities from the roster; applyPreset reapplies only the
// enchantment-source entries (`applyPresetEnchantmentOverlay`, `card_state.js`). Any other
// ability the preset lists for that side is written and then overwritten, so it never reaches
// the calculation at all.
function rosterShadowedAbilities(presets, enchantmentKeys) {
  const findings = [];
  for (const [key, preset] of Object.entries(presets)) {
    for (const side of ['a', 'b']) {
      if (!preset[`${side}UnitName`]) continue;
      const abilities = (preset[side] && preset[side].abilities) || {};
      const shadowed = Object.keys(abilities).filter(name => !enchantmentKeys.has(name));
      if (shadowed.length) findings.push({ key, side, unit: preset[`${side}UnitName`], shadowed });
    }
  }
  return findings;
}

// Mode 2's structural symptom: an expectation that has reached the defender's whole hit-point
// pool cannot distinguish the true total from any larger one. This is a filter for reading, not a
// verdict — the cap-lift pass below measures sensitivity to a larger HP pool.
function expectationsAtHpCap(presets, presetDefaults) {
  const findings = [];
  for (const [key, preset] of Object.entries(presets)) {
    if (!preset.expected) continue;
    for (const [side, other] of [['b', 'dmgToB'], ['a', 'dmgToA']]) {
      const unit = preset[side] || {};
      if (preset[`${side}UnitName`]) continue;      // roster HP is not in the fixture
      const figs = unit.figs == null ? Number(presetDefaults.figs) : Number(unit.figs);
      const hp = unit.hp == null ? Number(presetDefaults.hp) : Number(unit.hp);
      const damage = unit.dmg == null ? Number(presetDefaults.dmg) : Number(unit.dmg);
      const pool = figs * hp - damage;
      const expected = preset.expected[other];
      if (expected != null && pool > 0 && expected >= pool - 1e-9) {
        findings.push({ key, side, expected, pool });
      }
    }
  }
  return findings;
}

// --- The in-page ablation harness --------------------------------------------------------
// Everything below the `page.evaluate` boundary runs in the calculator page and may only use page
// globals. It is installed once and then called per preset so progress can be streamed and one
// slow preset cannot time out the whole run.
function installSweep() {
  const PROBE_KEY = '__vacuitySweepProbe__';

  // Defaults a feature is ablated *to*. A value equal to its default is not a feature the preset
  // configured, so it is not a candidate.
  const TOP_DEFAULTS = {
    trueLight: false, darkness: false, wallOfFire: false, warpReality: false,
    chaosConjunction: false, hurricane: false, poxHost: false,
    chaosSurge: 0, chaosSurgeHeld: false, nodeAura: 'none',
    cityWalls: 'none',
    wallOfDarkness: false, strategicDefender: 'b', realmWard: 'none', spellWard: 'none',
    heavenlyLight: false, cloudOfShadow: false, blazingEyes: 0,
    eternalNight: undefined,
  };
  const UNIT_FIELD_DEFAULTS = {
    weapon: UNIT_DEFAULTS.weapon, armor: UNIT_DEFAULTS.armor,
    level: UNIT_DEFAULTS.level, cityPosition: UNIT_DEFAULTS.cityPosition,
    unitType: UNIT_DEFAULTS.unitType, specialUnit: 'none', race: DEFAULT_BASE_RACE,
  };
  // Both race defaults, because a card states its race in either place: the flat `race` field a
  // legacy fixture uses, and the `identity.baseRace` an R8 one does. F308 retired `''` from both
  // — ablating a race to it would now halt at `statedBaseRace` rather than produce an inert card.
  const IDENTITY_DEFAULTS = {
    isHero: false, baseFantastic: false, baseRace: DEFAULT_BASE_RACE, specialUnit: 'none' };

  const uiDefs = abilityUiDefs();
  const abilityLabels = {};
  const enchantmentKeys = new Set();
  for (const def of uiDefs) {
    // A control's label in the first version that offers it (`controlLabel`, `ability_gating.js`).
    const label = ENGINE_VERSIONS.map(version => controlLabel(def, version)).find(Boolean) || '';
    if (!abilityLabels[def.key]) abilityLabels[def.key] = label;
    if (def.uiKey) abilityLabels[def.uiKey] = label;
    if (def.source === 'enchantment') {
      enchantmentKeys.add(def.key);
      enchantmentKeys.add(cardStateAbilityUiKey(def));
    }
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function resolveVersion(key) {
    return PRESETS[key].version || PRESET_VERSIONS[key] || document.getElementById('gameVersion').value;
  }

  function readMeasurement() {
    const panels = ['distA', 'distB'].map(id =>
      document.querySelector(`#${id} .dist-header .avg`));
    if (panels.every(Boolean)) {
      const averages = panels.map(panel => Number(panel.textContent));
      if (!averages.every(Number.isFinite)) {
        throw new Error('vacuity sweep: result panels contain non-numerical averages');
      }
      return { status: 'measured', averages };
    }
    const reasons = [...document.querySelectorAll('#breakdownGrid .unsupported-click li')]
      .map(item => item.textContent.trim());
    if (panels.every(panel => !panel) && reasons.length) {
      return { status: 'pending', reasons };
    }
    throw new Error('vacuity sweep: neither total averages nor pending reasons are rendered');
  }

  // Every measurement goes through applyPreset, the same entry point runTests uses.
  function measureKey(key) {
    applyPreset(key);
    return readMeasurement();
  }

  function measureFixture(fixture) {
    // A variant, not an authored fixture. `applyPreset` asserts that a fixture's stated
    // `rangedCheck: true` is the one the page kept (`assertPresetRangedMode`, ui_state.js), and an
    // ablation is exactly the operation that can invalidate it: remove the feature that makes the
    // attacker's Ranged attack live and the control is withdrawn, which is a delta the sweep is
    // here to measure rather than a fixture defect. The exemption is stated here, by the caller,
    // because a fixture that could state it would be authorising itself. The authored presets go
    // through `measureKey` and do take the assertion.
    PRESETS[PROBE_KEY] = fixture;
    try {
      applyPreset(PROBE_KEY, { origin: 'ablation-probe' });
      return readMeasurement();
    } finally {
      delete PRESETS[PROBE_KEY];
    }
  }

  function moved(before, after) {
    if (before.status !== 'measured' || after.status !== 'measured') {
      return { moved: null, delta: null };
    }
    const delta = Math.max(...before.averages.map((value, side) =>
      Math.abs(value - after.averages[side])));
    return { moved: delta > 0.0005, delta: +delta.toFixed(4) };
  }

  // The features a preset configures, each with the terms its preset key could name it by.
  function candidates(key) {
    const preset = PRESETS[key];
    const list = [];
    for (const side of ['a', 'b']) {
      const unit = preset[side];
      if (!unit) continue;
      const roster = !!preset[`${side}UnitName`];
      for (const name of Object.keys(unit.abilities || {})) {
        const defs = uiDefs.filter(def => def.key === name || cardStateAbilityUiKey(def) === name);
        if (!roster && defs.length && defs.every(def =>
          abilityControlValueRoundTrip(def, unit.abilities[name], 'vacuity sweep')
          === abilityControlValueRoundTrip(def, undefined, 'vacuity sweep'))) continue;
        list.push({
          id: `${side}.ability.${name}`, kind: 'ability', side, name,
          terms: [name, abilityLabels[name] || ''].filter(Boolean),
          // A roster side reapplies only enchantment-source entries, so anything else is inert
          // before a single number is computed.
          rosterShadowed: roster && !enchantmentKeys.has(name),
        });
      }
      for (const [name, enabled] of Object.entries(unit.dosSpecial?.flags || {})) {
        if (!enabled) continue;
        list.push({
          id: `${side}.dosSpecial.${name}`, kind: 'dosSpecialFlag', side, name,
          terms: [name, abilityLabels[name] || ''].filter(Boolean),
          rosterShadowed: false,
        });
      }
      const gazeTerms = {
        gaze_stoning: ['stoningGaze'],
        gaze_death: ['deathGaze'],
        gaze_multiple: ['stoningGaze', 'deathGaze', 'doomGaze'],
      }[unit.rtbType];
      const specialTerms = [
        ...(gazeTerms || []),
        ...Object.entries(unit.dosSpecial?.flags || {}).filter(([, enabled]) => enabled)
          .map(([name]) => name),
      ];
      if (unit.dosSpecial?.magnitude && specialTerms.length) {
        list.push({
          id: `${side}.dosSpecial.magnitude`, kind: 'dosSpecialMagnitude', side,
          terms: specialTerms,
          rosterShadowed: false,
        });
      }
      for (const field of Object.keys(UNIT_FIELD_DEFAULTS)) {
        // Explicit identity owns these fields; legacy spellings cannot ablate it.
        if (unit.identity && ['unitType', 'specialUnit', 'race'].includes(field)) continue;
        const value = unit[field];
        if (value === undefined || value === UNIT_FIELD_DEFAULTS[field]) continue;
        list.push({
          id: `${side}.${field}=${value}`, kind: 'unitField', side, field, value,
          terms: [field, String(value)],
        });
      }
      const identity = unit.identity;
      if (identity && typeof identity === 'object') {
        for (const field of Object.keys(IDENTITY_DEFAULTS)) {
          const value = identity[field];
          if (value === undefined || value === IDENTITY_DEFAULTS[field]) continue;
          list.push({
            id: `${side}.identity.${field}=${value}`, kind: 'identity', side, field, value,
            terms: [field, String(value), value === true ? field : ''].filter(Boolean),
          });
        }
      }
    }
    for (const field of Object.keys(TOP_DEFAULTS)) {
      const value = preset[field];
      if (value === undefined || value === null || value === TOP_DEFAULTS[field]) continue;
      if (field === 'chaosSurge' && !Number(value)) continue;
      list.push({ id: `combat.${field}`, kind: 'combat', field, value, terms: [field, String(value)] });
    }
    return list;
  }

  function ablate(preset, candidate) {
    const fixture = clone(preset);
    if (candidate.kind === 'ability') {
      delete fixture[candidate.side].abilities[candidate.name];
    } else if (candidate.kind === 'dosSpecialFlag') {
      fixture[candidate.side].dosSpecial.flags[candidate.name] = false;
    } else if (candidate.kind === 'dosSpecialMagnitude') {
      fixture[candidate.side].dosSpecial.magnitude = 0;
    } else if (candidate.kind === 'unitField') {
      fixture[candidate.side][candidate.field] = UNIT_FIELD_DEFAULTS[candidate.field];
    } else if (candidate.kind === 'identity') {
      fixture[candidate.side].identity[candidate.field] = IDENTITY_DEFAULTS[candidate.field];
    } else {
      delete fixture[candidate.field];
    }
    return fixture;
  }

  // Raise custom HP within each card's offered range. HP also changes figure survival and
  // HP-based riders, so a freed ablation suggests a cap-sensitive operating point; it does not
  // prove that clipping alone hid the feature. Roster stats remain the roster's own.
  function liftCap(preset) {
    const fixture = clone(preset);
    const changes = [];
    for (const side of ['a', 'b']) {
      if (preset[`${side}UnitName`]) continue;
      fixture[side] ||= {};
      const input = document.getElementById(`${side}HP`);
      const maximum = Number(input.max);
      if (!input.max || !Number.isInteger(maximum) || maximum < 1) {
        throw new Error(`vacuity sweep: ${side}HP offers no positive integer maximum`);
      }
      const before = Number(fixture[side].hp ?? UNIT_DEFAULTS.hp);
      if (before >= maximum) continue;
      fixture[side].hp = maximum;
      changes.push({ side, before, after: maximum });
    }
    return { fixture, changes };
  }

  function sweepPreset(key, options) {
    const preset = PRESETS[key];
    const fixture = clone(preset);
    fixture.version = resolveVersion(key);
    // The authored fixture retains the ranged-mode assertion; only variants are probes.
    const baseline = measureKey(key);
    const list = candidates(key);
    const results = [];
    for (const candidate of list) {
      const after = measureFixture(ablate(fixture, candidate));
      const verdict = moved(baseline, after);
      results.push({
        ...candidate,
        before: baseline, after, live: verdict.moved, delta: verdict.delta,
      });
    }
    // Mode 5's control, for the presets whose claim is an *ordering*. Ablation cannot remove an
    // ordering, but it can measure whether one could ever be observed: with both effects on, each
    // alone, and neither, the interaction term is
    //   both - onlyA - onlyB + neither.
    // Zero means the effects compose additively at this measurement point. A non-zero term
    // measures interaction, not order dependence: neither result by itself proves whether
    // reversing the effects would change the output.
    let interactions = null;
    if (options && options.interactions && list.length >= 2 && list.length <= 4) {
      interactions = [];
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const neither = measureFixture(ablate(ablate(fixture, list[i]), list[j]));
          const onlyB = results[i].after;   // list[i] removed
          const onlyA = results[j].after;   // list[j] removed
          const measured = [baseline, onlyA, onlyB, neither]
            .every(value => value.status === 'measured');
          const term = measured ? [0, 1].map(side =>
            +(baseline.averages[side] - onlyA.averages[side] - onlyB.averages[side]
              + neither.averages[side]).toFixed(4)) : null;
          interactions.push({
            pair: [list[i].id, list[j].id], both: baseline, onlyA, onlyB, neither, term,
            additive: measured ? Math.max(Math.abs(term[0]), Math.abs(term[1])) < 0.0005 : null,
          });
        }
      }
    }

    let capLift = null;
    const inert = results.filter(r => r.live === false);
    if (options && options.capLift && inert.length) {
      const lifted = liftCap(fixture);
      capLift = { changes: lifted.changes, baseline: null, freed: [], candidates: [] };
      if (lifted.changes.length) {
        const liftedBaseline = measureFixture(lifted.fixture);
        capLift.baseline = liftedBaseline;
        for (const candidate of inert) {
          const after = measureFixture(ablate(lifted.fixture, candidate));
          const verdict = moved(liftedBaseline, after);
          const entry = { id: candidate.id, before: liftedBaseline, after,
            live: verdict.moved, delta: verdict.delta };
          capLift.candidates.push(entry);
          if (verdict.moved === true) capLift.freed.push(entry);
        }
      }
    }
    return { key, version: fixture.version, baseline, candidates: results, capLift, interactions };
  }

  // Pass 1 reproduces runTests exactly: applyPreset(key) in PRESETS order, no probe fixtures in
  // between, so a disagreement with `expected` here is a suite failure and not a sweep artefact.
  function measureBaselines(keys) {
    return keys.map(key => ({ key, measured: measureKey(key) }));
  }

  window.__vacuitySweep = { sweepPreset, measureBaselines };
  return Object.keys(PRESETS).length;
}

// --- Server and browser ------------------------------------------------------------------
async function serverIsUp() {
  try {
    const res = await fetch(`${BASE_URL}/index.html`);
    return res.ok;
  } catch (err) {
    return false;
  }
}

async function waitForServer(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await serverIsUp()) return true;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  return false;
}

// The server is started through a shell, so `child` is the shell and the Python server is its
// grandchild. `child.kill()` reaps only the shell: the server survives, holds the port, and the
// next Playwright run dies with "http://127.0.0.1:8080/ is already used". Kill the whole tree.
// A launcher that has already exited must not be signalled: on a sweep that runs for minutes the
// operating system is free to reuse its pid, and taskkill /T would then take down an unrelated
// process tree. `startServer` marks the launcher as it exits.
function stopServer(child) {
  if (!child || child.exitedAlready) return;
  if (process.platform === 'win32' && child.pid) {
    try {
      execFileSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
      return;
    } catch (_) { /* already gone, or taskkill unavailable — fall through */ }
  }
  try {
    // `detached: true` below puts the shell and its children in one process group.
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL');
    else child.kill('SIGKILL');
  } catch (_) { /* already gone */ }
}

// Cleanup must also run when the process leaves without unwinding the `finally` below: an
// uncaught throw before the try block, or Ctrl+C part-way through a sweep that takes minutes.
let activeServer = null;
let cleanupInstalled = false;
function installCleanup() {
  if (cleanupInstalled) return;
  cleanupInstalled = true;
  const release = () => { stopServer(activeServer); activeServer = null; };
  process.on('exit', release);
  // 128 + signal number, the conventional status for a signal-terminated process.
  const STATUS = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129, SIGBREAK: 149 };
  for (const [signal, status] of Object.entries(STATUS)) {
    process.on(signal, () => { release(); process.exit(status); });
  }
}

async function startServer() {
  if (await serverIsUp()) return null;
  const child = spawn(playwrightConfig.webServer.command, {
    shell: true, stdio: 'ignore', detached: process.platform !== 'win32',
  });
  child.on('exit', () => { child.exitedAlready = true; });
  child.on('error', () => { child.exitedAlready = true; });
  installCleanup();
  activeServer = child;
  if (!await waitForServer(playwrightConfig.webServer.timeout || 15000)) {
    stopServer(child);
    activeServer = null;
    throw new Error(`preset_vacuity_sweep: no server at ${BASE_URL}`);
  }
  if (child.exitedAlready) {
    // Our launcher died (usually: another checkout already holds the port) and the server that
    // answered is somebody else's. It is not ours to kill.
    activeServer = null;
    return null;
  }
  return child;
}

function releaseServer(child) {
  stopServer(child);
  if (activeServer === child) activeServer = null;
}

// --- Reporting ---------------------------------------------------------------------------
function classify(key, preset, sweep, version) {
  if (sweep.baseline.status === 'pending') {
    return { key, version, buckets: [], cleared: [], named: [],
      candidates: sweep.candidates.length, pending: true };
  }
  const keyTokens = camelTokens(key);
  const named = [];
  for (const candidate of sweep.candidates) {
    const isNamed = candidate.terms.some(term => containsRun(keyTokens, camelTokens(term)));
    if (isNamed) named.push(candidate);
  }
  const freed = new Set((sweep.capLift ? sweep.capLift.freed : []).map(entry => entry.id));
  const allInert = sweep.candidates.every(candidate => candidate.live === false);
  const namedInert = named.filter(candidate => candidate.live === false);
  const buckets = [];

  if (!sweep.candidates.length) buckets.push('no-ablatable-feature');
  else if (allInert) buckets.push('every-feature-inert');
  if (named.length === 0 && sweep.candidates.length) buckets.push('name-binds-nothing');

  for (const candidate of namedInert) {
    if (candidate.rosterShadowed) buckets.push(`roster-shadowed:${candidate.id}`);
    else if (freed.has(candidate.id)) buckets.push(`hp-cap-hides:${candidate.id}`);
    else buckets.push(`named-feature-inert:${candidate.id}`);
  }

  // The fixture's verdict, applied last: a declared finding is settled and drops out, an
  // undeclared one stands, and a declaration nothing matched is itself a finding.
  const declared = readVacuityDeclaration(key, preset);
  const matched = new Set();
  const open = [];
  for (const bucket of buckets) {
    const declarationKey = declarationKeyFor(bucket);
    if (Object.prototype.hasOwnProperty.call(declared, declarationKey)) matched.add(declarationKey);
    else open.push(bucket);
  }
  const complete = sweep.candidates.every(candidate => candidate.live !== null)
    && sweep.capLift?.baseline?.status !== 'pending'
    && (sweep.capLift?.candidates || []).every(candidate => candidate.live !== null);
  for (const finding of Object.keys(declared)) {
    if (finding.startsWith('hp-cap-hides:') && !sweep.capLift?.baseline) continue;
    if (complete && !matched.has(finding)) open.push(`stale-declaration:${finding}`);
  }

  return {
    key, version, buckets: open, cleared: [...matched],
    named: named.map(c => c.id), candidates: sweep.candidates.length,
    incomplete: sweep.candidates.some(candidate => candidate.live === null),
  };
}

function pendingMeasurements(baselines, sweeps) {
  const pending = [];
  const add = (key, stage, measurement, candidate) => {
    if (measurement?.status === 'pending') {
      pending.push({ key, stage, ...(candidate ? { candidate } : {}), reasons: measurement.reasons });
    }
  };
  for (const entry of baselines) add(entry.key, 'baseline', entry.measured);
  for (const sweep of sweeps) {
    for (const candidate of sweep.candidates) add(sweep.key, 'ablation', candidate.after, candidate.id);
    for (const interaction of sweep.interactions || []) {
      add(sweep.key, 'interaction-neither', interaction.neither, interaction.pair.join(' + '));
    }
    if (sweep.capLift) {
      add(sweep.key, 'cap-lift-baseline', sweep.capLift.baseline);
      for (const candidate of sweep.capLift.candidates) {
        add(sweep.key, 'cap-lift-ablation', candidate.after, candidate.id);
      }
    }
  }
  return pending;
}

function parseArgs(argv) {
  const options = {
    out: null, only: null, keys: null, limit: 0,
    structuralOnly: false, capLift: true, interactions: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') options.out = argv[++i];
    else if (arg === '--only') options.only = argv[++i];
    else if (arg === '--keys') options.keys = argv[++i].split(',').map(part => part.trim()).filter(Boolean);
    else if (arg === '--interactions') options.interactions = true;
    else if (arg === '--limit') options.limit = Number(argv[++i]);
    else if (arg === '--structural-only') options.structuralOnly = true;
    else if (arg === '--no-cap-lift') options.capLift = false;
    else throw new Error(`preset_vacuity_sweep: unknown argument ${arg}`);
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  const context = loadPresetContext();
  const presets = evalInContext(context, 'PRESETS');
  const tree = evalInContext(context, 'TEST_TREE');
  const enchantmentDefs = evalInContext(context, 'ENCHANTMENT_DEFS');
  const enchantmentKeys = new Set(enchantmentDefs.flatMap(def => [def.key, def.uiKey || def.key]));
  const presetDefaults = evalInContext(context, 'UNIT_DEFAULTS');

  const structural = {
    versionDifferenceGroupsWithOneExpectation: versionDifferenceGroups(presets, tree),
    rosterShadowedAbilities: rosterShadowedAbilities(presets, enchantmentKeys),
    expectationsAtHpCap: expectationsAtHpCap(presets, presetDefaults),
  };

  console.log('--- structural detectors ---');
  console.log(`version-difference subgroups whose members share one expectation: ${structural.versionDifferenceGroupsWithOneExpectation.length}`);
  for (const finding of structural.versionDifferenceGroupsWithOneExpectation) {
    console.log(`  ${finding.group} / ${finding.sub}: ${finding.expectation} for ${finding.keys.join(', ')}`);
  }
  console.log(`roster-selected sides carrying non-enchantment abilities: ${structural.rosterShadowedAbilities.length}`);
  for (const finding of structural.rosterShadowedAbilities) {
    console.log(`  ${finding.key} [${finding.side}=${finding.unit}]: ${finding.shadowed.join(', ')}`);
  }
  console.log(`expectations at or above the target's hit-point pool: ${structural.expectationsAtHpCap.length}`);

  if (options.structuralOnly) {
    if (options.out) fs.writeFileSync(options.out, JSON.stringify({ structural }, null, 2));
    return;
  }

  let keys = Object.keys(presets);
  if (options.keys) {
    const missing = options.keys.filter(key => !presets[key]);
    if (missing.length) throw new Error(`preset_vacuity_sweep: no such preset(s) ${missing.join(', ')}`);
    keys = options.keys;
  }
  if (options.only) keys = keys.filter(key => key.includes(options.only));
  if (options.limit) keys = keys.slice(0, options.limit);

  const { chromium } = require('@playwright/test');
  playwrightConfig = require('../playwright.config.js');
  BASE_URL = playwrightConfig.use.baseURL;
  const server = await startServer();
  const consoleErrors = [];
  let report;
  let browser = null;
  try {
    // Inside the try: a launch failure must still release the server.
    browser = await chromium.launch({
      channel: playwrightConfig.use.channel, headless: playwrightConfig.use.headless !== false,
    });
    const page = await browser.newPage();
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', error => consoleErrors.push(String(error)));
    await page.route('**://plausible.io/**', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await page.goto(`${BASE_URL}/index.html`);
    await page.waitForFunction(() => window.calculatorReady === true);
    const total = await page.evaluate(installSweep);

    // Pass 1 — the suite's own numbers, measured the way runTests measures them.
    const baselines = await page.evaluate(list => window.__vacuitySweep.measureBaselines(list), keys);
    const baselineMismatches = [];
    for (const entry of baselines) {
      if (entry.measured.status === 'pending') continue;
      const expected = presets[entry.key].expected || {};
      const errA = expected.dmgToA == null ? 0 : Math.abs(entry.measured.averages[0] - expected.dmgToA);
      const errB = expected.dmgToB == null ? 0 : Math.abs(entry.measured.averages[1] - expected.dmgToB);
      if (!(errA < 0.002 && errB < 0.002)) {
        baselineMismatches.push({ key: entry.key, measured: entry.measured, expected });
      }
    }

    // Pass 2 — one ablation run per configured feature, plus pass 3's cap-lift control for the
    // ones that came back inert.
    const sweeps = [];
    let done = 0;
    for (const key of keys) {
      sweeps.push(await page.evaluate(
        ([presetKey, opts]) => window.__vacuitySweep.sweepPreset(presetKey, opts),
        [key, { capLift: options.capLift, interactions: options.interactions }]));
      if (++done % 100 === 0) process.stderr.write(`  swept ${done}/${keys.length}\n`);
    }

    // Inertness is observed at a measured operating point. No absence of a live
    // sample establishes that a version has not implemented the feature.
    const classified = sweeps.map(sweep => classify(
      sweep.key, presets[sweep.key], sweep,
      sweep.version));

    report = {
      swept: keys.length, totalPresets: total, structural, baselineMismatches, baselines,
      pending: pendingMeasurements(baselines, sweeps),
      findings: classified.filter(entry => entry.buckets.length),
      sweeps,
    };

    const byBucket = new Map();
    for (const entry of report.findings) {
      for (const bucket of entry.buckets) {
        const name = bucket.split(':')[0];
        if (!byBucket.has(name)) byBucket.set(name, []);
        byBucket.get(name).push(`${entry.key} [${entry.version}] ${bucket.slice(name.length + 1)}`.trim());
      }
    }
    console.log('\n--- ablation sweep ---');
    console.log(`presets swept: ${keys.length} of ${total}`);
    console.log(`measured baselines: ${baselines.filter(entry => entry.measured.status === 'measured').length}`);
    console.log(`pending measurements: ${report.pending.length}`);
    for (const entry of report.pending) {
      console.log(`  ${entry.key} [${entry.stage}${entry.candidate ? `: ${entry.candidate}` : ''}]: ${entry.reasons.join('; ')}`);
    }
    if (options.capLift) {
      console.log('HP-lift findings are diagnostic: HP also changes figure survival and HP-based riders.');
    }
    console.log(`baseline disagreements with the stored expectation: ${baselineMismatches.length}`);
    for (const mismatch of baselineMismatches) {
      console.log(`  ${mismatch.key}: measured ${mismatch.measured.averages.join('/')} expected ${mismatch.expected.dmgToA}/${mismatch.expected.dmgToB}`);
    }
    for (const [bucket, entries] of [...byBucket].sort((x, y) => y[1].length - x[1].length)) {
      console.log(`\n${bucket}: ${entries.length}`);
      for (const entry of entries) console.log(`  ${entry}`);
    }
    if (options.interactions) {
      const additive = [];
      for (const sweep of sweeps) {
        for (const pair of sweep.interactions || []) {
          if (pair.additive) additive.push(`${sweep.key}: ${pair.pair.join(' + ')} compose additively (interaction 0)`);
        }
      }
      console.log(`\nadditive feature pairs at the measured operating point: ${additive.length}`);
      for (const entry of additive) console.log(`  ${entry}`);
    }
    if (consoleErrors.length) {
      console.log(`\npage console errors during the sweep: ${consoleErrors.length}`);
      for (const error of consoleErrors.slice(0, 20)) console.log(`  ${error}`);
    }
  } finally {
    // Nested, so the server is released even if closing Chromium throws — but a close failure
    // still surfaces rather than being swallowed into a green run.
    try {
      if (browser) await browser.close();
    } finally {
      releaseServer(server);
    }
  }

  if (options.out && report) fs.writeFileSync(options.out, JSON.stringify(report, null, 2));
}

main().catch(error => {
  console.error(error.stack || String(error));
  process.exit(1);
});
