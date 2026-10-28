// The native engine modules in each realm, shared by every engine: which engine and build serve
// each version, their loader, the one call every export that can halt goes through, the halt, a
// module's strings, and the trace a run leaves.
'use strict';

// --- The engines ---
//
// Each engine is one family of wasm modules built from its own unity build (tools/build_native.js):
// DOS from native/engine.c, one module per DOS build; Caster from native/caster/engine.c, one
// module per version it serves. An engine names its versions and the build serving each
// (`builds`: the BUILD token, which names the product, and the base64 text that product holds;
// DOS_ENGINE_BUILDS, `dos_module.js`; CASTER_ENGINE_BUILDS, `caster_module.js`), the fingerprint
// of its declarations (nativeFingerprint, `native_abi.js`), and how it reads what its records and
// sites leave in a halt and a trace (`storeHaltError`, `traceField`, `traceCause`, `traceSite`);
// an engine whose module has no records names none of those, and a halt or trace entry needing
// one halts. Each is read when first called, so the engines' own files may load after this one.
const NATIVE_ENGINES = Object.freeze({
  dos: Object.freeze({
    builds: () => DOS_ENGINE_BUILDS,
    fingerprint: () => DOS_NATIVE_FINGERPRINT,
    storeHaltError: (wasm, halt, message) => dosNativeStoreHaltError(wasm, halt, message),
    traceField: (wasm, code) => dosNativeModuleField(wasm, code),
    traceCause: code => dosWriteCauseOfCode(code),
    traceSite: (wasm, stated, site, address) => dosNativeSite(wasm, stated, site, address),
  }),
  caster: Object.freeze({
    builds: () => CASTER_ENGINE_BUILDS,
    fingerprint: () => CASTER_NATIVE_FINGERPRINT,
    storeHaltError: (wasm, halt, message) => casterNativeStoreHaltError(wasm, halt, message),
    traceField: (wasm, code) => CASTER_NATIVE_RECORD_FIELDS[code],
    traceCause: code => casterWriteCauseOfCode(code),
    traceSite: (wasm, stated, site, address) => casterNativeSite(wasm, stated, site, address),
  }),
});

// The name of the engine serving `version`, or null where none does.
function nativeEngineOf(version) {
  const names = Object.keys(NATIVE_ENGINES).filter(name =>
    Object.prototype.hasOwnProperty.call(NATIVE_ENGINES[name].builds(), version));
  if (names.length > 1) throw new Error(`Engines ${names.join(', ')} all serve ${version}.`);
  return names.length ? names[0] : null;
}

// Whether a module serves `version`.
function nativeEngineServes(version) {
  return nativeEngineOf(version) !== null;
}

// The engine `engine` (its name) and the build of it serving `version`; a version no module
// serves halts.
function nativeEngineBuild(version) {
  const engine = nativeEngineOf(version);
  if (engine === null) {
    throw new Error(`No engine module is built for version ${JSON.stringify(version)}.`);
  }
  return { engine, ...NATIVE_ENGINES[engine].builds()[version] };
}

// The bytes of `version`'s module, decoded from its product's base64 text. Whitespace is skipped;
// any other character outside the base64 alphabet halts.
function nativeEngineBytes(version) {
  const { build, text: product } = nativeEngineBuild(version);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const text = product().replace(/\s+/g, '');
  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
  if (text.length % 4) {
    throw new Error(`The ${build} module's text is not base64: its length is not a multiple of 4`);
  }
  const bytes = new Uint8Array(text.length / 4 * 3 - padding);
  const sextet = i => {
    const value = alphabet.indexOf(text[i]);
    if (value < 0) throw new Error(`The ${build} module's text is not base64 at character ${i}`);
    return value;
  };
  for (let i = 0, at = 0; i < text.length; i += 4) {
    const last = i + 4 === text.length;
    const word = sextet(i) << 18 | sextet(i + 1) << 12
      | (last && padding === 2 ? 0 : sextet(i + 2) << 6) | (last && padding ? 0 : sextet(i + 3));
    bytes[at++] = word >> 16;
    if (at < bytes.length) bytes[at++] = word >> 8 & 0xff;
    if (at < bytes.length) bytes[at++] = word & 0xff;
  }
  return bytes;
}

