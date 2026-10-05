// Frontier state: the deadline, the cell record transitions, and the frontier's rows, scratch and descriptors.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
__attribute__((import_module("env"),import_name("frontier_clock_now")))
extern double frontier_clock_now(void);
static double frontier_deadline=-1;
static void frontier_set_deadline(double deadline){frontier_deadline=deadline;}
static int frontier_deadline_hit(void){
  return frontier_deadline>=0&&frontier_clock_now()>=frontier_deadline;
}

// record damage[3], front damage, figures, extra hits, hits, pending[3].
static int64_t cell[10];
static int64_t applied[7];
// Work counted between deadline checks in the terminal means.
static uint64_t terminal_add_work;

static int64_t word(int64_t value) {
  uint16_t bits = (uint16_t)value;
  return (int16_t)bits;
}

// The three category additions narrow separately at the attack's word stores.
static void cell_book(int64_t normal, int64_t undead, int64_t irreversible) {
  cell[7] = word(cell[7] + normal);
  cell[8] = word(cell[8] + undead);
  cell[9] = word(cell[9] + irreversible);
}

// 0 succeeds; 1 reaches the native signed division by zero.
static int32_t cell_apply(void) {
  for (int i = 0; i < 7; i++) applied[i] = cell[i];
  int64_t total = word(word(word(cell[7] + cell[8]) + cell[9]));
  if (total <= 0 || cell[4] <= 0) return 0;
  for (int i = 0; i < 3; i++) {
    int64_t sum_word = word(cell[i] + cell[7+i]);
    applied[i] = sum_word > 200 ? 200 : (uint8_t)(cell[i] + cell[7+i]);
  }
  total = word(total + cell[3]);
  if (total > 0) {
    if (cell[6] == 0) return 1;
    int64_t killed = total / cell[6];
    if (killed > cell[4]) killed = cell[4];
    applied[4] = (int8_t)(cell[4] - killed);
    applied[3] = total % cell[6];
  }
  if (applied[4] <= 0) applied[4] = 0;
  return 0;
}
// Status-only equivalent of cell_apply when its applied[] record is unused.
static int cell_apply_would_divide_by_zero(void){
  if(cell[4]<=0||cell[6]!=0)return 0;
  int64_t total=word(word(word(cell[7]+cell[8])+cell[9]));
  return total>0&&word(total+cell[3])>0;
}

// 0 succeeds; 1 reaches the native signed division by zero.
static int32_t cell_first_figures(void) {
  if (cell[6] == 0) return 1;
  int64_t lost = 0;
  for (int i = 7; i < 10; i++) lost = word(lost + cell[i] / cell[6]);
  applied[4] = word(cell[4] - lost);
  return 0;
}

// Life Steal calls Battle_Unit_Heal with temp_hits=1. This ports its direct
// category, figure restoration and surplus-HP stores. The constructor and
// battlefield recalculation continuation remain outside this primitive.
// 0 succeeds; 1 has invalid Max_Figures; 2 cannot restore through zero hits.
static int32_t cell_heal_direct(int64_t amount, int64_t max_figures, int64_t base_hits) {
  if(amount<0||max_figures<=0)return 1;
  int64_t regular=(uint8_t)cell[0]-amount;
  int64_t undead=(uint8_t)cell[1];
  if(regular<0){undead+=regular;regular=0;if(undead<0)undead=0;}
  cell[0]=(uint8_t)regular;
  cell[1]=(uint8_t)undead;
  cell[2]=(uint8_t)cell[2];
  int64_t top=0;
  cell[3]-=amount;
  if(cell[3]<0){
    top=cell[3];cell[3]=0;
    while(top<0&&max_figures>cell[4]){
      if(cell[6]<=0)return 2;
      cell[4]=(int8_t)(cell[4]+1);
      top+=cell[6];
    }
    if(top>0)cell[3]=top;
  }
  if(top<0)top=-top;
  if(max_figures<=top){
    cell[5]+=top/max_figures;
  }
  cell[6]=base_hits+cell[5];
  return 0;
}

