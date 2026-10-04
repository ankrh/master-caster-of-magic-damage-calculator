// INSTRUMENT: WASM numeric terminal of bounded ordinary melee; read by F624 study maintainers.
#include <stdint.h>

// The JS plan compiler validates native application and PMF mass before this call.
// Arrays are f64 and disjoint; output has two f64 means.
__attribute__((export_name("solve_compact_melee")))
void solve_compact_melee(const double *a, int32_t na, const double *b, int32_t nb,
                         int32_t cap_a, int32_t cap_b, int32_t pending_a,
                         int32_t pending_b, double *out) {
  for (int32_t side = 0; side < 2; side++) {
    const double *row = side == 0 ? a : b;
    int32_t n = side == 0 ? na : nb;
    int32_t cap = side == 0 ? cap_a : cap_b;
    int32_t pending = side == 0 ? pending_a : pending_b;
    double mean = 0;
    for (int32_t damage = 0; damage < n; damage++) {
      double p = row[damage];
      if (p > 0) {
        int32_t next = (int16_t)(pending + damage);
        int32_t increment = next - pending;
        if (increment < 0) increment = 0;
        if (increment > cap) increment = cap;
        mean += p * increment;
      }
    }
    out[side] = mean;
  }
}
