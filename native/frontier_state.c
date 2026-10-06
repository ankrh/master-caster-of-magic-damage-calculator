// Frontier state: the record transitions, the phase descriptors, and the frontier's rows, histories
// and scratch buffers, all in the arena (native/arena.c) and emptied per cell by frontier_start.
// Part of the engine module; included by native/engine.c, not compiled alone.
__attribute__((import_module("env"),import_name("frontier_clock_now")))
extern double frontier_clock_now(void);

static int64_t word(int64_t value) {
  uint16_t bits = (uint16_t)value;
  return (int16_t)bits;
}

// A side's record on a frontier row: damage[3], front damage, figures, extra hits, hits,
// pending[3]. A transition reads or writes the record it is given; the first seven fields are the
// applied record.

// The three category additions narrow separately at the attack's word stores.
static void record_book(int64_t *record, int64_t normal, int64_t undead, int64_t irreversible) {
  record[7] = word(record[7] + normal);
  record[8] = word(record[8] + undead);
  record[9] = word(record[9] + irreversible);
}

// Applies `record`'s pending damage into `applied`. SOLVE_NATIVE_GAP where it reaches the native
// signed division by zero.
static SolveStatus record_apply(const int64_t *record, int64_t *applied) {
  for (int i = 0; i < 7; i++) applied[i] = record[i];
  int64_t total = word(word(word(record[7] + record[8]) + record[9]));
  if (total <= 0 || record[4] <= 0) return SOLVE_OK;
  for (int i = 0; i < 3; i++) {
    int64_t sum_word = word(record[i] + record[7+i]);
    applied[i] = sum_word > BU_DAMAGE_CEILING ? BU_DAMAGE_CEILING : (uint8_t)(record[i] + record[7+i]);
  }
  total = word(total + record[3]);
  if (total > 0) {
    if (record[6] == 0) return SOLVE_NATIVE_GAP;
    int64_t killed = total / record[6];
    if (killed > record[4]) killed = record[4];
    applied[4] = (int8_t)(record[4] - killed);
    applied[3] = total % record[6];
  }
  if (applied[4] <= 0) applied[4] = 0;
  return SOLVE_OK;
}
// Whether record_apply would reach the division by zero, where its applied record is unused.
static int record_divides_by_zero(const int64_t *record){
  if(record[4]<=0||record[6]!=0)return 0;
  int64_t total=word(word(word(record[7]+record[8])+record[9]));
  return total>0&&word(total+record[3])>0;
}

// First Strike's figure read, distinct from BU_ApplyDamage's living count. SOLVE_NATIVE_GAP where
// it reaches the native signed division by zero.
static SolveStatus record_first_figures(const int64_t *record, int64_t *figures) {
  if (record[6] == 0) return SOLVE_NATIVE_GAP;
  int64_t lost = 0;
  for (int i = 7; i < 10; i++) lost = word(lost + record[i] / record[6]);
  *figures = word(record[4] - lost);
  return SOLVE_OK;
}

// Life Steal calls Battle_Unit_Heal with temp_hits=1. This ports its direct
// category, figure restoration and surplus-HP stores. The constructor and
// battlefield recalculation continuation remain outside this primitive.
// SOLVE_NATIVE_GAP where it would restore figures of zero hits.
static SolveStatus record_heal(int64_t *record, int64_t amount, int64_t max_figures,
                               int64_t base_hits) {
  if(amount<0||max_figures<=0)return SOLVE_INVALID_DESCRIPTOR;
  int64_t regular=(uint8_t)record[0]-amount;
  int64_t undead=(uint8_t)record[1];
  if(regular<0){undead+=regular;regular=0;if(undead<0)undead=0;}
  record[0]=(uint8_t)regular;
  record[1]=(uint8_t)undead;
  record[2]=(uint8_t)record[2];
  int64_t top=0;
  record[3]-=amount;
  if(record[3]<0){
    top=record[3];record[3]=0;
    while(top<0&&max_figures>record[4]){
      if(record[6]<=0)return SOLVE_NATIVE_GAP;
      record[4]=(int8_t)(record[4]+1);
      top+=record[6];
    }
    if(top>0)record[3]=top;
  }
  if(top<0)top=-top;
  if(max_figures<=top){
    record[5]+=top/max_figures;
  }
  record[6]=base_hits+record[5];
  return SOLVE_OK;
}

