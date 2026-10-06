// The sampler's instrument build: the sampler (native/sampler.c) standalone, with the exports its
// instruments read (tools/solver_wasm_study.js builds it; createCombatSampler in
// tools/sampler_projection.js drives it). The variant defines are the instrument's own; the engine
// module states the shipped variant (tools/build_native.js). Never shipped.
#include "sampler.c"
#define EXPORT(name) __attribute__((export_name(name)))

EXPORT("input_ptr") Input *input_ptr(void) { return &input; }
EXPORT("result_ptr") double *result_ptr(void) { return result; }
EXPORT("input_bytes") int input_bytes(void) { return sizeof(Input); }
#if BINOMIAL
EXPORT("prepare_binomial") void prepare_binomial(void) { sample_prepare(); }
EXPORT("bin_epoch") u64 bin_epoch(void) { return bin_generation; }
EXPORT("bin_table_count") int bin_table_count(void) { return bin_size; }
EXPORT("bin_table_ptr") BinTable *bin_table_ptr(int i) { if(i<0 || i>=bin_size)__builtin_trap();return &bin_storage[i]; }
EXPORT("bin_reserved_bytes") int bin_reserved_bytes(void) { return sizeof(bin_storage)+sizeof(bin_index); }
EXPORT("bin_probe") void bin_probe(int n,int t,int samples,u32 seed,u32 *histogram) {
  bin_reset();bin_prepare(n,t);Random r;random_init(&r,seed);
  for(int k=0;k<=n;k++)histogram[k]=0;
  for(int i=0;i<samples;i++)histogram[count(&r,n,t)]++;
}
#endif
#if COVERAGE
EXPORT("coverage") u32 observed_coverage(void) { return coverage; }
#endif
EXPORT("trace_configure") void trace_configure(double *output,int capacity,int samples) {
  trace_output=output;trace_capacity=capacity;trace_samples=samples;trace_size=0;
}
EXPORT("trace_count") int trace_count(void) {return trace_size;}
EXPORT("draws_low") u32 draws_low(void) {return (u32)last_draws;}
EXPORT("draws_high") u32 draws_high(void) {return (u32)(last_draws>>32);}
EXPORT("rng_ptr") Random *rng_ptr(void) { return &saved_rng; }
EXPORT("seed") void seed_rng(u32 seed) { sample_seed(seed); }
EXPORT("run_chunk") void run_chunk(int samples,u32 *histogram,double *raw) { sample_run(samples,histogram,raw); }
EXPORT("run") void run(int samples,u32 seed,u32 *histogram,double *raw) {
  sample_seed(seed); sample_run(samples,histogram,raw);
}
EXPORT("rng_bytes") int rng_bytes(void) { return sizeof(Random); }
EXPORT("generator_bytes") int generator_bytes(void) { return sizeof(Generator); }
EXPORT("rng_words") void rng_words(u32 seed,int n,Output *out) {
  Random r;random_init(&r,seed);
  for(int i=0;i<n;i++) out[i]=next_output(&r);
}
EXPORT("rng_dice") void rng_dice(u32 seed,int n,u32 *out) {
  Random r;random_init(&r,seed);
  for(int i=0;i<n;i++) out[i]=random_word(&r);
}
EXPORT("rng_bench") u32 rng_bench(u32 seed,int n) {
  Random r;random_init(&r,seed);return (u32)count(&r,n,153);
}
