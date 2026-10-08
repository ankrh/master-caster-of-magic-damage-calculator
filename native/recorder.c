// Recorder: the stores into the engine records, the routine frames, the preparation log and the
// halt. The records are the structs the header declares from the record layouts
// (DOS_NATIVE_RECORD_STRUCTS, Calculator/dos_native.js), each with its family and instance at its
// head. Every store into one goes through record_put: it narrows the value as the field's
// store does (portCompileFieldStore, Calculator/port_trace.js), checks its index, writes it and,
// while tracing, logs it. A ported routine opens with ROUTINE(), and its stores name their site
// by the routine's own name (__func__) and the reconstruction's address for the statement, so a
// site names the routine it stands in by construction; while tracing, a store whose routine is not
// the innermost frame halts, as portCheckSite does. A value the translation states on a record
// carries its source instead (PUT_STATED, as putStated).
// JavaScript reads the log and the halt from the area at native_prep_area (DOS_NATIVE_PREP_STRUCTS)
// and calls every preparation export through dosNativePrepCall, which turns a halt into its error.
// Part of the engine module; included by native/engine.c, not compiled alone.

static PrepArea prep_area;

__attribute__((export_name("native_prep_area")))
int32_t native_prep_area(void){return (int32_t)(uintptr_t)&prep_area;}

// --- The halt ---
//
// A halt records its kind and message in the area and traps. The trap unwinds the call into the
// module without running its frames' cleanups, and leaves the exported __stack_pointer where the
// trap left it; dosNativePrepCall restores it and throws the halt's error. A message is a string
// literal: the area holds its address.
__attribute__((noreturn)) static void halt(int32_t kind,const char *message){
  prep_area.halt=(PrepHalt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1};
  __builtin_trap();
}
// A fault (Error); an input the port does not execute (combatSupportGap); a reconstructed branch
// or callee the port does not execute, named by `what` (portNotPorted).
#define HALT(message) halt(HALT_ERROR,(message))
#define SUPPORT_GAP(message) halt(HALT_SUPPORT_GAP,(message))
#define NOT_PORTED(what) halt(HALT_NOT_PORTED,(what))
// A halt of kind `kind` whose message names `value` at its `%d`, which dosNativeHaltError writes.
__attribute__((noreturn)) static void halt_value(int32_t kind,const char *message,int64_t value){
  prep_area.halt=(PrepHalt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1,
    .value=value};
  __builtin_trap();
}
#define NOT_PORTED_VALUE(what,value) halt_value(HALT_NOT_PORTED,(what),(value))
// A halt of kind `kind` whose message names `value` at its first `%d` and `second` at its second;
// the halt holds the second in its index, which only a halted store's halt otherwise reads.
__attribute__((noreturn)) static void halt_values(int32_t kind,const char *message,int64_t value,
                                                  int64_t second){
  prep_area.halt=(PrepHalt){.kind=kind,.message=(uint32_t)(uintptr_t)message,.field=-1,
    .value=value,.index=second};
  __builtin_trap();
}

// --- Tracing and the routine frames ---
//
// A traced run logs each routine frame's entry and leave and each store, from the run's start
// (prep_begin); an untraced run logs nothing and keeps no frames, at one test per frame and
// store. The log holds PREP_LOG_CAP entries and the frame stack PREP_FRAME_CAP frames; past
// either, the run halts.
#define PREP_FRAME_CAP 64
static int prep_traced,prep_depth;
static const char *prep_frames[PREP_FRAME_CAP];

// Starts a run, traced or not, with an empty log and no frames.
static void prep_begin(int traced){
  prep_traced=traced;
  prep_depth=0;
  prep_area.log.count=0;
}

static PrepLogEntry *prep_log_next(void){
  if(prep_area.log.count>=PREP_LOG_CAP)HALT("The preparation log outgrew PREP_LOG_CAP entries.");
  return &prep_area.log.entry[prep_area.log.count++];
}

static const char *frame_enter(const char *name){
  if(!prep_traced)return name;
  if(prep_depth>=PREP_FRAME_CAP)HALT("The routine frames outgrew PREP_FRAME_CAP.");
  prep_frames[prep_depth++]=name;
  *prep_log_next()=(PrepLogEntry){.kind=PREP_LOG_ENTER,.field=-1,.index=-1,
    .site=(uint32_t)(uintptr_t)name};
  return name;
}
static void frame_leave(const char *const *name){
  if(!prep_traced)return;
  if(!prep_depth||prep_frames[prep_depth-1]!=*name)HALT("A routine frame left out of order.");
  prep_depth--;
  *prep_log_next()=(PrepLogEntry){.kind=PREP_LOG_LEAVE,.field=-1,.index=-1,
    .site=(uint32_t)(uintptr_t)*name};
}
// Opens the enclosing function's routine frame, named by __func__, and leaves it on every return.
#define ROUTINE() \
  __attribute__((cleanup(frame_leave),unused)) const char *const routine_frame_=frame_enter(__func__)