// --- The module loader ---
//
// Each product is a script holding the base64 text of a module's bytes: a page opened from
// file:// cannot fetch it. Every realm loads the modules through these functions, each module for
// the version it serves. The page compiles every module once at startup, without blocking, and
// hands the selected version's compiled module to each matrix and card worker, which instantiates
// it; a Node tool compiles the module it calls in its own realm.

// `version`'s compiled module, compiled once per realm, asynchronously.
const nativeEngineCompiled = new Map();
function nativeEngineModule(version) {
  if (!nativeEngineCompiled.has(version)) {
    nativeEngineCompiled.set(version, WebAssembly.compile(nativeEngineBytes(version)));
  }
  return nativeEngineCompiled.get(version);
}

// `version`'s compiled module, compiled synchronously, for a Node check that cannot wait on a
// promise.
function nativeEngineModuleNow(version) {
  return new WebAssembly.Module(nativeEngineBytes(version));
}

// The imports of a new instance. The deadline clock is the realm's: the solver polls it only when
// `native_plan_solve` is given a deadline. A module that imports nothing ignores them.
function nativeEngineImports() {
  return { env: { frontier_clock_now: () => performance.now() } };
}

// The exports `exports` of an instance of `version`'s module, which halt where the module was
// built from declarations other than this realm's (its engine's `fingerprint`).
function nativeEngineChecked(exports, version) {
  const { engine } = nativeEngineBuild(version);
  const expected = NATIVE_ENGINES[engine].fingerprint();
  const built = exports.native_fingerprint() >>> 0;
  if (built !== expected) {
    throw new Error(`The ${engine} engine module was built from other declarations (fingerprint `
      + `${built.toString(16)}, the declarations' ${expected.toString(16)}): `
      + 'rebuild it with tools/build_native.js.');
  }
  return exports;
}
function nativeEngineInstance(module, version) {
  return nativeEngineChecked(new WebAssembly.Instance(module, nativeEngineImports()).exports,
    version);
}

// This realm's instance of each version's module, whose exports preparation and the click call
// (nativeEngineRoutines). The page loads every module at startup, before it prepares a unit
// (nativeEngineLoad); a worker adopts an instance of the compiled module the page hands it
// (nativeEngineAdopt); any other realm compiles and instantiates a version's module synchronously
// the first time one of its routines is called.
const nativeEngineRealms = new Map();
let nativeEngineLoading = null;
function nativeEngineLoad() {
  if (!nativeEngineLoading) {
    const versions = Object.values(NATIVE_ENGINES).flatMap(engine => Object.keys(engine.builds()));
    nativeEngineLoading = Promise.all(versions.map(version =>
      nativeEngineModule(version)
        .then(module => WebAssembly.instantiate(module, nativeEngineImports()))
        .then(instance => {
          const exports = nativeEngineChecked(instance.exports, version);
          if (!nativeEngineRealms.has(version)) nativeEngineRealms.set(version, exports);
        })));
  }
  return nativeEngineLoading;
}
function nativeEngineAdopt(version, module) {
  nativeEngineBuild(version);
  if (!nativeEngineRealms.has(version)) {
    nativeEngineRealms.set(version, nativeEngineInstance(module, version));
  }
  return nativeEngineRealms.get(version);
}
function nativeEngineRoutines(version) {
  nativeEngineBuild(version);
  if (nativeEngineRealms.has(version)) return nativeEngineRealms.get(version);
  if (nativeEngineLoading) {
    throw new Error('The engine module is still loading (nativeEngineLoad): no unit is prepared '
      + 'before it is ready.');
  }
  return nativeEngineAdopt(version, nativeEngineModuleNow(version));
}

