// Probes: the exports only the unit checks call, each reaching a routine or the recorder with an
// operand no card states. Nothing in the calculator calls them.
// Part of the engine module; included by native/engine.c, not compiled alone.

// --- The store probe ---
//
// One store through the recorder (native/common/record_store.c) into a zeroed record of the family of field
// descriptor `field`, at element `index` (-1 for a scalar), in a run traced or not: with `mode` 0
// a routine's store inside its frame, with 1 a stated store, with 2 a routine's store outside any
// frame, each for the cause `cause` (CAUSE_*, or any other code, which the recorder refuses).
// Returns the value the field holds after. No preparation reaches every field's wrap and
// refusal, so the recorder's own check (tools/unit_checks/engine_records.js) stores through this.
static _Alignas(8) unsigned char probe_record[4096];
static int64_t Probe_Store(int32_t field,int64_t index,int64_t value,int32_t cause){
  ROUTINE();
  return record_put((RecordHead *)probe_record,field,index,value,__func__,0x1234,0,cause);
}
__attribute__((export_name("native_probe_store")))
int64_t native_probe_store(int32_t field,int32_t index,int64_t value,int32_t mode,int32_t traced,
                           int32_t cause){
  if(field<0||field>=RECORD_FIELD_COUNT||RECORD_SIZES[RECORD_FIELDS[field].family]
      >(int32_t)sizeof probe_record)HALT("The probe has no record for that field descriptor.");
  __builtin_memset(probe_record,0,sizeof probe_record);
  *(RecordHead *)probe_record=(RecordHead){.family=RECORD_FIELDS[field].family,.instance=0};
  trace_begin(traced);
  int64_t at=index<0?RECORD_NO_INDEX:index;
  if(mode==0)return Probe_Store(field,at,value,cause);
  if(mode==1)return record_put((RecordHead *)probe_record,field,at,value,"probe",0,1,cause);
  if(mode==2)
    return record_put((RecordHead *)probe_record,field,at,value,"Probe_Unframed",0x1234,0,cause);
  HALT("The probe's store mode is not 0, 1 or 2.");
}

// --- The record routine probes ---
//
// The routine area (RoutineArea, declared by DOS_NATIVE_ROUTINE_STRUCTS) carries the record words
// (DOS_NATIVE_RECORD_WORDS) and the operand of the two record routine probes below, on
// native/shared_routines.c's routines: a battle record a card cannot state, with undeath and
// irreversible damage, Extra Hits or hits past a byte, reaches the heal's category order and its
// Extra Hits arm and the damage store only through them. Their check (tools/unit_checks/phases.js)
// packs the record and the operand at native_routine_area, calls, and reads back the record the
// routine left. A probe returns the routine's SolveStatus, with SOLVE_INVALID_DESCRIPTOR where its
// record outgrew 32 bits.
static RoutineArea routine_area;

__attribute__((export_name("native_routine_area")))
int32_t native_routine_area(void){return (int32_t)(uintptr_t)&routine_area;}

static void routine_record_load(int64_t *record){
  trace_begin(0);
  for(int i=0;i<REC_WORDS;i++)record[i]=routine_area.record[i];
}
static int32_t routine_record_unload(const int64_t *record,SolveStatus status){
  for(int i=0;i<REC_WORDS;i++){
    if(record[i]<INT32_MIN||record[i]>INT32_MAX)return SOLVE_INVALID_DESCRIPTOR;
    routine_area.record[i]=(int32_t)record[i];
  }
  return status;
}

// BU_ApplyDamage of the operand's first three words on the area's record.
__attribute__((export_name("native_probe_bu_apply_damage")))
int32_t native_probe_bu_apply_damage(int32_t active){
  int64_t record[REC_WORDS];
  routine_record_load(record);
  int64_t damage_types[3];
  for(int i=0;i<3;i++)damage_types[i]=routine_area.operand[i];
  return routine_record_unload(record,BU_ApplyDamage(record,damage_types,active,0));
}
// Battle_Unit_Heal of the area's record.
__attribute__((export_name("native_probe_battle_unit_heal")))
int32_t native_probe_battle_unit_heal(int32_t max_figures,int32_t healing,int32_t temp_hits){
  int64_t record[REC_WORDS];
  routine_record_load(record);
  return routine_record_unload(record,Battle_Unit_Heal(record,max_figures,healing,temp_hits,0));
}
