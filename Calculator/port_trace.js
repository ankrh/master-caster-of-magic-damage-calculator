// --- The engine port's write recorder ---
//
// Every write the ported routines make to an engine record goes through `put`. It checks the
// field against the record's layout (`dos_records.js`), wraps the value to the field's width the
// way the engine's store does (except the integer-HP deviation), and, while tracing is on, logs
// the write: the routine stack, record, field, values before and after, and site. The site is
// `<routine>@<build>:<address>`, the reconstruction's annotation for the statement that writes.
//
// The routine stack is kept by `portRoutine`, which every ported routine is defined through, so a
// logged write carries the calls that led to it: their names, and a serial per call, so two calls
// of one routine stay two calls in the chain a hover shows. A site whose routine is not the
// innermost one on the stack halts: the site names where the write stands in the reconstruction,
// and a write cited to one routine but made by another is a citation that does not describe the
// code.

const PORT_TRACE = {
  enabled: false,
  stack: [],
  calls: [],
  serial: 0,
  log: [],
  values: null,
  undo: null,
};

// Tracing is switched per run, and the log restarts with it.
function portTraceBegin(enabled) {
  PORT_TRACE.enabled = !!enabled;
  PORT_TRACE.stack = [];
  PORT_TRACE.calls = [];
  PORT_TRACE.serial = 0;
  PORT_TRACE.log = [];
}

function portTraceLog() { return PORT_TRACE.log.slice(); }

// Runs `fn` and returns what it returns, then takes back every store it made, so the records are
// as they were before it: a trial the translation's conventions make, not a step of the engine.
// Nothing it stores or computes is logged.
function portDryRun(fn) {
  if (PORT_TRACE.undo) throw new Error('portDryRun: a dry run is already in progress.');
  const saved = { enabled: PORT_TRACE.enabled, values: PORT_TRACE.values };
  PORT_TRACE.enabled = false;
  PORT_TRACE.values = null;
  PORT_TRACE.undo = [];
  try {
    return fn();
  } finally {
    for (let i = PORT_TRACE.undo.length - 1; i >= 0; i--) {
      const { rec, fieldName, index, before } = PORT_TRACE.undo[i];
      if (index === undefined) rec[fieldName] = before;
      else rec[fieldName][index] = before;
    }
    PORT_TRACE.undo = null;
    PORT_TRACE.enabled = saved.enabled;
    PORT_TRACE.values = saved.values;
  }
}

// The sites of the statements the native module executes for the ported routines that declare
// them, in declaration order: a site's index is its code in the module (PORT_SITE_*,
// native/dos_native.h, which tools/build_native.js generates from this list), by which the
// module's trace names it (dosRoutineReplay, `dos_native.js`).
const PORT_NATIVE_SITES = [];

// A ported routine: `fn` under the routine's engine name, which it pushes on the routine stack
// for the duration of the call. A routine whose statements the native module executes declares
// their sites as `nativeSites`.
function portRoutine(name, fn, nativeSites) {
  if (typeof name !== 'string' || !name || typeof fn !== 'function') {
    throw new Error(`portRoutine: expected a routine name and a function, got ${String(name)}.`);
  }
  for (const site of nativeSites || []) {
    if (typeof site !== 'string' || !site.startsWith(`${name}@`) || PORT_NATIVE_SITES.includes(site)) {
      throw new Error(`portRoutine: ${name} declares the native site ${JSON.stringify(site)}, `
        + 'which is not one of its own or is declared twice.');
    }
    PORT_NATIVE_SITES.push(site);
  }
  const routine = function (...args) {
    PORT_TRACE.stack.push(name);
    PORT_TRACE.calls.push(++PORT_TRACE.serial);
    try {
      return fn(...args);
    } finally {
      PORT_TRACE.stack.pop();
      PORT_TRACE.calls.pop();
    }
  };
  Object.defineProperty(routine, 'name', { value: name });
  return routine;
}

// A reconstructed branch or callee the port does not execute yet. It halts, naming what was
// reached, so an input the support table admits by mistake cannot pass through it silently.
function portNotPorted(what) {
  throw new Error(`Engine port: ${what} is not ported. The translation's support table should `
    + 'have refused the input that reached it.');
}

// The value a field of `width` bytes and signedness `sign` holds after a store of `value`.
// Hot record stores defer diagnostic formatting until a value actually fails validation.
function portDiagnostic(where) { return typeof where === 'function' ? where() : where; }

function portWrapToField(value, field, where) {
  if (!Number.isInteger(value)) {
    throw new Error(`put: ${portDiagnostic(where)} would store ${JSON.stringify(value)}, which is not an integer.`);
  }
  const span = 2 ** (8 * field.width);
  let wrapped = ((value % span) + span) % span;
  if (field.sign === 's') {
    if (wrapped >= span / 2) wrapped -= span;
  } else if (field.sign === null) {
// The record collation leaves this field's signedness unresolved
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`). Both readings agree on
    // [0, span/2), and a value outside it would be the port choosing one.
    if (value < 0 || value >= span / 2) {
      throw new Error(`put: ${portDiagnostic(where)} would store ${value}, and the field's signedness is `
        + 'unresolved (F398), so the value it holds is not established.');
    }
  }
  return wrapped;
}

