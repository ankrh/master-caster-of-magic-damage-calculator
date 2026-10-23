// Recorder: the stores into the engine records, the routine frames, the trace and the halt. The
// records are the structs the header declares from the record layouts (DOS_NATIVE_RECORD_STRUCTS,
// Calculator/dos_abi.js), each with its family and instance at its head. Every store into one
// goes through record_put: it narrows the value as the field's store (FIELD_STORE_*) states,
// checks its index, writes it and, while tracing, lists it. A ported routine opens with ROUTINE(),
// and its stores and traced values name their site by the routine's own name (__func__) and the
// reconstruction's address for the statement, so a site names the routine it stands in by
// construction; while tracing, a site whose routine is not the innermost frame halts. A value the
// translation states on a record carries its source instead (PUT_STATED). Every store also states
// its cause, CAUSE_* (DOS_WRITE_CAUSES, Calculator/dos_write_causes.js), read off the branch it
// stands in; a store stating none halts, and so does one stating an inactive cause.
// JavaScript reads the trace and the halt from the area at native_run_area
// (DOS_NATIVE_RUN_STRUCTS), and calls every export that can halt through dosNativeCall, which
// turns a halt into its error.
// Part of the engine module; included by native/engine.c, not compiled alone.

static RunArea run_area;

__attribute__((export_name("native_run_area")))
int32_t native_run_area(void){return (int32_t)(uintptr_t)&run_area;}

// --- The halt ---
//
// A halt records its kind and message in the area and traps. The trap unwinds the call into the
// module without running its frames' cleanups, and leaves the exported __stack_pointer where the
// trap left it; dosNativeCall restores it and throws the halt's error. A message is a string
// literal: the area holds its address. The halts are not inlined: a site is a call, not a copy of
// the area's store in every inlined copy of its routine.
__attribute__((noreturn,noinline,cold))
static void halt(int32_t kind,const char *message){
  run_area.halt=(Halt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1};
  __builtin_trap();
}
// A fault (Error); an input the port does not execute (combatSupportGap); a reconstructed branch
// or callee the port does not execute, named by `what`, which the translation's support table
// should have refused (dosNativeHaltError's message).
#define HALT(message) halt(HALT_ERROR,(message))
#define SUPPORT_GAP(message) halt(HALT_SUPPORT_GAP,(message))
#define NOT_PORTED(what) halt(HALT_NOT_PORTED,(what))
// A halt of kind `kind` whose message names `value` at its `%d`, which dosNativeHaltError writes.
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
// (arena_pinned_end, native/arena.c); where memory cannot grow to hold it, the run halts. The
// frame stack holds FRAME_CAP frames; past it, the run halts. Every export that runs a routine
// begins a run, so no run inherits another's tracing or frames, a halted one's included. A grown
// block lies past the input region: JavaScript reads a run's trace before its next call into the
// module (dosNativeTrace, Calculator/dos_module.js), which may reserve input over it.
#define FRAME_CAP 64
static int tracing,frame_depth;
static const char *frames[FRAME_CAP];

