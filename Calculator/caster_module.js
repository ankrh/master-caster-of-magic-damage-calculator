// The Caster native engine module: the builds that serve the modern versions, and how a module's
// sites and records are read from what a halt and a trace leave (NATIVE_ENGINES.caster,
// `native_module.js`, which loads and calls the modules).
'use strict';

// The versions the Caster engine serves, each with the build its module is compiled under (the
// BUILD token, which names the product Calculator/caster_engine_<build>.wasm.js) and the base64
// text that product holds (native/caster/engine.c, tools/build_native.js).
const CASTER_ENGINE_BUILDS = Object.freeze({
  'com2_1.05.11': Object.freeze({ build: 'COM2', text: () => CASTER_ENGINE_WASM_COM2 }),
  'com2_warlord_1.5.12.9': Object.freeze({ build: 'WARLORD',
    text: () => CASTER_ENGINE_WASM_WARLORD }),
});

// The build a Caster site names (tools/port_site_audit.js): the one executable's virtual
// addresses, which CoM2 1.05.11 and Warlord 1.5.12.9 share.
const CASTER_NATIVE_SITE_BUILD = 'com2';

// A halted store's index for a scalar field (RECORD_NO_INDEX, native/common/record_store.c).
const CASTER_NATIVE_NO_INDEX = -(2n ** 63n);

// The site of a store or value: `<routine>@com2:0x<ADDRESS>`, the address as eight upper-case
// hexadecimal digits, as the Caster reconstructions write it, or `stated:<source>`.
function casterNativeSite(wasm, stated, site, address) {
  const name = nativeString(wasm, site);
  return stated ? `stated:${name}` : `${name}@${CASTER_NATIVE_SITE_BUILD}:0x`
    + `${(address >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

// The error of a refused store's halt `halt` (Halt, nativeHaltError) with its message `message`,
// naming the field, the site, the value and the innermost routine frame.
function casterNativeStoreHaltError(wasm, halt, message) {
  const field = CASTER_NATIVE_RECORD_FIELDS[halt.field];
  const index = halt.index === CASTER_NATIVE_NO_INDEX ? '' : `[${halt.index}]`;
  const site = halt.site ? casterNativeSite(wasm, halt.stated, halt.site, halt.address) : 'no site';
  const frame = halt.frame ? nativeString(wasm, halt.frame) : 'no routine frame';
  return new Error(`record_put: ${field ? `${field.family}.${field.path}` : `field ${halt.field}`}`
    + `${index} (${site}) would store ${halt.value}: ${message} (inside ${frame}).`);
}

// The write cause of the code `code` (CASTER_WRITE_CAUSES, numbered from 1).
function casterWriteCauseOfCode(code) {
  const cause = CASTER_WRITE_CAUSES[code - 1];
  if (!cause) throw new Error(`Native trace: write cause ${code} is not declared.`);
  return cause;
}
