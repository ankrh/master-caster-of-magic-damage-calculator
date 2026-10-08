// MoM 1.31 engine-record recorder, the translation's engine state, the unit calculation routines,
// shared routines, the combat start, the combat casts, the overland casts, the preparation sequence,
// click admission, attack calls, plan, exact frontier solver with its matrix-means and card sinks,
// sampler, and the probes the unit checks call: the native engine module, dos_engine.wasm,
// shipped as Calculator/dos_engine.wasm.js and built by tools/build_native.js.
// A unity build: each layer is included once, in this order, into this one translation unit,
// so its static state and helpers stay internal and later layers read earlier ones directly.
#include <stdint.h>
#include "boundary.c"
#include "arena.c"
#include "recorder.c"
#include "translate.c"
#include "unitcalc.c"
#include "shared_routines.c"
#include "combat_start.c"
#include "combat_casts.c"
#include "overland.c"
#include "prepare.c"
#include "click_admission.c"
#include "attack_calls.c"
#include "frontier_state.c"
#include "card_sink.c"
#include "frontier_steps.c"
#include "terminal.c"
#include "frontier_run.c"
#include "plan.c"
#include "sampler.c"
#include "plan_sample.c"
#include "probes.c"
