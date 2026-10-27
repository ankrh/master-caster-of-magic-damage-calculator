// The Caster native engine module's interface: the declarations tools/build_native.js generates
// the module's C header, native/caster/caster_native.h, from, collected in
// CASTER_NATIVE_DECLARATIONS and fingerprinted with the shared declarations (nativeFingerprint,
// `native_abi.js`). The module runs no routine and holds no record, so it declares nothing of its
// own.
'use strict';

const CASTER_NATIVE_DECLARATIONS = Object.freeze({});
const CASTER_NATIVE_FINGERPRINT = nativeFingerprint(CASTER_NATIVE_DECLARATIONS);
