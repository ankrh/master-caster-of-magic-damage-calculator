// --- Version scopes and the attack-specific step runner ---
//
// Two things the combat readers share. First, the engine versions and their named sets, with the
// family predicates every module asks (`isMoMVersion` and the rest) and the resolution-time
// scope table. Second, the ordered step runner the attack-specific sequences run on: the
// effective resistance and effective defense lists in `combat_effects.js`, each a list of steps
// over a disposable copy of a unit, with the trace the rider chains are projected from.
//
// The ported engine routines (`dos_unitcalc.js`, `dos_combat.js`) write the records through `put`
// rather than through these steps. What remains here is what the combat readers run on until they
// read the ported attack routines (TASKS F408).
//
// No DOM dependencies; loaded before the combat_*.js sources.

// Returned by a step's apply() to stop the sequence. `EffectiveDefense` step 2 needs it
// (Illusion against a defender without Illusion Immunity returns immediately, so no
// later bonus or immunity applies).
const HALT = Object.freeze({ halt: true });

// --- Engine versions ---

const ENGINE_VERSIONS = Object.freeze([
  'mom_1.31', 'mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9',
]);

// Named version sets. Every set names its exact members: family labels alone are not a scope.
const SCOPE_DOS = Object.freeze(['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']);
const SCOPE_MOM = Object.freeze(['mom_1.31', 'mom_cp_1.60.00']);
const SCOPE_MOM_1_31 = Object.freeze(['mom_1.31']);
const SCOPE_MOM_CP = Object.freeze(['mom_cp_1.60.00']);
const SCOPE_COM1 = Object.freeze(['com_6.08']);
const SCOPE_COM_PLUS = Object.freeze(['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']);
const SCOPE_MODERN = Object.freeze(['com2_1.05.11', 'com2_warlord_1.5.12.9']);
const SCOPE_WARLORD = Object.freeze(['com2_warlord_1.5.12.9']);

// Family readers share the exact-member vocabulary used by step scopes. Validate first so an
// unknown version cannot turn a family check into a silent false and take the wrong engine arm.
function versionInScope(version, scope) {
  if (!ENGINE_VERSIONS.includes(version)) {
    throw new Error(`unknown engine version ${String(version)}; expected one of ${ENGINE_VERSIONS.join(', ')}`);
  }
  return scope.includes(version);
}

function isDOSVersion(version) { return versionInScope(version, SCOPE_DOS); }
function isMoMVersion(version) { return versionInScope(version, SCOPE_MOM); }
function isMoM131Version(version) { return versionInScope(version, SCOPE_MOM_1_31); }
function isMoMCPVersion(version) { return versionInScope(version, SCOPE_MOM_CP); }
function isCoM1Version(version) { return versionInScope(version, SCOPE_COM1); }
function isCoMPlusVersion(version) { return versionInScope(version, SCOPE_COM_PLUS); }
function isModernVersion(version) { return versionInScope(version, SCOPE_MODERN); }
function isWarlordVersion(version) { return versionInScope(version, SCOPE_WARLORD); }

