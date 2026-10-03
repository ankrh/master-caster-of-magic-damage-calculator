// INSTRUMENT: optimized C/Wasm scalar sampler comparison; read by solver-study maintainers.
// Deliberate experimental translation of solver_scalar_study.js, not shipping calculator code.
// Phase branches, native healing quirks and output accumulation are shared by every RNG/count variant.
// Sequencing follows combat_state.js applySimultaneousPair/applyFsBlockHaste/NoHaste;
// fear uses the defender record count (combat.c 131:0x9BBE5), not its projected survivors.
typedef unsigned int u32;
typedef unsigned long long u64;
#define EXPORT(name) __attribute__((export_name(name)))
#define INLINE static __attribute__((always_inline)) inline
enum { FIGS=3, FRONT=4, EXTRA=5, PENDING=6 };
typedef struct { int s[9], base, maximum, cap; } Side;
typedef struct { int strength,hit,defense,block,automatic,invuln,active; } Area;
typedef struct {
  int strength, hit, defense, block, invuln, blur, automatic, kind, poisonKind;
  int poisonStr, poisonFail, stone, dispel, death, destruction, steal, resistance;
  int modifier, haste, reread, iterates;
  Area area; int gazeStone,gazeDeath;
} Plan;
typedef struct { Side a,b; Plan melee,counter,thrown,aGaze,bGaze,volley; Area wall; int hasThrown,firstStrike,fear,refused,hasAGaze,hasBGaze,ranged; } Input;
typedef struct { int damage[3], healing, drain; } Outcome;
#include "solver_rng_study.h"
static Input input;
// sums A/B, squared sums A/B, product, destruction A/B, healing A/B, drain A/B, draws.
static double result[12];
EXPORT("input_ptr") Input *input_ptr(void) { return &input; }
EXPORT("result_ptr") double *result_ptr(void) { return result; }
EXPORT("input_bytes") int input_bytes(void) { return sizeof(Input); }
#if BINOMIAL
EXPORT("prepare_binomial") void prepare_binomial(void) {
  bin_reset();
  for(int f=1;f<=input.b.maximum;f++) bin_prepare(f,input.fear);
  const Plan *plans[6]={&input.melee,&input.counter,&input.thrown,&input.aGaze,&input.bGaze,&input.volley};
  bin_prepare(input.wall.strength,input.wall.hit);bin_prepare(input.wall.defense,input.wall.block);
  for(int i=0;i<6;i++) {
    const Plan *p=plans[i];
    bin_prepare(p->strength,p->hit); bin_prepare(p->defense,p->block);
    bin_prepare(p->area.strength,p->area.hit);bin_prepare(p->area.defense,p->area.block);
    int maximum=(i==1 || i==4)?input.b.maximum:input.a.maximum;
    int targets=(i==1 || i==4)?input.a.maximum:input.b.maximum;
    for(int f=1;f<=targets;f++) {bin_prepare(f,p->gazeStone);bin_prepare(f,p->gazeDeath);}
    for(int f=1;f<=maximum;f++) {
      bin_prepare(f*p->poisonStr,p->poisonFail);
      bin_prepare(f,p->stone); bin_prepare(f,p->dispel);
      bin_prepare(f,p->death); bin_prepare(f,p->destruction);
    }
  }
}
#endif
INLINE int min(int a,int b) { return a<b?a:b; }
INLINE int max(int a,int b) { return a>b?a:b; }
INLINE int word(int x) { u32 low=(u32)x&65535u; return low>=32768u?(int)low-65536:(int)low; }
INLINE int alive(const Side *s) {
  int total=word(s->s[6]+s->s[7]+s->s[8]);
  if(total<=0 || s->s[FIGS]<=0) return s->s[FIGS];
  total=word(total+s->s[FRONT]);
  return total>0?max(0,s->s[FIGS]-total/(s->base+s->s[EXTRA])):s->s[FIGS];
}
INLINE int remaining(const Side *s) {
  int hp=s->base+s->s[EXTRA], total=word(s->s[6]+s->s[7]+s->s[8]);
  int figures=s->s[FIGS],front=s->s[FRONT];
  if(total>0 && figures>0) {
    total=word(total+front);
    if(total>0) { figures=max(0,figures-total/hp); front=total%hp; }
  }
  return max(0,figures*hp-front);
}
INLINE void heal(Side *s,int amount) {
  int hp=s->base+s->s[EXTRA],surplus=0;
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
INLINE int area_damage(const Area *p,const Side *target,Random *rng) {
  if(!p->active || target->s[FIGS]<=0) return 0;
  int hp=target->base+target->s[EXTRA],front=target->s[FRONT],debt=front,total=0;
  for(int f=0;f<target->s[FIGS];f++) {
    int value=p->automatic?p->strength:max(0,count(rng,p->strength,p->hit)-count(rng,p->defense,p->block)-p->invuln);
    if(f==0 && debt>=0) {value=word(value+debt);debt=0;}
    if(debt<0) {debt=word(debt+value);value=max(0,debt);if(debt>0) debt=0;}
    total=word(total+min(hp,value));
  }
  return max(0,word(total-front));
}
INLINE void strike(const Plan *p,int figures,int hp,Side *source,Outcome *out,Random *rng,const Side *target) {
  if(figures>0) out->damage[0]+=area_damage(&p->area,target,rng);
  if(p->gazeStone) out->damage[2]+=count(rng,target->s[FIGS],p->gazeStone)*hp;
  if(p->gazeDeath) out->damage[0]+=count(rng,target->s[FIGS],p->gazeDeath)*hp;
  int conventional=0;
  if(p->automatic) conventional=figures*p->strength;
  else if(p->strength>0) for(int f=0;f<figures;f++) {
    int hits=count(rng,p->strength,p->hit);
    if(p->blur) for(int i=0;i<hits;i++) if(random_word(rng)<(u32)p->blur) hits--;
    while(hits>0) {
      int net=max(0,hits-count(rng,p->defense,p->block)-p->invuln);
      if(net<hp) { conventional+=net; break; }
      conventional+=hp; hits=net-hp;
    }
  }
  out->damage[p->kind]+=conventional;
  if(figures<=0) return;
  if(p->poisonStr>0 && p->poisonFail>0) out->damage[p->poisonKind]+=count(rng,figures*p->poisonStr,p->poisonFail);
  if(p->stone>0) out->damage[2]+=count(rng,figures,p->stone)*hp;
  if(p->dispel>0) out->damage[2]+=count(rng,figures,p->dispel)*hp;
  if(p->death>0) out->damage[0]+=count(rng,figures,p->death)*hp;
  if(p->steal) for(int f=0;f<figures;f++) {
    int amount=max(0,(int)(random_word(rng)%10)+1-p->resistance-p->modifier);
    int before=remaining(source);
    heal(source,amount);
    out->healing+=remaining(source)-before;
    out->drain+=amount; out->damage[1]+=amount;
  }
  if(p->destruction>0) out->damage[2]+=count(rng,figures,p->destruction)*hp;
}
INLINE void phase(const Plan *p,Side *source,const Side *target,Outcome *out,Random *rng,int thrown,int forcedFigures,int noRepeat) {
  *out=(Outcome){0};
  int figures=forcedFigures>=0?forcedFigures:alive(source),oldFigures=source->s[FIGS];
  if(figures<=0) return;
  int hp=target->base+target->s[EXTRA];
  strike(p,figures,hp,source,out,rng,target);
  if(p->haste && !noRepeat) {
    int repeat=p->reread?max(0,figures+source->s[FIGS]-oldFigures):figures;
    if(thrown || p->steal || (repeat>0 && (p->strength>0 || p->iterates)))
      strike(p,repeat,hp,source,out,rng,target);
  }
}
INLINE void book(Side *s,const Outcome *o) {
  for(int k=0;k<3;k++) s->s[PENDING+k]=word(s->s[PENDING+k]+o->damage[k]);
}
EXPORT("run") void run(int samples,u32 seed,u32 *histogram,int *raw) {
  Random rng; random_init(&rng,seed);
  double sa=0,sb=0,ssa=0,ssb=0,product=0,deadA=0,deadB=0,healA=0,healB=0,drainA=0,drainB=0;
  for(int i=0;i<samples;i++) {
    Side a=input.a,b=input.b;
    Outcome thrown={0},melee={0},counter={0};
    int fsHealing=0,fsDrain=0,wallDamage=0,gazeHealA=0,gazeHealB=0,gazeDrainA=0,gazeDrainB=0;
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
        if(total>0) {int hp=a.base+a.s[EXTRA];a.s[FIGS]=max(0,a.s[FIGS]-total/hp);a.s[FRONT]=total%hp;}
      }
      int figures,oldFigures=a.s[FIGS];
      if(input.firstStrike) {
        int lost=0;
        for(int k=0;k<3;k++) lost=word(lost+a.s[PENDING+k]/(a.base+a.s[EXTRA]));
        figures=max(0,word(a.s[FIGS]-lost));
        if(input.fear) figures=max(0,figures-count(&rng,b.s[FIGS],input.fear));
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,1); book(&b,&melee);
        fsHealing=melee.healing; fsDrain=melee.drain;
      } else figures=0;
      int counterFigures=alive(&b);
      if(counterFigures>0 && input.fear) counterFigures=max(0,counterFigures-count(&rng,b.s[FIGS],input.fear));
      phase(&input.counter,&b,&a,&counter,&rng,0,counterFigures,0);
      melee=(Outcome){0};
      if(input.firstStrike) {
        if(input.melee.haste) phase(&input.melee,&a,&b,&melee,&rng,0,max(0,figures+a.s[FIGS]-oldFigures),1);
      } else {
        figures=alive(&a);
        if(figures>0 && input.fear) figures=max(0,figures-count(&rng,b.s[FIGS],input.fear));
        phase(&input.melee,&a,&b,&melee,&rng,0,figures,0);
      }
      book(&a,&counter); book(&b,&melee);
    }
    int da=min(a.cap,max(0,a.s[6]+a.s[7]+a.s[8]+wallDamage));
    // Ranged publishes the raw volley before the signed category stores.
    int db=min(b.cap,max(0,input.ranged?melee.damage[0]+melee.damage[1]+melee.damage[2]:b.s[6]+b.s[7]+b.s[8]));
    sa+=da; sb+=db; ssa+=(double)da*da; ssb+=(double)db*db; product+=(double)da*db;
    deadA+=alive(&a)<=0; deadB+=alive(&b)<=0;
    healA+=thrown.healing+melee.healing+fsHealing+gazeHealA; healB+=counter.healing+gazeHealB;
    drainA+=thrown.drain+melee.drain+fsDrain+gazeDrainA; drainB+=counter.drain+gazeDrainB;
    if(histogram) { histogram[da]++; histogram[a.cap+1+db]++; }
    if(raw) { raw[2*i]=da; raw[2*i+1]=db; }
  }
  result[0]=sa; result[1]=sb; result[2]=ssa; result[3]=ssb; result[4]=product;
  result[5]=deadA; result[6]=deadB; result[7]=healA; result[8]=healB;
  result[9]=drainA; result[10]=drainB; result[11]=(double)rng.draws;
}
