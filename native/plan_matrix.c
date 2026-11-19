// The matrix's cells, run in a batch: each cell of the batch area (MatrixCell, declared by
// DOS_NATIVE_MATRIX_CELL, Calculator/dos_abi.js) admitted, solved and where its solve stops
// sampled, with its facts written to the cell as each call returns, for dosNativeMatrixCells
// (Calculator/dos_card.js) to read once.
// Part of the engine module; included by native/engine.c after the plan and its sample, not
// compiled alone.

static MatrixCell plan_matrix_batch[MATRIX_BATCH_CAP];
// The batch cell running, which a halt leaves naming the cell it halted in.
static int32_t plan_matrix_at;

__attribute__((export_name("native_plan_matrix_batch")))
int32_t native_plan_matrix_batch(void){return (int32_t)(uintptr_t)plan_matrix_batch;}
__attribute__((export_name("native_plan_matrix_at")))
int32_t native_plan_matrix_at(void){return plan_matrix_at;}

// The cell `c`: its pair under the context packed at `context` (native_plan_pair); an admitted
// plan of the kind of attack `ranged` states solved exactly within `timeout` milliseconds of the
// solve's start, a negative `timeout` none (native_plan_solve); and where the solve stops at the
// deadline or at memory, the plan sampled `samples` times (native_plan_sample). The cell result
// each call leaves is copied to the cell as it returns, and the solve's and the sample's
// milliseconds on the module's clock (frontier_clock_now).
static void plan_matrix_cell(MatrixCell *c,int32_t context,int32_t ranged,double timeout,
  int32_t samples){
  c->pair=c->solve=c->sampled=MATRIX_NOT_RUN;
  c->solve_ms=c->sample_ms=0;
  c->result=(NativeCellResult){0};
  c->pair=native_plan_pair(c->attacker,c->defender,context);
  c->result=native_cell;
  if(c->pair!=PAIR_ADMITTED)return;
  if((native_cell.admission.click.ranged!=0)!=(ranged!=0))return;
  const double solve_start=frontier_clock_now();
  c->solve=native_plan_solve(timeout<0?-1:solve_start+timeout);
  c->solve_ms=frontier_clock_now()-solve_start;
  c->result=native_cell;
  if(c->solve!=SOLVE_CAPACITY&&c->solve!=SOLVE_DEADLINE)return;
  const double sample_start=frontier_clock_now();
  native_plan_sample(samples);
  c->sample_ms=frontier_clock_now()-sample_start;
  c->sampled=1;
  c->result=native_cell;
}

// Runs the batch area's cells `from` to `to`, exclusive, each as plan_matrix_cell states with the
// batch's `context`, `ranged`, `timeout` and `samples`. A halt ends the call in the cell
// native_plan_matrix_at names, whose facts stand as far as they were written.
__attribute__((export_name("native_plan_matrix_cells")))
void native_plan_matrix_cells(int32_t from,int32_t to,int32_t context,int32_t ranged,
  double timeout,int32_t samples){
  if(from<0||to<from||to>MATRIX_BATCH_CAP)HALT("native_plan_matrix_cells: no such cells.");
  for(plan_matrix_at=from;plan_matrix_at<to;plan_matrix_at++)
    plan_matrix_cell(&plan_matrix_batch[plan_matrix_at],context,ranged,timeout,samples);
}
