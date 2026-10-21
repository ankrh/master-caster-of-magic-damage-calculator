// Frontier state: the record transitions, the phase descriptors, and the frontier's rows, histories,
// scratch buffers and build caches, all in the arena (native/arena.c) and emptied per run by
// frontier_start.
// Part of the engine module; included by native/engine.c, not compiled alone.
__attribute__((import_module("env"),import_name("frontier_clock_now")))
extern double frontier_clock_now(void);

// A side's record on a frontier row: SIDE_WORDS words, the battle record (REC_WORDS words,
// native/shared_routines.c), then its pending damage by kind, REC_PENDING + DMG_*. A transition
// reads or writes the record it is given.

// Applies `record`'s pending damage into `applied` through BU_ApplyDamage, the unit active while
// a figure stands: the elimination tail sets aside a unit left with none (131:0x8751B..0x876B5).
// SOLVE_NATIVE_GAP where it reaches the native signed division by zero.
// A row carries each side's battle record: BU_ApplyDamage adds the per-kind damage to it with
// a ceiling of BU_DAMAGE_CEILING (131:0x873D5..0x8743F).
// PROVENANCE[resolveDamageRecordCeiling]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:20:37396a12275b9de28f3cfc2f
// ENGINE-CLAIM[resolveDamageRecordCeiling]
static SolveStatus record_apply(const int64_t *record, int64_t *applied) {
  for (int i = 0; i < REC_WORDS; i++) applied[i] = record[i];
  return BU_ApplyDamage(applied, record + REC_PENDING, applied[REC_CUR_FIGURES] > 0, 0);
}
// Whether applying pending damage to `record` can reach the native division by zero: BU_ApplyDamage
// divides only for a unit active with a figure standing, and by zero only where it has no hits.
static int record_zero_hits(const int64_t *record){
  return record[REC_CUR_FIGURES]>0&&record[REC_HITS]==0;
}
// Whether applying `record`'s pending damage with `added` more of it reaches the native division by
// zero: BU_ApplyDamage's own test, run on a copy. The test reads only the pending total, so `added`
// may be of any kind; it is booked as regular.
static int record_divides_by_zero(const int64_t *record,int64_t added){
  if(!record_zero_hits(record))return 0;
  int64_t booked[SIDE_WORDS],applied[REC_WORDS];
  for(int i=0;i<SIDE_WORDS;i++)booked[i]=record[i];
  booked[REC_PENDING+DMG_REGULAR]+=added;
  return record_apply(booked,applied)==SOLVE_NATIVE_GAP;
}
// Whether every booking of `low` to `high` more pending damage of each kind on `record` keeps each
// pending word in the signed word's range: a category's pending damage never reaches the 16-bit
// word bound (user, 2026-10-07).
static int pending_fits(const int64_t *record,const int64_t *low,const int64_t *high){
  const int64_t *pending=record+REC_PENDING;
  for(int i=0;i<3;i++)
    if(word(pending[i]+low[i])!=pending[i]+low[i]||word(pending[i]+high[i])!=pending[i]+high[i])
      return 0;
  return 1;
}
// Books `normal`, `undead` and `irreversible` more pending damage on `record`. The click's damage
// stays pending beside the record, by the kind each outcome booked it as: regular, undeath and
// irreversible (combat.c DMG_*), each category added at its own word store.
// SOLVE_INVALID_OUTCOME, the record unchanged, where a pending word would leave the signed word's
// range (pending_fits); SOLVE_NATIVE_GAP where applying the booked damage reaches the native signed
// division by zero (record_divides_by_zero).
// PROVENANCE[statePendingDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62 | Reference docs/DOS reconstructed/combat.c@span:15:5021254a3bebe7928d556502
// ENGINE-CLAIM[statePendingDamage]
static SolveStatus record_book(int64_t *record,int64_t normal,int64_t undead,int64_t irreversible){
  const int64_t added[3]={normal,undead,irreversible};
  if(!pending_fits(record,added,added))return SOLVE_INVALID_OUTCOME;
  for(int i=0;i<3;i++)record[REC_PENDING+i]+=added[i];
  return record_divides_by_zero(record,0)?SOLVE_NATIVE_GAP:SOLVE_OK;
}

