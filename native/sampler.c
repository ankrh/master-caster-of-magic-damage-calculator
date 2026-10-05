// The matrix sampler: complete clicks sampled with the game's dice, shipped as the base64 bytes in
// Calculator/combat_sampler_kernel.js and built by tools/build_native.js. The RNG, PACK, LANES,
// BUFFER, BINOMIAL and COVERAGE defines select variants; tools/build_native.js states the shipped
// ones, and tools/solver_wasm_study.js builds the instrument variants from this same source.
// Phase branches, native healing quirks and output accumulation are shared by every RNG/count variant.
// Sequencing follows combat_state.js applySimultaneousPair/applyFsBlockHaste/NoHaste;
// fear uses the defender record count (combat.c 131:0x9BBE5), not its projected survivors.
typedef unsigned int u32;
typedef long long i64;
typedef unsigned long long u64;
#define EXPORT(name) __attribute__((export_name(name)))
#define INLINE static __attribute__((always_inline)) inline
enum { FIGS=3, FRONT=4, EXTRA=5, PENDING=6 };
typedef struct { i64 s[9], base, maximum, cap; } Side;
typedef struct { i64 strength,hit,defense,block,automatic,invuln,active; } Area;
typedef struct {
  i64 strength, hit, defense, block, invuln, blur, automatic, kind, poisonKind;
  i64 poisonStr, poisonFail, stone, dispel, death, destruction, steal, resistance;
  i64 modifier, haste, reread, iterates;
  Area area; i64 gazeStone,gazeDeath;
} Plan;
typedef struct { Side a,b; Plan melee,counter,thrown,aGaze,bGaze,volley; Area wall; i64 hasThrown,firstStrike,fear,refused,hasAGaze,hasBGaze,ranged; } Input;
typedef struct { i64 damage[3], healing, drain; } Outcome;
#include "sampler_rng.h"
// count() has an int32 dice ABI; validate before narrowing the wide phase plan.
INLINE int sample_count(Random *r,i64 n,i64 threshold) {
  if(n<0 || n>2147483647 || threshold<0 || threshold>512)__builtin_trap();
  return count(r,(int)n,(int)threshold);
}
#if BINOMIAL
INLINE void prepare_count(i64 n,i64 threshold) {
  if(n<0 || n>2147483647 || threshold<0 || threshold>512)__builtin_trap();
  bin_prepare((int)n,(int)threshold);
}
#endif
static Input input;
// Optional branch census; compiled out of timing builds. Bit positions are decoded
// by solver_mechanism_workload.js. Bits describe executed arms, never selected flags.
#if COVERAGE
static u32 coverage;
#define OBSERVE(bit) (coverage |= 1u << (bit))
EXPORT("coverage") u32 observed_coverage(void) { return coverage; }
#else
#define OBSERVE(bit) ((void)0)
#endif
// sums A/B, squared sums A/B, product, destruction A/B, healing A/B, drain A/B, draws.
static double result[12];
// Optional diagnostic events: sample, event, side, amount, HP before/after,
// nine native/pending state fields, and base HP. Events retain integer values exactly.
static double *trace_output;
static int trace_capacity,trace_size,trace_samples,trace_sample;
static const Side *trace_a;
EXPORT("trace_configure") void trace_configure(double *output,int capacity,int samples) {
  trace_output=output;trace_capacity=capacity;trace_samples=samples;trace_size=0;
}
EXPORT("trace_count") int trace_count(void) {return trace_size;}
INLINE void trace_state(int event,const Side *s,i64 amount,i64 before,i64 after) {
  if(!trace_output || trace_sample>=trace_samples)return;
  if(trace_size>=trace_capacity)__builtin_trap();
  double *r=trace_output+16*trace_size++;
  r[0]=trace_sample;r[1]=event;r[2]=s==trace_a?0:1;r[3]=amount;r[4]=before;r[5]=after;
  for(int k=0;k<9;k++)r[6+k]=(double)s->s[k];r[15]=(double)s->base;
}

