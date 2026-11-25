// The Caster engine module, the unity build of the modern versions' engine (CoM2 and Warlord share
// the routines of their one Caster.exe, each with its own script functions and INI data): its
// header, the shared boundary, arena, recorder and record store (native/common/), the
// translation's engine state, the unit recalculation, the unit-creation routines, the
// `UNITS.INI` loader, the spell effects, the scripts they run, the combat start, the overland
// cast, the requests' admission screens, the combat cast and the runner, and the preparation
// sequence. One module is built per version it serves from these sources, with BUILD
// defined to that version's token, by tools/build_native.js, which ships each as
// Calculator/caster_engine_<build>.wasm.js; the builds and the versions they serve are
// CASTER_ENGINE_BUILDS (Calculator/caster_module.js). The other engine's unity build is
// native/engine.c.
// A unity build: each layer is included once, in this order, into this one translation unit.
// Every site the module names is a Caster.exe virtual address, the one build's
// (tools/port_site_audit.js).

// The build tokens, one per version the engine serves.
#define COM2 1
#define WARLORD 2
#if !defined(BUILD) || (BUILD != COM2 && BUILD != WARLORD)
#error "BUILD must be COM2 or WARLORD (tools/build_native.js passes -DBUILD=<build>)"
#endif
#include <stdint.h>
// The header generated from CASTER_NATIVE_DECLARATIONS (Calculator/caster_abi.js), which includes
// the shared native/common/native_abi.h.
#include "caster_native.h"
#include "../common/boundary.c"
#include "../common/arena.c"
#include "../common/recorder.c"
#include "../common/record_store.c"
#include "translate.c"
// The recalculation reads whether combat is active (native/caster/units.c).
static int Iscombat(const CasterEngineState *g);
// Its two script hooks run the version's scripts (scripts_com2.c, scripts_warlord.c).
static void UnitCalcPre_CAS(CasterEngineState *g,int64_t U);
static void UnitCalc_CAS(CasterEngineState *g,int64_t U);
#include "recalculate.c"
// The scripts call the unit routines and the unit routines the scripts: each version's own
// (scripts_com2.c, scripts_warlord.c).
static void CreateUnit_CAS(CasterEngineState *g,int64_t C,int64_t U);
#include "units.c"
#include "city.c"
#include "init.c"
#include "spells.c"
#include "scripts.c"
#if BUILD == COM2
#include "scripts_com2.c"
#elif BUILD == WARLORD
#include "scripts_warlord.c"
#endif
// The click's solver: the engine-free core (native/solver_core/), included between the Caster hooks
// it reads (frontier_state.c), whose damage routines the combat start also runs, and the Caster
// step driver; before the driver, the records' reads of an `ApplyAttack` call, which its kernel
// takes.
#include "frontier_state.c"
#include "combat_start.c"
#include "spelleffect.c"
// The admission screens, the combat cast and the request runner the preparation runs.
#include "spelltargeting.c"
#include "combat_spells.c"
#include "requests.c"
#include "prepare.c"
#include "../solver_core/frontier.c"
#include "../solver_core/card.c"
#include "../solver_core/outcomes.c"
#include "apply_attack.c"
#include "frontier_steps.c"
// The click: its admission, the plan of its calls, and the plan's run over the frontier; then its
// sampler, which walks the plan; its terminal, which reads the final records and makes the
// matrix's means; the card sink's Caster part; and the matrix's batch of cells.
#include "click.c"
#include "sampler.c"
#include "terminal.c"
#include "card_sink.c"
#include "matrix.c"