// Growing sparse two-sided frontier. Resource exhaustion returns status 1; invalid
// descriptors return status 4 rather than silently losing modeled riders.
#define ROW_CAP 8192
#define HIST_CAP 65536
#define ROW_HASH_CAP 32768
#define OUTCOME_CAP 1024
#define DICE_CAP 64
#define HEAL_CAP 4096
#define TOUCH_CAP 8192
#define AREA_PATH_CAP 8192
typedef struct { int64_t kind[3]; double probability; } FrontierOutcome;
// Conventional per-figure attack: strength, target defense and hits, Invulnerability's
// reduction, Haste repeat, native damage category (0 regular, 1 undead), automatic damage,
// and the hit, block and Blur probabilities. Non-healing touch riders use FrontierTouch.
typedef struct {
  int32_t strength, defense, hp, invulnerability, haste, kind,automatic;
  double hit, block, blur;
} FrontierAttack;
static FrontierAttack frontier_attack;
static FrontierAttack frontier_terminal_attack[2];
static double frontier_terminal_mean[2];
static double frontier_fear_probability, fear_pmf_initial[DICE_CAP+1];
static double *fear_pmf=fear_pmf_initial;
static int32_t frontier_fear_active;
// A gaze call's Stoning and Death kill loops and Doom damage.
typedef struct {
  double kill_fail;
  int32_t kill_hp,kill_kind;
  double death_fail;
  int32_t doom_strength;
} FrontierKill;
static double frontier_kill_fail;
static int32_t frontier_kill_hp,frontier_kill_kind;
static double frontier_death_fail,frontier_death_pmf_initial[DICE_CAP+1];
static double *frontier_death_pmf=frontier_death_pmf_initial;
static int32_t frontier_doom_strength;
static double attack_single_initial[DICE_CAP+1];
static double *attack_single=attack_single_initial;
static double attack_dist_initial[OUTCOME_CAP],attack_work_initial[OUTCOME_CAP],
  attack_next_initial[OUTCOME_CAP];
static double *attack_dist=attack_dist_initial,*attack_work=attack_work_initial,
  *attack_next=attack_next_initial;
static double chain_initial[DICE_CAP+1][DICE_CAP+1];
static double *chain=(double *)chain_initial;
static int32_t dice_stride=DICE_CAP+1,dice_capacity=DICE_CAP;
static double hit_pmf_initial[DICE_CAP+1],block_pmf_initial[DICE_CAP+1];
static double *hit_pmf=hit_pmf_initial,*block_pmf=block_pmf_initial;
static double blur_prev2_initial[DICE_CAP+1],blur_prev1_initial[DICE_CAP+1],
  blur_next_initial[DICE_CAP+1];
static double *blur_prev2=blur_prev2_initial,*blur_prev1=blur_prev1_initial,
  *blur_next=blur_next_initial;
typedef struct {
  int32_t strength, defense, invulnerability, automatic, exit;
  double hit, block;
} FrontierArea;
static FrontierArea frontier_area;
static int32_t frontier_immolation_active;
static FrontierArea frontier_terminal_area[2];
static int32_t frontier_terminal_area_active[2];
static double area_single_initial[DICE_CAP+1],area_top_initial[DICE_CAP+1];
static double *area_single=area_single_initial,*area_top=area_top_initial;
typedef struct { int64_t figure_damage,total; double mass; } AreaPath;
static AreaPath area_paths_initial[2][AREA_PATH_CAP];
static AreaPath *area_paths[2]={area_paths_initial[0],area_paths_initial[1]};
static int32_t area_path_capacity=AREA_PATH_CAP;
typedef struct {
  int32_t poison_strength,poison_kind;
  double poison_fail,stoning_fail,death_fail,dispel_fail,destruction_fail;
} FrontierTouch;
static FrontierTouch frontier_touch;
static FrontierOutcome touch_outcomes_initial[2][TOUCH_CAP];
static FrontierOutcome *touch_outcomes[2]={
  touch_outcomes_initial[0],touch_outcomes_initial[1]};