// The engine (its NATIVE_ENGINES entry) of the instance `wasm`, or of a copy of its exports: the
// one whose declarations' fingerprint its module exports (nativeEngineChecked).
function nativeInstanceEngine(wasm) {
  const built = wasm.native_fingerprint() >>> 0;
  const engine = Object.values(NATIVE_ENGINES).find(entry => entry.fingerprint() === built);
  if (!engine) {
    throw new Error(`Native module: no engine's declarations have fingerprint ${built.toString(16)}.`);
  }
  return engine;
}

// --- The module's calls, the halt and the trace ---
//
// Every module's runs go through one recorder (native/common/recorder.c), which lists a traced
// run's routine frames, stores, values and tags in the area at `native_run_area`
// (NATIVE_RUN_AREA), and records a halt there before it traps.

// The members of the area the calls read and write.
const NATIVE_RUN_AREA_MEMBERS = Object.freeze(Object.fromEntries([['halt', 'halt'],
  ['haltKind', 'halt.kind'], ['count', 'trace.count'], ['capacity', 'trace.capacity'],
  ['at', 'trace.at'], ['entry', 'trace.entry']]
  .map(([key, path]) => [key, nativeMemberAt(NATIVE_RUN_AREA, path)])));

// A support gap a module reaches: its SUPPORT_GAP halt (nativeHaltError). Only this tagged error
// is converted to an unsupported result (DOS: dosPrepareUnit, `dos_prepare.js`); arithmetic and
// programming faults remain loud.
function combatSupportGap(reason) {
  const error = new Error(reason);
  error.combatSupportGap = true;
  throw error;
}

// The NUL-terminated UTF-8 string at `pointer` of `wasm`'s memory. The module's strings are its
// literals, which neither move nor change, so each is read once per instance.
const NATIVE_STRINGS = new WeakMap();
function nativeString(wasm, pointer) {
  let strings = NATIVE_STRINGS.get(wasm);
  if (!strings) NATIVE_STRINGS.set(wasm, strings = new Map());
  let text = strings.get(pointer);
  if (text !== undefined) return text;
  const bytes = new Uint8Array(wasm.memory.buffer);
  if (!pointer || pointer >= bytes.length) {
    throw new Error(`Native string: ${pointer} is not an address in the module's memory.`);
  }
  let end = pointer;
  while (end < bytes.length && bytes[end]) end++;
  if (end === bytes.length) throw new Error(`Native string: the text at ${pointer} has no end.`);
  const codes = [];
  for (let at = pointer; at < end;) {
    const lead = bytes[at];
    const extra = lead < 0x80 ? 0 : lead >= 0xF8 ? -1 : lead >= 0xF0 ? 3 : lead >= 0xE0 ? 2
      : lead >= 0xC0 ? 1 : -1;
    if (extra < 0 || at + extra >= end) {
      throw new Error(`Native string: the text at ${pointer} is not UTF-8.`);
    }
    let code = extra ? lead & (0x3F >> extra) : lead;
    for (let k = 1; k <= extra; k++) {
      if ((bytes[at + k] & 0xC0) !== 0x80) {
        throw new Error(`Native string: the text at ${pointer} is not UTF-8.`);
      }
      code = code * 64 + (bytes[at + k] & 0x3F);
    }
    codes.push(code);
    at += extra + 1;
  }
  text = String.fromCodePoint(...codes);
  strings.set(pointer, text);
  return text;
}

// The error of the halt `halt` (Halt): a support gap as combatSupportGap raises it; a branch
// not ported, which the translation's support table should have refused, and a fault as an Error;
// a refused store's as its engine reads it (`storeHaltError`).
function nativeHaltError(wasm, halt) {
  const KIND = NATIVE_HALT_KIND;
  // A message that names a value holds `%d` where the halt's value is written, and one that names
  // two holds a second `%d` where its index is written (halt_value, halt_values,
  // native/common/recorder.c).
  let message = nativeString(wasm, halt.message).replace('%d', String(halt.value));
  if (halt.field < 0) message = message.replace('%d', String(halt.index));
  if (halt.kind === KIND.SUPPORT_GAP) combatSupportGap(message);
  if (halt.kind === KIND.NOT_PORTED) {
    throw new Error(`Engine port: ${message} is not ported. The translation's support table `
      + 'should have refused the input that reached it.');
  }
  if (halt.kind !== KIND.ERROR) throw new Error(`Native halt: kind ${halt.kind} is not declared.`);
  if (halt.field < 0) return new Error(`Native halt: ${message}`);
  const engine = nativeInstanceEngine(wasm);
  if (!engine.storeHaltError) {
    return new Error(`Native halt: a store halted in a module with no records: ${message}`);
  }
  return engine.storeHaltError(wasm, halt, message);
}

