// The DOS native engine modules: the builds that serve the DOS versions, and how a module's
// build, sites and records are read from what a halt and a trace leave (NATIVE_ENGINES.dos,
// `native_module.js`, which loads and calls the modules).
'use strict';

// The DOS versions the engine port serves, each with the build its module is compiled under (the
// BUILD token, which names the product Calculator/dos_engine_<build>.wasm.js) and the base64 text
// that product holds. One module is built per DOS build from the same sources under its BUILD
// define (native/engine.c, tools/build_native.js).
const DOS_ENGINE_BUILDS = Object.freeze({
  'mom_1.31': Object.freeze({ build: 'MOM131', text: () => DOS_ENGINE_WASM_MOM131 }),
  'mom_cp_1.60.00': Object.freeze({ build: 'CP160', text: () => DOS_ENGINE_WASM_CP160 }),
  'com_6.08': Object.freeze({ build: 'COM1', text: () => DOS_ENGINE_WASM_COM1 }),
});

// A halted store's index for a scalar field (RECORD_NO_INDEX, native/common/record_store.c).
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
  const name = nativeString(wasm, site);
  text = stated ? `stated:${name}`
    : `${name}@${texts.build}:0x${address.toString(16).toUpperCase()}`;
  bySite.set(key, text);
  return text;
}

// The error of a refused store's halt `halt` (Halt, nativeHaltError) with its message `message`:
// it names the field, the site, the value and the innermost routine frame, and is marked
// `unestablishedSource` where the field's signedness is unresolved (dosNativeUnresolvedValue).
function dosNativeStoreHaltError(wasm, halt, message) {
  const field = dosNativeModuleField(wasm, halt.field);
  const index = halt.index === DOS_NATIVE_NO_INDEX ? '' : `[${halt.index}]`;
  const site = halt.site ? dosNativeSite(wasm, halt.stated, halt.site, halt.address) : 'no site';
  const frame = halt.frame ? nativeString(wasm, halt.frame) : 'no routine frame';
  const error = new Error(`record_put: ${field ? `${field.family}.${field.name}`
    : `field ${halt.field}`}${index} (${site}) would store ${halt.value}: ${message} `
    + `(inside ${frame}).`);
  if (field && dosNativeUnresolvedValue(field, halt.value)) error.unestablishedSource = true;
  return error;
}

// Whether the value `value` (a BigInt) stored into the field descriptor `field`
// (DOS_NATIVE_RECORD_FIELDS) is one the recorder refuses because the field's signedness is
// unresolved (F398): a value outside [0, half) of the field's width, which its two readings
// would hold differently (record_put, native/common/record_store.c). The recorder's checks before that one,
// of the store's cause, source and frame and its record's family, refuse a store whatever its
// value, and a halt of one of them on such a value is recognised the same.
function dosNativeUnresolvedValue(field, value) {
  const half = 1n << BigInt(8 * field.width - 1);
  return field.store === 'UNRESOLVED' && (value < 0n || value >= half);
}

// Runs `compute` and returns its result, or null where the module halts on a store whose value
// is not established, its field's signedness being unresolved (`unestablishedSource`,
// dosNativeStoreHaltError). Any other throw propagates.
function dosUnlessUnestablished(compute) {
  try {
    return compute();
  } catch (error) {
    if (!error.unestablishedSource) throw error;
    return null;
  }
}

// The record of family `family` at `pointer` of `wasm`'s memory: `record`, a plain object of the
// fields its binary lays out, in their order (dosNativeRecordBinary, DOS_BINARY_LAYOUTS), an array
// field as an array; and its `instance`. A record whose head names another family halts.
function dosNativeRecordRead(wasm, pointer, family) {
  const f = DOS_NATIVE_RECORD_FAMILIES.indexOf(family);
  if (f < 0) throw new Error(`Native record: no record family '${family}'.`);
  const struct = DOS_NATIVE_RECORD_STRUCTS[f];
  const read = nativeReadStruct(new DataView(wasm.memory.buffer), pointer, struct);
  if (read.head.family !== f + 1) {
    throw new Error(`Native record: the record at ${pointer} is not a ${family} record.`);
  }
  const record = {};
  const layout = DOS_BINARY_LAYOUTS[dosNativeRecordBinary(wasm)][family];
  for (const name of Object.keys(layout.fields)) record[name] = read[name];
  return { record, instance: read.head.instance };
}
