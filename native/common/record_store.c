// Record store: the stores into the engine records, shared by every engine's unity build, which
// includes it after native/common/recorder.c once its header declares records. The records are
// the structs the engine's header declares, each with its family and instance at its head
// (RecordHead). Every store into one goes through record_put: it narrows the value as the field's
// store (FIELD_STORE_*) states, checks its index, writes it and, while tracing, lists it in the
// trace (native/common/recorder.c). A store names its site as a traced value does; a value the
// translation states on a record carries its source instead (PUT_STATED). Every store also states
// its cause, CAUSE_*, read off the branch it stands in; a store stating none halts, and so does
// one stating an inactive cause. A branch that tests a stored value reads that value's origin
// cause (ORIGIN_CAUSE) to state.
// The engine's header defines what this reads: RECORD_FIELD_COUNT field descriptors
// RECORD_FIELDS (RecordField) with the selectors RECORD_FIELD and RECORD_FAMILY, and the write
// causes CAUSE_* below WRITE_CAUSE_END with each inactive cause's halt message in
// WRITE_CAUSE_INACTIVE (DOS: DOS_NATIVE_RECORD_FIELDS and DOS_WRITE_CAUSES,
// Calculator/dos_abi.js and Calculator/dos_write_causes.js).
// Part of an engine module; included by its unity build, not compiled alone.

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

// The value of field `f` at `at` of the engine's raw bytes, at the layout's width, as the
// engine's JavaScript decodes it (DOS: dosDecodeField, Calculator/dos_records.js): signed where the layout's field is signed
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

// --- The origin causes ---
//
// While tracing, each record element a store of the run reaches keeps its origin: the cause its
// value came from. That is the store's own cause, or for a copy of one record's element into
// another (record_put_copy) the origin of the element it copies. A store whose branch tests a
// stored value states that value's origin as its own cause (ORIGIN_CAUSE), so a write a flag
// gates is credited to what set the flag. The table holds the current run's origins only
// (`trace_run`, native/common/recorder.c); an untraced run keeps none. A run whose distinct
// elements fill three quarters of it halts.
#define ORIGIN_CAP 65536
typedef struct { int32_t field,instance,index,cause; uint32_t run; } OriginSlot;
static OriginSlot origins[ORIGIN_CAP];
static uint32_t origin_run;
static int32_t origin_count;

// The slot of element `index` (-1 for a scalar) of the field whose descriptor is `field` in the
// record whose instance is `instance`, inserting it when `insert` is set; else null when the run
// has none.
static OriginSlot *origin_slot(int32_t field,int32_t instance,int32_t index,int insert){
  if(origin_run!=trace_run){origin_run=trace_run;origin_count=0;}
  uint32_t h=(uint32_t)field*0x9E3779B1u^(uint32_t)instance*0x85EBCA77u
    ^(uint32_t)index*0xC2B2AE3Du;
  h^=h>>15;
  for(uint32_t i=0;i<ORIGIN_CAP;i++){
    OriginSlot *s=&origins[(h+i)&(ORIGIN_CAP-1)];
    if(s->run!=trace_run){
      if(!insert)return 0;
      if(++origin_count>ORIGIN_CAP/4*3)HALT("The traced run's origin causes fill their table.");
      *s=(OriginSlot){.field=field,.instance=instance,.index=index,.run=trace_run};
      return s;
    }
    if(s->field==field&&s->instance==instance&&s->index==index)return s;
  }
  HALT("The traced run's origin causes fill their table.");
}

// The origin of element `index` (RECORD_NO_INDEX for a scalar) of the field whose descriptor is
// `field` in the record at `record`: while tracing, the cause its value came from in this run;
// `fallback` where no store of the run reached the element, and in an untraced run.
static int32_t record_origin(const RecordHead *record,int32_t field,int64_t index,
                             int32_t fallback){
  if(!tracing)return fallback;
  const OriginSlot *s=origin_slot(field,record->instance,
    index==RECORD_NO_INDEX?-1:(int32_t)index,0);
  return s?s->cause:fallback;
}

// Stores `value` into element `index` (RECORD_NO_INDEX for a scalar) of the field whose
// descriptor is `field` in the record at `record`, at the site `site` (a routine's name) and
// `address`, or with `stated` from the source `site`, for the cause `cause` (CAUSE_*), whose
// origin (above) is `origin`; returns the value the field holds after. A cause outside the list
// halts, and an inactive one halts with its message.
static int64_t record_put_origin(RecordHead *record,int32_t field,int64_t index,int64_t value,
                            const char *site,int64_t address,int stated,int32_t cause,
                            int32_t origin);
