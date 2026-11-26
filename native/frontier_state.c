// The DOS hooks of the solver core (native/solver_core/), included before it: the core's engine
// parameters (the row extension, the outcome kinds and the word type), the record transitions and
// remaining HP, the die model's words, the phase descriptors, and the scratch path types of the
// DOS kernels.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The row extension: what a frontier row carries beside its two records (FrontierRow,
// native/solver_core/frontier.c), part of its key. DOS: the First Strike block's retained Fear
// draw, A's strike figures after it (`fear_k`) and A's record figures when it was drawn
// (`origin_figs`), both -1 before it (frontier_expand, native/frontier_steps.c), which A's Haste
// repeat reads (native/terminal.c).
typedef struct { int32_t fear_k,origin_figs; } FrontierRowExtension;
static void row_extension_start(FrontierRowExtension *ext){ext->fear_k=-1;ext->origin_figs=-1;}
// Folds `ext` into the FNV-1a row hash `h`.
static uint32_t row_extension_hash(uint32_t h,const FrontierRowExtension *ext){
  h=(h^(uint32_t)ext->fear_k)*16777619u;
  return (h^(uint32_t)ext->origin_figs)*16777619u;
}
static int row_extension_same(const FrontierRowExtension *a,const FrontierRowExtension *b){
  return a->fear_k==b->fear_k&&a->origin_figs==b->origin_figs;
}
// The outcome kinds: an outcome's damage by kind (FrontierOutcome, native/solver_core/frontier.c),
// the DMG_* kinds a record's pending damage is held in.
#define FRONTIER_OUTCOME_KINDS (DMG_IRREVERSIBLE+1)
// The word type: a count of Random's RANDOM_WORDS equiprobable words, 0 to RANDOM_WORDS
// (native/engine_constants.h).
typedef int32_t RandomWords;
_Static_assert(RANDOM_WORDS<=INT32_MAX,"RandomWords holds 0 to RANDOM_WORDS");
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
// zero: BU_ApplyDamage's own test (131:0x87464..0x8747E), run on a copy. The test reads only the
// pending total, so `added`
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
  for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)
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
static int words_valid(RandomWords words){return words>=0&&words<=RANDOM_WORDS;}
static double words_probability(RandomWords words){return (double)words/RANDOM_WORDS;}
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
// CoM 1 the block words of a defense die from the sixteenth on (`block_tail`, com1:0x9A8CA).
typedef struct {
  int32_t strength, defense, invulnerability, automatic, exit;
  int32_t hit, block, block_tail;
} FrontierArea;
// Life Steal's heal of its source, a unit of `max_figures` figures, and its drain.
typedef struct { int32_t max_figures,eff_res,active; } FrontierHeal;
// A gaze call's Stoning and Death kill loops and their failed-roll words.
typedef struct {
  int32_t kill_fail;
  int32_t kill_hp,kill_kind;
  int32_t death_fail;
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

// The DOS kernels' scratch path types, which their scratch buffers hold (KernelScratch,
// native/frontier_steps.c).
typedef struct { int64_t figure_damage,total; double mass; } AreaPath;
// A's Life Steal healing branches in its melee (melee_row, native/terminal.c) that leave the same
// repeat figure count and summed raw drain, merged, with their probability.
typedef struct { int32_t figures; int64_t raw; double probability; } DrainGroup;
// The drain groups of a heal cache entry (drain_groups, native/terminal.c): `count` groups from
// `start` of kernel.drain_pool.
typedef struct { int32_t start,count; } DrainGroups;
// A heal path as the heal cache keeps it: the healed record without its pending damage.
typedef struct { int64_t record[REC_WORDS],raw; double probability; } HealedRecord;

// The remaining HP of `record` (SIDE_WORDS words: the record and its pending damage) with its
// pending damage applied (BU_ApplyDamage, 131:0x87464..0x87500): Cur_Figures times hits less the
// front figure's damage, floored at zero.
// SOLVE_NATIVE_GAP where the application divides by zero hits.
static SolveStatus remaining_hp(const int64_t *record,int64_t *hp){
  int64_t applied[REC_WORDS];
  if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
  int64_t value=applied[REC_CUR_FIGURES]*applied[REC_HITS]-applied[REC_FRONT_FIGURE_DAMAGE];
  *hp=value>0?value:0;
  return SOLVE_OK;
}
// The card sink's record reads (native/solver_core/card.c), the same for either side: a side's
// remaining HP (remaining_hp), and whether it has no figure standing once its pending damage is
// applied.
static SolveStatus row_remaining_hp(int side,const int64_t *record,int64_t *hp){
  (void)side;
  return remaining_hp(record,hp);
}
static SolveStatus row_destroyed(int side,const int64_t *record,int *destroyed){
  (void)side;
  int64_t applied[REC_WORDS];
  if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
  *destroyed=applied[REC_CUR_FIGURES]<=0;
  return SOLVE_OK;
}
