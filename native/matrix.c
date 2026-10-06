// MoM 1.31 matrix admission, attack calls, plan and exact frontier solver: the native matrix module,
// shipped as Calculator/combat_wasm_frontier.wasm and built by tools/build_native.js.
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