EXPORT("input_ptr") Input *input_ptr(void) { return &input; }
EXPORT("result_ptr") double *result_ptr(void) { return result; }
EXPORT("input_bytes") int input_bytes(void) { return sizeof(Input); }
#if BINOMIAL
EXPORT("prepare_binomial") void prepare_binomial(void) {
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
#endif
INLINE i64 min(i64 a,i64 b) { return a<b?a:b; }
INLINE i64 max(i64 a,i64 b) { return a>b?a:b; }
INLINE int word(i64 x) { u32 low=(u32)x&65535u; return low>=32768u?(int)low-65536:(int)low; }
INLINE int byte_signed(i64 x) { u32 low=(u32)x&255u;return low>=128u?(int)low-256:(int)low; }
INLINE i64 alive(const Side *s) {
  int total=word(s->s[6]+s->s[7]+s->s[8]);
  if(total<=0 || s->s[FIGS]<=0) return s->s[FIGS];
  total=word(total+s->s[FRONT]);
  if(total>0 && s->base+s->s[EXTRA]==0)__builtin_trap();
  return total>0?max(0,byte_signed(s->s[FIGS]-min(s->s[FIGS],total/(s->base+s->s[EXTRA])))):s->s[FIGS];
}
INLINE i64 remaining(const Side *s) {
  i64 hp=s->base+s->s[EXTRA], total=word(s->s[6]+s->s[7]+s->s[8]);
  i64 figures=s->s[FIGS],front=s->s[FRONT];
  if(total>0 && figures>0) {
    total=word(total+front);
    if(total>0) { if(!hp)__builtin_trap();figures=max(0,byte_signed(figures-min(figures,total/hp))); front=total%hp; }
  }
  return max(0,figures*hp-front);
}
INLINE void heal(Side *s,i64 amount) {
  i64 hp=s->base+s->s[EXTRA],surplus=0;
  s->s[0]-=amount;
  if(s->s[0]<0) { s->s[1]=max(0,s->s[1]+s->s[0]); s->s[0]=0; }
  s->s[FRONT]-=amount;
  if(s->s[FRONT]<0) {
    surplus=s->s[FRONT]; s->s[FRONT]=0;
    while(surplus<0 && s->s[FIGS]<s->maximum) { s->s[FIGS]++; surplus+=hp; }
    if(surplus>0) s->s[FRONT]=surplus;
  }
  // Includes the native positive-remainder Extra_Hits bug, with nonwrapping HP fields.
  s->s[EXTRA]+=(surplus<0?-surplus:surplus)/s->maximum;
}
// Apply_Battle_Unit_Damage_From_Spell Area arm (131:0x871C6..0x87381).
INLINE i64 area_damage(const Area *p,const Side *target,Random *rng) {
  if(!p->active || target->s[FIGS]<=0) return 0;
  if(p==&input.wall) OBSERVE(6); else OBSERVE(19);
  i64 hp=target->base+target->s[EXTRA],front=target->s[FRONT],debt=front,total=0;
  for(int f=0;f<target->s[FIGS];f++) {
    i64 value=p->automatic?p->strength:max(0,sample_count(rng,p->strength,p->hit)-sample_count(rng,p->defense,p->block)-p->invuln);
    if(f==0 && debt>=0) {value=word(value+debt);debt=0;}
    if(debt<0) {debt=word(debt+value);value=max(0,debt);if(debt>0) debt=0;}
    total=word(total+min(hp,value));
  }
  return max(0,word(total-front));
}
INLINE void strike(const Plan *p,i64 figures,i64 hp,Side *source,Outcome *out,Random *rng,const Side *target) {
  if(figures>0) {
    if(p==&input.melee) OBSERVE(0);
    if(p==&input.counter) OBSERVE(1);
    if(p==&input.thrown) OBSERVE(2);
    if(p==&input.aGaze) OBSERVE(3);
    if(p==&input.bGaze) OBSERVE(4);
    if(p==&input.volley) OBSERVE(5);
  }
  if(figures>0) out->damage[0]+=area_damage(&p->area,target,rng);
  if(p->gazeStone) { OBSERVE(21); out->damage[2]+=sample_count(rng,max(0,target->s[FIGS]),p->gazeStone)*hp; }
  if(p->gazeDeath) { OBSERVE(22); out->damage[0]+=sample_count(rng,max(0,target->s[FIGS]),p->gazeDeath)*hp; }
  i64 conventional=0;
  if(p->automatic) { OBSERVE(10); conventional=figures*p->strength; }
  else if(p->strength>0) for(int f=0;f<figures;f++) {
    int hits=sample_count(rng,p->strength,p->hit);
    if(p->blur) for(int i=0;i<hits;i++) { OBSERVE(11); if(random_word(rng)<(u32)p->blur) hits--; }
    if(hits>0 && hp<=0)__builtin_trap();
    while(hits>0) {
      if(p->invuln) OBSERVE(12);
      i64 net=max(0,hits-sample_count(rng,p->defense,p->block)-p->invuln);
      if(net<hp) { conventional+=net; break; }
      conventional+=hp; hits=net-hp;
    }
  }
  out->damage[p->kind]+=conventional;
  if(figures<=0) return;
  if(p->poisonStr>0 && p->poisonFail>0) { OBSERVE(13); out->damage[p->poisonKind]+=sample_count(rng,figures*p->poisonStr,p->poisonFail); }
  if(p->stone>0) { OBSERVE(14); out->damage[2]+=sample_count(rng,figures,p->stone)*hp; }
  if(p->dispel>0) { OBSERVE(15); out->damage[2]+=sample_count(rng,figures,p->dispel)*hp; }
  if(p->death>0) { OBSERVE(16); out->damage[0]+=sample_count(rng,figures,p->death)*hp; }
  if(p->steal) for(int f=0;f<figures;f++) {
    OBSERVE(17);
    i64 amount=max(0,(int)(random_word(rng)%10)+1-p->resistance-p->modifier);
    i64 before=remaining(source);
    heal(source,amount);
    trace_state(1,source,amount,before,remaining(source));
    out->healing+=remaining(source)-before;
    out->drain+=amount; out->damage[1]+=amount;
  }
  if(p->destruction>0) { OBSERVE(18); out->damage[2]+=sample_count(rng,figures,p->destruction)*hp; }
}
INLINE void phase(const Plan *p,Side *source,const Side *target,Outcome *out,Random *rng,int thrown,i64 forcedFigures,int noRepeat) {
  trace_state(2,source,0,0,0);
  trace_state(2,target,0,0,0);
  *out=(Outcome){0};
  i64 figures=forcedFigures>=0?forcedFigures:alive(source),oldFigures=source->s[FIGS];
  if(figures<=0) return;
  i64 hp=target->base+target->s[EXTRA];
  strike(p,figures,hp,source,out,rng,target);
  if(p->haste && !noRepeat) {
    i64 repeat=p->reread?max(0,figures+source->s[FIGS]-oldFigures):figures;
    if(thrown || p->steal || (repeat>0 && (p->strength>0 || p->iterates))) {
      OBSERVE(9);
      strike(p,repeat,hp,source,out,rng,target);
    }
  }
}
INLINE void book(Side *s,const Outcome *o) {
  for(int k=0;k<3;k++) s->s[PENDING+k]=word(s->s[PENDING+k]+o->damage[k]);
}
static Random saved_rng;
static u64 last_draws;
EXPORT("draws_low") u32 draws_low(void) {return (u32)last_draws;}
EXPORT("draws_high") u32 draws_high(void) {return (u32)(last_draws>>32);}
EXPORT("rng_ptr") Random *rng_ptr(void) { return &saved_rng; }
EXPORT("seed") void seed_rng(u32 seed) { random_init(&saved_rng,seed); }
EXPORT("run_chunk") void run_chunk(int samples,u32 *histogram,double *raw) {
#if COVERAGE
  coverage=0;
#endif
  Random rng=saved_rng;
  double sa=0,sb=0,ssa=0,ssb=0,product=0,deadA=0,deadB=0,healA=0,healB=0,drainA=0,drainB=0;
  for(int i=0;i<samples;i++) {
    Side a=input.a,b=input.b;
    trace_sample=i;trace_a=&a;trace_state(0,&a,0,0,0);trace_state(0,&b,0,0,0);
    Outcome thrown={0},melee={0},counter={0};
    i64 fsHealing=0,fsDrain=0,wallDamage=0,gazeHealA=0,gazeHealB=0,gazeDrainA=0,gazeDrainB=0;
    if(input.refused) OBSERVE(20);
    if(!input.refused && input.ranged) {
      if(alive(&a)>0 && remaining(&b)>0) {
        phase(&input.volley,&a,&b,&melee,&rng,1,-1,0); book(&b,&melee);
      }
    } else if(!input.refused) {
      if(input.hasThrown) { phase(&input.thrown,&a,&b,&thrown,&rng,1,-1,0); book(&b,&thrown); }
      if(input.hasAGaze && alive(&a)>0 && remaining(&b)>0) {
        phase(&input.aGaze,&a,&b,&melee,&rng,1,-1,0);book(&b,&melee);
        gazeHealA=melee.healing;gazeDrainA=melee.drain;
      }
      if(input.hasBGaze && alive(&b)>0 && remaining(&a)>0) {
        phase(&input.bGaze,&b,&a,&counter,&rng,1,-1,0);book(&a,&counter);
        gazeHealB=counter.healing;gazeDrainB=counter.drain;
      }
      // Immediate BU_ApplyDamage at 131:0x9EE79; pending attack categories stay separate.
      wallDamage=area_damage(&input.wall,&a,&rng);
      if(wallDamage>0 && a.s[FIGS]>0) {
        a.s[0]=word(a.s[0]+wallDamage)>200?200:(a.s[0]+wallDamage)&255;
        int total=word(wallDamage+a.s[FRONT]);
        if(total>0) {i64 hp=a.base+a.s[EXTRA];if(!hp)__builtin_trap();a.s[FIGS]=max(0,byte_signed(a.s[FIGS]-min(a.s[FIGS],total/hp)));a.s[FRONT]=total%hp;}
      }
      i64 figures,oldFigures=a.s[FIGS];
      if(input.firstStrike) {
        OBSERVE(7);
        int lost=0;
        if(a.base+a.s[EXTRA]==0)__builtin_trap();
        for(int k=0;k<3;k++) lost=word(lost+a.s[PENDING+k]/(a.base+a.s[EXTRA]));
        figures=max(0,word(a.s[FIGS]-lost));
        if(input.fear) { OBSERVE(8); figures=max(0,figures-sample_count(&rng,b.s[FIGS],input.fear)); }
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,1); book(&b,&melee);
        fsHealing=melee.healing; fsDrain=melee.drain;
      } else figures=0;
      int counterFigures=alive(&b);
      if(counterFigures>0 && input.fear) { OBSERVE(8); counterFigures=max(0,counterFigures-sample_count(&rng,b.s[FIGS],input.fear)); }
      phase(&input.counter,&b,&a,&counter,&rng,0,counterFigures,0);
      melee=(Outcome){0};
      if(input.firstStrike) {
        if(input.melee.haste) { OBSERVE(9); phase(&input.melee,&a,&b,&melee,&rng,0,max(0,figures+a.s[FIGS]-oldFigures),1); }
      } else {
        figures=alive(&a);
        if(figures>0 && input.fear) { OBSERVE(8); figures=max(0,figures-sample_count(&rng,b.s[FIGS],input.fear)); }
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,0);
      }
      book(&a,&counter); book(&b,&melee);
    }
    i64 da=min(a.cap,max(0,a.s[6]+a.s[7]+a.s[8]+wallDamage));
    // Ranged publishes the raw volley before the signed category stores.
    i64 db=min(b.cap,max(0,input.ranged?melee.damage[0]+melee.damage[1]+melee.damage[2]:b.s[6]+b.s[7]+b.s[8]));
    sa+=da; sb+=db; ssa+=(double)da*da; ssb+=(double)db*db; product+=(double)da*db;
    deadA+=alive(&a)<=0; deadB+=alive(&b)<=0;
    healA+=thrown.healing+melee.healing+fsHealing+gazeHealA; healB+=counter.healing+gazeHealB;
    drainA+=thrown.drain+melee.drain+fsDrain+gazeDrainA; drainB+=counter.drain+gazeDrainB;
    if(histogram) { histogram[(u32)da]++; histogram[(u32)(a.cap+1+db)]++; }
    trace_state(3,&a,0,0,0);trace_state(3,&b,0,0,0);
    if(raw) {
      double *r=raw+26*i;r[0]=da;r[1]=db;
      r[2]=thrown.healing+melee.healing+fsHealing+gazeHealA;r[3]=counter.healing+gazeHealB;
      r[4]=thrown.drain+melee.drain+fsDrain+gazeDrainA;r[5]=counter.drain+gazeDrainB;
      r[6]=alive(&a)<=0;r[7]=alive(&b)<=0;
      for(int k=0;k<9;k++){r[8+k]=a.s[k];r[17+k]=b.s[k];}
    }
  }
  last_draws=rng.draws;saved_rng=rng;saved_rng.draws=0;
  result[0]=sa; result[1]=sb; result[2]=ssa; result[3]=ssb; result[4]=product;
  result[5]=deadA; result[6]=deadB; result[7]=healA; result[8]=healB;
  result[9]=drainA; result[10]=drainB; result[11]=(double)rng.draws;
}

EXPORT("run") void run(int samples,u32 seed,u32 *histogram,double *raw) {
  seed_rng(seed); run_chunk(samples,histogram,raw);
}
