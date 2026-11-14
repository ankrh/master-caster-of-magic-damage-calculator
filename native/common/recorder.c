// Recorder: the routine frames, the trace and the halt, shared by every engine's unity build. A
// ported routine opens with ROUTINE(), and its traced values name their site by the routine's own
// name (__func__) and the reconstruction's address for the statement, so a site names the routine
// it stands in by construction; while tracing, a site whose routine is not the innermost frame
// halts. The stores into the engine records go through native/common/record_store.c, which lists
// them in this trace. JavaScript reads the trace and the halt from the area at native_run_area
// (NATIVE_RUN_STRUCTS, Calculator/native_abi.js), and calls every export that can halt through
// nativeCall (Calculator/native_module.js), which turns a halt into its error.
// Part of an engine module; included by its unity build after native/common/arena.c, not compiled
// alone.

static RunArea run_area;

__attribute__((export_name("native_run_area")))
int32_t native_run_area(void){return (int32_t)(uintptr_t)&run_area;}

// --- The halt ---
//
// A halt records its kind and message in the area and traps. The trap unwinds the call into the
// module without running its frames' cleanups, and leaves the exported __stack_pointer where the
// trap left it; nativeCall restores it and throws the halt's error. A message is a string
// literal: the area holds its address. The halts are not inlined: a site is a call, not a copy of
// the area's store in every inlined copy of its routine.
__attribute__((noreturn,noinline,cold))
static void halt(int32_t kind,const char *message){
  run_area.halt=(Halt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1};
  __builtin_trap();
}
// A fault (Error); an input the port does not execute (combatSupportGap); a reconstructed branch
// or callee the port does not execute, named by `what`, which the translation's support table
// should have refused (nativeHaltError's message).
#define HALT(message) halt(HALT_ERROR,(message))
#define SUPPORT_GAP(message) halt(HALT_SUPPORT_GAP,(message))
#define NOT_PORTED(what) halt(HALT_NOT_PORTED,(what))
// A halt of kind `kind` whose message names `value` at its `%d`, which nativeHaltError writes.
__attribute__((noreturn,noinline,cold))
static void halt_value(int32_t kind,const char *message,int64_t value){
  run_area.halt=(Halt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1,
    .value=value};
  __builtin_trap();
}
#define NOT_PORTED_VALUE(what,value) halt_value(HALT_NOT_PORTED,(what),(value))
// A halt of kind `kind` whose message names `value` at its first `%d` and `second` at its second;
// the halt holds the second in its index, which only a halted store's halt otherwise reads.
__attribute__((noreturn,noinline,cold))
static void halt_values(int32_t kind,const char *message,int64_t value,int64_t second){
  run_area.halt=(Halt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1,
    .value=value,.index=second};
  __builtin_trap();
}

// --- Tracing and the routine frames ---
//
// A traced run lists, in its order, each routine frame's entry and leave, each store, each value
// a routine's local takes (TRACE_VALUE; TRACE_TERM, with its cause) and the click's tags (trace_tag), from the run's start
// (trace_begin) until trace_end; an untraced run lists nothing and keeps no frames, at one test per
// frame, store and value. The trace has no fixed length: its first TRACE_CAP entries are the
// area's own block, and past them it grows into a block of the solver's arena twice the size,
// copying its entries, which the arena keeps across a reset until the next run begins
// (arena_pinned_end, native/common/arena.c); where memory cannot grow to hold it, the run halts. The
// frame stack holds FRAME_CAP frames; past it, the run halts. Every export that runs a routine
// begins a run, so no run inherits another's tracing or frames, a halted one's included. A grown
// block lies past the input region: JavaScript reads a run's trace before its next call into the
// module (nativeTrace, Calculator/native_module.js), which may reserve input over it.
#define FRAME_CAP 64
static int tracing,frame_depth;
static const char *frames[FRAME_CAP];
// The serial of the current run, which the stores' origin causes are kept for
// (native/common/record_store.c).
static uint32_t trace_run;

// Starts a run, traced or not, with an empty trace and no frames.
static void trace_begin(int traced){
  tracing=traced;
  frame_depth=0;
  trace_run++;
  run_area.trace.count=0;
  run_area.trace.capacity=TRACE_CAP;
  run_area.trace.at=(uint32_t)(uintptr_t)run_area.trace.entry;
  arena_pinned_end=0;
}
// Stops tracing, keeping what the run listed; every frame must have left.
static void trace_end(void){
  if(tracing&&frame_depth)HALT("A routine frame is open at the end of the traced run.");
  tracing=0;
}

