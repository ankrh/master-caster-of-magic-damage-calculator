// The solver core's frontier: its rows, histories, deferred bookings, hash and deadline, the build
// caches and the scratch buffers, all in the arena (native/common/arena.c) and emptied per run by
// frontier_start. The core holds no game rule: an engine's unity build includes it after the
// engine's hooks (for DOS, native/frontier_state.c: the record operations, the die model and the
// phase descriptors), and supplies the step kinds, kernels, plan and sampler after it.
// The engine's hooks define the core's parameters: SIDE_WORDS, the words of a side's record on a
// row; the row extension FrontierRowExtension, with row_extension_start, row_extension_hash and
// row_extension_same; FRONTIER_OUTCOME_KINDS, the kinds an outcome's damage is held in; and
// RandomWords, the type of a count of the die's RANDOM_WORDS words (the sampler's dice,
// native/solver_core/sampler_rng.h).
// Part of the engine module; included by native/engine.c, not compiled alone.
__attribute__((import_module("env"),import_name("frontier_clock_now")))
extern double frontier_clock_now(void);

// A joint outcome: its damage of each of the engine's FRONTIER_OUTCOME_KINDS kinds, and its
// probability.
typedef struct { int64_t kind[FRONTIER_OUTCOME_KINDS]; double probability; } FrontierOutcome;
// Whether the damage by kind `a` and `b` are the same.
static int outcome_kinds_same(const int64_t *a,const int64_t *b){
  for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)if(a[i]!=b[i])return 0;
  return 1;
}
// The total of the damage by kind `kind`.
static int64_t outcome_total(const int64_t *kind){
  int64_t total=0;
  for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)total+=kind[i];
  return total;
}

// A side's record on a frontier row: the engine's SIDE_WORDS words (native/frontier_state.c).
// The frontier: two banks of rows. A step reads the current bank and builds the other, hashing its
// rows as it inserts them. A row is keyed on its records and the engine's row extension alone: a side's net HP loss is its HP at
// the click less its HP on its final record (CLAUDE.md, *Architecture*), so no damage is carried
// beside the records. On the means' run a row carries its probability. On the card's run
// (native/solver_core/card.c) a row instead carries histories, each conditional on the row: each
// side's Life Steal raw drain, then each side's healed HP. On both runs a row carries each side's
// deferred bookings: pending damage by outcome kind a step booked on the side but kept off its
// record on the row, to be booked on the side's final record once a later step has healed it (the
// counterattack's on A, counter_row, native/terminal.c); the means' bookings hold a strike's total
// as regular damage. A row with no deferred booking on a side has none to add.
#define FRONTIER_CARD_HISTORIES 4
typedef struct {
  int64_t side[2][SIDE_WORDS];
  FrontierRowExtension ext;
  double mass;                               // the means' run
  int32_t hist_head[FRONTIER_CARD_HISTORIES]; // the card's run
  int32_t booking_head[2];
} FrontierRow;

typedef struct { int32_t next; int64_t value; double mass; } FrontierHist;
typedef struct { int32_t next; int64_t kind[FRONTIER_OUTCOME_KINDS]; double mass; } FrontierBooking;
typedef struct {
  BUFFER(FrontierRow) rows[2];
  BUFFER(FrontierHist) hist[2];   // the card's: a bank's histories from index 1; 0 ends a list
  BUFFER(FrontierBooking) booking[2]; // the card's deferred bookings, likewise
  int32_t row_count[2],hist_count[2],booking_count[2];
  // The building bank's row index + 1 per slot, 0 when empty: FRONTIER_FIRST_SLOTS slots, doubled
  // before it is half full (frontier_hash_take, frontier_hash_fit).
  BUFFER(int32_t) hash;
  BUFFER(int32_t) hash_used;      // every slot of `hash` that is not empty, hash_used_count of them
  int32_t hash_used_count;
  int32_t current;
  int32_t card;                   // the card sink's run (native/solver_core/card.c), not the means'
  double deadline;                // negative for none
  uint64_t add_work;              // the exchange's outcomes and the means' expectations
                                  // (terminal.c), which poll the deadline every 4096
  uint32_t raw_work;              // terminal_raw_add calls, likewise
} Frontier;
static Frontier frontier;
#define FRONTIER_FIRST_SLOTS 1024
_Static_assert((FRONTIER_FIRST_SLOTS&(FRONTIER_FIRST_SLOTS-1))==0,
  "the hash's first capacity is a power of two");