// Calls the export `name` of `wasm` with `args` and returns its result: the one call every export
// that can halt goes through, the preparation's, the card click's and the matrix plan's. A halt's
// trap (native/common/recorder.c) leaves the exported __stack_pointer where it trapped; it is
// restored, and the halt's error thrown (nativeHaltError). A trap with no halt recorded rethrows
// the trap.
function nativeCall(wasm, name, args = []) {
  const { haltKind, halt } = NATIVE_RUN_AREA_MEMBERS;
  const base = wasm.native_run_area();
  nativeWriteMember(new DataView(wasm.memory.buffer), base + haltKind.offset, haltKind.member,
    0, NATIVE_HALT_KIND.NONE);
  const stack = wasm.__stack_pointer.value;
  try {
    return wasm[name](...args);
  } catch (error) {
    if (!(error instanceof WebAssembly.RuntimeError)) throw error;
    wasm.__stack_pointer.value = stack;
    const record = nativeReadStruct(new DataView(wasm.memory.buffer), base + halt.offset,
      halt.member.struct);
    if (record.kind === NATIVE_HALT_KIND.NONE) throw error;
    throw nativeHaltError(wasm, record);
  }
}

// A field's word in the log (TraceEntry) as the value the field holds: an unsigned field's word
// read back unsigned.
function nativeFieldValue(field, word) {
  return field.store === 'UNSIGNED' ? word >>> 0 : word;
}

// The key a log entry names its record by: `<family>[<instance>]`, the family's name and the
// record's index among the engine state's records of that family (RecordHead).
function nativeRecordKey(family, instance) {
  return `${family}[${instance}]`;
}

// The trace of `wasm`'s last traced run (native/common/recorder.c), in its order, each entry with
// its kind (NATIVE_TRACE_KINDS): each routine frame's entry and leave (`routine`); each store and
// stated store, with its record's key (nativeRecordKey) and family, its field and index
// (undefined for a scalar), the values before and after, its site, and its cause's key and kind,
// each as its engine reads them (`traceField`, `traceSite`, `traceCause`); each value a routine's
// local takes (`quantity`, the local's name; `value`; `site`), with its cause's key and kind where
// the routine states the value as a term (TRACE_TERM); and the click's tags, a slot (`slot`) and a
// roll (`roll`; `riders`). A store and a value carry the routine stack and its call serials
// (numbered from 1 per run; the entries one call lists itself share one frame).
// Each TraceEntry member's offset and DataView getter, by name.
const NATIVE_TRACE_ENTRY_MEMBERS = Object.freeze(Object.fromEntries(
  NATIVE_RUN_AREA_MEMBERS.entry.member.struct.members.map(member => [member.name, Object.freeze({
    offset: member.offset, get: 'get' + NATIVE_TYPES[member.type].set.slice(3) })])));
