// Plan sample: the export that samples the admitted plan (native/plan.c) with the matrix sampler
// (native/sampler.c), for a cell whose exact solve stopped.
// Part of the engine module; included by native/engine.c after the plan and the sampler.

// The sample count whose damage sums stay exact: each sample's damage is at most a cap, below 2^31,
// so 2^22 samples sum below 2^53.
#define PLAN_SAMPLE_LIMIT (1<<22)

// The seed hashes every byte of the plan. NativePlan holds 32-bit words alone, so it has no
// padding byte.
_Static_assert(_Alignof(NativePlan)==4&&sizeof(NativePlan)%4==0,"NativePlan holds 32-bit words");

// Samples the admitted plan `samples` times from the FNV-1a hash of its bytes (NativePlan), and
// publishes the seed and the two mean damages in the cell result. A plan holding a descriptor its
// build cannot take (`invalid`, plan_build) is not sampled.
__attribute__((export_name("native_plan_sample")))
void native_plan_sample(int32_t samples){
  if(!native_plan_admitted)HALT("native_plan_sample: the last pair is not admitted, so no plan is current.");
  if(native_plan.invalid)HALT("native_plan_sample: the plan holds a descriptor its build cannot take.");
  if(native_plan.gap)HALT("native_plan_sample: the plan is a native gap.");
  if(samples<1||samples>PLAN_SAMPLE_LIMIT)
    halt_value(HALT_ERROR,"native_plan_sample: %d samples is outside 1..PLAN_SAMPLE_LIMIT.",samples);
  trace_begin(0);
  u32 seed=2166136261u;
  const unsigned char *bytes=(const unsigned char *)&native_plan;
  for(unsigned i=0;i<sizeof native_plan;i++)seed=(seed^bytes[i])*16777619u;
  double sum[2];
  sample_run(&native_plan,seed,samples,sum);
  native_cell.sample_seed=seed;
  native_cell.mean[0]=sum[0]/samples;
  native_cell.mean[1]=sum[1]/samples;
}