// First Strike's figure read, distinct from BU_ApplyDamage's living count: the figures its block's
// Feared_Figures leaves, before Cause Fear. MoM 1.31 adds each damage kind's pending damage over
// hits (131:0x996D2..0x996FF); CP 1.60 adds the pending total and the front figure's damage over
// hits once (160:0x996D2..0x99700), as CoM 1 does (com1:=). SOLVE_NATIVE_GAP where it reaches the
// native signed division by zero.
static SolveStatus record_first_figures(const int64_t *record, int64_t *figures) {
  if (record[REC_HITS] == 0) return SOLVE_NATIVE_GAP;
  int64_t lost = 0;
#if BUILD == MOM131
  for (int i = REC_PENDING; i < SIDE_WORDS; i++) lost = word(lost + record[i] / record[REC_HITS]);
#elif BUILD == CP160 || BUILD == COM1
  int64_t damage = 0;
  for (int i = REC_PENDING; i < SIDE_WORDS; i++) damage = word(damage + record[i]);
  lost = word(word(damage + record[REC_FRONT_FIGURE_DAMAGE]) / record[REC_HITS]);
#endif
  *figures = word(record[REC_CUR_FIGURES] - lost);
  return SOLVE_OK;
}

// The phase descriptors the plan states (native/plan.c) and the steps and the sampler read.
// A roll's chance is held as its words: how many of Random's RANDOM_WORDS equiprobable
// words make it (random10_words, native/plan.c). The exact steps read the probability
// words_probability gives; the sampler compares a die's word with the words (native/sampler.c).
static int words_valid(int32_t words){return words>=0&&words<=RANDOM_WORDS;}
static double words_probability(int32_t words){return (double)words/RANDOM_WORDS;}
// A joint category outcome: regular, undead and irreversible damage, and its probability.
typedef struct { int64_t kind[3]; double probability; } FrontierOutcome;
// Conventional per-figure attack: strength, target defense, Invulnerability's reduction, Haste
// repeat, native damage category (0 regular, 1 undead), automatic damage, and the hit, block and
// Blur words; in CoM 1 also the block words of a defense die from the sixteenth on, which To Block
// does not lower (`block_tail`, com1:0x9A8CA), and whether Destruction raises the first defense
// roll's damage to its floor (`floor`, com1:0x9985B). A strike's overflow reads the hits of the
// target's record on its row. CoM 1's `blur` words are a hit's chance of being removed.
typedef struct {
  int32_t strength, defense, invulnerability, haste, kind,automatic;
  int32_t hit, block, blur, block_tail, floor;
} FrontierAttack;
// The independent touch riders: Poison's strength and category, and each rider's failed-roll
// words; and the damage a failed Destruction save books, 0 for the target's hits (CoM 1's 100,
// com1:0x9A1E0).
typedef struct {
  int32_t poison_strength,poison_kind;
  int32_t poison_fail,stoning_fail,death_fail,dispel_fail,destruction_fail,destruction_damage;
} FrontierTouch;
// An Area spell call: Immolation, Fireball or Wall of Fire, with its hit and block words, and in
// CoM 1 the block words of a defense die from the sixteenth on (`block_tail`).
typedef struct {
  int32_t strength, defense, invulnerability, automatic, exit;
  int32_t hit, block, block_tail;
} FrontierArea;
// Life Steal's heal of its source, a unit of `max_figures` figures, and its drain.
typedef struct { int32_t max_figures,eff_res,active; } FrontierHeal;
// A gaze call's Stoning and Death kill loops, their failed-roll words, and Doom damage.
typedef struct {
  int32_t kill_fail;
  int32_t kill_hp,kill_kind;
  int32_t death_fail;
  int32_t doom_strength;
} FrontierKill;
// One attack call's descriptors, and the riders it places (CARD_RIDER_* bits), which only the
// card reads (native/card_sink.c); a call not made places none.
typedef struct {
  FrontierAttack attack;
  FrontierTouch touch;
  FrontierArea area;
  int32_t area_active;
  FrontierHeal heal;
  FrontierKill kill;
  uint32_t riders;
} FrontierPhase;
// A Cause Fear check: whether it is made with a chance of failing, a target figure's words of
// failing its roll, and the target, the side whose record figures roll.
typedef struct { int32_t active,fail,side; } FrontierFear;

