// The Caster native engine module: the builds that serve the modern versions
// (NATIVE_ENGINES.caster, `native_module.js`, which loads and calls the modules).
'use strict';

// The versions the Caster engine serves, each with the build its module is compiled under (the
// BUILD token, which names the product Calculator/caster_engine_<build>.wasm.js) and the base64
// text that product holds (native/caster/engine.c, tools/build_native.js).
const CASTER_ENGINE_BUILDS = Object.freeze({
  'com2_1.05.11': Object.freeze({ build: 'COM2', text: () => CASTER_ENGINE_WASM_COM2 }),
});
