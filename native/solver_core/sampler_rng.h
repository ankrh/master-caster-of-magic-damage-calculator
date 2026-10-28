// The matrix samplers' generator and dice (DOS: native/sampler.c; Caster: native/caster/sampler.c):
// JSF32 with 20 warm-up steps, each die the high RANDOM_BITS bits of one output, the engine's
// RANDOM_BITS (DOS: native/engine_constants.h; Caster: native/caster/frontier_state.c),
// so a die is one of RANDOM_WORDS equiprobable words and a roll's chance its RandomWords count of
// them. Reference algorithm:
// https://burtleburtle.net/bob/rand/smallprng.html (jsf32: 27/17, 20 warmups)
_Static_assert(RANDOM_BITS>=1&&RANDOM_BITS<=32,"a die is the high bits of one 32-bit output");
#define ROT32(x,k) (((x)<<(k))|((x)>>(32-(k))))
typedef struct { u32 a,b,c,d; } Random;
INLINE u32 next_output(Random *r) {
  u32 e=r->a-ROT32(r->b,27);
  r->a=r->b^ROT32(r->c,17); r->b=r->c+r->d;
  r->c=r->d+e; r->d=e+r->a; return r->d;
}
INLINE void random_init(Random *r,u32 seed) {
  *r=(Random){0xf1ea5eedu,seed,seed,seed};
  for(int i=0;i<20;i++) (void)next_output(r);
}
INLINE u32 random_word(Random *r) { return next_output(r)>>(32-RANDOM_BITS); }
// How many of `n` dice fall below `threshold` words.
INLINE int dice_count(Random *r,int n,RandomWords threshold) {
  int successes=0;
  for(int i=0;i<n;i++) successes+=(RandomWords)random_word(r)<threshold;
  return successes;
}