// Starts a run, traced or not, with an empty trace and no frames.
static void trace_begin(int traced){
  tracing=traced;
  frame_depth=0;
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
// The value `value` the local `quantity` of the routine `site` takes at `address` for the cause
// `cause` (CAUSE_*): a term of a total the routine computes without storing its parts, listed
// while tracing as trace_value lists a value, with its cause. A cause outside the list or an
// inactive one halts, traced or not.
static void trace_term(const char *quantity,int64_t value,int32_t cause,const char *site,
                       int64_t address){
  if(cause<1||cause>=WRITE_CAUSE_END)HALT("A traced term states no cause of DOS_WRITE_CAUSES.");
  if(WRITE_CAUSE_INACTIVE[cause])HALT(WRITE_CAUSE_INACTIVE[cause]);
  if(!tracing)return;
  trace_value(quantity,value,site,address);
  trace_entries()[run_area.trace.count-1].cause=cause;
}
// A term of the enclosing routine's local `quantity` for the cause `cause` at the
// reconstruction's `address`.
#define TRACE_TERM(quantity,value,cause,address) \
  trace_term((quantity),(value),(cause),__func__,(address))
// A tag of kind `kind` (TRACE_SLOT, TRACE_ROLL) with its code and, for a roll, its riders, listed
// while tracing.
static void trace_tag(int kind,int code,uint32_t riders){
  if(!tracing)return;
  *trace_next()=(TraceEntry){.kind=kind,.field=-1,.index=code,.after=(int32_t)riders};
}

// --- The store ---

// A store's index for a scalar field.
#define RECORD_NO_INDEX INT64_MIN

// The value the field `f`'s member holds at `at`.
static int64_t record_load(const unsigned char *at,const RecordField *f){
  int u=f->store==FIELD_STORE_UNSIGNED;
  switch(f->bytes){
    case 1:return u?(int64_t)*(const uint8_t *)at:(int64_t)*(const int8_t *)at;
    case 2:return u?(int64_t)*(const uint16_t *)at:(int64_t)*(const int16_t *)at;
    case 4:return u?(int64_t)*(const uint32_t *)at:(int64_t)*(const int32_t *)at;
  }
  HALT("A record field's element is not 1, 2 or 4 bytes.");
}
// Writes `value`, already narrowed to what the field holds, into the field `f`'s member at `at`.
static void record_member_write(unsigned char *at,const RecordField *f,int64_t value){
  switch(f->bytes){
    case 1:*(uint8_t *)at=(uint8_t)value;return;
    case 2:*(uint16_t *)at=(uint16_t)value;return;
    case 4:*(uint32_t *)at=(uint32_t)value;return;
  }
  HALT("A record field's element is not 1, 2 or 4 bytes.");
}

// The value of field `f` at `at` of the engine's raw bytes, at the layout's width, as
// dosDecodeField (Calculator/dos_records.js) reads it: signed where the layout's field is signed
// (the integer-HP deviation's fields are signed bytes there), otherwise unsigned. A field of
// unresolved signedness is read unsigned there; a value outside [0, half), which that reading and
// the field's member would disagree on, halts.
static int64_t field_decode(const unsigned char *at,const RecordField *f){
  if(f->store==FIELD_STORE_ABSENT)
    HALT("A decoded field is one the module's binary does not lay out.");
  int64_t value=0;
  for(int32_t b=f->width-1;b>=0;b--)value=value*256+at[b];
  int64_t half=INT64_C(1)<<(8*f->width-1);
  switch(f->store){
    case FIELD_STORE_SIGNED:case FIELD_STORE_INTEGER:if(value>=half)value-=2*half;break;
    case FIELD_STORE_UNSIGNED:break;
    case FIELD_STORE_UNRESOLVED:
      if(value>=half)HALT("A decoded field of unresolved signedness holds a value its two "
        "readings disagree on.");
      break;
    default:HALT("A decoded field's store is not declared.");
  }
  return value;
}

// Halts a store into field descriptor `field` of `value` at `index`, with `message`.
__attribute__((noreturn)) static void record_refuse(const char *message,int32_t field,
    int64_t index,int64_t value,const char *site,int64_t address,int stated){
  run_area.halt=(Halt){.kind=HALT_ERROR,.message=(uint32_t)(uintptr_t)message,.field=field,
    .stated=stated,.site=(uint32_t)(uintptr_t)site,.address=(uint32_t)address,
    .frame=tracing&&frame_depth?(uint32_t)(uintptr_t)frames[frame_depth-1]:0,
    .index=index,.value=value};
  __builtin_trap();
}

// Stores `value` into element `index` (RECORD_NO_INDEX for a scalar) of the field whose
// descriptor is `field` in the record at `record`, at the site `site` (a routine's name) and
// `address`, or with `stated` from the source `site`, for the cause `cause` (CAUSE_*); returns
// the value the field holds after. A cause outside the list halts, and an inactive one halts with
// its message.
// The value is wrapped to the field's width and read back signed or unsigned; a field of
// unresolved signedness halts on any value outside [0, half); a field of the integer-HP deviation
// holds the integer itself, the int32 the field's member holds, outside which the store halts. A
// record of another family than the field's, a field the module's binary does not lay out, an
// index outside the field's array and an index on a scalar halt.
static int64_t record_put(RecordHead *record,int32_t field,int64_t index,int64_t value,
                            const char *site,int64_t address,int stated,int32_t cause){
  #define REFUSE(message) record_refuse((message),field,index,value,site,address,stated)
  if(field<0||field>=RECORD_FIELD_COUNT)REFUSE("the store names no field descriptor");
  const RecordField *f=&RECORD_FIELDS[field];
  if(stated&&(!site||!*site))REFUSE("the value is stated with no source");
  if(cause<1||cause>=WRITE_CAUSE_END)REFUSE("the store states no cause of DOS_WRITE_CAUSES");
  if(WRITE_CAUSE_INACTIVE[cause])REFUSE(WRITE_CAUSE_INACTIVE[cause]);
  if(tracing&&!stated&&(!frame_depth||frames[frame_depth-1]!=site))
    REFUSE("the site's routine is not the innermost routine frame");
  if(!record||record->family!=f->family)REFUSE("the target is not a record of the field's family");
  if(f->store==FIELD_STORE_ABSENT)REFUSE("the module's binary does not lay out the field");
  int bits=8*f->width;
  int64_t half=INT64_C(1)<<(bits-1),after=value;
  switch(f->store){
    case FIELD_STORE_INTEGER:
      if(value<INT32_MIN||value>INT32_MAX)
        REFUSE("the integer-HP deviation's field holds an int32, and the value is outside it");
      break;
    case FIELD_STORE_UNRESOLVED:
      if(value<0||value>=half)REFUSE("the field's signedness is unresolved (F398), so the value "
        "it holds is not established");
      break;
    case FIELD_STORE_SIGNED:
      after=(int64_t)((uint64_t)value&(((uint64_t)half<<1)-1));
      if(after>=half)after-=half<<1;
      break;
    case FIELD_STORE_UNSIGNED:after=(int64_t)((uint64_t)value&(((uint64_t)half<<1)-1));break;
    default:REFUSE("the field's store is not declared");
  }
  if(f->count){if(index<0||index>=f->count)REFUSE("the index is outside the field's array");}
  else if(index!=RECORD_NO_INDEX)REFUSE("the store indexes a scalar field");
  #undef REFUSE
  unsigned char *at=(unsigned char *)record+f->offset+(f->count?index:0)*f->bytes;
  int64_t before=tracing?record_load(at,f):0;
  record_member_write(at,f,after);
  if(tracing)*trace_next()=(TraceEntry){.kind=stated?TRACE_STATED:TRACE_STORE,
    .field=field,.instance=record->instance,.index=f->count?(int32_t)index:-1,
    .before=(int32_t)before,.after=(int32_t)after,.site=(uint32_t)(uintptr_t)site,
    .address=stated?0:(uint32_t)address,.cause=cause};
  return after;
}

// A site's address in the build the module is compiled for, where the reconstruction annotates a
// statement shared by the builds at a different address in each: `a131` in MoM 1.31's, `a160` in
// CP 1.60's and `acom1` in CoM 1's, `AT(a131,a160,acom1)`; a statement CoM 1 does not compile names
// two, `AT(a131,a160)`, which does not compile in CoM 1's module. A site written as a bare literal
// names the same address in every build that compiles it (`160:=`, `com1:=`), and one in a
// `#if BUILD` arm the arm's build's (tools/port_site_audit.js).
#define AT_PICK_(_1,_2,_3,name,...) name
#define AT(...) AT_PICK_(__VA_ARGS__,AT3_,AT2_,AT1_)(__VA_ARGS__)
#if BUILD == MOM131
#define AT2_(a131,a160) (a131)
#define AT3_(a131,a160,acom1) (a131)
#elif BUILD == CP160
#define AT2_(a131,a160) (a160)
#define AT3_(a131,a160,acom1) (a160)
#elif BUILD == COM1
#define AT2_(a131,a160) AT_names_no_CoM_1_address
#define AT3_(a131,a160,acom1) (acom1)
#endif

// A store by the enclosing routine of `value` into field `field` of the record `rec` points to,
// or into its element `index`, for the cause `cause` (CAUSE_*), at the reconstruction's
// `address` for the module's build. The field is named by its member, and a record type or field
// the header does not declare does not compile.
#define PUT(rec,field,value,cause,address) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field),RECORD_NO_INDEX,(value),__func__,(address),0, \
    (cause))
#define PUT_AT(rec,field,index,value,cause,address) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field)+0*(int32_t)sizeof((rec)->field[0]), \
    (index),(value),__func__,(address),0,(cause))
// A value stated on the record for the cause `cause` from `source`, a string literal: the card
// control, global or convention it comes from, logged with the site `stated:<source>`.
#define PUT_STATED(rec,field,value,cause,source) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field),RECORD_NO_INDEX,(value),(source),0,1,(cause))
#define PUT_STATED_AT(rec,field,index,value,cause,source) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field)+0*(int32_t)sizeof((rec)->field[0]), \
    (index),(value),(source),0,1,(cause))
// Zeroes the record `rec` points to and states its family and its instance within the family.
#define RECORD_INIT(rec,instance_) do{ \
  __builtin_memset((rec),0,sizeof *(rec)); \
  (rec)->head=(RecordHead){.family=RECORD_FAMILY(rec),.instance=(instance_)}; }while(0)