// The phase descriptors the plan states (native/plan.c) and the steps read.
// A joint category outcome: regular, undead and irreversible damage, and its probability.
typedef struct { int64_t kind[3]; double probability; } FrontierOutcome;
// Conventional per-figure attack: strength, target defense and hits, Invulnerability's
// reduction, Haste repeat, native damage category (0 regular, 1 undead), automatic damage,
// and the hit, block and Blur probabilities. `hp` is the target's hits at the click: the
// non-healing exchange's overflow reads it (exchange_row), every other strike the row's hits.
typedef struct {
  int32_t strength, defense, hp, invulnerability, haste, kind,automatic;
  double hit, block, blur;
} FrontierAttack;
// The independent touch riders: Poison's strength and category, and each rider's failed-roll
// probability.
typedef struct {
  int32_t poison_strength,poison_kind;
  double poison_fail,stoning_fail,death_fail,dispel_fail,destruction_fail;
} FrontierTouch;
// An Area spell call: Immolation, Fireball or Wall of Fire.
typedef struct {
  int32_t strength, defense, invulnerability, automatic, exit;
  double hit, block;
} FrontierArea;
// Life Steal's healing source and drain.
typedef struct { int32_t max_figures,base_hits,eff_res,active; } FrontierHeal;
// A gaze call's Stoning and Death kill loops and Doom damage.
typedef struct {
  double kill_fail;
  int32_t kill_hp,kill_kind;
  double death_fail;
  int32_t doom_strength;
} FrontierKill;
// One attack call's descriptors.
typedef struct {
  FrontierAttack attack;
  FrontierTouch touch;
  FrontierArea area;
  int32_t area_active;
  FrontierHeal heal;
  FrontierKill kill;
} FrontierPhase;
// Cause Fear: whether A causes it, and a B figure's chance of failing its roll.
typedef struct { int32_t active; double probability; } FrontierFear;

// The frontier: two banks of rows, each with its two damage histories. A step reads the current
// bank and builds the other, hashing its rows as it inserts them.
typedef struct {
  int64_t side[2][10];
  int32_t fear_k, origin_figs;
  int32_t hist_head[2];
} FrontierRow;
typedef struct { int32_t next; int64_t damage; double mass; } FrontierHist;
typedef struct {
  BUFFER(FrontierRow) rows[2];
  BUFFER(FrontierHist) hist[2];   // a bank's histories from index 1; 0 ends a list
  int32_t row_count[2],hist_count[2];
  BUFFER(int32_t) hash;           // the building bank's row index + 1 per slot, 0 when empty
  int32_t current;
  double deadline;                // negative for none
  uint64_t add_work;              // terminal_add calls, which poll the deadline every 4096
  uint32_t raw_work;              // terminal_raw_add calls, likewise
} Frontier;
static Frontier frontier;
_Static_assert(((BUFFER_FIRST_BYTES/sizeof(int32_t))&(BUFFER_FIRST_BYTES/sizeof(int32_t)-1))==0,
  "the hash's first capacity is a power of two");

// The builds' scratch buffers.
typedef struct { int64_t figure_damage,total; double mass; } AreaPath;
typedef struct { int64_t state[10],raw; double probability; } HealPath;
typedef struct {int32_t figures;int64_t raw;double probability;} TerminalRawGroup;
typedef BUFFER(double) Doubles;
typedef BUFFER(FrontierOutcome) Outcomes;
typedef BUFFER(HealPath) HealPaths;
typedef struct {
  Doubles dist,work,next;                   // a damage distribution and its convolution
  Doubles hit_pmf,block_pmf,single,chain,blur[3]; // attack_build
  Doubles area_single,area_top;             // area_build
  Doubles rider_pmf;                        // touch_component
  Doubles fear_pmf,counter_fear;            // Fear's failed rolls, and the counter's figures
  Doubles stoning_pmf,death_pmf;            // a gaze's kill loops
  BUFFER(AreaPath) area_paths[2];
  Outcomes touch[2];                        // strike outcomes, in two banks
  Outcomes mix,counter,first;               // the exchanges' outcome lists
  HealPaths heal[2];                        // heal paths, in two banks
  HealPaths counter_paths,first_paths;
  BUFFER(TerminalRawGroup) raw;
} Scratch;
static Scratch scratch;

static int frontier_deadline_hit(void){
  return frontier.deadline>=0&&frontier_clock_now()>=frontier.deadline;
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
static int32_t frontier_slot(const FrontierRow *row){
  return (int32_t)(frontier_key_hash(row)&(uint32_t)(frontier.hash.capacity-1));
}
// Doubles the hash before `rows` rows would fill half of it, and rehashes `bank`'s rows.
static SolveStatus frontier_hash_fit(int bank,int64_t rows){
  int32_t had=frontier.hash.capacity;
  if(rows*2<had)return SOLVE_OK;
  SolveStatus status=buffer_fit(frontier.hash,(int64_t)had*2);
  if(status)return status;
  int32_t *hash=frontier.hash.at,mask=frontier.hash.capacity-1;
  for(int i=0;i<=mask;i++)hash[i]=0;
  for(int i=0;i<frontier.row_count[bank];i++){
    int32_t slot=frontier_slot(&frontier.rows[bank].at[i]);
    while(hash[slot])slot=(slot+1)&mask;
    hash[slot]=i+1;
  }
  return SOLVE_OK;
}
static SolveStatus frontier_add_hist(int bank,int row,int side,int64_t damage,double mass){
  FrontierRow *dest=&frontier.rows[bank].at[row];
  for(int32_t n=dest->hist_head[side];n;n=frontier.hist[bank].at[n].next){
    FrontierHist *hist=&frontier.hist[bank].at[n];
    if(hist->damage==damage){hist->mass+=mass;return SOLVE_OK;}
  }
  SolveStatus status=buffer_fit(frontier.hist[bank],(int64_t)frontier.hist_count[bank]+2);
  if(status)return status;
  int32_t n=++frontier.hist_count[bank];
  frontier.hist[bank].at[n]=(FrontierHist){dest->hist_head[side],damage,mass};
  dest->hist_head[side]=n;
  return SOLVE_OK;
}

// Empties the arena and the frontier, and seeds the current bank with the click's records.
static SolveStatus frontier_start(const int32_t seed[2][10],double deadline){
  arena_reset();
  frontier=(Frontier){.deadline=deadline};
  scratch=(Scratch){0};
  SolveStatus status=buffer_fit(frontier.rows[0],1);
  if(status)return status;
  FrontierRow *row=&frontier.rows[0].at[0];
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)row->side[side][i]=seed[side][i];
  row->fear_k=-1;row->origin_figs=-1;
  row->hist_head[0]=row->hist_head[1]=0;
  frontier.row_count[0]=1;
  if((status=frontier_add_hist(0,0,0,0,1)))return status;
  return frontier_add_hist(0,0,1,0,1);
}

