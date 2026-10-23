// The DOS native engine modules in each realm: their loader, the one call every export that can
// halt goes through, the halt, a module's strings, and the trace and engine records a run leaves.
'use strict';

// --- The module loader ---
//
// One engine module is built per DOS build from the same sources under its BUILD define
// (native/engine.c, tools/build_native.js), and each ships as a script holding the base64 text of
// its bytes (Calculator/dos_engine_<build>.wasm.js): a page opened from file:// cannot fetch it.
// Every realm loads them through these functions, each module for the version it serves. The page
// compiles every module once at startup, without blocking, and hands the selected version's
// compiled module to each matrix worker, which instantiates it; a Node tool compiles the module it
// calls in its own realm.

// The DOS versions the engine port serves, each with the build its module is compiled under (the
// BUILD token, which names the product Calculator/dos_engine_<build>.wasm.js) and the base64 text
// that product holds.
const DOS_ENGINE_BUILDS = Object.freeze({
  'mom_1.31': Object.freeze({ build: 'MOM131', text: () => DOS_ENGINE_WASM_MOM131 }),
  'mom_cp_1.60.00': Object.freeze({ build: 'CP160', text: () => DOS_ENGINE_WASM_CP160 }),
  'com_6.08': Object.freeze({ build: 'COM1', text: () => DOS_ENGINE_WASM_COM1 }),
});

// Whether a module serves `version`.
function dosEngineServes(version) {
  return Object.prototype.hasOwnProperty.call(DOS_ENGINE_BUILDS, version);
}

// The build `version` is served by; a version no module serves halts.
function dosEngineBuild(version) {
  if (!dosEngineServes(version)) {
    throw new Error(`No engine module is built for version ${JSON.stringify(version)}.`);
  }
  return DOS_ENGINE_BUILDS[version];
}

