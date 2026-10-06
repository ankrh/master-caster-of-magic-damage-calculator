// RNG/dice kernels for the matrix sampler (native/sampler.c), selected by its RNG define; the
// engine module ships RNG 3, JSF32 (tools/build_native.js). Reference algorithms:
// https://prng.di.unimi.it/{xoshiro128plusplus,xoshiro256plusplus,splitmix64}.c
// https://burtleburtle.net/bob/rand/smallprng.html (jsf32: 27/17, 20 warmups)
// https://raw.githubusercontent.com/tylov-fork/PractRand/development/src/RNGs/sfc.cpp (sfc32: 21/9/3, 12 warmups)
// https://www.pcg-random.org/using-pcg-c-basic.html (XSH-RR, initseq=54)
// https://github.com/DEShawResearch/random123 (Philox2x32-10, Threefry2x32-20)
// https://gist.github.com/tommyettinger/46a874533244883189143505d203312c (Mulberry32)
// This header shares the combat implementation across variants; it is never in index.html's
// manifest.
#ifndef RNG
#define RNG 0
#endif
#ifndef PACK
#define PACK 0
#endif
#ifndef GROUP
#define GROUP 0
#endif
#ifndef LANES
#define LANES 1
#endif
#ifndef RNG_BUFFER
#define RNG_BUFFER 0
#endif
// RNG: 0 Mulberry32, 1 xoshiro128++, 2 sfc32, 3 jsf32, 4 xoshiro256++,
// 5 PCG32 XSH-RR, 6 SplitMix64, 7 Philox2x32-10, 8 Threefry2x32-20.
// PACK: 0 high nine bits, 1 low-to-high disjoint chunks, 2 continuous 32-bit reservoir.
// RNG_BUFFER: outputs generated per refill (0 for one at a time); LANES: generator lanes.
#if RNG == 4 || RNG == 6
#define BITS 64
#define DICE 7
#else
#define BITS 32
#define DICE 3
#endif
#if LANES == 4
#if RNG > 3
#error Four-lane generation is implemented for the four 32-bit small-state generators.
#endif
typedef u32 Vec __attribute__((ext_vector_type(4)));
#else
typedef u32 Vec;
#endif
#define ROT32(x,k) (((x)<<(k))|((x)>>(32-(k))))
#define ROT64(x,k) (((x)<<(k))|((x)>>(64-(k))))
INLINE u64 splitmix(u64 *s) {
  u64 x=(*s+=0x9e3779b97f4a7c15ULL);
  x=(x^(x>>30))*0xbf58476d1ce4e5b9ULL;
  x=(x^(x>>27))*0x94d049bb133111ebULL;
  return x^(x>>31);
}
typedef struct {
#if RNG <= 3
  Vec a;
#if RNG != 0
  Vec b,c,d;
#endif
#elif RNG == 4
  u64 a,b,c,d;
#elif RNG == 5
  u64 state,inc;
#elif RNG == 6
  u64 state;
#else
  u64 counter;
  u32 key[2],pair[2]; int pairIndex;
#endif
} Generator;
#if RNG <= 3
INLINE Vec step(Generator *g) {
#if RNG == 0
  Vec x=(g->a+=0x6D2B79F5u);
  x=(x^(x>>15))*(x|1u); x^=x+(x^(x>>7))*(x|61u);
  return x^(x>>14);
#elif RNG == 1
  Vec out=ROT32(g->a+g->d,7)+g->a,t=g->b<<9;
  g->c^=g->a; g->d^=g->b; g->b^=g->c; g->a^=g->d;
  g->c^=t; g->d=ROT32(g->d,11); return out;
#elif RNG == 2
#if LANES == 4
  Vec out=g->a+g->b+g->d; g->d+=1u;
#else
  Vec out=g->a+g->b+g->d++;
#endif
  g->a=g->b^(g->b>>9); g->b=g->c+(g->c<<3);
  g->c=ROT32(g->c,21)+out; return out;
#else
  Vec e=g->a-ROT32(g->b,27);
  g->a=g->b^ROT32(g->c,17); g->b=g->c+g->d;
  g->c=g->d+e; g->d=e+g->a; return g->d;
#endif
}
#else
INLINE u64 step(Generator *g) {
#if RNG == 4
  u64 out=ROT64(g->a+g->d,23)+g->a,t=g->b<<17;
  g->c^=g->a; g->d^=g->b; g->b^=g->c; g->a^=g->d;
  g->c^=t; g->d=ROT64(g->d,45); return out;
#elif RNG == 5
  u64 old=g->state; g->state=old*6364136223846793005ULL+g->inc;
  u32 x=(u32)(((old>>18)^old)>>27),rot=(u32)(old>>59);
  return (x>>rot)|(x<<((-rot)&31));
#elif RNG == 6
  return splitmix(&g->state);
#else
  if(g->pairIndex==2) {
    u32 x=(u32)g->counter,y=(u32)(g->counter>>32);
    g->counter++;
#if RNG == 7
    u32 k=g->key[0];
    for(int r=0;r<10;r++) {
      u64 m=(u64)x*0xD256D193u;
      x=(u32)(m>>32)^y^k; y=(u32)m; k+=0x9E3779B9u;
    }
#else
    u32 k[3]={g->key[0],g->key[1],0x1BD11BDAu^g->key[0]^g->key[1]};
    const int rotation[8]={13,15,26,6,17,29,16,24};
    x+=k[0]; y+=k[1];
    for(int r=0;r<20;r++) {
      x+=y; y=ROT32(y,rotation[r%8])^x;
      if(r%4==3) { int s=(r+1)/4; x+=k[s%3]; y+=k[(s+1)%3]+s; }
    }
#endif
    g->pair[0]=x;g->pair[1]=y;g->pairIndex=0;
  }
  return g->pair[g->pairIndex++];
#endif
}
#endif
INLINE void generator_init(Generator *g,u32 seed) {
#if RNG <= 3
  for(int lane=0;lane<LANES;lane++) {
    // Lane 0 keeps the scalar stream. Other lanes use distinct 32-bit seeds;
    // this is an empirical stream convention, not a disjoint-substream proof.
    u32 s=seed+(u32)lane*0x9e3779b9u;
#if LANES == 4
#define SET(field,value) g->field[lane]=(value)
#else
#define SET(field,value) g->field=(value)
#endif
#if RNG == 0
    SET(a,s);
#elif RNG == 1
    u64 z=s;
    SET(a,(u32)splitmix(&z)); SET(b,(u32)splitmix(&z));
    SET(c,(u32)splitmix(&z)); SET(d,(u32)splitmix(&z));
#elif RNG == 2
    SET(a,0); SET(b,s); SET(c,0); SET(d,1);
#else
    SET(a,0xf1ea5eedu); SET(b,s); SET(c,s); SET(d,s);
#endif
#undef SET
  }
#if RNG == 2 || RNG == 3
  for(int i=0;i<(RNG==2?12:20);i++) (void)step(g);
#endif
#elif RNG == 4
  u64 z=seed; g->a=splitmix(&z);g->b=splitmix(&z);g->c=splitmix(&z);g->d=splitmix(&z);
#elif RNG == 5
  g->state=0;g->inc=109; (void)step(g);g->state+=seed;(void)step(g);
#elif RNG == 6
  g->state=seed;
#else
  g->counter=0;g->key[0]=seed;g->key[1]=0;g->pairIndex=2;
#endif
}
#if BITS == 64
typedef u64 Output;
#else
typedef u32 Output;
#endif
typedef struct {
  Generator g;
#if RNG_BUFFER > 0
  Output buffer[RNG_BUFFER]; int index;
#elif LANES == 4
  Output buffer[4]; int index;
#endif
#if PACK != 0
#if PACK == 2
  u64 pool;
#else
  Output pool;
#endif
  int left;
#endif
  u64 draws;
} Random;
INLINE void random_init(Random *r,u32 seed) {
  generator_init(&r->g,seed);r->draws=0;
#if RNG_BUFFER > 0
  r->index=RNG_BUFFER;
#elif LANES == 4
  r->index=4;
#endif
#if PACK != 0
  r->pool=0;r->left=0;
#endif
}
INLINE Output next_output(Random *r) {
#if RNG_BUFFER > 0 || LANES == 4
#if RNG_BUFFER > 0
#define SIZE RNG_BUFFER
#else
#define SIZE 4
#endif
  if(r->index==SIZE) {
    for(int i=0;i<SIZE;i+=LANES) {
#if LANES == 4
      Vec v=step(&r->g);
      for(int lane=0;lane<4;lane++) r->buffer[i+lane]=v[lane];
#else
      r->buffer[i]=(Output)step(&r->g);
#endif
    }
    r->index=0;
  }
  return r->buffer[r->index++];
#undef SIZE
#else
  return (Output)step(&r->g);
#endif
}
INLINE u32 random_word(Random *r) {
  r->draws++;
#if PACK == 0
  return next_output(r)>>(BITS-9);
#elif PACK == 1
  if(!r->left) { r->pool=next_output(r);r->left=DICE; }
  u32 out=(u32)r->pool&511u;r->pool>>=9;r->left--;return out;
#else
#if BITS != 32
#error Continuous reservoir is the 32-bit leftover-reuse comparison.
#endif
  if(r->left<9) { r->pool|=(u64)next_output(r)<<r->left;r->left+=32; }
  u32 out=(u32)r->pool&511u;r->pool>>=9;r->left-=9;return out;
#endif
}
INLINE int dice_count(Random *r,int n,int threshold) {
  int successes=0;
#if GROUP && PACK == 1
  while(n && r->left) { successes+=random_word(r)<(u32)threshold;n--; }
  while(n>=DICE) {
    Output x=next_output(r);
    for(int j=0;j<DICE;j++) { successes+=(x&511u)<(u32)threshold;x>>=9; }
    r->draws+=DICE;n-=DICE;
  }
#endif
  for(int i=0;i<n;i++) successes+=random_word(r)<(u32)threshold;
  return successes;
}
#if BINOMIAL
#include "sampler_binomial.h"
#else
#define count dice_count
#endif
