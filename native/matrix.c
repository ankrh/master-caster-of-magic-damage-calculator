// MoM 1.31 matrix admission, attack calls, plan, exact frontier solver and sampler: the native matrix
// module, shipped as Calculator/combat_wasm_frontier.wasm and built by tools/build_native.js, which
// states the sampler's variant (RNG, BINOMIAL, BIN_MIN_N).
// A unity build: each layer is included once, in this order, into this one translation unit,
// so its static state and helpers stay internal and later layers read earlier ones directly.
#include <stdint.h>
#include "boundary.c"
#include "arena.c"
#include "click_admission.c"
#include "attack_calls.c"
#include "frontier_state.c"
#include "frontier_steps.c"
#include "terminal.c"
#include "frontier_run.c"
#include "plan.c"
#if !defined(RNG) || !defined(BINOMIAL) || !defined(BIN_MIN_N)
#error "tools/build_native.js states the sampler variant"
#endif
#include "sampler.c"
#include "plan_sample.c"