static FrontierTouch frontier_terminal_touch[2];
static FrontierOutcome terminal_touch_mix_initial[TOUCH_CAP];
static FrontierOutcome *terminal_touch_mix=terminal_touch_mix_initial;
typedef struct { int64_t state[10],raw; double probability; } HealPath;
static HealPath heal_paths_initial[2][HEAL_CAP];
static HealPath *heal_paths[2]={heal_paths_initial[0],heal_paths_initial[1]};
// Life Steal's healing source and drain, per source side.
typedef struct { int32_t max_figures,base_hits,eff_res,active; } FrontierHeal;
static int32_t heal_max_figures[2],heal_base_hits[2],heal_eff_res[2];
static int32_t heal_active[2];
static HealPath terminal_counter_paths_initial[HEAL_CAP],
  terminal_first_paths_initial[HEAL_CAP];
static HealPath *terminal_counter_paths=terminal_counter_paths_initial,
  *terminal_first_paths=terminal_first_paths_initial;
typedef struct {int32_t figures;int64_t raw;double probability;} TerminalRawGroup;
static TerminalRawGroup terminal_raw_initial[HEAL_CAP];
static TerminalRawGroup *terminal_raw=terminal_raw_initial;
static int32_t terminal_raw_capacity=HEAL_CAP;
static uint32_t terminal_raw_deadline_work;
static FrontierOutcome terminal_counter_outcomes_initial[TOUCH_CAP],
  terminal_first_outcomes_initial[TOUCH_CAP];
static FrontierOutcome *terminal_counter_outcomes=terminal_counter_outcomes_initial,
  *terminal_first_outcomes=terminal_first_outcomes_initial;
static int32_t touch_capacity=TOUCH_CAP,heal_capacity=HEAL_CAP;
static double terminal_fear_pmf_initial[DICE_CAP+1],
  terminal_counter_fear_initial[DICE_CAP+1];
static double *terminal_fear_pmf=terminal_fear_pmf_initial,
  *terminal_counter_fear=terminal_counter_fear_initial;
