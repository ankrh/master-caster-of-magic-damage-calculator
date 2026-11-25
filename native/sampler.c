// The matrix sampler: complete clicks sampled with the game's dice, reading the admitted plan's
// phase descriptors (NativePlan, native/plan.c) directly. The engine module includes it
// (native/engine.c); its export is native/plan_sample.c's.
// A roll succeeds where the die's word (random_word) is below its descriptor's words.
// Sequencing follows the exact solve's steps (native/frontier_steps.c);
// fear uses its target's record count (combat.c 131:0x9BBE5), not its projected survivors.
// It keeps its own copies of the record-update arithmetic (alive, remaining, heal) rather than
// calling the shared routines (native/shared_routines.c; user, 2026-10-06), on the frontier's
// record layout (native/frontier_state.c), and books pending damage through the frontier's booking
// (record_book).
// It defines no exports, and no name the engine module's earlier layers or header define.
typedef unsigned int u32;
typedef long long i64;
typedef unsigned long long u64;
#define INLINE static __attribute__((always_inline)) inline
// A side: its record, SIDE_WORDS words (the battle record, then its pending damage by kind,
// REC_PENDING + DMG_*), its unit's figure count and its cap, its remaining HP at the start of the
// attack.
typedef struct { i64 record[SIDE_WORDS], maximum, cap; } Side;
typedef struct { i64 damage[3]; } Outcome;
#include "solver_core/sampler_rng.h"
#include "solver_core/sampler_binomial.h"
// count() takes an int dice count and RandomWords words; validate both before narrowing them.
INLINE int sample_count(Random *r,i64 n,i64 words) {
  if(n<0 || n>2147483647 || words<0 || words>RANDOM_WORDS)
    HALT("sample_count: a dice count or threshold is outside its range.");
  return count(r,(int)n,(RandomWords)words);
}
INLINE void prepare_count(i64 n,i64 words) {
  if(n<0 || n>2147483647 || words<0 || words>RANDOM_WORDS)
    HALT("prepare_count: a dice count or threshold is outside its range.");
  bin_prepare((int)n,(RandomWords)words);
}
// Whether the Area spell call `area`, made where `called`, strikes: it does not exit.
INLINE int area_strikes(const FrontierArea *area,int called) { return called && !area->exit; }
// Whether the sampled click makes the call in `slot` of `plan`: the volley, or the melee and the
// counterattack with the thrown or breath call and each gaze the plan runs.
INLINE int slot_sampled(const NativePlan *plan,int slot) {
  if(plan->ranged) return slot==SLOT_A_RANGED;
  if(slot==SLOT_A_SHARED) return plan->thrown || plan->gaze[0];
  if(slot==SLOT_B_SHARED) return plan->gaze[1];
  return slot==SLOT_A_MELEE || slot==SLOT_B_MELEE;
}
// CMB_DefenseRoll's dice, `defense` of them, split as CoM 1's To Block splits them
// (defense_pmf, native/frontier_steps.c): the first COM1_TOBLOCK_DIE_LIMIT on `block` words and
// the rest on `tail` words; in the other builds every die on `block`.
INLINE i64 defense_near(i64 defense) {
#if BUILD == COM1
  return defense<COM1_TOBLOCK_DIE_LIMIT?defense:COM1_TOBLOCK_DIE_LIMIT;
#else
  return defense;
#endif
}
INLINE void prepare_defense(i64 defense,i64 block,i64 tail) {
  i64 near=defense_near(defense);
  prepare_count(near,block); prepare_count(defense-near,tail);
}
INLINE i64 defense_count(Random *r,i64 defense,i64 block,i64 tail) {
  i64 near=defense_near(defense);
  return sample_count(r,near,block)+(defense>near?sample_count(r,defense-near,tail):0);
}
INLINE void prepare_area(const FrontierArea *area,int called) {
  if(!area_strikes(area,called)) return;
  prepare_count(area->strength,area->hit); prepare_defense(area->defense,area->block,area->block_tail);
}