// The frontier: two banks of rows. A step reads the current bank and builds the other, hashing its
// rows as it inserts them. On the means' run a row is keyed on each side's damage as well as its
// records, so a row holds one damage per side, and carries its probability. On the card's run
// (native/card_sink.c) a row instead carries histories, each conditional on the row: each side's
// damage, then each side's Life Steal raw drain, then each side's healed HP; and each side's
// deferred bookings: pending damage by kind (DMG_*) a step booked on the side but kept off its
// record on the row, to be booked on the side's final record once a later step has healed it (the
// counterattack's on A, counter_row, native/terminal.c). A row with no deferred booking on a side
// has none to add.
#define FRONTIER_CARD_HISTORIES 6
typedef struct {
  int64_t side[2][SIDE_WORDS];
  int32_t fear_k, origin_figs;
  int64_t damage[2];                         // the means' run: zero on the card's
  double mass;                               // the means' run
  int32_t hist_head[FRONTIER_CARD_HISTORIES]; // the card's run
  int32_t booking_head[2];                   // the card's run
} FrontierRow;
// Whether BU_AttackTarget returns after its Wall of Fire call on the row `row`: it tests the
// attacker's status (131:0x99683  160:0x99683), which BU_ApplyDamage leaves active while a figure
// stands, and Wall of Fire's burn is the only damage applied to A's record before the test. A
// returned row makes no First Strike, counterattack or melee: no call strikes and no Cause Fear
// check is made, so those steps book nothing on it and leave both records as the wall left them.
static int attack_target_returned(const FrontierRow *row){
  return row->side[0][REC_CUR_FIGURES]<=0;
}

typedef struct { int32_t next; int64_t damage; double mass; } FrontierHist;
typedef struct { int32_t next; int64_t kind[3]; double mass; } FrontierBooking;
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
  int32_t card;                   // the card sink's run (native/card_sink.c), not the means'
  double deadline;                // negative for none
  uint64_t add_work;              // the exchange's outcomes and the means' expectations
                                  // (terminal.c), which poll the deadline every 4096
  uint32_t raw_work;              // terminal_raw_add calls, likewise
} Frontier;
static Frontier frontier;
#define FRONTIER_FIRST_SLOTS 1024
_Static_assert((FRONTIER_FIRST_SLOTS&(FRONTIER_FIRST_SLOTS-1))==0,
  "the hash's first capacity is a power of two");

// The builds' scratch buffers.
typedef struct { int64_t figure_damage,total; double mass; } AreaPath;
typedef struct { int64_t state[SIDE_WORDS],raw; double probability; } HealPath;
// A's Life Steal healing branches in its melee (melee_row, native/terminal.c) that leave the same
// repeat figure count and summed raw drain, merged, with their probability.
typedef struct { int32_t figures; int64_t raw; double probability; } DrainGroup;
// The drain groups of a heal cache entry (drain_groups, native/terminal.c): `count` groups from
// `start` of scratch.drain_pool.
typedef struct { int32_t start,count; } DrainGroups;
typedef BUFFER(double) Doubles;
typedef BUFFER(FrontierOutcome) Outcomes;
typedef BUFFER(HealPath) HealPaths;
// A heal path as the heal cache keeps it: the healed record without its pending damage.
typedef struct { int64_t record[REC_WORDS],raw; double probability; } HealedRecord;
// A strike's outcomes as the means' exchange reads them (native/terminal.c): collapsed to
// their total damage, the `width` totals from `low`, whose bins start at `bins` in
// scratch.total_bins, and each category's least and greatest damage among them. A bin holds its
// total's probability, and the running sums from the lowest total up to and including it of
// probability (`below`) and probability × total (`moment`), and of the probability of every
// higher total (`above`). Only outcomes of nonzero probability are counted.
typedef struct { int64_t low,kind_min[3],kind_max[3]; int32_t bins,width; } StrikeTotals;
typedef struct { double probability,below,moment,above; } TotalBin;