typedef BUFFER(double) Doubles;
typedef BUFFER(FrontierOutcome) Outcomes;
// A strike's outcomes as the means' exchange reads them (native/terminal.c): collapsed to
// their total damage, the `width` totals from `low`, whose bins start at `bins` in
// scratch.total_bins, and each category's least and greatest damage among them. A bin holds its
// total's probability, and the running sums from the lowest total up to and including it of
// probability (`below`) and probability × total (`moment`), and of the probability of every
// higher total (`above`). Only outcomes of nonzero probability are counted.
typedef struct {
  int64_t low,kind_min[FRONTIER_OUTCOME_KINDS],kind_max[FRONTIER_OUTCOME_KINDS];
  int32_t bins,width;
} StrikeTotals;
typedef struct { double probability,below,moment,above; } TotalBin;

// A strike's rider captures as the strike cache keeps them on the card's run (capture_store,
// native/solver_core/card.c): each target rider's `width` probabilities from `start` of
// scratch.capture_pool.
typedef struct { int32_t start[CARD_RIDER_TARGETS],width[CARD_RIDER_TARGETS]; } RiderCaptures;

// A build cache (native/frontier_steps.c): each distinct key, CACHE_KEY_WORDS words of what its
// build reads and zero elsewhere, names the `count` results from `start` of its build's pool; in
// the strike cache the index + 1 of their totals (strike_totals), each 0 until it is made, and on
// the card's run the index + 1 of their rider captures, made with the entry; and in the heal cache
// the index + 1 of its drain groups without and with A's Haste repeat (drain_groups,
// native/terminal.c), each 0 until it is made. The
// entries are found through `slots`, an open-addressed table of `slot_count` entry indices + 1
// that starts at CACHE_FIRST_SLOTS and doubles before it is half full.
#define CACHE_KEY_WORDS 10
#define CACHE_FIRST_SLOTS 64
typedef struct {
  int64_t key[CACHE_KEY_WORDS];
  int32_t start,count,totals,captures,drains[2];
} CacheEntry;
typedef struct {
  BUFFER(CacheEntry) entries;
  int32_t *slots;
  int32_t count,slot_count;
} Cache;

// The scratch buffers, in one struct: the DOS kernels' (native/frontier_steps.c and
// native/terminal.c, of the path types native/frontier_state.c declares), and the core's outcome
// lists, caches, pools, totals and rider captures.
typedef struct {
  Doubles dist,work,next;                   // a damage distribution and its convolution
  Doubles hit_pmf,block_pmf,single,chain,blur[3]; // attack_build
  Doubles area_single,area_top;             // area_build
  Doubles rider_pmf;                        // touch_component
  Doubles fear_pmf;                         // Fear's failed rolls
  Doubles stoning_pmf,death_pmf;            // a gaze's kill loops
  BUFFER(AreaPath) area_paths[2];
  Outcomes touch[2];                        // strike outcomes, in two banks
  Outcomes mix,first;                       // the exchange's outcome lists
  HealPaths heal[2];                        // heal paths, in two banks
  HealPaths first_paths,drain_paths;
  BUFFER(DrainGroup) raw;                   // drain groups as they are merged
  // On the card: each target rider's damage distribution, by value, in the strike last built
  // (capture_reset) or taken from the strike cache (capture_restore), a copy of an earlier
  // strike's, and a convolution's work.
  Doubles capture[CARD_RIDER_TARGETS],first_capture[CARD_RIDER_TARGETS],capture_work;
  int32_t capture_width[CARD_RIDER_TARGETS],first_width[CARD_RIDER_TARGETS];
  // The strike and heal caches (native/frontier_steps.c), their pools of results, and the run's
  // distinct strike phases, which the strike keys index.
  // The means' run also keeps each strike's totals, and their bins; the card's run each strike's
  // rider captures, and their probabilities. The heal cache's entries keep their drain groups.
  Cache strike_cache,heal_cache;
  Outcomes strike_pool;
  BUFFER(HealedRecord) heal_pool;
  BUFFER(FrontierPhase) strike_phases;
  BUFFER(StrikeTotals) totals;
  BUFFER(TotalBin) total_bins;
  BUFFER(RiderCaptures) captures;
  Doubles capture_pool;
  BUFFER(DrainGroups) drains;
  BUFFER(DrainGroup) drain_pool;
  int32_t strike_pool_count,heal_pool_count,strike_phase_count,totals_count,total_bin_count;
  int32_t captures_count,capture_pool_count,drains_count,drain_pool_count;
} Scratch;
static Scratch scratch;