// Empties bank `dst` for a step to build.
static SolveStatus frontier_begin(int dst){
  frontier.row_count[dst]=frontier.hist_count[dst]=0;
  SolveStatus status=buffer_fit(frontier.hash,1);
  if(status)return status;
  for(int i=0;i<frontier.hash.capacity;i++)frontier.hash.at[i]=0;
  return SOLVE_OK;
}
// Books `out` against `target`'s record on the row `before` of bank `src` and merges the result
// into bank `dst`: pending, or applied at once when `immediate`. A First Strike branch retains its
// Fear draw (`fear_k` and `origin_figs`, unless negative); a Life Steal branch writes the healed
// record `healed` of side `heal_source` (unless negative).
static SolveStatus frontier_expand(int src,int dst,const FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out,int32_t fear_k,int32_t origin_figs,
  int32_t heal_source,const int64_t *healed){
  if(out->probability==0)return SOLVE_OK;
  FrontierRow next=*before;
  next.hist_head[0]=next.hist_head[1]=0;
  if(fear_k>=0){next.fear_k=fear_k;next.origin_figs=origin_figs;}
  if(heal_source>=0&&heal_source<2&&healed)
    for(int i=0;i<10;i++)next.side[heal_source][i]=healed[i];
  int64_t record[10];
  for(int i=0;i<10;i++)record[i]=before->side[target][i];
  int64_t old_pending=record[7]+record[8]+record[9];
  int64_t shift;
  if(immediate){
    for(int i=0;i<3;i++)record[7+i]=out->kind[i];
    int64_t applied[7];
    if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
    for(int i=0;i<7;i++)next.side[target][i]=applied[i];
    shift=out->kind[0]+out->kind[1]+out->kind[2];
  }else{
    record_book(record,out->kind[0],out->kind[1],out->kind[2]);
    if(record_divides_by_zero(record))return SOLVE_NATIVE_GAP;
    for(int i=7;i<10;i++)next.side[target][i]=record[i];
    shift=record[7]+record[8]+record[9]-old_pending;
  }
  int32_t mask=frontier.hash.capacity-1,slot=frontier_slot(&next);
  int32_t index;
  while(frontier.hash.at[slot]){
    index=frontier.hash.at[slot]-1;
    if(frontier_same(&frontier.rows[dst].at[index],&next))break;
    slot=(slot+1)&mask;
  }
  if(!frontier.hash.at[slot]){
    SolveStatus status=buffer_fit(frontier.rows[dst],(int64_t)frontier.row_count[dst]+1);
    if(!status)status=frontier_hash_fit(dst,(int64_t)frontier.row_count[dst]+1);
    if(status)return status;
    mask=frontier.hash.capacity-1;slot=frontier_slot(&next);
    while(frontier.hash.at[slot])slot=(slot+1)&mask;
    index=frontier.row_count[dst]++;
    frontier.rows[dst].at[index]=next;
    frontier.hash.at[slot]=index+1;
  }
  for(int side=0;side<2;side++){
    int64_t side_shift=side==target?shift:0;
    for(int h=before->hist_head[side];h;h=frontier.hist[src].at[h].next){
      const FrontierHist *prior=&frontier.hist[src].at[h];
      SolveStatus status=frontier_add_hist(dst,index,side,prior->damage+side_shift,
        prior->mass*out->probability);
      if(status)return status;
    }
  }
  return SOLVE_OK;
}
// Makes the built bank `dst` current once each side's mass is 1.
static SolveStatus frontier_finish(int dst){
  double mass[2]={0,0};
  for(int n=0;n<frontier.row_count[dst];n++)for(int side=0;side<2;side++)
    for(int h=frontier.rows[dst].at[n].hist_head[side];h;h=frontier.hist[dst].at[h].next)
      mass[side]+=frontier.hist[dst].at[h].mass;
  for(int side=0;side<2;side++)
    if(!__builtin_isfinite(mass[side])||mass[side]<1-1e-9||mass[side]>1+1e-9)
      return SOLVE_INVALID_OUTCOME;
  frontier.current=dst;
  return SOLVE_OK;
}