// --- The attack-specific steps' version scopes ---
//
// Keyed `phase:id`. Scope is an upper bound on applicability, not a firing condition: inside
// its scope a step still asks `when` whether this unit fires it; outside it the engine has no
// such step and it must not run.
const STEP_VERSION_SCOPES = Object.freeze({
  'attackSpecific:effectiveDefense:armorPiercing': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:base': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:bless': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:elementalArmor': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:illusion': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:immunities': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:largeShield': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:resistElements': SCOPE_MODERN,
  'attackSpecific:effectiveDefense:weaponImmunity': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:base': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:bless': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:charmed': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:magicImmunity': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:resistElements': SCOPE_MODERN,
  'attackSpecific:effectiveResistance:resistMagic': SCOPE_MODERN,
  'attackSpecific:dosEffectiveDefense:armorPiercing': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:base': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:bless': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:defenseSpecial': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:elementalArmor': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:illusion': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:immunityMask': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:largeShield': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:magicImmunity': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:resistElements': SCOPE_DOS,
  'attackSpecific:dosEffectiveDefense:righteousness': SCOPE_MOM,
  'attackSpecific:dosEffectiveDefense:weaponImmunityBonus': SCOPE_COM1,
  'attackSpecific:dosEffectiveDefense:weaponImmunityFloor': SCOPE_MOM,
  'attackSpecific:dosEffectiveDefense:weaponImmunityMark': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:base': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:bless': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:charmed': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:elementalArmor': SCOPE_MOM,
  'attackSpecific:dosEffectiveResistance:resistElements': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:magicImmunity': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:resistMagic': SCOPE_DOS,
  'attackSpecific:dosEffectiveResistance:righteousness': SCOPE_MOM,
  // The per-rider resistance queries (F223). The scope of a rider-query step is the engine
  // family whose list holds it; whether this unit carries the rider is the step's `when`, read
  // off values `touchKeyInVersion` has already scoped.
  'attackSpecific:touchRiderResistance:lifeRider': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:stoningTouch': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:deathTouch': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:lifeSteal': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:destruction': SCOPE_MODERN,
  'attackSpecific:touchRiderResistance:poison': SCOPE_MODERN,
  'attackSpecific:fearRiderResistance:fear': SCOPE_MODERN,
  'attackSpecific:gazeKillResistance:deathGaze': SCOPE_MODERN,
  'attackSpecific:gazeKillResistance:stoningGaze': SCOPE_MODERN,
  'attackSpecific:dosTouchRiderResistance:lifeRider': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:stoningTouch': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:deathTouch': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:lifeSteal': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:destruction': SCOPE_DOS,
  'attackSpecific:dosTouchRiderResistance:poison': SCOPE_DOS,
  'attackSpecific:dosFearRiderResistance:fear': SCOPE_DOS,
  'attackSpecific:dosGazeKillResistance:stoningGaze': SCOPE_DOS,
  'attackSpecific:dosGazeKillResistance:deathGaze': SCOPE_DOS,
});

// --- Resolution-time reads (F130) ---
//
// An effect implemented purely in combat resolution has no step, so its version scope lives
// here, keyed `resolution:<id>` where `<id>` is the formula id whose `PROVENANCE versions=`
// backs it. The DOS engines repurpose enchantment bits between builds, so one bit is two named
// effects: `0x00200000` guards Eldritch Weapon in both MoM builds and Mystic Surge in CoM 1;
// `0x00000004` is Berserk in MoM and Blood Lust in CoM 1
// (`Reference docs/DOS reconstructed/R6.1a.evidence.md`, guard-mask table).
const COMBAT_VERSION_SCOPES = Object.freeze({
  'resolution:blazingMarchMagicWeapon': SCOPE_COM1,
  'resolution:bloodLustMeleeAttack': SCOPE_COM_PLUS,
  'resolution:dispelEvilTouchRider': SCOPE_MOM,
  'resolution:eldritchWeaponEligibility': SCOPE_MOM,
  'resolution:exorciseTouchRider': SCOPE_COM_PLUS,
  'resolution:mysticSurge': SCOPE_COM_PLUS,
  'resolution:rageEffectiveAttack': SCOPE_WARLORD,
  'resolution:rulerOfUnderworldEligibility': SCOPE_MODERN,
});

// Throws on an unknown id rather than defaulting to "applies everywhere".
function combatEffectInVersion(id, version) {
  const scope = COMBAT_VERSION_SCOPES[id];
  if (!scope) {
    throw new Error(`combatEffectInVersion: '${id}' has no COMBAT_VERSION_SCOPES entry. `
      + 'Add it with the versions its PROVENANCE names.');
  }
  if (!version) {
    throw new Error(`combatEffectInVersion: '${id}' needs a version; got ${JSON.stringify(version)}.`);
  }
  return scope.includes(version);
}

function stepVersionScopeKey(step) {
  return `${step && step.phase}:${step && step.id}`;
}

// The canonical scope of one step. Throws rather than defaulting: a step with no entry has no
// classification.
function stepVersionScope(step) {
  if (!step || typeof step.id !== 'string') throw new Error('stepVersionScope: step has no id');
  const scope = STEP_VERSION_SCOPES[stepVersionScopeKey(step)];
  if (!scope) throw new Error(`step ${stepVersionScopeKey(step)} has no canonical version scope`);
  return scope;
}

function assertSequenceVersionScope(steps, version, label) {
  const outside = (steps || []).filter(step => !stepVersionScope(step).includes(version))
    .map(stepVersionScopeKey);
  if (outside.length > 0) {
    throw new Error(`${label || 'sequence'} runs steps outside their version scope in ${version}: `
      + outside.join(', '));
  }
  return steps;
}

// --- The step runner ---

// Development switch for the write check. Off in normal use; the test suites turn it on.
let statStepDebug = false;
function setStatStepDebug(on) { statStepDebug = !!on; }
function statStepDebugEnabled() { return statStepDebug; }

