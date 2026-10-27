// Arena and buffers: the solver's memory, shared by every engine's unity build. The arena is a bump
// allocator over linear memory from the end of the input region (native/common/boundary.c),
// emptied before each cell. Every solver buffer is
// a block in it; a buffer grows by taking a larger block and copying its items into it, and the
// block it leaves is reclaimed at the next reset. Memory that cannot grow is SOLVE_CAPACITY, a
// resource failure on which the matrix worker samples the cell instead and the card reports the
// click unsupported (DOS: dosNativeCardResolve, Calculator/dos_card.js).
// Part of an engine module; included by its unity build after native/common/boundary.c, not
// compiled alone.
static uint32_t arena_cursor;
// The end of the block a grown trace holds (trace_next, native/common/recorder.c), 0 where the trace
// holds none: a reset keeps that block, so a traced run's trace outlives the solver's reset of the
// arena within the run.
static uint32_t arena_pinned_end;

// The arena's first free address: past the input region and the trace's block, 8-aligned.
static uint64_t arena_floor(void){
  uint64_t base=input_end?input_end:(uint64_t)(uintptr_t)&__heap_base;
  if(arena_pinned_end>base)base=arena_pinned_end;
  return (base+7)&~7ull;
}

// Empties the arena. Every buffer in it must be emptied with it.
static void arena_reset(void){
  arena_cursor=(uint32_t)arena_floor();
}

// A fresh 8-aligned block of `bytes`, or 0 where memory cannot hold it. It starts at the floor
// where the cursor is below it: before the first reset, or after an input reservation that grew
// the region past the cursor.
static void *arena_allocate(uint64_t bytes){
  uint64_t start=((uint64_t)arena_cursor+7)&~7ull;
  uint64_t floor=arena_floor();
  if(start<floor)start=floor;
  if(bytes>UINT32_MAX||!memory_cover(start+bytes))return 0;
  arena_cursor=(uint32_t)(start+bytes);
  return (void *)(uintptr_t)start;
}

// A growable buffer of T: `at` holds `capacity` items. An empty buffer is {0}.
#define BUFFER(T) struct { T *at; int32_t capacity; }
// An empty buffer's first block, in bytes.
#define BUFFER_FIRST_BYTES 65536

// Grows the buffer whose `at` member is at `at` to hold `needed` items of `element` bytes, doubling
// its capacity (from BUFFER_FIRST_BYTES' worth when empty) and keeping its items. `at` is written
// through memcpy, so one helper serves every item type.
static SolveStatus buffer_grow(void *at,int32_t *capacity,uint32_t element,int64_t needed){
  if(needed<=*capacity)return SOLVE_OK;
  int64_t grown=*capacity?*capacity:(BUFFER_FIRST_BYTES/element?BUFFER_FIRST_BYTES/element:1);
  while(grown<needed)grown*=2;
  if(grown>INT32_MAX)return SOLVE_CAPACITY;
  unsigned char *block=arena_allocate((uint64_t)grown*element),*old;
  if(!block)return SOLVE_CAPACITY;
  __builtin_memcpy(&old,at,sizeof old);
  if(*capacity)__builtin_memcpy(block,old,(uint64_t)*capacity*element);
  __builtin_memcpy(at,&block,sizeof block);
  *capacity=(int32_t)grown;
  return SOLVE_OK;
}
#define buffer_fit(buffer,needed) \
  buffer_grow(&(buffer).at,&(buffer).capacity,sizeof *(buffer).at,(needed))
