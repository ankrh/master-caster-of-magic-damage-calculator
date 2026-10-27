// Binomial dice counts for the matrix sampler (native/sampler.c): a Walker/Vose alias lookup for a
// count of BIN_MIN_N to BIN_MAX_N dice whose table sample_prepare built, and the dice one by one
// otherwise. Sequential Life Steal, Blur and combat transitions stay in the sampler.
// Tables use the binomial law at threshold/RANDOM_WORDS, not a normal/Poisson approximation.
// Uniforms have 53 bits.
#define BIN_MIN_N 8
#define BIN_MAX_N 128
#define BIN_MAX_TABLES 64
typedef struct { int n,t; double value[BIN_MAX_N+1]; u32 alias[BIN_MAX_N+1]; } BinTable;
static BinTable bin_storage[BIN_MAX_TABLES];
static unsigned short bin_index[RANDOM_WORDS+1][BIN_MAX_N+1];
static int bin_size;
INLINE void bin_reset(void) {
  // Clear only populated directory entries, not the entire reserved directory.
  for(int i=0;i<bin_size;i++)bin_index[bin_storage[i].t][bin_storage[i].n]=0;
  bin_size=0;
}
INLINE void bin_prepare(int n,int t) {
  if(n<0 || t<0 || t>RANDOM_WORDS)HALT("bin_prepare: a dice count or threshold is outside its range.");
  if(n==0 || t==0 || t==RANDOM_WORDS || n<BIN_MIN_N)return;
  if(n>BIN_MAX_N) return;
  if(bin_index[t][n])return;
  if(bin_size==BIN_MAX_TABLES)return;
  BinTable *table=&bin_storage[bin_size];
  bin_index[t][n]=(unsigned short)(++bin_size);table->n=n;table->t=t;
  double p=(double)t/RANDOM_WORDS,q=1.0-p;
  table->value[0]=1.0;
  // Bernoulli convolution avoids a tail-first recurrence underflowing at extreme p.
  for(int i=1;i<=n;i++) {
    table->value[i]=table->value[i-1]*p;
    for(int k=i-1;k>0;k--)table->value[k]=table->value[k]*q+table->value[k-1]*p;
    table->value[0]*=q;
  }
  double total=0;for(int k=0;k<=n;k++)total+=table->value[k];
  for(int k=0;k<=n;k++)table->value[k]/=total;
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
}
INLINE double bin_uniform(Random *r) {
  u32 a=next_output(r)>>5,b=next_output(r)>>6;
  return ((double)a*67108864.0+(double)b)*0x1p-53;
}
INLINE int count(Random *r,int n,int threshold) {
  if(n<0 || threshold<0 || threshold>RANDOM_WORDS)HALT("count: a dice count or threshold is outside its range.");
  if(n<BIN_MIN_N || n>BIN_MAX_N)return dice_count(r,n,threshold);
  if(n && threshold && threshold<RANDOM_WORDS && !bin_index[threshold][n])return dice_count(r,n,threshold);
  if(n==0 || threshold==0)return 0;
  if(threshold==RANDOM_WORDS)return n;
  unsigned int index=bin_index[threshold][n];if(!index)HALT("count: no binomial table is built for the count.");
  const BinTable *table=&bin_storage[index-1];
  double x=bin_uniform(r)*(n+1);int column=(int)x;
  return x-column<table->value[column]?column:(int)table->alias[column];
}
