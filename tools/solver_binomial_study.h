// INSTRUMENT: finite-precision binomial sampling in the isolated Wasm experiment; read by solver-study maintainers.
// BINOMIAL=1: inverse CDF; 2: Walker/Vose alias lookup. BIN_MIN_N leaves shorter batches per-die.
// Only count() is replaced. Sequential Life Steal, Blur and combat transitions stay in the shared sampler.
// Tables use the binomial law at threshold/512, not a normal/Poisson approximation.
// Uniforms have 53 bits; double table rounding and discrete-uniform error are measured by the JS instrument.
#ifndef BIN_MIN_N
#define BIN_MIN_N 0
#endif
#define BIN_MAX_N 128
#define BIN_MAX_TABLES 64
typedef struct { int n,t; double value[BIN_MAX_N+1]; u32 alias[BIN_MAX_N+1]; } BinTable;
static BinTable bin_storage[BIN_MAX_TABLES];
static unsigned short bin_index[513][BIN_MAX_N+1];
static int bin_size;
static u64 bin_generation;
EXPORT("bin_epoch") u64 bin_epoch(void) { return bin_generation; }
INLINE void bin_reset(void) {
  bin_generation++;
  // Clear only populated directory entries, not the entire reserved directory.
  for(int i=0;i<bin_size;i++)bin_index[bin_storage[i].t][bin_storage[i].n]=0;
  bin_size=0;
}
INLINE void bin_prepare(int n,int t) {
  if(n<0 || t<0 || t>512) __builtin_trap();
  if(n==0 || t==0 || t==512 || n<BIN_MIN_N)return;
  if(n>BIN_MAX_N) return;
  if(bin_index[t][n])return;
  if(bin_size==BIN_MAX_TABLES)return;
  BinTable *table=&bin_storage[bin_size];
  bin_index[t][n]=(unsigned short)(++bin_size);table->n=n;table->t=t;
  double p=(double)t/512.0,q=1.0-p;
  table->value[0]=1.0;
  // Bernoulli convolution avoids a tail-first recurrence underflowing at extreme p.
  for(int i=1;i<=n;i++) {
    table->value[i]=table->value[i-1]*p;
    for(int k=i-1;k>0;k--)table->value[k]=table->value[k]*q+table->value[k-1]*p;
    table->value[0]*=q;
  }
  double total=0;for(int k=0;k<=n;k++)total+=table->value[k];
  for(int k=0;k<=n;k++)table->value[k]/=total;
#if BINOMIAL == 1
  double cdf=0;
  for(int k=0;k<=n;k++) { cdf+=table->value[k];table->value[k]=cdf; }
  table->value[n]=1.0;
#else
  int small[BIN_MAX_N+1],large[BIN_MAX_N+1],ns=0,nl=0;
  for(int k=0;k<=n;k++) {
    table->value[k]*=n+1;
    if(table->value[k]<1.0)small[ns++]=k;else large[nl++]=k;
  }
  while(ns && nl) {
    int s=small[--ns],l=large[--nl];table->alias[s]=(u32)l;
    table->value[l]-=1.0-table->value[s];
    if(table->value[l]<1.0)small[ns++]=l;else large[nl++]=l;
  }
  while(nl) { int k=large[--nl];table->value[k]=1.0;table->alias[k]=(u32)k; }
  while(ns) { int k=small[--ns];table->value[k]=1.0;table->alias[k]=(u32)k; }
#endif
}
INLINE double bin_uniform(Random *r) {
#if BITS == 64
  return (double)(next_output(r)>>11)*0x1p-53;
#else
  u32 a=next_output(r)>>5,b=next_output(r)>>6;
  return ((double)a*67108864.0+(double)b)*0x1p-53;
#endif
}
INLINE int count(Random *r,int n,int threshold) {
  if(n<0 || threshold<0 || threshold>512)__builtin_trap();
  if(n<BIN_MIN_N || n>BIN_MAX_N)return dice_count(r,n,threshold);
  if(n && threshold && threshold<512 && !bin_index[threshold][n])return dice_count(r,n,threshold);
  r->draws+=(u64)n; // Logical dice replaced, not physical PRNG outputs consumed.
  if(n==0 || threshold==0)return 0;
  if(threshold==512)return n;

  unsigned int index=bin_index[threshold][n];if(!index)__builtin_trap();
  const BinTable *table=&bin_storage[index-1];
  double u=bin_uniform(r);
#if BINOMIAL == 1
  int lo=0,hi=n;
  while(lo<hi) { int mid=(lo+hi)/2;if(u<table->value[mid])hi=mid;else lo=mid+1; }
  return lo;
#else
  double x=u*(n+1);int column=(int)x;
  return x-column<table->value[column]?column:(int)table->alias[column];
#endif
}
EXPORT("bin_table_count") int bin_table_count(void) { return bin_size; }
EXPORT("bin_table_ptr") BinTable *bin_table_ptr(int i) { if(i<0 || i>=bin_size)__builtin_trap();return &bin_storage[i]; }
EXPORT("bin_reserved_bytes") int bin_reserved_bytes(void) { return sizeof(bin_storage)+sizeof(bin_index); }
EXPORT("bin_probe") void bin_probe(int n,int t,int samples,u32 seed,u32 *histogram) {
  bin_reset();bin_prepare(n,t);Random r;random_init(&r,seed);
  for(int k=0;k<=n;k++)histogram[k]=0;
  for(int i=0;i<samples;i++)histogram[count(&r,n,t)]++;
}
