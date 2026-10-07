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
// of one routine stay two calls in the chain a hover shows. While tracing, a site whose routine
// is not the innermost one on the stack halts: the site names where the write stands in the
// reconstruction, and a write cited to one routine but made by another is a citation that does
// not describe the code. Untraced runs leave the check to `tools/port_site_audit.js`, which reads
// every site statically and runs the fixture corpus traced.

const PORT_TRACE = {
  enabled: false,
  stack: [],
  calls: [],
  // Per stack level, the frame (`portFrame`) of that level's call, or null until it logs an entry.
  frames: [],
  serial: 0,
  log: [],
  values: null,
};

// Tracing is switched per run, and the log restarts with it.
function portTraceBegin(enabled) {
  PORT_TRACE.enabled = !!enabled;
  PORT_TRACE.stack = [];
  PORT_TRACE.calls = [];
  PORT_TRACE.frames = [];
  PORT_TRACE.serial = 0;
  PORT_TRACE.log = [];
}

function portTraceLog() { return PORT_TRACE.log.slice(); }

// A call of the routine `name` and its return: the routine stack and its call serials. A ported
// routine makes them (`portRoutine`), and so does the replay of a native module's trace
// (`dosNativeReplay`, `dos_native.js`), whose calls the module makes.
function portEnter(name) {
  PORT_TRACE.stack.push(name);
  PORT_TRACE.calls.push(++PORT_TRACE.serial);
  PORT_TRACE.frames.push(null);
}
function portLeave() {
  PORT_TRACE.stack.pop();
  PORT_TRACE.calls.pop();
  PORT_TRACE.frames.pop();
}

// The routine stack and its call serials as they stand, frozen: `{ stack, calls }`. The entries
// logged by one call itself, rather than by its callees, share one frame.
const PORT_EMPTY_FRAME = Object.freeze({ stack: Object.freeze([]), calls: Object.freeze([]) });
function portFrame() {
  const level = PORT_TRACE.frames.length - 1;
  if (level < 0) return PORT_EMPTY_FRAME;
  return PORT_TRACE.frames[level] || (PORT_TRACE.frames[level] = Object.freeze({
    stack: Object.freeze(PORT_TRACE.stack.slice()),
    calls: Object.freeze(PORT_TRACE.calls.slice()),
  }));
}

// Runs `fn` on a routine stack of its own, from call serial 0, and returns what it returns; the
// stack and serial are restored after.
function portTraceIsolated(fn) {
  const saved = { stack: PORT_TRACE.stack, calls: PORT_TRACE.calls, frames: PORT_TRACE.frames,
    serial: PORT_TRACE.serial };
  PORT_TRACE.stack = [];
  PORT_TRACE.calls = [];
  PORT_TRACE.frames = [];
  PORT_TRACE.serial = 0;
  try {
    return fn();
  } finally {
    Object.assign(PORT_TRACE, saved);
  }
}

