// The matrix sampler's generator and dice (native/sampler.c): JSF32 with 20 warm-up steps, each die
// the high RANDOM_BITS bits of one output, nine in MoM 1.31 and CP 1.60 and thirteen in CoM 1
// (native/engine_constants.h). Reference algorithm:
// https://burtleburtle.net/bob/rand/smallprng.html (jsf32: 27/17, 20 warmups)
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
INLINE int dice_count(Random *r,int n,int threshold) {
  int successes=0;
  for(int i=0;i<n;i++) successes+=random_word(r)<(u32)threshold;
  return successes;
}