// A step:
//   id          stable identifier, unique within a sequence; names the trace entry
//   phase       'attackSpecific'
//   writes      the fields the step may write; the trace and the write check read it
//   sourceId / sourceLabel  optional presentation identity for the write's game source
//   when(unit, ctx)   optional predicate
//   apply(unit, ctx)  mutates `unit`; return HALT to stop the sequence
function statStep(step) {
  if (!statStepDebug) return step;
  if (!step || typeof step.apply !== 'function') {
    throw new Error(`statStep: ${step && step.id} has no apply()`);
  }
  if (step.phase !== 'attackSpecific') {
    throw new Error(`statStep: ${step.id} has phase ${step.phase}; only attack-specific steps run here`);
  }
  if (!Array.isArray(step.writes) || step.writes.length === 0) {
    throw new Error(`statStep: ${step.id} declares no writes`);
  }
  return step;
}

// List order is execution order. With `ctx.trace` each applied step that changed a declared
// field appends one event.
function runStatSteps(steps, unit, ctx) {
  const context = ctx || {};
  const trace = context.trace;
  const validate = statStepDebug;
  if (validate) {
    const seen = new Set();
    for (const step of steps) {
      const key = stepVersionScopeKey(step);
      if (seen.has(key)) throw new Error(`step ${key} is declared twice in one sequence`);
      seen.add(key);
    }
  }
  for (let order = 0; order < steps.length; order++) {
    const step = steps[order];
    if (step.when && !step.when(unit, context)) continue;
    const before = (trace || validate) ? { ...unit } : null;
    const result = step.apply(unit, context);
    if (validate) assertStepWrites(step, before, unit);
    if (trace) recordStepTrace(trace, step, before, unit, order);
    if (result === HALT) break;
  }
  return unit;
}

// A step that writes a field it did not declare under-reports in the trace.
function assertStepWrites(step, before, unit) {
  const declared = new Set(step.writes);
  const fields = new Set([...Object.keys(before), ...Object.keys(unit)]);
  for (const field of fields) {
    if (before[field] === unit[field] || declared.has(field)) continue;
    throw new Error(`step ${step.id} wrote undeclared field ${field} (${before[field]} -> ${unit[field]})`);
  }
}

function traceSourceForStep(step) {
  const id = step.sourceId || step.id;
  return { id, label: step.sourceLabel || id };
}

function recordStepTrace(trace, step, before, unit, order) {
  const changes = {};
  for (const field of step.writes) {
    if (before[field] === unit[field]) continue;
    const from = before[field];
    const to = unit[field];
    changes[field] = (typeof from === 'number' && typeof to === 'number')
      ? { from, to, delta: to - from } : { from, to };
  }
  if (Object.keys(changes).length === 0) return null;
  const event = {
    id: step.id, source: traceSourceForStep(step), phase: step.phase, order,
    traceOrder: trace.length, changes,
  };
  trace.push(event);
  return event;
}

// --- Trace projection ---

// One field's chain out of a trace: the base, then each event that moved the field, with the
// value before and after it.
function projectStatTrace(trace, field, base, result, options = {}) {
  const entries = [];
  let running = base;
  const baseId = options.baseId || 'stat:base';
  for (const event of trace || []) {
    if (!event.changes || !Object.prototype.hasOwnProperty.call(event.changes, field)) continue;
    const change = event.changes[field];
    const from = event.id === baseId ? running : change.from;
    const to = change.to;
    if (from === to) continue;
    entries.push({
      id: event.id,
      source: event.source || { id: event.id, label: event.id },
      phase: event.phase,
      order: event.order,
      ...(Number.isInteger(event.traceOrder) ? { traceOrder: event.traceOrder } : {}),
      from,
      to,
    });
    running = to;
  }
  return { field, ...(options.unit ? { unit: options.unit } : {}), base, entries, result };
}

// Whether a projected chain contains anything that moved the value.
function traceHasWrites(projected) {
  return !!(projected && Array.isArray(projected.entries)
    && projected.entries.some(entry => !entry.boundary));
}

// Append a transform applied after the chain's own steps. A no-op transform stays absent.
function appendProjectedTraceEntry(projected, step, from, to) {
  if (!projected || from === to) return projected;
  projected.entries.push({
    id: step.id, source: traceSourceForStep(step), phase: step.phase, order: step.order, from, to,
  });
  projected.result = to;
  return projected;
}
