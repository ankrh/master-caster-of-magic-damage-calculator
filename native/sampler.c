// The matrix sampler: complete clicks sampled with the game's dice. The engine module includes it
// (native/engine.c) and feeds it from the plan (native/plan_sample.c).
// Sequencing follows the exact solve's steps (native/frontier_steps.c);
// fear uses the defender record count (combat.c 131:0x9BBE5), not its projected survivors.
// It keeps its own copies of the record-update arithmetic (alive, remaining, heal) rather than
// calling the shared routines (native/shared_routines.c; user, 2026-10-06), on the frontier's
// record layout (native/frontier_state.c).
// It defines no exports, and no name the engine module's earlier layers or header define.
typedef unsigned int u32;
typedef long long i64;
typedef unsigned long long u64;
#define INLINE static __attribute__((always_inline)) inline
// A side: its record, SIDE_WORDS words (the battle record, then its pending damage by kind,
// REC_PENDING + DMG_*), its unit's figure count and its damage cap.
typedef struct { i64 record[SIDE_WORDS], maximum, cap; } Side;
typedef struct { i64 strength,hit,defense,block,automatic,invuln,active; } Area;
typedef struct {
  i64 strength, hit, defense, block, invuln, blur, automatic, kind, poisonKind;
  i64 poisonStr, poisonFail, stone, dispel, death, destruction, steal, resistance;
  i64 modifier, haste, reread, iterates;
  Area area; i64 gazeStone,gazeDeath;
} Plan;
typedef struct { Side a,b; Plan melee,counter,thrown,aGaze,bGaze,volley; Area wall; i64 hasThrown,firstStrike,fear,refused,hasAGaze,hasBGaze,ranged; } Input;
typedef struct { i64 damage[3]; } Outcome;
#include "sampler_rng.h"
#include "sampler_binomial.h"
// count() has an int32 dice ABI; validate before narrowing the wide phase plan.
INLINE int sample_count(Random *r,i64 n,i64 threshold) {
  if(n<0 || n>2147483647 || threshold<0 || threshold>512)__builtin_trap();
  return count(r,(int)n,(int)threshold);
}
INLINE void prepare_count(i64 n,i64 threshold) {
  if(n<0 || n>2147483647 || threshold<0 || threshold>512)__builtin_trap();
  bin_prepare((int)n,(int)threshold);
}
static Input input;