static uint32_t cache_hash(const int64_t *key){
  uint32_t h=2166136261u;
  for(int i=0;i<CACHE_KEY_WORDS;i++){
    uint64_t value=(uint64_t)key[i];
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  return h;
}
// The entry of `key` in `cache`, or 0 where it holds none.
static const CacheEntry *cache_find(const Cache *cache,const int64_t *key){
  if(!cache->slot_count)return 0;
  int32_t mask=cache->slot_count-1,slot=(int32_t)(cache_hash(key)&(uint32_t)mask);
  for(;cache->slots[slot];slot=(slot+1)&mask){
    const CacheEntry *entry=&cache->entries.at[cache->slots[slot]-1];
    int same=1;
    for(int i=0;i<CACHE_KEY_WORDS;i++)if(entry->key[i]!=key[i]){same=0;break;}
    if(same)return entry;
  }
  return 0;
}
// Adds to `cache`, which holds no entry of `key`, the entry naming `count` results from `start`.
static SolveStatus cache_add(Cache *cache,const int64_t *key,int32_t start,int32_t count){
  SolveStatus status=buffer_fit(cache->entries,(int64_t)cache->count+1);
  if(status)return status;
  if(((int64_t)cache->count+1)*2>cache->slot_count){
    int64_t grown=cache->slot_count?(int64_t)cache->slot_count*2:CACHE_FIRST_SLOTS;
    if(grown>INT32_MAX)return SOLVE_CAPACITY;
    int32_t *slots=arena_allocate((uint64_t)grown*sizeof *slots),mask=(int32_t)grown-1;
    if(!slots)return SOLVE_CAPACITY;
    for(int32_t i=0;i<=mask;i++)slots[i]=0;
    for(int32_t n=0;n<cache->count;n++){
      int32_t slot=(int32_t)(cache_hash(cache->entries.at[n].key)&(uint32_t)mask);
      while(slots[slot])slot=(slot+1)&mask;
      slots[slot]=n+1;
    }
    cache->slots=slots;cache->slot_count=(int32_t)grown;
  }
  CacheEntry *entry=&cache->entries.at[cache->count];
  for(int i=0;i<CACHE_KEY_WORDS;i++)entry->key[i]=key[i];
  entry->start=start;entry->count=count;
  entry->totals=entry->captures=entry->drains[0]=entry->drains[1]=0;
  int32_t mask=cache->slot_count-1,slot=(int32_t)(cache_hash(key)&(uint32_t)mask);
  while(cache->slots[slot])slot=(slot+1)&mask;
  cache->slots[slot]=++cache->count;
  return SOLVE_OK;
}

static int frontier_deadline_hit(void){
  return frontier.deadline>=0&&frontier_clock_now()>=frontier.deadline;
}

static uint32_t frontier_key_hash(const FrontierRow *row) {
  uint32_t h=2166136261u;
  for(int side=0;side<2;side++)for(int i=0;i<SIDE_WORDS;i++){
    uint64_t value=(uint64_t)row->side[side][i];
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  return row_extension_hash(h,&row->ext);
}
static int frontier_same(const FrontierRow *a,const FrontierRow *b){
  if(!row_extension_same(&a->ext,&b->ext))return 0;
  for(int side=0;side<2;side++)
    for(int i=0;i<SIDE_WORDS;i++)if(a->side[side][i]!=b->side[side][i])return 0;
  return 1;
}
static int32_t frontier_slot(const FrontierRow *row){
  return (int32_t)(frontier_key_hash(row)&(uint32_t)(frontier.hash.capacity-1));
}
// Gives the hash a fresh block of `slots` slots, every one empty, and none used. The arena does not
// clear a block it hands out.
static SolveStatus frontier_hash_take(int64_t slots){
  if(slots>INT32_MAX)return SOLVE_CAPACITY;
  int32_t *at=arena_allocate((uint64_t)slots*sizeof *at);
  if(!at)return SOLVE_CAPACITY;
  for(int64_t i=0;i<slots;i++)at[i]=0;
  frontier.hash.at=at;frontier.hash.capacity=(int32_t)slots;
  frontier.hash_used_count=0;
  return SOLVE_OK;
}
// Doubles the hash before `rows` rows would fill half of it, and rehashes `bank`'s rows.
static SolveStatus frontier_hash_fit(int bank,int64_t rows){
  int32_t had=frontier.hash.capacity;
  if(rows*2<had)return SOLVE_OK;
  SolveStatus status=buffer_fit(frontier.hash_used,rows);
  if(!status)status=frontier_hash_take((int64_t)had*2);
  if(status)return status;
  int32_t *hash=frontier.hash.at,mask=frontier.hash.capacity-1;
  for(int i=0;i<frontier.row_count[bank];i++){
    int32_t slot=frontier_slot(&frontier.rows[bank].at[i]);
    while(hash[slot])slot=(slot+1)&mask;
    hash[slot]=i+1;
    frontier.hash_used.at[frontier.hash_used_count++]=slot;
  }
  return SOLVE_OK;
}
static SolveStatus frontier_add_hist(int bank,int row,int history,int64_t value,double mass){
  FrontierRow *dest=&frontier.rows[bank].at[row];
  for(int32_t n=dest->hist_head[history];n;n=frontier.hist[bank].at[n].next){
    FrontierHist *hist=&frontier.hist[bank].at[n];
    if(hist->value==value){hist->mass+=mass;return SOLVE_OK;}
  }
  SolveStatus status=buffer_fit(frontier.hist[bank],(int64_t)frontier.hist_count[bank]+2);
  if(status)return status;
  int32_t n=++frontier.hist_count[bank];
  frontier.hist[bank].at[n]=(FrontierHist){dest->hist_head[history],value,mass};
  dest->hist_head[history]=n;
  return SOLVE_OK;
}

// Adds the deferred booking `kind` of probability `mass` on `side` to row `row` of bank `bank`.
static SolveStatus frontier_add_booking(int bank,int row,int side,const int64_t *kind,double mass){
  FrontierRow *dest=&frontier.rows[bank].at[row];
  for(int32_t n=dest->booking_head[side];n;n=frontier.booking[bank].at[n].next){
    FrontierBooking *booking=&frontier.booking[bank].at[n];
    if(outcome_kinds_same(booking->kind,kind)){booking->mass+=mass;return SOLVE_OK;}
  }
  SolveStatus status=buffer_fit(frontier.booking[bank],(int64_t)frontier.booking_count[bank]+2);
  if(status)return status;
  int32_t n=++frontier.booking_count[bank];
  FrontierBooking *booking=&frontier.booking[bank].at[n];
  booking->next=dest->booking_head[side];
  for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)booking->kind[i]=kind[i];
  booking->mass=mass;
  dest->booking_head[side]=n;
  return SOLVE_OK;
}

// The card sink's entries (native/solver_core/card.c).
static void card_start(void);
static SolveStatus card_transition(int target,const FrontierOutcome *out,int heal_source,
                                   const HealPath *heal,int64_t *shift);
static SolveStatus card_destroyed(int bank);

// Empties the arena and the frontier, and seeds the current bank with the click's records and
// probability 1. A `card` run feeds the card sink and carries its histories.
static SolveStatus frontier_start(const int32_t seed[2][SIDE_WORDS],double deadline,int card_run){
  arena_reset();
  frontier=(Frontier){.deadline=deadline,.card=card_run};
  scratch=(Scratch){0};
  if(card_run)card_start();
  SolveStatus status=buffer_fit(frontier.rows[0],1);
  if(status)return status;
  FrontierRow *row=&frontier.rows[0].at[0];
  for(int side=0;side<2;side++)for(int i=0;i<SIDE_WORDS;i++)row->side[side][i]=seed[side][i];
  row_extension_start(&row->ext);
  row->mass=1;
  for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)row->hist_head[m]=0;
  row->booking_head[0]=row->booking_head[1]=0;
  frontier.row_count[0]=1;
  if(card_run)for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)
    if((status=frontier_add_hist(0,0,m,0,1)))return status;
  return SOLVE_OK;
}