// Prepares the binomial tables the dice counts of `plan`'s click use, from its sides at the
// click, `side`.
static void sample_prepare(const NativePlan *plan,const Side side[2]) {
  bin_reset();
  for(int k=0;k<2;k++) for(int f=1;f<=side[plan->fear_side[k]].maximum;f++)
    prepare_count(f,plan->fear_active[k]?plan->fear[k]:0);
  prepare_area(&plan->wall,plan->wall_of_fire);
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++) if(slot_sampled(plan,slot)) {
    const FrontierPhase *p=&plan->phase[slot];
    const FrontierAttack *a=&p->attack;
    const FrontierTouch *t=&p->touch;
    int source=ATTACK_SLOTS[slot].source;
    prepare_count(a->strength,a->hit); prepare_defense(a->defense,a->block,a->block_tail);
    prepare_area(&p->area,p->area_active);
    for(int f=1;f<=side[1-source].maximum;f++) {
      prepare_count(f,p->kill.kill_fail); prepare_count(f,p->kill.death_fail);
    }
    for(int f=1;f<=side[source].maximum;f++) {
      prepare_count(f*t->poison_strength,t->poison_fail);
      prepare_count(f,t->stoning_fail); prepare_count(f,t->dispel_fail);
      prepare_count(f,t->death_fail); prepare_count(f,t->destruction_fail);
    }
  }
}
INLINE i64 min(i64 a,i64 b) { return a<b?a:b; }
INLINE i64 max(i64 a,i64 b) { return a>b?a:b; }
INLINE int sample_word(i64 x) { u32 low=(u32)x&65535u; return low>=32768u?(int)low-65536:(int)low; }
INLINE int byte_signed(i64 x) { u32 low=(u32)x&255u;return low>=128u?(int)low-256:(int)low; }
INLINE i64 sample_pending(const i64 *r) {
  return r[REC_PENDING+DMG_REGULAR]+r[REC_PENDING+DMG_UNDEATH]+r[REC_PENDING+DMG_IRREVERSIBLE];
}
INLINE i64 alive(const Side *s) {
  const i64 *r=s->record;
  int total=sample_word(sample_pending(r));
  if(total<=0 || r[REC_CUR_FIGURES]<=0) return r[REC_CUR_FIGURES];
  total=sample_word(total+r[REC_FRONT_FIGURE_DAMAGE]);
  if(total>0 && r[REC_HITS]==0)HALT("alive: a damaged side has zero hits per figure.");
  return total>0?max(0,byte_signed(r[REC_CUR_FIGURES]-min(r[REC_CUR_FIGURES],total/r[REC_HITS]))):r[REC_CUR_FIGURES];
}
INLINE i64 remaining(const Side *s) {
  const i64 *r=s->record;
  i64 hp=r[REC_HITS], total=sample_word(sample_pending(r));
  i64 figures=r[REC_CUR_FIGURES],front=r[REC_FRONT_FIGURE_DAMAGE];
  if(total>0 && figures>0) {
    total=sample_word(total+front);
    if(total>0) { if(!hp)HALT("remaining: a damaged side has zero hits per figure.");figures=max(0,byte_signed(figures-min(figures,total/hp))); front=total%hp; }
  }
  return max(0,figures*hp-front);
}
// Battle_Unit_Heal's Life Steal heal (native/shared_routines.c). CP 1.60 restores no figure its
// irreversible damage has destroyed, clears the low byte of a positive remainder once it is stored
// (160:0x7FE5B), and turns the healing beyond its standing figures into Extra_Hits and
// irreversible damage. CoM 1 restores figures as 1.31 does, clears the remainder's low byte as
// CP 1.60 does, caps Extra_Hits at COM1_EXTRA_HITS_CAP, and keeps its HP fields at their bytes.
#if BUILD == COM1
INLINE void heal(Side *s,i64 amount) {
  i64 *r=s->record,*regular=&r[REC_DAMAGE+DMG_REGULAR],*undeath=&r[REC_DAMAGE+DMG_UNDEATH];
  i64 *front=&r[REC_FRONT_FIGURE_DAMAGE];
  i64 hp=r[REC_HITS],surplus=0;
  *regular-=amount;
  if(*regular<0) { *undeath=max(0,*undeath+*regular); *regular=0; }
  *front=byte_signed(*front-amount);
  if(*front<0) {
    surplus=*front; *front=0;
    while(surplus<0 && r[REC_CUR_FIGURES]<s->maximum) { r[REC_CUR_FIGURES]++; surplus+=hp; }
    if(surplus>0) { *front=byte_signed(surplus); surplus&=~(i64)255; }
  }
  i64 top=surplus<0?-surplus:surplus,old=r[REC_EXTRA_HITS];
  if(byte_signed(s->maximum)<=top) {
    if(!(s->maximum&255)) HALT("heal: Battle_Unit_Heal's Extra_Hits division divides by 0 figures.");
    i64 extra=byte_signed(old)+top/(s->maximum&255);
    if(extra>=COM1_EXTRA_HITS_CAP) extra=COM1_EXTRA_HITS_CAP;
    r[REC_EXTRA_HITS]=byte_signed(extra);
  }
  r[REC_HITS]=byte_signed(r[REC_HITS]-old+r[REC_EXTRA_HITS]);
}
#else
INLINE void heal(Side *s,i64 amount) {
  i64 *r=s->record,*regular=&r[REC_DAMAGE+DMG_REGULAR],*undeath=&r[REC_DAMAGE+DMG_UNDEATH];
  i64 *front=&r[REC_FRONT_FIGURE_DAMAGE];
  i64 hp=r[REC_HITS],surplus=0;
#if BUILD == MOM131
  i64 restorable=s->maximum;
#elif BUILD == CP160
  if(hp<=0 || hp>255) HALT("heal: Battle_Unit_Heal's figure division leaves its byte.");
  i64 destroyed=(r[REC_DAMAGE+DMG_IRREVERSIBLE]&255)/hp;
  i64 restorable=byte_signed(s->maximum-destroyed);
#endif
  *regular-=amount;
  if(*regular<0) { *undeath=max(0,*undeath+*regular); *regular=0; }
  *front-=amount;
  if(*front<0) {
    surplus=*front; *front=0;
    while(surplus<0 && r[REC_CUR_FIGURES]<restorable) { r[REC_CUR_FIGURES]++; surplus+=hp; }
    if(surplus>0) {
      *front=surplus;
#if BUILD == CP160
      surplus&=~(i64)255;
#endif
    }
  }
  i64 top=surplus<0?-surplus:surplus,extra=0;
#if BUILD == MOM131
  // Includes Battle_Unit_Heal's (131:0x7FCC2..0x7FF3D) native positive-remainder Extra_Hits bug,
  // with nonwrapping HP fields. Hits moves
  // with Extra_Hits.
  extra=top/s->maximum;
#elif BUILD == CP160
  i64 standing=(s->maximum-destroyed)&255;
  if(byte_signed(standing)<=byte_signed(top) && standing) {
    if((top&65535)/standing>255) HALT("heal: Battle_Unit_Heal's Extra_Hits division leaves its byte.");
    extra=(top&65535)/standing;
    i64 irreversible=extra*destroyed+(r[REC_DAMAGE+DMG_IRREVERSIBLE]&255);
    r[REC_DAMAGE+DMG_IRREVERSIBLE]=irreversible>CP160_IRREVERSIBLE_DAMAGE_CAP
      ?CP160_IRREVERSIBLE_DAMAGE_CAP:irreversible&255;
  }
#endif
  r[REC_EXTRA_HITS]+=extra; r[REC_HITS]+=extra;
}
#endif
// Apply_Battle_Unit_Damage_From_Spell Area arm (131:0x871C6..0x87381), of the call `p` made
// where `called`.
INLINE i64 area_damage(const FrontierArea *p,int called,const Side *target,Random *rng) {
  const i64 *r=target->record;
  if(!area_strikes(p,called) || r[REC_CUR_FIGURES]<=0) return 0;
  i64 hp=r[REC_HITS],front=r[REC_FRONT_FIGURE_DAMAGE],debt=front,total=0;
  i64 invuln=p->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0;
  for(int f=0;f<r[REC_CUR_FIGURES];f++) {
    i64 value=p->automatic?p->strength:max(0,sample_count(rng,p->strength,p->hit)-defense_count(rng,p->defense,p->block,p->block_tail)-invuln);
    if(f==0 && debt>=0) {value=sample_word(value+debt);debt=0;}
    if(debt<0) {debt=sample_word(debt+value);value=max(0,debt);if(debt>0) debt=0;}
    total=sample_word(total+min(hp,value));
  }
  return max(0,sample_word(total-front));
}
// `figures` figures of the call `p` strike `target`: its Immolation call and gaze kill loops
// (gaze_row, native/frontier_steps.c), its conventional or automatic attack, its touch riders and
// Life Steal's drain.
INLINE void strike(const FrontierPhase *p,i64 figures,i64 hp,Side *source,Outcome *out,Random *rng,const Side *target) {
  const FrontierAttack *a=&p->attack;
  const FrontierTouch *t=&p->touch;
  const FrontierKill *k=&p->kill;
  if(figures>0) out->damage[0]+=area_damage(&p->area,p->area_active,target,rng);
  i64 targets=max(0,target->record[REC_CUR_FIGURES]);
  if(k->kill_fail) out->damage[2]+=sample_count(rng,targets,k->kill_fail)*hp;
  if(k->death_fail) out->damage[0]+=sample_count(rng,targets,k->death_fail)*hp;
  i64 conventional=0;
  if(a->automatic) conventional=figures*a->strength;
  else if(a->strength>0) for(int f=0;f<figures;f++) {
    int hits=sample_count(rng,a->strength,a->hit),rolled=hits;
#if BUILD == MOM131
    if(a->blur) for(int i=0;i<hits;i++) if(random_word(rng)<(u32)a->blur) hits--;
#elif BUILD == CP160 || BUILD == COM1
    // CoM 1 rolls once for each of the roll's hits, as CP 1.60 does (com1:0x9A276..0x9A290).
    if(a->blur) for(int i=0;i<hits;) if(random_word(rng)<(u32)a->blur) hits--; else i++;
#endif
#if BUILD == COM1
    // The first defense roll is made whatever the hits left, and Destruction raises its damage to
    // its floor, sar(roll - 5, 1), before the floor at zero (com1:0x9A2B1..0x9A2CD).
    if(hp<=0)HALT("conventional damage: the target has no positive hits per figure.");
    i64 net=hits-defense_count(rng,a->defense,a->block,a->block_tail)-a->invulnerability;
    if(a->floor) {
      i64 v=rolled-COM1_DESTRUCTION_FLOOR_BASE,floor=v>=0?v/2:-((1-v)/2);
      if(net<floor) net=floor;
    }
    net=max(0,net);
    if(net<hp) { conventional+=net; continue; }
    conventional+=hp; hits=(int)(net-hp);
#else
    (void)rolled;
#endif
    if(hits>0 && hp<=0)HALT("conventional damage: the target has no positive hits per figure.");
    while(hits>0) {
      i64 net=max(0,hits-defense_count(rng,a->defense,a->block,a->block_tail)-a->invulnerability);
      if(net<hp) { conventional+=net; break; }
      conventional+=hp; hits=net-hp;
    }
  }
  out->damage[a->kind]+=conventional;
  if(figures<=0) return;
  if(t->poison_strength>0 && t->poison_fail>0) out->damage[t->poison_kind]+=sample_count(rng,figures*t->poison_strength,t->poison_fail);
  if(t->stoning_fail>0) out->damage[2]+=sample_count(rng,figures,t->stoning_fail)*hp;
  if(t->dispel_fail>0) out->damage[2]+=sample_count(rng,figures,t->dispel_fail)*hp;
  if(t->death_fail>0) out->damage[0]+=sample_count(rng,figures,t->death_fail)*hp;
  if(p->heal.active) for(int f=0;f<figures;f++) {
    i64 amount=max(0,(int)(random_word(rng)%10)+1-p->heal.eff_res);
    heal(source,amount);
    out->damage[1]+=amount;
  }
  if(t->destruction_fail>0) out->damage[2]+=sample_count(rng,figures,t->destruction_fail)
    *(t->destruction_damage?t->destruction_damage:hp);
}
// The call in `slot` of `plan` by `source` on `target`, into `out`: `forcedFigures` figures where
// that is not negative, else the source's living figures, then the call's Haste repeat unless
// `noRepeat`. The repeat of A's melee, thrown or breath call or volley (`reread`) strikes with
// the figures the first call's heals restored as well; a thrown, breath, gaze or ranged call
// (`thrown`), and one that drains, repeats even without strength.
INLINE void phase(const NativePlan *plan,int slot,Side *source,const Side *target,Outcome *out,Random *rng,int thrown,int reread,i64 forcedFigures,int noRepeat) {
  const FrontierPhase *p=&plan->phase[slot];
  *out=(Outcome){0};
  i64 figures=forcedFigures>=0?forcedFigures:alive(source),oldFigures=source->record[REC_CUR_FIGURES];
  if(figures<=0) return;
  i64 hp=target->record[REC_HITS];
  strike(p,figures,hp,source,out,rng,target);
  if(p->attack.haste && !noRepeat) {
    i64 repeat=reread?max(0,figures+source->record[REC_CUR_FIGURES]-oldFigures):figures;
    if(thrown || p->heal.active || (repeat>0 && (p->attack.strength>0 || plan->delivers[slot]))) {
      strike(p,repeat,hp,source,out,rng,target);
    }
  }
}
// Books `o` on `s` through the exact solve's booking (record_book, native/frontier_state.c), which
// fails loud at the pending word's bound and at the native division by zero.
INLINE void book(Side *s,const Outcome *o) {
  if(record_book(s->record,o->damage[0],o->damage[1],o->damage[2]))
    HALT("book: the outcome passes the pending word's bound or reaches the native division by zero.");
}
// Runs `samples` clicks of the admitted `plan` with the generator seeded by `seed`, and leaves each
// side's damage summed over them in `sum`. A Black-Sleeping attacker's click is refused; a
// Black-Sleeping defender makes no counterattack call, so its counter slot is the zero phase.
static void sample_run(const NativePlan *plan,u32 seed,int samples,double sum[2]) {
  // Each side at the click: its record, none pending, its unit's figure count and its cap, its
  // remaining HP at the start of the attack.
  Side start[2];
  for(int side=0;side<2;side++) {
    for(int i=0;i<SIDE_WORDS;i++) start[side].record[i]=plan->seed[side][i];
    start[side].maximum=plan->max_figures[side]; start[side].cap=native_cell.cap[side];
  }
  sample_prepare(plan,start);
  // The Cause Fear checks off A's strikes and off B's counterattack (NativePlan, native/plan.c).
  i64 fear=plan->fear_active[FEAR_STRIKE]?plan->fear[FEAR_STRIKE]:0;
  i64 counterFear=plan->fear_active[FEAR_COUNTER]?plan->fear[FEAR_COUNTER]:0;
  int fearSide=plan->fear_side[FEAR_STRIKE],counterFearSide=plan->fear_side[FEAR_COUNTER];
  int refused=plan->black_sleep[0];
  Random rng;
  random_init(&rng,seed);
  double sa=0,sb=0;
  for(int i=0;i<samples;i++) {
    Side a=start[0],b=start[1];
    Outcome thrown={0},melee={0},counter={0};
    i64 wallDamage=0;
    if(!refused && plan->ranged) {
      if(alive(&a)>0 && remaining(&b)>0) {
        phase(plan,SLOT_A_RANGED,&a,&b,&melee,&rng,1,1,-1,0); book(&b,&melee);
      }
    } else if(!refused) {
      if(plan->thrown) { phase(plan,SLOT_A_SHARED,&a,&b,&thrown,&rng,1,1,-1,0); book(&b,&thrown); }
      if(plan->gaze[0] && alive(&a)>0 && remaining(&b)>0) {
        phase(plan,SLOT_A_SHARED,&a,&b,&melee,&rng,1,0,-1,0);book(&b,&melee);
      }
      if(plan->gaze[1] && alive(&b)>0 && remaining(&a)>0) {
        phase(plan,SLOT_B_SHARED,&b,&a,&counter,&rng,1,0,-1,0);book(&a,&counter);
      }
      // Immediate BU_ApplyDamage at 131:0x9EE79; pending attack categories stay separate.
      i64 *ar=a.record;
      wallDamage=area_damage(&plan->wall,plan->wall_of_fire,&a,&rng);
      if(wallDamage>0 && ar[REC_CUR_FIGURES]>0) {
        i64 *regular=&ar[REC_DAMAGE+DMG_REGULAR];
        *regular=sample_word(*regular+wallDamage)>BU_DAMAGE_CEILING?BU_DAMAGE_CEILING:(*regular+wallDamage)&255;
        int total=sample_word(wallDamage+ar[REC_FRONT_FIGURE_DAMAGE]);
        if(total>0) {i64 hp=ar[REC_HITS];if(!hp)HALT("Wall of Fire: the attacker has zero hits per figure.");ar[REC_CUR_FIGURES]=max(0,byte_signed(ar[REC_CUR_FIGURES]-min(ar[REC_CUR_FIGURES],total/hp)));ar[REC_FRONT_FIGURE_DAMAGE]=total%hp;}
      }
      // BU_AttackTarget returns where the wall left A inactive, with no figure standing
      // (131:0x99683  160:0x99683): no First Strike, counterattack or melee.
      if(ar[REC_CUR_FIGURES]>0) {
        i64 figures,oldFigures=ar[REC_CUR_FIGURES];
        if(plan->first_strike) {
          int lost=0;
          if(ar[REC_HITS]==0)HALT("First Strike: the attacker has zero hits per figure.");
#if BUILD == MOM131
          for(int k=0;k<3;k++) lost=sample_word(lost+ar[REC_PENDING+k]/ar[REC_HITS]);
#elif BUILD == CP160 || BUILD == COM1
          lost=sample_word(sample_word(sample_word(sample_pending(ar))+ar[REC_FRONT_FIGURE_DAMAGE])
            /ar[REC_HITS]);
#endif
          figures=max(0,sample_word(ar[REC_CUR_FIGURES]-lost));
          const Side *feared=fearSide?&b:&a;
          if(fear) figures=max(0,figures-sample_count(&rng,feared->record[REC_CUR_FIGURES],fear));
          phase(plan,SLOT_A_MELEE,&a,&b,&melee,&rng,0,1,figures,1); book(&b,&melee);
        } else figures=0;
        int counterFigures=alive(&b);
        const Side *counterFeared=counterFearSide?&b:&a;
        if(counterFigures>0 && counterFear) counterFigures=max(0,counterFigures-sample_count(&rng,counterFeared->record[REC_CUR_FIGURES],counterFear));
        phase(plan,SLOT_B_MELEE,&b,&a,&counter,&rng,0,0,counterFigures,0);
        melee=(Outcome){0};
        if(plan->first_strike) {
          // The First Strike block's Haste repeat, which the melee phase's own Haste leaves out.
          if(plan->haste[0]) phase(plan,SLOT_A_MELEE,&a,&b,&melee,&rng,0,1,max(0,figures+ar[REC_CUR_FIGURES]-oldFigures),1);
        } else {
          figures=alive(&a);
          const Side *feared=fearSide?&b:&a;
          if(figures>0 && fear) figures=max(0,figures-sample_count(&rng,feared->record[REC_CUR_FIGURES],fear));
          phase(plan,SLOT_A_MELEE,&a,&b,&melee,&rng,0,1,figures,0);
        }
        book(&a,&counter); book(&b,&melee);
      }
    }
    // Each side's net HP loss: its cap, its remaining HP at the start of the attack, less the
    // remaining HP of its final record (CLAUDE.md, *Architecture*).
    sa+=a.cap-remaining(&a); sb+=b.cap-remaining(&b);
  }
  sum[0]=sa; sum[1]=sb;
}