// Opens a routine frame named by `name`, for a function that stands in a routine whose name it
// cannot take; its stores name `name` as their site (record_put).
#define ROUTINE_NAMED(name) \
  __attribute__((cleanup(frame_leave),unused)) const char *const routine_frame_=frame_enter(name)

// --- The store ---

// A store's index for a scalar field.
#define RECORD_NO_INDEX INT64_MIN

// The value the field `f` holds at `at`.
static int64_t record_load(const unsigned char *at,const RecordField *f){
  int u=f->store==FIELD_STORE_UNSIGNED;
  switch(f->bytes){
    case 1:return u?(int64_t)*(const uint8_t *)at:(int64_t)*(const int8_t *)at;
    case 2:return u?(int64_t)*(const uint16_t *)at:(int64_t)*(const int16_t *)at;
    case 4:return u?(int64_t)*(const uint32_t *)at:(int64_t)*(const int32_t *)at;
  }
  HALT("A record field's element is not 1, 2 or 4 bytes.");
}

// Halts a store into field descriptor `field` of `value` at `index`, with `message`.
__attribute__((noreturn)) static void record_refuse(const char *message,int32_t field,
    int64_t index,int64_t value,const char *site,int64_t address,int stated){
  prep_area.halt=(PrepHalt){.kind=HALT_ERROR,.message=(uint32_t)(uintptr_t)message,.field=field,
    .stated=stated,.site=(uint32_t)(uintptr_t)site,.address=(uint32_t)address,
    .frame=prep_traced&&prep_depth?(uint32_t)(uintptr_t)prep_frames[prep_depth-1]:0,
    .index=index,.value=value};
  __builtin_trap();
}

// Stores `value` into element `index` (RECORD_NO_INDEX for a scalar) of the field whose
// descriptor is `field` in the record at `record`, at the site `site` (a routine's name) and
// `address`, or with `stated` from the source `site`; returns the value the field holds after.
// As portStore does, the value is wrapped to the field's width and read back signed or unsigned;
// a field of unresolved signedness halts on any value outside [0, half); a field of the
// integer-HP deviation holds the integer itself. That rule is a safe integer in JavaScript; here
// it is the int32 the field's member holds, outside which the store halts. A record of another
// family than the field's, an index outside the field's array and an index on a scalar halt.
static int64_t record_put(RecordHead *record,int32_t field,int64_t index,int64_t value,
                            const char *site,int64_t address,int stated){
  #define REFUSE(message) record_refuse((message),field,index,value,site,address,stated)
  if(field<0||field>=RECORD_FIELD_COUNT)REFUSE("the store names no field descriptor");
  const RecordField *f=&RECORD_FIELDS[field];
  if(stated&&(!site||!*site))REFUSE("the value is stated with no source");
  if(prep_traced&&!stated&&(!prep_depth||prep_frames[prep_depth-1]!=site))
    REFUSE("the site's routine is not the innermost routine frame");
  if(!record||record->family!=f->family)REFUSE("the target is not a record of the field's family");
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
  int64_t before=prep_traced?record_load(at,f):0;
  switch(f->bytes){
    case 1:*(uint8_t *)at=(uint8_t)after;break;
    case 2:*(uint16_t *)at=(uint16_t)after;break;
    case 4:*(uint32_t *)at=(uint32_t)after;break;
  }
  if(prep_traced)*prep_log_next()=(PrepLogEntry){.kind=stated?PREP_LOG_STATED:PREP_LOG_STORE,
    .field=field,.instance=record->instance,.index=f->count?(int32_t)index:-1,
    .before=(int32_t)before,.after=(int32_t)after,.site=(uint32_t)(uintptr_t)site,
    .address=stated?0:(uint32_t)address};
  return after;
}

// A store by the enclosing routine of `value` into field `field` of the record `rec` points to,
// or into its element `index`, at the reconstruction's `address` (MoM 1.31). The field is named
// by its member, and a record type or field the header does not declare does not compile.
#define PUT(rec,field,value,address) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field),RECORD_NO_INDEX,(value),__func__,(address),0)
#define PUT_AT(rec,field,index,value,address) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field)+0*(int32_t)sizeof((rec)->field[0]), \
    (index),(value),__func__,(address),0)