// Deliberate HP deviation: these fields hold their calculated integers, while the layout keeps the
// binary's width for decoding game evidence. Also read by combat cells and the native matrix input.
function portIntegerHPField(family, fieldName) {
  return DOS_RECORD_LAYOUTS.binary === 'mom131' && family === 'BATTLE_UNIT'
    && ['hits', 'Extra_Hits', 'front_figure_damage'].includes(fieldName);
}

function portRecordFieldValue(value, layout, fieldName, where) {
  if (portIntegerHPField(layout.family, fieldName)) {
    if (!Number.isSafeInteger(value)) {
      throw new Error(`put: ${portDiagnostic(where)} would store ${value}, which is not a safe integer.`);
    }
    return value;
  }
  return portWrapToField(value, layout.fields[fieldName], where);
}

// A site must name the innermost ported routine on the stack: it says where the statement stands
// in the reconstruction, and a statement cited to one routine but executed by another is a
// citation that does not describe the code.
const PORT_SITE_ROUTINES = new Map();
function portCheckSite(what, site) {
  let routine = PORT_SITE_ROUTINES.get(site);
  if (routine === undefined) {
    if (typeof site !== 'string' || !/^[A-Za-z_][\w]*@(mom131|mom160|com1):0x[0-9A-F]+$/.test(site)) {
      throw new Error(`${what} carries the site ${JSON.stringify(site)}; a site is `
        + '<routine>@<build>:<address>.');
    }
    routine = site.slice(0, site.indexOf('@'));
    PORT_SITE_ROUTINES.set(site, routine);
  }
  // Parsing is reusable; the active caller still has to match on every write.
  const current = PORT_TRACE.stack[PORT_TRACE.stack.length - 1];
  if (routine !== current) {
    throw new Error(`${what}: the site ${site} names ${routine}, but the statement is executed `
      + `inside ${current || 'no ported routine'}.`);
  }
}

function put(rec, fieldName, value, site, index) {
  portCheckSite(`put: '${fieldName}'`, site);
  return portStore(rec, fieldName, value, site, index);
}

// A value a ported routine computes in its frame rather than writing to a record: the attack
// routines build a defense or a resistance in a local and return it. `portValue` returns
// `value` unchanged and, while values are being collected (`portCollectValues`), logs it under
// the quantity it builds, with the routine stack and the site, so the chain of a returned figure
// is read back from the routine that computed it exactly as a stat's chain is read back from
// the write log.
function portValue(quantity, value, site) {
  portCheckSite(`portValue: '${quantity}'`, site);
  if (!Number.isInteger(value)) {
    throw new Error(`portValue: '${quantity}' at ${site} is ${JSON.stringify(value)}, which is `
      + 'not an integer.');
  }
  if (PORT_TRACE.values) {
    PORT_TRACE.values.push({ stack: PORT_TRACE.stack.slice(), calls: PORT_TRACE.calls.slice(),
      quantity, value, site });
  }
  return value;
}

// Runs `fn`, collecting the values it logs when `enabled`: `{ value, values }`, with `values`
// null when not collecting.
function portCollectValues(enabled, fn) {
  const saved = PORT_TRACE.values;
  PORT_TRACE.values = enabled ? [] : null;
  try {
    const value = fn();
    return { value, values: PORT_TRACE.values };
  } finally {
    PORT_TRACE.values = saved;
  }
}

// A value the translation states on an engine record before or between the ported routines:
// what the card, the globals or a translation convention says the record holds. It is logged
// like a routine's write, with the site `stated:<source>`, so the write log starts from it.
function putStated(rec, fieldName, value, source, index) {
  if (typeof source !== 'string' || !source) {
    throw new Error(`putStated: '${fieldName}' is stated with no source.`);
  }
  return portStore(rec, fieldName, value, `stated:${source}`, index);
}

function portStore(rec, fieldName, value, site, index) {
  'use strict'; // A store into a shared read-only preparation record must halt.
  const layout = rec && rec.__layout;
  if (!layout) {
    throw new Error(`put: the target of '${fieldName}' at ${site} is not an engine record.`);
  }
  const field = layout.fields[fieldName];
  if (!field) {
    throw new Error(`put: ${layout.family} has no field '${fieldName}' (${site}). A field the `
      + 'layout does not state is one the record collation leaves unresolved.');
  }
  const where = () => `${layout.family}.${fieldName}${index === undefined ? '' : `[${index}]`} (${site})`;
  let before;
  const after = portRecordFieldValue(value, layout, fieldName, where);
  if (field.count) {
    if (!Number.isInteger(index) || index < 0 || index >= field.count) {
      throw new Error(`put: ${where()} indexes an array of ${field.count} with ${index}.`);
    }
    before = rec[fieldName][index];
    rec[fieldName][index] = after;
  } else {
    if (index !== undefined) throw new Error(`put: ${where()} indexes a scalar field.`);
    before = rec[fieldName];
    rec[fieldName] = after;
  }
  if (PORT_TRACE.undo) PORT_TRACE.undo.push({ rec, fieldName, index, before });
  if (PORT_TRACE.enabled) {
    PORT_TRACE.log.push({
      stack: PORT_TRACE.stack.slice(), calls: PORT_TRACE.calls.slice(), record: rec, family: layout.family, field: fieldName,
      index, before, after, site,
    });
  }
  return after;
}