function nativeTrace(wasm) {
  const KIND = NATIVE_TRACE_KIND;
  const { count: countAt, capacity: capacityAt, at: blockAt, entry } = NATIVE_RUN_AREA_MEMBERS;
  const view = new DataView(wasm.memory.buffer);
  const base = wasm.native_run_area();
  const count = nativeReadMember(view, base + countAt.offset, countAt.member);
  const capacity = nativeReadMember(view, base + capacityAt.offset, capacityAt.member);
  // The block holding the entries (trace_next, native/common/recorder.c): the area's own, or the
  // larger one the trace grew into.
  const block = nativeReadMember(view, base + blockAt.offset, blockAt.member);
  const size = entry.member.struct.size;
  if (count > 0 && (count > capacity || block + capacity * size > view.byteLength)) {
    throw new Error(`Native trace: ${count} entries outgrew the block of ${capacity} at ${block}.`);
  }
  const engine = nativeInstanceEngine(wasm);
  const hook = name => {
    if (!engine[name]) throw new Error(`Native trace: the module's engine reads no ${name}.`);
    return engine[name];
  };
  const M = NATIVE_TRACE_ENTRY_MEMBERS;
  const stack = [];
  const calls = [];
  const frames = [];
  let serial = 0;
  const empty = Object.freeze({ stack: Object.freeze([]), calls: Object.freeze([]) });
  const frame = () => {
    const level = frames.length - 1;
    return level < 0 ? empty : frames[level] || (frames[level] = Object.freeze({
      stack: Object.freeze(stack.slice()), calls: Object.freeze(calls.slice()) }));
  };
  const trace = [];
  for (let k = 0; k < count; k++) {
    const at = block + k * size;
    const e = {};
    for (const name in M) e[name] = view[M[name].get](at + M[name].offset, true);
    if (e.kind === KIND.ENTER) {
      const routine = nativeString(wasm, e.site);
      stack.push(routine);
      calls.push(++serial);
      frames.push(null);
      trace.push({ kind: 'ENTER', routine });
    } else if (e.kind === KIND.LEAVE) {
      const routine = nativeString(wasm, e.site);
      if (!stack.length || stack[stack.length - 1] !== routine) {
        throw new Error(`Native trace: ${routine} leaves inside `
          + `${stack[stack.length - 1] || 'no frame'}.`);
      }
      stack.pop();
      calls.pop();
      frames.pop();
      trace.push({ kind: 'LEAVE', routine });
    } else if (e.kind === KIND.STORE || e.kind === KIND.STATED) {
      const field = hook('traceField')(wasm, e.field);
      if (!field) throw new Error(`Native trace: field descriptor ${e.field} is not declared.`);
      const at = frame();
      const cause = hook('traceCause')(e.cause);
      trace.push({ kind: NATIVE_TRACE_KINDS[e.kind], stack: at.stack, calls: at.calls,
        record: nativeRecordKey(field.family, e.instance), family: field.family,
        field: field.name, index: e.index < 0 ? undefined : e.index,
        before: nativeFieldValue(field, e.before), after: nativeFieldValue(field, e.after),
        site: hook('traceSite')(wasm, e.kind === KIND.STATED, e.site, e.address),
        cause: cause.key, causeKind: cause.kind });
    } else if (e.kind === KIND.VALUE) {
      const at = frame();
      const cause = e.cause ? hook('traceCause')(e.cause) : null;
      trace.push({ kind: 'VALUE', stack: at.stack, calls: at.calls,
        quantity: nativeString(wasm, e.quantity), value: e.after,
        site: hook('traceSite')(wasm, false, e.site, e.address),
        ...(cause ? { cause: cause.key, causeKind: cause.kind } : {}) });
    } else if (e.kind === KIND.SLOT) {
      trace.push({ kind: 'SLOT', slot: e.index });
    } else if (e.kind === KIND.ROLL) {
      trace.push({ kind: 'ROLL', roll: e.index, riders: e.after });
    } else throw new Error(`Native trace: entry kind ${e.kind} is not declared.`);
  }
  if (stack.length) throw new Error(`Native trace: ${stack[stack.length - 1]} does not leave.`);
  return trace;
}

// The log of `wasm`'s last traced preparation run: its trace's stores (nativeTrace), each
// without its kind, as `log`; and its terms, the values that state a cause (TRACE_TERM), each
// without its kind and with `position`, the index in `log` of the first store after it.
function nativeLog(wasm) {
  const log = [];
  const terms = [];
  for (const { kind, ...entry } of nativeTrace(wasm)) {
    if (kind === 'STORE' || kind === 'STATED') log.push(entry);
    else if (kind === 'VALUE' && entry.cause) terms.push({ ...entry, position: log.length });
  }
  return { log, terms };
}