// The bytes of `version`'s module, decoded from its product's base64 text. Whitespace is skipped;
// any other character outside the base64 alphabet halts.
function dosEngineBytes(version) {
  const { build, text: product } = dosEngineBuild(version);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const text = product().replace(/\s+/g, '');
  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
  if (text.length % 4) {
    throw new Error(`DOS_ENGINE_WASM_${build} is not base64: its length is not a multiple of 4`);
  }
  const bytes = new Uint8Array(text.length / 4 * 3 - padding);
  const sextet = i => {
    const value = alphabet.indexOf(text[i]);
    if (value < 0) throw new Error(`DOS_ENGINE_WASM_${build} is not base64 at character ${i}`);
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

// `version`'s compiled module, compiled once per realm, asynchronously.
const dosEngineCompiled = new Map();
function dosEngineModule(version) {
  if (!dosEngineCompiled.has(version)) {
    dosEngineCompiled.set(version, WebAssembly.compile(dosEngineBytes(version)));
  }
  return dosEngineCompiled.get(version);
}

// `version`'s compiled module, compiled synchronously, for a Node check that cannot wait on a
// promise.
function dosEngineModuleNow(version) {
  return new WebAssembly.Module(dosEngineBytes(version));
}

// The exports of a new instance of the compiled module `module`. The deadline clock is the
// realm's: the solver polls it only when `native_plan_solve` is given a deadline.
function dosEngineImports() {
  return { env: { frontier_clock_now: () => performance.now() } };
}
// The exports `exports` of an instance, which halt where the module was built from declarations
// other than this realm's (DOS_NATIVE_FINGERPRINT).
function dosEngineChecked(exports) {
  const built = exports.native_fingerprint() >>> 0;
  if (built !== DOS_NATIVE_FINGERPRINT) {
    throw new Error(`The engine module was built from other declarations (fingerprint `
      + `${built.toString(16)}, the declarations' ${DOS_NATIVE_FINGERPRINT.toString(16)}): `
      + 'rebuild it with tools/build_native.js.');
  }
  return exports;
}
function dosEngineInstance(module) {
  return dosEngineChecked(new WebAssembly.Instance(module, dosEngineImports()).exports);
}

// This realm's instance of each version's module, whose exports preparation and the click call
// (dosEngineRoutines). The page loads every module at startup, before it prepares a unit
// (dosEngineLoad); a matrix worker adopts an instance of the compiled module the page hands it
// (dosEngineAdopt); any other realm compiles and instantiates a version's module synchronously the
// first time one of its routines is called.
const dosEngineRealms = new Map();
let dosEngineLoading = null;
function dosEngineLoad() {
  if (!dosEngineLoading) {
    dosEngineLoading = Promise.all(Object.keys(DOS_ENGINE_BUILDS).map(version =>
      dosEngineModule(version)
        .then(module => WebAssembly.instantiate(module, dosEngineImports()))
        .then(instance => {
          const exports = dosEngineChecked(instance.exports);
          if (!dosEngineRealms.has(version)) dosEngineRealms.set(version, exports);
        })));
  }
  return dosEngineLoading;
}
function dosEngineAdopt(version, module) {
  dosEngineBuild(version);
  if (!dosEngineRealms.has(version)) dosEngineRealms.set(version, dosEngineInstance(module));
  return dosEngineRealms.get(version);
}
function dosEngineRoutines(version) {
  dosEngineBuild(version);
  if (dosEngineRealms.has(version)) return dosEngineRealms.get(version);
  if (dosEngineLoading) {
    throw new Error('The engine module is still loading (dosEngineLoad): no unit is prepared '
      + 'before it is ready.');
  }
  return dosEngineAdopt(version, dosEngineModuleNow(version));
}

// --- The module's calls, the trace and the records ---
//
// The module's preparation and click run on its engine records through one recorder
// (native/recorder.c), which lists a traced run's routine frames, stores, values and the click's
// tags in the area at `native_run_area` (DOS_NATIVE_RUN_AREA), and records a halt there before it
// traps.

// The members of the area the calls read and write.
const DOS_RUN_AREA_MEMBERS = Object.freeze(Object.fromEntries([['halt', 'halt'],
  ['haltKind', 'halt.kind'], ['count', 'trace.count'], ['capacity', 'trace.capacity'],
  ['at', 'trace.at'], ['entry', 'trace.entry']]
  .map(([key, path]) => [key, dosNativeMemberAt(DOS_NATIVE_RUN_AREA, path)])));

// A support gap preparation reaches: the module's SUPPORT_GAP halt (dosNativeHaltError). Only
// this tagged error is converted to an unsupported result (dosPrepareUnit, `dos_prepare.js`);
// arithmetic and programming faults remain loud.
function combatSupportGap(reason) {
  const error = new Error(reason);
  error.combatSupportGap = true;
  throw error;
}

// The NUL-terminated UTF-8 string at `pointer` of `wasm`'s memory. The module's strings are its
// literals, which neither move nor change, so each is read once per instance.
const DOS_NATIVE_STRINGS = new WeakMap();
function dosNativeString(wasm, pointer) {
  let strings = DOS_NATIVE_STRINGS.get(wasm);
  if (!strings) DOS_NATIVE_STRINGS.set(wasm, strings = new Map());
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

// A halted store's index for a scalar field (RECORD_NO_INDEX, native/recorder.c).
const DOS_NATIVE_NO_INDEX = -(2n ** 63n);

// The build a site names, by the value of the BUILD token the module is compiled under
// (native_build; native/engine.c), and the token the reconstruction's annotations name it by
// (`131:0x<address>`; tools/port_site_audit.js).
const DOS_NATIVE_SITE_BUILDS = Object.freeze({ 1: 'mom131', 2: 'mom160', 3: 'com1' });
// The value of each build token (native/engine.c), which native_build returns.
const DOS_NATIVE_BUILD_NUMBERS = Object.freeze({ MOM131: 1, CP160: 2, COM1: 3 });
const DOS_NATIVE_SITE_ANNOTATIONS = Object.freeze({ mom131: '131', mom160: '160', com1: 'com1' });

// The site build of the module `wasm` (DOS_NATIVE_SITE_BUILDS).
function dosNativeSiteBuild(wasm) {
  const build = DOS_NATIVE_SITE_BUILDS[wasm.native_build()];
  if (!build) throw new Error(`Native site: the module's build ${wasm.native_build()} names no site build.`);
  return build;
}

// The binary whose record layouts the module `wasm` holds its records by
// (DOS_VERSION_RECORD_BINARY, dos_records.js): the version its build serves'.
function dosNativeRecordBinary(wasm) {
  const build = dosNativeSiteBuild(wasm);
  const version = Object.keys(DOS_ENGINE_BUILDS).find(served =>
    DOS_NATIVE_SITE_BUILDS[DOS_NATIVE_BUILD_NUMBERS[DOS_ENGINE_BUILDS[served].build]] === build);
  if (!version) throw new Error(`Native records: the module's build ${wasm.native_build()} serves no version.`);
  return DOS_VERSION_RECORD_BINARY[version];
}
// The field descriptor `code` of DOS_NATIVE_RECORD_FIELDS as the module `wasm` lays it out
// (dosNativeRecordFieldIn), or undefined for a code past them.
function dosNativeModuleField(wasm, code) {
  const field = DOS_NATIVE_RECORD_FIELDS[code];
  return field && dosNativeRecordFieldIn(field, dosNativeRecordBinary(wasm));
}

// The annotation token of the build the module `wasm` is compiled for.
function dosNativeSiteAnnotation(wasm) {
  return DOS_NATIVE_SITE_ANNOTATIONS[dosNativeSiteBuild(wasm)];
}

// The site of a store or value: `<routine>@<build>:0x<ADDRESS>`, the module's build and the
// address in upper-case hexadecimal, or `stated:<source>`. Each is built once per instance.
const DOS_NATIVE_SITE_TEXTS = new WeakMap();
function dosNativeSite(wasm, stated, site, address) {
  let texts = DOS_NATIVE_SITE_TEXTS.get(wasm);
  if (!texts) {
    const build = dosNativeSiteBuild(wasm);
    DOS_NATIVE_SITE_TEXTS.set(wasm, texts = new Map());
    texts.build = build;
  }
  let bySite = texts.get(site);
  if (!bySite) texts.set(site, bySite = new Map());
  const key = stated ? -1 : address;
  let text = bySite.get(key);
  if (text !== undefined) return text;
  const name = dosNativeString(wasm, site);
  text = stated ? `stated:${name}`
    : `${name}@${texts.build}:0x${address.toString(16).toUpperCase()}`;
  bySite.set(key, text);
  return text;
}

// The error of the halt `halt` (Halt): a support gap as combatSupportGap raises it; a branch
// not ported, which the translation's support table should have refused, and a fault as an Error,
// which for a refused store names the field, the site, the value and the innermost routine
// frame.
function dosNativeHaltError(wasm, halt) {
  const KIND = DOS_NATIVE_HALT_KIND;
  // A message that names a value holds `%d` where the halt's value is written, and one that names
  // two holds a second `%d` where its index is written (halt_value, halt_values,
  // native/recorder.c).
  let message = dosNativeString(wasm, halt.message).replace('%d', String(halt.value));
  if (halt.field < 0) message = message.replace('%d', String(halt.index));
  if (halt.kind === KIND.SUPPORT_GAP) combatSupportGap(message);
  if (halt.kind === KIND.NOT_PORTED) {
    throw new Error(`Engine port: ${message} is not ported. The translation's support table `
      + 'should have refused the input that reached it.');
  }
  if (halt.kind !== KIND.ERROR) throw new Error(`Native halt: kind ${halt.kind} is not declared.`);
  if (halt.field < 0) return new Error(`Native halt: ${message}`);
  const field = dosNativeModuleField(wasm, halt.field);
  const index = halt.index === DOS_NATIVE_NO_INDEX ? '' : `[${halt.index}]`;
  const site = halt.site ? dosNativeSite(wasm, halt.stated, halt.site, halt.address) : 'no site';
  const frame = halt.frame ? dosNativeString(wasm, halt.frame) : 'no routine frame';
  const error = new Error(`record_put: ${field ? `${field.family}.${field.name}`
    : `field ${halt.field}`}${index} (${site}) would store ${halt.value}: ${message} `
    + `(inside ${frame}).`);
  if (field && dosNativeUnresolvedValue(field, halt.value)) error.unestablishedSource = true;
  return error;
}

// Whether the value `value` (a BigInt) stored into the field descriptor `field`
// (DOS_NATIVE_RECORD_FIELDS) is one the recorder refuses because the field's signedness is
// unresolved (F398): a value outside [0, half) of the field's width, which its two readings
// would hold differently (record_put, native/recorder.c). The recorder's checks before that one,
// of the store's cause, source and frame and its record's family, refuse a store whatever its
// value, and a halt of one of them on such a value is recognised the same.
function dosNativeUnresolvedValue(field, value) {
  const half = 1n << BigInt(8 * field.width - 1);
  return field.store === 'UNRESOLVED' && (value < 0n || value >= half);
}

// Runs `compute` and returns its result, or null where the module halts on a store whose value
// is not established, its field's signedness being unresolved (`unestablishedSource`,
// dosNativeHaltError). Any other throw propagates.
function dosUnlessUnestablished(compute) {
  try {
    return compute();
  } catch (error) {
    if (!error.unestablishedSource) throw error;
    return null;
  }
}

// Calls the export `name` of `wasm` with `args` and returns its result: the one call every export
// that can halt goes through, the preparation's, the card click's and the matrix plan's. A halt's trap (native/recorder.c) leaves the
// exported __stack_pointer where it trapped; it is restored, and the halt's error thrown
// (dosNativeHaltError). A trap with no halt recorded rethrows the trap.
function dosNativeCall(wasm, name, args = []) {
  const { haltKind, halt } = DOS_RUN_AREA_MEMBERS;
  const base = wasm.native_run_area();
  dosNativeWriteMember(new DataView(wasm.memory.buffer), base + haltKind.offset, haltKind.member,
    0, DOS_NATIVE_HALT_KIND.NONE);
  const stack = wasm.__stack_pointer.value;
  try {
    return wasm[name](...args);
  } catch (error) {
    if (!(error instanceof WebAssembly.RuntimeError)) throw error;
    wasm.__stack_pointer.value = stack;
    const record = dosNativeReadStruct(new DataView(wasm.memory.buffer), base + halt.offset,
      halt.member.struct);
    if (record.kind === DOS_NATIVE_HALT_KIND.NONE) throw error;
    throw dosNativeHaltError(wasm, record);
  }
}

// A field's word in the log (TraceEntry) as the value the field holds: an unsigned field's word
// read back unsigned.
function dosNativeFieldValue(field, word) {
  return field.store === 'UNSIGNED' ? word >>> 0 : word;
}

// The key a log entry names its record by: `<family>[<instance>]`, the family's name in
// DOS_RECORD_LAYOUTS and the record's index among the engine state's records of that family
// (RecordHead).
function dosNativeRecordKey(family, instance) {
  return `${family}[${instance}]`;
}

// The trace of `wasm`'s last traced run (native/recorder.c), in its order, each entry with its
// kind (DOS_NATIVE_TRACE_KINDS): each routine frame's entry and leave (`routine`); each store and
// stated store, with its record's key (dosNativeRecordKey) and family, its field and index
// (undefined for a scalar), the values before and after, its site (dosNativeSite), and its cause's
// key and kind (DOS_WRITE_CAUSES); each value
// a routine's local takes (`quantity`, the local's name; `value`; `site`), with its cause's key and
// kind where the routine states the value as a term (TRACE_TERM); and the click's tags,
// a slot (`slot`, SLOT_*) and a roll (`roll`, ATTACK_ROLL_*; `riders`). A store and a value carry
// the routine stack and its call serials (numbered from 1 per run; the entries one call lists
// itself share one frame).
// Each TraceEntry member's offset and DataView getter, by name.
const DOS_TRACE_ENTRY_MEMBERS = Object.freeze(Object.fromEntries(
  DOS_RUN_AREA_MEMBERS.entry.member.struct.members.map(member => [member.name, Object.freeze({
    offset: member.offset, get: 'get' + DOS_NATIVE_TYPES[member.type].set.slice(3) })])));
function dosNativeTrace(wasm) {
  const KIND = DOS_NATIVE_TRACE_KIND;
  const { count: countAt, capacity: capacityAt, at: blockAt, entry } = DOS_RUN_AREA_MEMBERS;
  const view = new DataView(wasm.memory.buffer);
  const base = wasm.native_run_area();
  const count = dosNativeReadMember(view, base + countAt.offset, countAt.member);
  const capacity = dosNativeReadMember(view, base + capacityAt.offset, capacityAt.member);
  // The block holding the entries (trace_next, native/recorder.c): the area's own, or the larger
  // one the trace grew into.
  const block = dosNativeReadMember(view, base + blockAt.offset, blockAt.member);
  const size = entry.member.struct.size;
  if (count > 0 && (count > capacity || block + capacity * size > view.byteLength)) {
    throw new Error(`Native trace: ${count} entries outgrew the block of ${capacity} at ${block}.`);
  }
  const M = DOS_TRACE_ENTRY_MEMBERS;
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
      const routine = dosNativeString(wasm, e.site);
      stack.push(routine);
      calls.push(++serial);
      frames.push(null);
      trace.push({ kind: 'ENTER', routine });
    } else if (e.kind === KIND.LEAVE) {
      const routine = dosNativeString(wasm, e.site);
      if (!stack.length || stack[stack.length - 1] !== routine) {
        throw new Error(`Native trace: ${routine} leaves inside `
          + `${stack[stack.length - 1] || 'no frame'}.`);
      }
      stack.pop();
      calls.pop();
      frames.pop();
      trace.push({ kind: 'LEAVE', routine });
    } else if (e.kind === KIND.STORE || e.kind === KIND.STATED) {
      const field = dosNativeModuleField(wasm, e.field);
      if (!field) throw new Error(`Native trace: field descriptor ${e.field} is not declared.`);
      const at = frame();
      const cause = dosWriteCauseOfCode(e.cause);
      trace.push({ kind: DOS_NATIVE_TRACE_KINDS[e.kind], stack: at.stack, calls: at.calls,
        record: dosNativeRecordKey(field.family, e.instance), family: field.family,
        field: field.name, index: e.index < 0 ? undefined : e.index,
        before: dosNativeFieldValue(field, e.before), after: dosNativeFieldValue(field, e.after),
        site: dosNativeSite(wasm, e.kind === KIND.STATED, e.site, e.address),
        cause: cause.key, causeKind: cause.kind });
    } else if (e.kind === KIND.VALUE) {
      const at = frame();
      const cause = e.cause ? dosWriteCauseOfCode(e.cause) : null;
      trace.push({ kind: 'VALUE', stack: at.stack, calls: at.calls,
        quantity: dosNativeString(wasm, e.quantity), value: e.after,
        site: dosNativeSite(wasm, false, e.site, e.address),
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

// The log of `wasm`'s last traced preparation run: its trace's stores (dosNativeTrace), each
// without its kind, as `log`; and its terms, the values that state a cause (TRACE_TERM), each
// without its kind and with `position`, the index in `log` of the first store after it.
function dosNativeLog(wasm) {
  const log = [];
  const terms = [];
  for (const { kind, ...entry } of dosNativeTrace(wasm)) {
    if (kind === 'STORE' || kind === 'STATED') log.push(entry);
    else if (kind === 'VALUE' && entry.cause) terms.push({ ...entry, position: log.length });
  }
  return { log, terms };
}

// The record of family `family` at `pointer` of `wasm`'s memory: `record`, a plain object of the
// fields its binary lays out, in their order (dosNativeRecordBinary, DOS_BINARY_LAYOUTS), an array
// field as an array; and its `instance`. A record whose head names another family halts.
function dosNativeRecordRead(wasm, pointer, family) {
  const f = DOS_NATIVE_RECORD_FAMILIES.indexOf(family);
  if (f < 0) throw new Error(`Native record: no record family '${family}'.`);
  const struct = DOS_NATIVE_RECORD_STRUCTS[f + 1];
  const read = dosNativeReadStruct(new DataView(wasm.memory.buffer), pointer, struct);
  if (read.head.family !== f + 1) {
    throw new Error(`Native record: the record at ${pointer} is not a ${family} record.`);
  }
  const record = {};
  const layout = DOS_BINARY_LAYOUTS[dosNativeRecordBinary(wasm)][family];
  for (const name of Object.keys(layout.fields)) record[name] = read[name];
  return { record, instance: read.head.instance };
}