// A store (record_put_origin) whose origin is its own cause.
static int64_t record_put(RecordHead *record,int32_t field,int64_t index,int64_t value,
                            const char *site,int64_t address,int stated,int32_t cause){
  return record_put_origin(record,field,index,value,site,address,stated,cause,cause);
}
// A store of the value element `index` of field `source_field` of the record at `source` holds
// into the same element of field `field` of the record at `record`, at the site `site` and
// `address` for the cause `cause`; the element keeps the copied element's origin, or `cause`
// where it has none.
static int64_t record_put_copy(RecordHead *record,int32_t field,int64_t index,
                               const RecordHead *source,int32_t source_field,const char *site,
                               int64_t address,int32_t cause){
  const RecordField *from=&RECORD_FIELDS[source_field];
  if(source->family!=from->family)HALT("A copied record is not of its field's family.");
  if(from->count){if(index<0||index>=from->count)HALT("A copied element is outside its array.");}
  else if(index!=RECORD_NO_INDEX)HALT("A copy indexes a scalar field.");
  int64_t value=record_load((const unsigned char *)source+from->offset
    +(from->count?index:0)*from->bytes,from);
  return record_put_origin(record,field,index,value,site,address,0,cause,
    record_origin(source,source_field,index,cause));
}

// The value is wrapped to the field's width and read back signed or unsigned; a field of
// unresolved signedness halts on any value outside [0, half); a field of the integer-HP deviation
// holds the integer itself, the int32 the field's member holds, outside which the store halts. A
// record of another family than the field's, a field the module's binary does not lay out, an
// index outside the field's array and an index on a scalar halt. An origin outside the causes
// halts as a cause does.
static int64_t record_put_origin(RecordHead *record,int32_t field,int64_t index,int64_t value,
                            const char *site,int64_t address,int stated,int32_t cause,
                            int32_t origin){
  #define REFUSE(message) record_refuse((message),field,index,value,site,address,stated)
  if(field<0||field>=RECORD_FIELD_COUNT)REFUSE("the store names no field descriptor");
  const RecordField *f=&RECORD_FIELDS[field];
  if(stated&&(!site||!*site))REFUSE("the value is stated with no source");
  if(cause<1||cause>=WRITE_CAUSE_END)REFUSE("the store states no cause of the engine's write causes");
  if(WRITE_CAUSE_INACTIVE[cause])REFUSE(WRITE_CAUSE_INACTIVE[cause]);
  if(origin<1||origin>=WRITE_CAUSE_END)REFUSE("the store's origin is not one of the engine's write causes");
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
  if(tracing)origin_slot(field,record->instance,f->count?(int32_t)index:-1,1)->cause=origin;
  return after;
}

// The value `value` the local `quantity` of the routine `site` takes at `address` for the cause
// `cause` (CAUSE_*): a term of a total the routine computes without storing its parts, listed
// while tracing as trace_value lists a value, with its cause. A cause outside the list or an
// inactive one halts, traced or not.
static void trace_term(const char *quantity,int64_t value,int32_t cause,const char *site,
                       int64_t address){
  if(cause<1||cause>=WRITE_CAUSE_END)HALT("A traced term states no cause of the engine's write causes.");
  if(WRITE_CAUSE_INACTIVE[cause])HALT(WRITE_CAUSE_INACTIVE[cause]);
  if(!tracing)return;
  trace_value(quantity,value,site,address);
  trace_entries()[run_area.trace.count-1].cause=cause;
}
// A term of the enclosing routine's local `quantity` for the cause `cause` at the
// reconstruction's `address`.
#define TRACE_TERM(quantity,value,cause,address) \
  trace_term((quantity),(value),(cause),__func__,(address))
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
// The origin (record_origin) of field `field` of the record `rec` points to, or of its element
// `index`, or `fallback` where it has none: the cause a store a test of that value gates states.
#define ORIGIN_CAUSE(rec,field,fallback) \
  record_origin(&(rec)->head,RECORD_FIELD(rec,field),RECORD_NO_INDEX,(fallback))
#define ORIGIN_CAUSE_AT(rec,field,index,fallback) \
  record_origin(&(rec)->head,RECORD_FIELD(rec,field)+0*(int32_t)sizeof((rec)->field[0]), \
    (index),(fallback))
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