typedef struct {
  int64_t side[2][10];
  int32_t fear_k, origin_figs;
  int32_t hist_head[2];
} FrontierRow;
typedef struct { int32_t next; int64_t damage; double mass; } FrontierHist;
static FrontierRow frontier_rows_initial[2][ROW_CAP];
static FrontierHist frontier_hist_initial[2][HIST_CAP+1];
static FrontierRow *frontier_rows[2]={frontier_rows_initial[0],frontier_rows_initial[1]};
static FrontierHist *frontier_hist[2]={frontier_hist_initial[0],frontier_hist_initial[1]};
static int32_t frontier_row_capacity[2]={ROW_CAP,ROW_CAP};
static int32_t frontier_hist_capacity[2]={HIST_CAP,HIST_CAP};
static int32_t frontier_row_count[2], frontier_hist_count[2];
static int32_t frontier_hash_initial[ROW_HASH_CAP];
static int32_t *frontier_hash=frontier_hash_initial;
static int32_t frontier_hash_capacity=ROW_HASH_CAP;
static int32_t frontier_outcome_capacity=OUTCOME_CAP;
static int64_t frontier_seed_cell[2][10];
static int32_t frontier_current;
// Capacity is an execution resource failure, never a semantic refusal. The
// caller falls back to sampling when it is reached.
static int32_t frontier_capacity_error;
static int capacity_build_failure(void){frontier_capacity_error=1;return -4;}
static int capacity_or_descriptor_status(void){return frontier_capacity_error?1:4;}
extern unsigned char __heap_base;
static uint32_t frontier_heap_cursor;
static void frontier_work_reset(void){
  terminal_add_work=0;
  terminal_raw_deadline_work=0;
}
static void *frontier_allocate(uint64_t bytes){
  if(frontier_heap_cursor==0)
    frontier_heap_cursor=(uint32_t)(uintptr_t)&__heap_base;
  uint64_t start=((uint64_t)frontier_heap_cursor+7)&~7ull;
  uint64_t end=start+bytes;
  if(end<start||end>UINT32_MAX){frontier_capacity_error=1;return 0;}
  uint64_t available=(uint64_t)__builtin_wasm_memory_size(0)*65536;
  if(end>available){
    uint64_t pages=(end-available+65535)/65536;
    if(pages>UINT32_MAX||__builtin_wasm_memory_grow(0,(uint32_t)pages)==-1){
      frontier_capacity_error=1;return 0;
    }
  }
  frontier_heap_cursor=(uint32_t)end;
  return (void *)(uintptr_t)start;
}
static int frontier_grow_outcomes(int64_t needed){
  if(needed<=frontier_outcome_capacity)return 0;
  int64_t cap=frontier_outcome_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  double *dist=frontier_allocate((uint64_t)cap*sizeof(double));
  double *work=frontier_allocate((uint64_t)cap*sizeof(double));
  double *next=frontier_allocate((uint64_t)cap*sizeof(double));
  if(!dist||!work||!next)return 1;
  for(int i=0;i<frontier_outcome_capacity;i++){
    dist[i]=attack_dist[i];work[i]=attack_work[i];next[i]=attack_next[i];
  }
  for(int i=frontier_outcome_capacity;i<cap;i++)dist[i]=work[i]=next[i]=0;
  attack_dist=dist;attack_work=work;attack_next=next;
  frontier_outcome_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_dice(int64_t needed){
  if(needed<=dice_capacity)return 0;
  int64_t cap=dice_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX-1){frontier_capacity_error=1;return 1;}
  uint64_t stride=(uint64_t)cap+1;
  double *chunk=frontier_allocate((12*stride+stride*stride)*sizeof(double));
  if(!chunk)return 1;
  double *old[12]={fear_pmf,frontier_death_pmf,attack_single,hit_pmf,
    block_pmf,area_single,area_top,terminal_fear_pmf,terminal_counter_fear,
    blur_prev2,blur_prev1,blur_next};
  double *vec[12];
  for(int j=0;j<12;j++){
    vec[j]=chunk+j*stride;
    for(int i=0;i<=dice_capacity;i++)vec[j][i]=old[j][i];
    for(int64_t i=(int64_t)dice_capacity+1;i<=cap;i++)vec[j][i]=0;
  }
  fear_pmf=vec[0];frontier_death_pmf=vec[1];attack_single=vec[2];
  hit_pmf=vec[3];block_pmf=vec[4];area_single=vec[5];area_top=vec[6];
  terminal_fear_pmf=vec[7];terminal_counter_fear=vec[8];
  blur_prev2=vec[9];blur_prev1=vec[10];blur_next=vec[11];
  chain=chunk+12*stride;dice_capacity=(int32_t)cap;
  dice_stride=(int32_t)stride;
  return 0;
}
static int frontier_grow_touch(int64_t needed){
  if(needed<=touch_capacity)return 0;
  int64_t cap=touch_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierOutcome *chunk=frontier_allocate(5*(uint64_t)cap*sizeof(FrontierOutcome));
  if(!chunk)return 1;
  FrontierOutcome *old[5]={touch_outcomes[0],touch_outcomes[1],
    terminal_touch_mix,terminal_counter_outcomes,terminal_first_outcomes};
  FrontierOutcome *next[5];
  for(int j=0;j<5;j++){
    next[j]=chunk+j*cap;
    for(int i=0;i<touch_capacity;i++)next[j][i]=old[j][i];
  }
  touch_outcomes[0]=next[0];touch_outcomes[1]=next[1];
  terminal_touch_mix=next[2];terminal_counter_outcomes=next[3];
  terminal_first_outcomes=next[4];touch_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_heal(int64_t needed){
  if(needed<=heal_capacity)return 0;
  int64_t cap=heal_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  HealPath *chunk=frontier_allocate(4*(uint64_t)cap*sizeof(HealPath));
  if(!chunk)return 1;
  HealPath *old[4]={heal_paths[0],heal_paths[1],
    terminal_counter_paths,terminal_first_paths};
  HealPath *next[4];
  for(int j=0;j<4;j++){
    next[j]=chunk+j*cap;
    for(int i=0;i<heal_capacity;i++)next[j][i]=old[j][i];
  }
  heal_paths[0]=next[0];heal_paths[1]=next[1];
  terminal_counter_paths=next[2];terminal_first_paths=next[3];
  heal_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_terminal_raw(int64_t needed){
  if(needed<=terminal_raw_capacity)return 0;
  int64_t cap=terminal_raw_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  TerminalRawGroup *next=frontier_allocate((uint64_t)cap*sizeof(TerminalRawGroup));
  if(!next)return 1;
  for(int i=0;i<terminal_raw_capacity;i++)next[i]=terminal_raw[i];
  terminal_raw=next;terminal_raw_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_area_paths(int64_t needed){
  if(needed<=area_path_capacity)return 0;
  int64_t cap=area_path_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  AreaPath *chunk=frontier_allocate(2*(uint64_t)cap*sizeof(AreaPath));
  if(!chunk)return 1;
  for(int bank=0;bank<2;bank++){
    AreaPath *next=chunk+bank*cap;
    for(int i=0;i<area_path_capacity;i++)next[i]=area_paths[bank][i];
    area_paths[bank]=next;
  }
  area_path_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_rows(int bank,int needed){
  if(needed<=frontier_row_capacity[bank])return 0;
  int64_t cap=frontier_row_capacity[bank];
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierRow *next=frontier_allocate((uint64_t)cap*sizeof(FrontierRow));
  if(!next)return 1;
  for(int i=0;i<frontier_row_count[bank];i++)next[i]=frontier_rows[bank][i];
  frontier_rows[bank]=next;frontier_row_capacity[bank]=(int32_t)cap;
  return 0;
}
static int frontier_grow_hist(int bank,int needed){
  if(needed<=frontier_hist_capacity[bank])return 0;
  int64_t cap=frontier_hist_capacity[bank];
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierHist *next=frontier_allocate(((uint64_t)cap+1)*sizeof(FrontierHist));
  if(!next)return 1;
  for(int i=0;i<=frontier_hist_count[bank];i++)next[i]=frontier_hist[bank][i];
  frontier_hist[bank]=next;frontier_hist_capacity[bank]=(int32_t)cap;
  return 0;
}

static uint32_t frontier_key_hash(const FrontierRow *row) {
  uint32_t h=2166136261u;
  for(int side=0;side<2;side++)for(int i=0;i<10;i++){
    uint64_t value=(uint64_t)row->side[side][i];
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  h=(h^(uint32_t)row->fear_k)*16777619u;
  h=(h^(uint32_t)row->origin_figs)*16777619u;
  return h;
}
static int frontier_same(const FrontierRow *a,const FrontierRow *b){
  if(a->fear_k!=b->fear_k||a->origin_figs!=b->origin_figs)return 0;
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)
    if(a->side[side][i]!=b->side[side][i])return 0;
  return 1;
}
static int frontier_grow_hash(int bank,int needed){
  if((int64_t)needed*2<frontier_hash_capacity)return 0;
  if(frontier_hash_capacity>INT32_MAX/2){frontier_capacity_error=1;return 1;}
  int32_t cap=frontier_hash_capacity*2;
  int32_t *next=frontier_allocate((uint64_t)cap*sizeof(int32_t));
  if(!next)return 1;
  for(int i=0;i<cap;i++)next[i]=0;
  for(int i=0;i<frontier_row_count[bank];i++){
    uint32_t slot=frontier_key_hash(&frontier_rows[bank][i])&(cap-1);
    while(next[slot])slot=(slot+1)&(cap-1);
    next[slot]=i+1;
  }
  frontier_hash=next;frontier_hash_capacity=cap;
  return 0;
}
static int32_t frontier_add_hist(int bank,int row,int side,int64_t damage,double mass){
  FrontierRow *dest=&frontier_rows[bank][row];
  for(int32_t n=dest->hist_head[side];n;n=frontier_hist[bank][n].next){
    FrontierHist *hist=&frontier_hist[bank][n];
    if(hist->damage==damage){hist->mass+=mass;return 0;}
  }
  if(frontier_grow_hist(bank,frontier_hist_count[bank]+1))return 1;
  int32_t n=++frontier_hist_count[bank];
  frontier_hist[bank][n]=(FrontierHist){dest->hist_head[side],damage,mass};
  dest->hist_head[side]=n;
  return 0;
}
static void frontier_reset(void){
  frontier_capacity_error=0;
  frontier_heap_cursor=(uint32_t)(uintptr_t)&__heap_base;
  frontier_rows[0]=frontier_rows_initial[0];
  frontier_rows[1]=frontier_rows_initial[1];
  frontier_hist[0]=frontier_hist_initial[0];
  frontier_hist[1]=frontier_hist_initial[1];
  frontier_row_capacity[0]=frontier_row_capacity[1]=ROW_CAP;
  frontier_hist_capacity[0]=frontier_hist_capacity[1]=HIST_CAP;
  frontier_hash=frontier_hash_initial;
  frontier_hash_capacity=ROW_HASH_CAP;
  attack_dist=attack_dist_initial;attack_work=attack_work_initial;
  attack_next=attack_next_initial;
  frontier_outcome_capacity=OUTCOME_CAP;
  fear_pmf=fear_pmf_initial;frontier_death_pmf=frontier_death_pmf_initial;
  attack_single=attack_single_initial;hit_pmf=hit_pmf_initial;
  block_pmf=block_pmf_initial;area_single=area_single_initial;
  area_top=area_top_initial;terminal_fear_pmf=terminal_fear_pmf_initial;
  terminal_counter_fear=terminal_counter_fear_initial;
  blur_prev2=blur_prev2_initial;blur_prev1=blur_prev1_initial;
  blur_next=blur_next_initial;chain=(double *)chain_initial;
  dice_capacity=DICE_CAP;dice_stride=DICE_CAP+1;
  touch_outcomes[0]=touch_outcomes_initial[0];
  touch_outcomes[1]=touch_outcomes_initial[1];
  terminal_touch_mix=terminal_touch_mix_initial;
  terminal_counter_outcomes=terminal_counter_outcomes_initial;
  terminal_first_outcomes=terminal_first_outcomes_initial;
  touch_capacity=TOUCH_CAP;
  heal_paths[0]=heal_paths_initial[0];heal_paths[1]=heal_paths_initial[1];
  terminal_counter_paths=terminal_counter_paths_initial;
  terminal_first_paths=terminal_first_paths_initial;
  terminal_raw=terminal_raw_initial;terminal_raw_capacity=HEAL_CAP;
  heal_capacity=HEAL_CAP;
  area_paths[0]=area_paths_initial[0];area_paths[1]=area_paths_initial[1];
  area_path_capacity=AREA_PATH_CAP;
  frontier_current=0;frontier_row_count[0]=1;frontier_row_count[1]=0;
  frontier_hist_count[0]=0;frontier_hist_count[1]=0;
  FrontierRow *row=&frontier_rows[0][0];
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)row->side[side][i]=frontier_seed_cell[side][i];
  row->fear_k=-1;row->origin_figs=-1;
  row->hist_head[0]=row->hist_head[1]=0;
  frontier_add_hist(0,0,0,0,1);frontier_add_hist(0,0,1,0,1);
}
