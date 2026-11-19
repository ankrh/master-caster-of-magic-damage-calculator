// The DOS engine module: its header, the shared boundary, arena and recorder (native/common/),
// the translation's engine state, the unit calculation routines, shared routines, the combat start, the combat casts, the overland casts,
// the preparation sequence, click admission, attack calls, plan, exact frontier solver with its
// matrix-means and card sinks, sampler, and the probes the unit checks call. One module is built
// per DOS build from these sources, with BUILD defined to that build's token (-DBUILD=MOM131),
// by tools/build_native.js, which ships each as Calculator/dos_engine_<build>.wasm.js; the
// builds and the versions they serve are DOS_ENGINE_BUILDS (Calculator/dos_module.js). The other
// engine's unity build is native/caster/engine.c.
// A unity build: each layer is included once, in this order, into this one translation unit,
// so its static state and helpers stay internal and later layers read earlier ones directly. A
// layer included under a `#if BUILD` condition is compiled only for those builds
// (tools/port_site_audit.js reads the conditions).

// The build tokens of the reconstruction's `#if BUILD == ...` branches, in its 131 / 160 / com1
// order (Reference docs/DOS reconstructed/README.md, *One source, three builds*). A branch tests
// builds explicitly, never by ordering.
#define MOM131 1
#define CP160 2
#define COM1 3
#if !defined(BUILD) || (BUILD != MOM131 && BUILD != CP160 && BUILD != COM1)
#error "BUILD must be MOM131, CP160 or COM1 (tools/build_native.js passes -DBUILD=<build>)"
#endif
#include <stdint.h>
// The header generated from DOS_NATIVE_DECLARATIONS (Calculator/dos_abi.js), which includes the
// shared native/common/native_abi.h, and the engine constants only the C reads.
#include "dos_native.h"
#include "engine_constants.h"
#include "common/boundary.c"
#include "common/arena.c"
#include "common/recorder.c"
#include "common/record_store.c"
// A site's address in the build the module is compiled for, where the reconstruction annotates a
// statement shared by the builds at a different address in each: `a131` in MoM 1.31's, `a160` in
// CP 1.60's and `acom1` in CoM 1's, `AT(a131,a160,acom1)`; a statement CoM 1 does not compile names
// two, `AT(a131,a160)`, which does not compile in CoM 1's module. A site written as a bare literal
// names the same address in every build that compiles it (`160:=`, `com1:=`), and one in a
// `#if BUILD` arm the arm's build's (tools/port_site_audit.js).
#define AT_PICK_(_1,_2,_3,name,...) name
#define AT(...) AT_PICK_(__VA_ARGS__,AT3_,AT2_,AT1_)(__VA_ARGS__)
#if BUILD == MOM131
#define AT2_(a131,a160) (a131)
#define AT3_(a131,a160,acom1) (a131)
#elif BUILD == CP160
#define AT2_(a131,a160) (a160)
#define AT3_(a131,a160,acom1) (a160)
#elif BUILD == COM1
#define AT2_(a131,a160) AT_names_no_CoM_1_address
#define AT3_(a131,a160,acom1) (acom1)
#endif
#include "translate.c"
#include "unitcalc.c"
#include "shared_routines.c"
#include "combat_start.c"
#include "combat_casts.c"
#include "overland.c"
#include "prepare.c"
// The click: its admission, attack calls, plan, solver and sampler. The solver is the engine-free
// core (native/solver_core/), included between the DOS hooks it reads (frontier_state.c) and the
// DOS step driver that runs it: the card sink's riders and final records, the steps, the
// exchange, the row driver, the plan and the sampler; and the matrix's batch of cells.
#include "click_admission.c"
#include "attack_calls.c"
#include "frontier_state.c"
#include "solver_core/frontier.c"
#include "solver_core/card.c"
#include "solver_core/outcomes.c"
#include "card_sink.c"
#include "frontier_steps.c"
#include "terminal.c"
#include "frontier_run.c"
#include "plan.c"
#include "sampler.c"
#include "plan_sample.c"
#include "plan_matrix.c"
#include "probes.c"