// Empties bank `dst` for a step to build, and the hash: the run's first takes its first block, and
// a later one empties the slots the hash lists as used.
static SolveStatus frontier_begin(int dst){
  frontier.row_count[dst]=frontier.hist_count[dst]=frontier.booking_count[dst]=0;
  if(!frontier.hash.capacity)return frontier_hash_take(FRONTIER_FIRST_SLOTS);
  for(int32_t n=0;n<frontier.hash_used_count;n++)frontier.hash.at[frontier.hash_used.at[n]]=0;
  frontier.hash_used_count=0;
  return SOLVE_OK;
}
// Keeps the row `next` in bank `dst`, of probability `mass` on the means' run: a new row with no
// history, or the one it equals, whose probability it joins. Its index is `*kept`.
static SolveStatus frontier_keep(int dst,FrontierRow *next,double mass,int32_t *kept){
  for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)next->hist_head[m]=0;
  next->booking_head[0]=next->booking_head[1]=0;
  if(!frontier.card)next->mass=mass;
  int32_t mask=frontier.hash.capacity-1,slot=frontier_slot(next);
  int32_t index;
  while(frontier.hash.at[slot]){
    index=frontier.hash.at[slot]-1;
    if(frontier_same(&frontier.rows[dst].at[index],next)){
      if(!frontier.card)frontier.rows[dst].at[index].mass+=mass;
      *kept=index;
      return SOLVE_OK;
    }
    slot=(slot+1)&mask;
  }
  SolveStatus status=buffer_fit(frontier.rows[dst],(int64_t)frontier.row_count[dst]+1);
  if(!status)status=frontier_hash_fit(dst,(int64_t)frontier.row_count[dst]+1);
  if(!status)status=buffer_fit(frontier.hash_used,(int64_t)frontier.hash_used_count+1);
  if(status)return status;
  mask=frontier.hash.capacity-1;slot=frontier_slot(next);
  while(frontier.hash.at[slot])slot=(slot+1)&mask;
  index=frontier.row_count[dst]++;
  frontier.rows[dst].at[index]=*next;
  frontier.hash.at[slot]=index+1;
  frontier.hash_used.at[frontier.hash_used_count++]=slot;
  *kept=index;
  return SOLVE_OK;
}
// Adds to row `kept` of bank `dst` the card histories of the row `before` of bank `src`, history
// m's entries shifted by `shift[m]` and weighted by `weight`, each of the `histories` whose bit is
// set.
static SolveStatus frontier_shift_histories(int src,int dst,const FrontierRow *before,int32_t kept,
  uint32_t histories,const int64_t *shift,double weight){
  for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)if(histories>>m&1)
    for(int h=before->hist_head[m];h;h=frontier.hist[src].at[h].next){
      const FrontierHist *prior=&frontier.hist[src].at[h];
      SolveStatus status=frontier_add_hist(dst,kept,m,prior->value+shift[m],prior->mass*weight);
      if(status)return status;
    }
  return SOLVE_OK;
}
// Makes the built bank `dst` current once its mass is 1: the rows' on the means' run, and on the
// card's each history's; on both, each side's deferred bookings', where any row has some; and,
// where it ends a phase (`phase_end`), the card's destroyed probabilities on it.
static SolveStatus frontier_finish(int dst,int phase_end){
  double mass[FRONTIER_CARD_HISTORIES]={0},booked[2]={0};
  int histories=frontier.card?FRONTIER_CARD_HISTORIES:1,bookings[2]={0,0};
  for(int n=0;n<frontier.row_count[dst];n++){
    const FrontierRow *row=&frontier.rows[dst].at[n];
    for(int side=0;side<2;side++)
      for(int b=row->booking_head[side];b;b=frontier.booking[dst].at[b].next){
        bookings[side]=1;booked[side]+=frontier.booking[dst].at[b].mass;
      }
    if(!frontier.card){mass[0]+=row->mass;continue;}
    for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)
      for(int h=row->hist_head[m];h;h=frontier.hist[dst].at[h].next)
        mass[m]+=frontier.hist[dst].at[h].mass;
  }
  for(int m=0;m<histories;m++)
    if(!__builtin_isfinite(mass[m])||mass[m]<1-1e-9||mass[m]>1+1e-9)
      return SOLVE_INVALID_OUTCOME;
  for(int side=0;side<2;side++)
    if(bookings[side]&&(!__builtin_isfinite(booked[side])||booked[side]<1-1e-9||
      booked[side]>1+1e-9))return SOLVE_INVALID_OUTCOME;
  if(frontier.card&&phase_end){
    SolveStatus status=card_destroyed(dst);
    if(status)return status;
  }
  frontier.current=dst;
  return SOLVE_OK;
}