// A value stated on the record from `source`, a string literal: the card control, global or
// convention it comes from, logged with the site `stated:<source>`.
#define PUT_STATED(rec,field,value,source) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field),RECORD_NO_INDEX,(value),(source),0,1)
#define PUT_STATED_AT(rec,field,index,value,source) \
  record_put(&(rec)->head,RECORD_FIELD(rec,field)+0*(int32_t)sizeof((rec)->field[0]), \
    (index),(value),(source),0,1)
// Zeroes the record `rec` points to and states its family and its instance within the family.
#define RECORD_INIT(rec,instance_) do{ \
  __builtin_memset((rec),0,sizeof *(rec)); \
  (rec)->head=(RecordHead){.family=RECORD_FAMILY(rec),.instance=(instance_)}; }while(0)

// --- Probe exports ---
//
// scaffolding — delete when F688.8 closes: the exports tools/unit_checks/f688_recorder.js drives.
static _Alignas(8) unsigned char probe_record[4096];
static Rec_BATTLE_UNIT probe_units[2];
static Rec_DGROUP probe_dgroup;

// A zeroed record of family `family`, instance `instance`, in the probe's buffer.
__attribute__((export_name("native_probe_record")))
int32_t native_probe_record(int32_t family,int32_t instance){
  if(family<=0||family>=RECORD_FAMILY_END||RECORD_SIZES[family]>(int32_t)sizeof probe_record)
    HALT("The probe has no record of that family.");
  __builtin_memset(probe_record,0,sizeof probe_record);
  *(RecordHead *)probe_record=(RecordHead){.family=family,.instance=instance};
  return (int32_t)(uintptr_t)probe_record;
}
static int64_t Probe_Store(int32_t field,int64_t index,int64_t value){
  ROUTINE();
  return record_put((RecordHead *)probe_record,field,index,value,__func__,0x1234,0);
}
// A store, or with `stated` a stated store, into the probe's record, traced or not.
__attribute__((export_name("native_probe_store")))
int64_t native_probe_store(int32_t field,int64_t index,int64_t value,int32_t stated,
                           int32_t traced){
  prep_begin(traced);
  if(stated)return record_put((RecordHead *)probe_record,field,index,value,"probe",0,1);
  return Probe_Store(field,index,value);
}

static void Probe_Unframed(Rec_BATTLE_UNIT *bu){PUT(bu,melee,1,0x3000);}
static void Probe_Inner(Rec_BATTLE_UNIT *bu,int64_t value){
  ROUTINE();
  PUT(bu,melee,value,0x1A2B);
  PUT_AT(bu,damage,1,value+250,0x1A2C);
}
static void Probe_Outer(int scenario){
  ROUTINE();
  PUT(&probe_units[0],hits,1000,0x2000);
  Probe_Inner(&probe_units[0],5);
  Probe_Inner(&probe_units[1],-3);
  PUT_STATED(&probe_dgroup,num_players,2,"convention:probe players");
  PUT(&probe_units[1],enchantments,-1,0xABCDE);
  PUT_STATED_AT(&probe_units[0],damage,2,7,"card:probe damage");
  if(scenario==1)Probe_Unframed(&probe_units[0]);
  if(scenario==2)HALT("A probe fault.");
  if(scenario==3)SUPPORT_GAP("A probe support gap.");
  if(scenario==4)NOT_PORTED("a probe branch");
}
static void Probe_Deep(int depth){ROUTINE();if(depth)Probe_Deep(depth-1);}
static void Probe_Many(void){ROUTINE();for(int i=0;i<PREP_LOG_CAP;i++)PUT(&probe_units[0],ammo,i,0x4000);}
// A traced or untraced run of probe routines: 0 nested frames and stores, 1 a store outside its
// frame, 2..4 the three halts after the stores, 5 frames past PREP_FRAME_CAP, 6 a log past
// PREP_LOG_CAP. Returns the records' instances' sum, so a run that does not halt returns.
__attribute__((export_name("native_probe_run")))
int32_t native_probe_run(int32_t scenario,int32_t traced){
  prep_begin(traced);
  RECORD_INIT(&probe_units[0],0);
  RECORD_INIT(&probe_units[1],1);
  RECORD_INIT(&probe_dgroup,0);
  if(scenario==5)Probe_Deep(PREP_FRAME_CAP);
  else if(scenario==6)Probe_Many();
  else Probe_Outer(scenario);
  return probe_units[0].head.instance+probe_units[1].head.instance+probe_dgroup.head.instance;
}