// A ported routine: `fn` under the routine's engine name, which it pushes on the routine stack
// for the duration of the call.
function portRoutine(name, fn) {
  if (typeof name !== 'string' || !name || typeof fn !== 'function') {
    throw new Error(`portRoutine: expected a routine name and a function, got ${String(name)}.`);
  }
  const routine = function (...args) {
    portEnter(name);
    try {
      return fn(...args);
    } finally {
      portLeave();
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

// Deliberate HP deviation: these fields hold their calculated integers, while the layout keeps the
// binary's width for decoding game evidence. Also read by combat cells and the native matrix input.
function portIntegerHPField(family, fieldName) {
  return DOS_RECORD_LAYOUTS.binary === 'mom131' && family === 'BATTLE_UNIT'
    && ['hits', 'Extra_Hits', 'front_figure_damage'].includes(fieldName);
}

// The field a store names, as its diagnostics name it.
function portStoreWhere(layout, fieldName, site, index) {
  return `${layout.family}.${fieldName}${index === undefined ? '' : `[${index}]`} (${site})`;
}

// A field's store, compiled once: `{ count, store }`, where `store(value, site, index)` returns
// the value the field holds after a store of `value`, and halts on a value it cannot hold. A
// field of `width` bytes and signedness `sign` holds the value wrapped to that width, read back
// signed or unsigned; a field of the integer-HP deviation holds the integer itself.
function portCompileFieldStore(layout, fieldName) {
  const field = layout.fields[fieldName];
  const rejected = (site, index, what) => new Error(
    `put: ${portStoreWhere(layout, fieldName, site, index)} would store ${what}`);
  if (portIntegerHPField(layout.family, fieldName)) {
    return Object.freeze({ count: field.count, store(value, site, index) {
      if (!Number.isSafeInteger(value)) {
        throw rejected(site, index, `${value}, which is not a safe integer.`);
      }
      return value;
    } });
  }
  const span = 2 ** (8 * field.width);
  const half = span / 2;
  const signed = field.sign === 's';
  // The record collation leaves a null signedness unresolved
  // (`Reference docs/DOS reconstructed/F398.records.evidence.md`). Both readings agree on
  // [0, span/2), and a value outside it would be the port choosing one.
  const unresolved = field.sign === null;
  // The values the field holds unchanged. `+ 0` stores -0 as 0, as the wrap does.
  const low = signed ? -half : 0;
  const high = signed || unresolved ? half : span;
  return Object.freeze({ count: field.count, store(value, site, index) {
    if (value >= low && value < high && Number.isInteger(value)) return value + 0;
    if (!Number.isInteger(value)) {
      throw rejected(site, index, `${JSON.stringify(value)}, which is not an integer.`);
    }
    if (unresolved) {
      throw rejected(site, index, `${value}, and the field's signedness is `
        + 'unresolved (F398), so the value it holds is not established.');
    }
    let wrapped = ((value % span) + span) % span;
    if (signed && wrapped >= half) wrapped -= span;
    return wrapped;
  } });
}

// Each layout's compiled field stores by field name, compiled when the layout is first stored to.
const PORT_FIELD_STORES = new Map();
function portFieldStores(layout) {
  let stores = PORT_FIELD_STORES.get(layout);
  if (!stores) {
    stores = Object.create(null);
    for (const fieldName of Object.keys(layout.fields)) {
      stores[fieldName] = portCompileFieldStore(layout, fieldName);
    }
    PORT_FIELD_STORES.set(layout, Object.freeze(stores));
  }
  return stores;
}

// The compiled store of the field `fieldName` of a record with `layout`.
function portFieldStore(layout, fieldName, site) {
  const field = portFieldStores(layout)[fieldName];
  if (!field) {
    throw new Error(`put: ${layout.family} has no field '${fieldName}' (${site}). A field the `
      + 'layout does not state is one the record collation leaves unresolved.');
  }
  return field;
}

// A site must name the innermost ported routine on the stack: it says where the statement stands
// in the reconstruction, and a statement cited to one routine but executed by another is a
// citation that does not describe the code. A halt names the statement as `<kind>: '<name>'`.
const PORT_SITE_ROUTINES = new Map();
function portCheckSite(kind, name, site) {
  let routine = PORT_SITE_ROUTINES.get(site);
  if (routine === undefined) {
    if (typeof site !== 'string' || !/^[A-Za-z_][\w]*@(mom131|mom160|com1):0x[0-9A-F]+$/.test(site)) {
      throw new Error(`${kind}: '${name}' carries the site ${JSON.stringify(site)}; a site is `
        + '<routine>@<build>:<address>.');
    }
    routine = site.slice(0, site.indexOf('@'));
    PORT_SITE_ROUTINES.set(site, routine);
  }
  const current = PORT_TRACE.stack[PORT_TRACE.stack.length - 1];
  if (routine !== current) {
    throw new Error(`${kind}: '${name}': the site ${site} names ${routine}, but the statement is `
      + `executed inside ${current || 'no ported routine'}.`);
  }
}

function put(rec, fieldName, value, site, index) {
  if (PORT_TRACE.enabled) portCheckSite('put', fieldName, site);
  return portStore(rec, fieldName, value, site, index);
}

// A value a ported routine computes in its frame rather than writing to a record: the attack
// routines build a defense or a resistance in a local and return it. `portValue` returns
// `value` unchanged and, while values are being collected (`portCollectValues`), logs it under
// the quantity it builds, with the routine stack and the site, so the chain of a returned figure
// is read back from the routine that computed it exactly as a stat's chain is read back from
// the write log. Its site is checked while values are collected or writes are traced.
function portValue(quantity, value, site) {
  if (PORT_TRACE.values || PORT_TRACE.enabled) portCheckSite('portValue', quantity, site);
  if (!Number.isInteger(value)) {
    throw new Error(`portValue: '${quantity}' at ${site} is ${JSON.stringify(value)}, which is `
      + 'not an integer.');
  }
  if (PORT_TRACE.values) {
    const frame = portFrame();
    PORT_TRACE.values.push({ stack: frame.stack, calls: frame.calls, quantity, value, site });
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
  const field = portFieldStore(layout, fieldName, site);
  let before;
  const after = field.store(value, site, index);
  if (field.count) {
    if (!Number.isInteger(index) || index < 0 || index >= field.count) {
      throw new Error(`put: ${portStoreWhere(layout, fieldName, site, index)} indexes an array `
        + `of ${field.count} with ${index}.`);
    }
    before = rec[fieldName][index];
    rec[fieldName][index] = after;
  } else {
    if (index !== undefined) {
      throw new Error(`put: ${portStoreWhere(layout, fieldName, site, index)} indexes a scalar field.`);
    }
    before = rec[fieldName];
    rec[fieldName] = after;
  }
  if (PORT_TRACE.enabled) {
    const frame = portFrame();
    PORT_TRACE.log.push({
      stack: frame.stack, calls: frame.calls, record: rec, family: layout.family, field: fieldName,
      index, before, after, site,
    });
  }
  return after;
}
