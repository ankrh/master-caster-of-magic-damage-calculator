// The Caster engine module, the unity build of the modern versions' engine (CoM2 and Warlord share
// the routines of their one Caster.exe, each with its own script functions and INI data): its
// header and the shared boundary, arena and recorder (native/common/). One module is built per
// version it serves from these sources, with BUILD defined to that version's token, by
// tools/build_native.js, which ships each as Calculator/caster_engine_<build>.wasm.js; the builds
// and the versions they serve are CASTER_ENGINE_BUILDS (Calculator/caster_module.js). The other
// engine's unity build is native/engine.c.
// The module runs no routine and holds no record, so it includes neither the solver core
// (native/solver_core/), whose engine hooks are the engine's records, die model and row extension,
// nor the record store (native/common/record_store.c), which reads the engine's records.
// A unity build: each layer is included once, in this order, into this one translation unit.

// The build tokens, one per version the engine serves.
#define COM2 1
#if !defined(BUILD) || BUILD != COM2
#error "BUILD must be COM2 (tools/build_native.js passes -DBUILD=<build>)"
#endif
#include <stdint.h>
// The header generated from CASTER_NATIVE_DECLARATIONS (Calculator/caster_abi.js), which includes
// the shared native/common/native_abi.h.
#include "caster_native.h"
#include "../common/boundary.c"
#include "../common/arena.c"
#include "../common/recorder.c"