// The trace's length, and its return to an earlier length `mark`: what a run lists between the
// two is dropped, for a trial the caller undoes (the hold-back before an implicit conversion,
// native/prepare.c). A mark past the trace's length halts.
static int32_t trace_mark(void){return run_area.trace.count;}
static void trace_rewind(int32_t mark){
  if(mark<0||mark>run_area.trace.count)HALT("A trace rewind names no earlier length of the trace.");
  run_area.trace.count=mark;
}

// The trace's entries, in the block that holds them.
static TraceEntry *trace_entries(void){
  return (TraceEntry *)(uintptr_t)run_area.trace.at;
}
static TraceEntry *trace_next(void){
  Trace *trace=&run_area.trace;
  if(trace->count>=trace->capacity){
    uint64_t grown=(uint64_t)trace->capacity*2;
    TraceEntry *block=grown>INT32_MAX?0:arena_allocate(grown*sizeof(TraceEntry));
    if(!block)HALT("The trace outgrew the module's memory.");
    __builtin_memcpy(block,trace_entries(),(uint64_t)trace->count*sizeof(TraceEntry));
    trace->at=(uint32_t)(uintptr_t)block;
    trace->capacity=(int32_t)grown;
    arena_pinned_end=(uint32_t)((uintptr_t)block+grown*sizeof(TraceEntry));
  }
  return &trace_entries()[trace->count++];
}

static const char *frame_enter(const char *name){
  if(!tracing)return name;
  if(frame_depth>=FRAME_CAP)HALT("The routine frames outgrew FRAME_CAP.");
  frames[frame_depth++]=name;
  *trace_next()=(TraceEntry){.kind=TRACE_ENTER,.field=-1,.index=-1,
    .site=(uint32_t)(uintptr_t)name};
  return name;
}
static void frame_leave(const char *const *name){
  if(!tracing)return;
  if(!frame_depth||frames[frame_depth-1]!=*name)HALT("A routine frame left out of order.");
  frame_depth--;
  *trace_next()=(TraceEntry){.kind=TRACE_LEAVE,.field=-1,.index=-1,
    .site=(uint32_t)(uintptr_t)*name};
}
static void frame_leave_if(const char *const *name){
  if(*name)frame_leave(name);
}
// Opens the enclosing function's routine frame, named by __func__, and leaves it on every return.
#define ROUTINE() \
  __attribute__((cleanup(frame_leave),unused)) const char *const routine_frame_=frame_enter(__func__)
// ROUTINE() where `cond` holds. A routine the solver runs on its hot path opens its frame only
// where it stores through a sink (PUT_WORD, native/shared_routines.c): a call without one lists
// nothing to frame, and the solver's calls, which pass a null sink, then test no global.
#define ROUTINE_IF(cond) \
  __attribute__((cleanup(frame_leave_if),unused)) const char *const routine_frame_= \
    (cond)?frame_enter(__func__):0

// The value `value` the local named `quantity` (a string literal) of the routine `site` takes at
// `address`, listed while tracing; the routine must be the innermost frame.
static void trace_value(const char *quantity,int64_t value,const char *site,int64_t address){
  if(!tracing)return;
  if(!frame_depth||frames[frame_depth-1]!=site)
    HALT("A traced value's routine is not the innermost routine frame.");
  *trace_next()=(TraceEntry){.kind=TRACE_VALUE,.field=-1,.index=-1,.after=(int32_t)value,
    .site=(uint32_t)(uintptr_t)site,.address=(uint32_t)address,
    .quantity=(uint32_t)(uintptr_t)quantity};
}
// A value of the enclosing routine's local `quantity` at the reconstruction's `address`.
#define TRACE_VALUE(quantity,value,address) trace_value((quantity),(value),__func__,(address))
// A tag of kind `kind` (TRACE_SLOT, TRACE_ROLL) with its code and, for a roll, its riders, listed
// while tracing.
static void trace_tag(int kind,int code,uint32_t riders){
  if(!tracing)return;
  *trace_next()=(TraceEntry){.kind=kind,.field=-1,.index=code,.after=(int32_t)riders};
}