// A strike's rider captures as the strike cache keeps them on the card's run (capture_store,
// native/card_sink.c): each target rider's `width` probabilities from `start` of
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
  for(int side=0;side<2;side++)for(int i=0;i<=SIDE_WORDS;i++){
    uint64_t value=(uint64_t)(i<SIDE_WORDS?row->side[side][i]:row->damage[side]);
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  h=(h^(uint32_t)row->fear_k)*16777619u;
  h=(h^(uint32_t)row->origin_figs)*16777619u;
  return h;
}
static int frontier_same(const FrontierRow *a,const FrontierRow *b){
  if(a->fear_k!=b->fear_k||a->origin_figs!=b->origin_figs)return 0;
  for(int side=0;side<2;side++){
    if(a->damage[side]!=b->damage[side])return 0;
    for(int i=0;i<SIDE_WORDS;i++)if(a->side[side][i]!=b->side[side][i])return 0;
  }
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

// Adds the deferred booking `kind` of probability `mass` on `side` to row `row` of bank `bank`.
static SolveStatus frontier_add_booking(int bank,int row,int side,const int64_t *kind,double mass){
  FrontierRow *dest=&frontier.rows[bank].at[row];
  for(int32_t n=dest->booking_head[side];n;n=frontier.booking[bank].at[n].next){
    FrontierBooking *booking=&frontier.booking[bank].at[n];
    if(booking->kind[0]==kind[0]&&booking->kind[1]==kind[1]&&booking->kind[2]==kind[2]){
      booking->mass+=mass;return SOLVE_OK;
    }
  }
  SolveStatus status=buffer_fit(frontier.booking[bank],(int64_t)frontier.booking_count[bank]+2);
  if(status)return status;
  int32_t n=++frontier.booking_count[bank];
  frontier.booking[bank].at[n]=(FrontierBooking){dest->booking_head[side],{kind[0],kind[1],kind[2]},
    mass};
  dest->booking_head[side]=n;
  return SOLVE_OK;
}

// The card sink's hooks (native/card_sink.c).
static void card_start(void);
static SolveStatus card_transition(int target,const FrontierOutcome *out,int heal_source,
                                   const HealPath *heal,int64_t *shift);
static SolveStatus card_destroyed(int bank);

// Empties the arena and the frontier, and seeds the current bank with the click's records, no
// damage and probability 1. A `card` run feeds the card sink and carries its histories.
static SolveStatus frontier_start(const int32_t seed[2][SIDE_WORDS],double deadline,int card_run){
  arena_reset();
  frontier=(Frontier){.deadline=deadline,.card=card_run};
  scratch=(Scratch){0};
  if(card_run)card_start();
  SolveStatus status=buffer_fit(frontier.rows[0],1);
  if(status)return status;
  FrontierRow *row=&frontier.rows[0].at[0];
  for(int side=0;side<2;side++)for(int i=0;i<SIDE_WORDS;i++)row->side[side][i]=seed[side][i];
  row->fear_k=-1;row->origin_figs=-1;
  row->damage[0]=row->damage[1]=0;row->mass=1;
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
      SolveStatus status=frontier_add_hist(dst,kept,m,prior->damage+shift[m],prior->mass*weight);
      if(status)return status;
    }
  return SOLVE_OK;
}
// Books `out` against `target`'s record on the row `before` of bank `src` and merges the result
// into bank `dst`: pending, or applied at once when `immediate`. A First Strike branch retains its
// Fear draw (`fear_k` and `origin_figs`, unless negative); a Life Steal branch writes the healed
// record of its path `heal` of side `heal_source` (unless negative), whose raw drain and healed HP
// shift the source's card histories.
static SolveStatus frontier_expand(int src,int dst,const FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out,int32_t fear_k,int32_t origin_figs,
  int32_t heal_source,const HealPath *heal){
  if(out->probability==0)return SOLVE_OK;
  FrontierRow next=*before;
  if(fear_k>=0){next.fear_k=fear_k;next.origin_figs=origin_figs;}
  if(heal_source>=0&&heal_source<2&&heal)
    for(int i=0;i<SIDE_WORDS;i++)next.side[heal_source][i]=heal->state[i];
  int64_t record[SIDE_WORDS];
  for(int i=0;i<SIDE_WORDS;i++)record[i]=before->side[target][i];
  // The target's damage moves by the outcome's total.
  int64_t shift=out->kind[0]+out->kind[1]+out->kind[2];
  // A phase whose damage BU_ApplyDamage applies to the record at once rather than leaving it
  // pending beside it: the Wall of Fire burn.
  // PROVENANCE[stateImmediateWallDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:456d5d75c0596308f2cd9a9f
  // ENGINE-CLAIM[stateImmediateWallDamage]
  if(immediate){
    for(int i=0;i<3;i++)record[REC_PENDING+i]=out->kind[i];
    int64_t applied[REC_WORDS];
    if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
    for(int i=0;i<REC_WORDS;i++)next.side[target][i]=applied[i];
  }else{
    SolveStatus status=record_book(record,out->kind[0],out->kind[1],out->kind[2]);
    if(status)return status;
    for(int i=REC_PENDING;i<SIDE_WORDS;i++)next.side[target][i]=record[i];
  }
  // On the means' run the target's damage moves by the shift and keys the row, and the branch's
  // probability joins the row's.
  if(!frontier.card)next.damage[target]=before->damage[target]+shift;
  int32_t index;
  SolveStatus status=frontier_keep(dst,&next,before->mass*out->probability,&index);
  if(status||!frontier.card)return status;
  // Each card history's shift: the target's damage, and the heal's source's raw drain and healed
  // HP.
  int64_t history_shift[FRONTIER_CARD_HISTORIES]={0};
  history_shift[target]=shift;
  if((status=card_transition(target,out,heal_source,heal,history_shift)))return status;
  return frontier_shift_histories(src,dst,before,index,(1u<<FRONTIER_CARD_HISTORIES)-1,
    history_shift,out->probability);
}
// Makes the built bank `dst` current once its mass is 1: the rows' on the means' run, and on the
// card's each history's and each side's deferred bookings', where any row has some; and, where it
// ends a phase (`phase_end`), the card's destroyed probabilities on it.
static SolveStatus frontier_finish(int dst,int phase_end){
  double mass[FRONTIER_CARD_HISTORIES]={0},booked[2]={0};
  int histories=frontier.card?FRONTIER_CARD_HISTORIES:1,bookings[2]={0,0};
  for(int n=0;n<frontier.row_count[dst];n++){
    const FrontierRow *row=&frontier.rows[dst].at[n];
    if(!frontier.card){mass[0]+=row->mass;continue;}
    for(int m=0;m<FRONTIER_CARD_HISTORIES;m++)
      for(int h=row->hist_head[m];h;h=frontier.hist[dst].at[h].next)
        mass[m]+=frontier.hist[dst].at[h].mass;
    for(int side=0;side<2;side++)
      for(int b=row->booking_head[side];b;b=frontier.booking[dst].at[b].next){
        bookings[side]=1;booked[side]+=frontier.booking[dst].at[b].mass;
      }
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
