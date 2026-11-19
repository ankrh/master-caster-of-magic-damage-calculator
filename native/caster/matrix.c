// The matrix's cells, run in a batch: each cell of the batch area (CasterMatrixCell, declared by
// CASTER_NATIVE_MATRIX_CELL, Calculator/caster_abi.js) made as the card makes its click, with its
// facts written to the cell as each call returns, for casterNativeMatrixCells
// (Calculator/caster_card.js) to read once.
// Part of the engine module; included by native/caster/engine.c after the click, its sampler and
// its terminal, not compiled alone.

static CasterMatrixCell click_matrix_batch[MATRIX_BATCH_CAP];
// The batch cell running, which a halt leaves naming the cell it halted in.
static int32_t click_matrix_at;

__attribute__((export_name("native_click_matrix_batch")))
int32_t native_click_matrix_batch(void){return (int32_t)(uintptr_t)click_matrix_batch;}
__attribute__((export_name("native_click_matrix_at")))
int32_t native_click_matrix_at(void){return click_matrix_at;}

// The seed a sampled cell's sampler starts from (native_click_sample): the FNV-1a hash, continued
// from the attacker row's key, of the defender row's key, the Ranged attack control and the
// distance, each as four little-endian bytes. The same pair under the same settings is sampled
// alike in every matrix.
static uint32_t click_matrix_seed(const CasterMatrixCell *c,int32_t ranged,int32_t distance){
  const uint32_t words[3]={c->defender_key,ranged?1u:0u,(uint32_t)distance};
  uint32_t h=c->attacker_key;
  for(int w=0;w<3;w++)for(int b=0;b<4;b++)h=(h^((words[w]>>(8*b))&0xFFu))*16777619u;
  return h;
}

// The cell `c`: its rows' states kept as the cards' (native_click_keep_input), the click planned
// at `distance` with the Ranged attack control `ranged` (native_click_plan), and an admitted click
// of that kind solved exactly within `timeout` milliseconds of the solve's start, a negative
// `timeout` none (native_click_solve_means); where the solve stops at the deadline or at memory,
// the plan sampled `samples` times from the cell's seed (native_click_sample) and the means taken
// over the sampled bank (native_click_means). The cell records the milliseconds on the module's
// clock (frontier_clock_now) of the solve, and of the sample with the means over its bank.
static void click_matrix_cell(CasterMatrixCell *c,int32_t ranged,int32_t distance,double timeout,
  int32_t samples){
  c->plan=CLICK_NONE;
  c->refusal_site=0;
  c->ranged=0;
  c->solve=c->sample_status=c->means_status=MATRIX_NOT_RUN;
  c->seed=0;
  c->solve_ms=c->sample_ms=0;
  for(int side=0;side<2;side++){c->start_hp[side]=0;c->mean[side]=0;}
  native_click_keep_input(0,c->attacker);
  native_click_keep_input(1,c->defender);
  c->plan=native_click_plan(ranged,distance,0);
  if(c->plan==CLICK_REFUSED){c->refusal_site=(uint32_t)native_click_refusal_site();return;}
  if(c->plan!=CLICK_ADMITTED)return;
  c->ranged=native_click_ranged();
  if((c->ranged!=0)!=(ranged!=0))return;
  const double solve_start=frontier_clock_now();
  int32_t status=c->solve=native_click_solve_means(timeout<0?-1:solve_start+timeout);
  c->solve_ms=frontier_clock_now()-solve_start;
  if(status==SOLVE_DEADLINE||status==SOLVE_CAPACITY){
    c->seed=click_matrix_seed(c,ranged,distance);
    const double sample_start=frontier_clock_now();
    status=c->sample_status=native_click_sample(samples,c->seed);
    if(status==SOLVE_OK)status=c->means_status=native_click_means();
    c->sample_ms=frontier_clock_now()-sample_start;
  }
  if(status!=SOLVE_OK)return;
  for(int side=0;side<2;side++){
    c->mean[side]=native_click_mean(side);
    c->start_hp[side]=native_click_start_hp(side);
  }
}

// Runs the batch area's cells `from` to `to`, exclusive, each as click_matrix_cell states with the
// batch's `ranged`, `distance`, `timeout` and `samples`. A halt ends the call in the cell
// native_click_matrix_at names, whose facts stand as far as they were written.
__attribute__((export_name("native_click_matrix_cells")))
void native_click_matrix_cells(int32_t from,int32_t to,int32_t ranged,int32_t distance,
  double timeout,int32_t samples){
  if(from<0||to<from||to>MATRIX_BATCH_CAP)HALT("native_click_matrix_cells: no such cells.");
  for(click_matrix_at=from;click_matrix_at<to;click_matrix_at++)
    click_matrix_cell(&click_matrix_batch[click_matrix_at],ranged,distance,timeout,samples);
}