// Prepares the binomial tables the input's dice counts use.
static void sample_prepare(void) {
  bin_reset();
  for(int f=1;f<=input.b.maximum;f++) prepare_count(f,input.fear);
  const Plan *plans[6]={&input.melee,&input.counter,&input.thrown,&input.aGaze,&input.bGaze,&input.volley};
  prepare_count(input.wall.strength,input.wall.hit);prepare_count(input.wall.defense,input.wall.block);
  for(int i=0;i<6;i++) {
    const Plan *p=plans[i];
    prepare_count(p->strength,p->hit); prepare_count(p->defense,p->block);
    prepare_count(p->area.strength,p->area.hit);prepare_count(p->area.defense,p->area.block);
    int maximum=(i==1 || i==4)?input.b.maximum:input.a.maximum;
    int targets=(i==1 || i==4)?input.a.maximum:input.b.maximum;
    for(int f=1;f<=targets;f++) {prepare_count(f,p->gazeStone);prepare_count(f,p->gazeDeath);}
    for(int f=1;f<=maximum;f++) {
      prepare_count(f*p->poisonStr,p->poisonFail);
      prepare_count(f,p->stone); prepare_count(f,p->dispel);
      prepare_count(f,p->death); prepare_count(f,p->destruction);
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
  if(total>0 && r[REC_HITS]==0)__builtin_trap();
  return total>0?max(0,byte_signed(r[REC_CUR_FIGURES]-min(r[REC_CUR_FIGURES],total/r[REC_HITS]))):r[REC_CUR_FIGURES];
}
INLINE i64 remaining(const Side *s) {
  const i64 *r=s->record;
  i64 hp=r[REC_HITS], total=sample_word(sample_pending(r));
  i64 figures=r[REC_CUR_FIGURES],front=r[REC_FRONT_FIGURE_DAMAGE];
  if(total>0 && figures>0) {
    total=sample_word(total+front);
    if(total>0) { if(!hp)__builtin_trap();figures=max(0,byte_signed(figures-min(figures,total/hp))); front=total%hp; }
  }
  return max(0,figures*hp-front);
}
INLINE void heal(Side *s,i64 amount) {
  i64 *r=s->record,*regular=&r[REC_DAMAGE+DMG_REGULAR],*undeath=&r[REC_DAMAGE+DMG_UNDEATH];
  i64 *front=&r[REC_FRONT_FIGURE_DAMAGE];
  i64 hp=r[REC_HITS],surplus=0;
  *regular-=amount;
  if(*regular<0) { *undeath=max(0,*undeath+*regular); *regular=0; }
  *front-=amount;
  if(*front<0) {
    surplus=*front; *front=0;
    while(surplus<0 && r[REC_CUR_FIGURES]<s->maximum) { r[REC_CUR_FIGURES]++; surplus+=hp; }
    if(surplus>0) *front=surplus;
  }
  // Includes the native positive-remainder Extra_Hits bug, with nonwrapping HP fields. Hits moves
  // with Extra_Hits.
  i64 extra=(surplus<0?-surplus:surplus)/s->maximum;
  r[REC_EXTRA_HITS]+=extra; r[REC_HITS]+=extra;
}
// Apply_Battle_Unit_Damage_From_Spell Area arm (131:0x871C6..0x87381).
INLINE i64 area_damage(const Area *p,const Side *target,Random *rng) {
  const i64 *r=target->record;
  if(!p->active || r[REC_CUR_FIGURES]<=0) return 0;
  i64 hp=r[REC_HITS],front=r[REC_FRONT_FIGURE_DAMAGE],debt=front,total=0;
  for(int f=0;f<r[REC_CUR_FIGURES];f++) {
    i64 value=p->automatic?p->strength:max(0,sample_count(rng,p->strength,p->hit)-sample_count(rng,p->defense,p->block)-p->invuln);
    if(f==0 && debt>=0) {value=sample_word(value+debt);debt=0;}
    if(debt<0) {debt=sample_word(debt+value);value=max(0,debt);if(debt>0) debt=0;}
    total=sample_word(total+min(hp,value));
  }
  return max(0,sample_word(total-front));
}
INLINE void strike(const Plan *p,i64 figures,i64 hp,Side *source,Outcome *out,Random *rng,const Side *target) {
  if(figures>0) out->damage[0]+=area_damage(&p->area,target,rng);
  i64 targets=max(0,target->record[REC_CUR_FIGURES]);
  if(p->gazeStone) out->damage[2]+=sample_count(rng,targets,p->gazeStone)*hp;
  if(p->gazeDeath) out->damage[0]+=sample_count(rng,targets,p->gazeDeath)*hp;
  i64 conventional=0;
  if(p->automatic) conventional=figures*p->strength;
  else if(p->strength>0) for(int f=0;f<figures;f++) {
    int hits=sample_count(rng,p->strength,p->hit);
    if(p->blur) for(int i=0;i<hits;i++) if(random_word(rng)<(u32)p->blur) hits--;
    if(hits>0 && hp<=0)__builtin_trap();
    while(hits>0) {
      i64 net=max(0,hits-sample_count(rng,p->defense,p->block)-p->invuln);
      if(net<hp) { conventional+=net; break; }
      conventional+=hp; hits=net-hp;
    }
  }
  out->damage[p->kind]+=conventional;
  if(figures<=0) return;
  if(p->poisonStr>0 && p->poisonFail>0) out->damage[p->poisonKind]+=sample_count(rng,figures*p->poisonStr,p->poisonFail);
  if(p->stone>0) out->damage[2]+=sample_count(rng,figures,p->stone)*hp;
  if(p->dispel>0) out->damage[2]+=sample_count(rng,figures,p->dispel)*hp;
  if(p->death>0) out->damage[0]+=sample_count(rng,figures,p->death)*hp;
  if(p->steal) for(int f=0;f<figures;f++) {
    i64 amount=max(0,(int)(random_word(rng)%10)+1-p->resistance-p->modifier);
    heal(source,amount);
    out->damage[1]+=amount;
  }
  if(p->destruction>0) out->damage[2]+=sample_count(rng,figures,p->destruction)*hp;
}
INLINE void phase(const Plan *p,Side *source,const Side *target,Outcome *out,Random *rng,int thrown,i64 forcedFigures,int noRepeat) {
  *out=(Outcome){0};
  i64 figures=forcedFigures>=0?forcedFigures:alive(source),oldFigures=source->record[REC_CUR_FIGURES];
  if(figures<=0) return;
  i64 hp=target->record[REC_HITS];
  strike(p,figures,hp,source,out,rng,target);
  if(p->haste && !noRepeat) {
    i64 repeat=p->reread?max(0,figures+source->record[REC_CUR_FIGURES]-oldFigures):figures;
    if(thrown || p->steal || (repeat>0 && (p->strength>0 || p->iterates))) {
      strike(p,repeat,hp,source,out,rng,target);
    }
  }
}
INLINE void book(Side *s,const Outcome *o) {
  for(int k=0;k<3;k++) s->record[REC_PENDING+k]=sample_word(s->record[REC_PENDING+k]+o->damage[k]);
}
// Runs `samples` clicks of `input` with the generator seeded by `seed`, and leaves each side's
// damage summed over them in `sum`.
static void sample_run(u32 seed,int samples,double sum[2]) {
  Random rng;
  random_init(&rng,seed);
  double sa=0,sb=0;
  for(int i=0;i<samples;i++) {
    Side a=input.a,b=input.b;
    Outcome thrown={0},melee={0},counter={0};
    i64 wallDamage=0;
    if(!input.refused && input.ranged) {
      if(alive(&a)>0 && remaining(&b)>0) {
        phase(&input.volley,&a,&b,&melee,&rng,1,-1,0); book(&b,&melee);
      }
    } else if(!input.refused) {
      if(input.hasThrown) { phase(&input.thrown,&a,&b,&thrown,&rng,1,-1,0); book(&b,&thrown); }
      if(input.hasAGaze && alive(&a)>0 && remaining(&b)>0) {
        phase(&input.aGaze,&a,&b,&melee,&rng,1,-1,0);book(&b,&melee);
      }
      if(input.hasBGaze && alive(&b)>0 && remaining(&a)>0) {
        phase(&input.bGaze,&b,&a,&counter,&rng,1,-1,0);book(&a,&counter);
      }
      // Immediate BU_ApplyDamage at 131:0x9EE79; pending attack categories stay separate.
      i64 *ar=a.record;
      wallDamage=area_damage(&input.wall,&a,&rng);
      if(wallDamage>0 && ar[REC_CUR_FIGURES]>0) {
        i64 *regular=&ar[REC_DAMAGE+DMG_REGULAR];
        *regular=sample_word(*regular+wallDamage)>BU_DAMAGE_CEILING?BU_DAMAGE_CEILING:(*regular+wallDamage)&255;
        int total=sample_word(wallDamage+ar[REC_FRONT_FIGURE_DAMAGE]);
        if(total>0) {i64 hp=ar[REC_HITS];if(!hp)__builtin_trap();ar[REC_CUR_FIGURES]=max(0,byte_signed(ar[REC_CUR_FIGURES]-min(ar[REC_CUR_FIGURES],total/hp)));ar[REC_FRONT_FIGURE_DAMAGE]=total%hp;}
      }
      i64 figures,oldFigures=ar[REC_CUR_FIGURES];
      if(input.firstStrike) {
        int lost=0;
        if(ar[REC_HITS]==0)__builtin_trap();
        for(int k=0;k<3;k++) lost=sample_word(lost+ar[REC_PENDING+k]/ar[REC_HITS]);
        figures=max(0,sample_word(ar[REC_CUR_FIGURES]-lost));
        if(input.fear) figures=max(0,figures-sample_count(&rng,b.record[REC_CUR_FIGURES],input.fear));
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,1); book(&b,&melee);
      } else figures=0;
      int counterFigures=alive(&b);
      if(counterFigures>0 && input.fear) counterFigures=max(0,counterFigures-sample_count(&rng,b.record[REC_CUR_FIGURES],input.fear));
      phase(&input.counter,&b,&a,&counter,&rng,0,counterFigures,0);
      melee=(Outcome){0};
      if(input.firstStrike) {
        if(input.melee.haste) phase(&input.melee,&a,&b,&melee,&rng,0,max(0,figures+ar[REC_CUR_FIGURES]-oldFigures),1);
      } else {
        figures=alive(&a);
        if(figures>0 && input.fear) figures=max(0,figures-sample_count(&rng,b.record[REC_CUR_FIGURES],input.fear));
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,0);
      }
      book(&a,&counter); book(&b,&melee);
    }
    i64 da=min(a.cap,max(0,sample_pending(a.record)+wallDamage));
    // Ranged publishes the raw volley before the signed category stores.
    i64 db=min(b.cap,max(0,input.ranged?melee.damage[0]+melee.damage[1]+melee.damage[2]:sample_pending(b.record)));
    sa+=da; sb+=db;
  }
  sum[0]=sa; sum[1]=sb;
}
