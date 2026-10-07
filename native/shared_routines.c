// Shared routines: the engine routines unit preparation shares with the click, implemented once,
// here. The click's layers call them on the transported records; the JavaScript port's unit
// preparation calls Combat_Effective_Resistance, Battle_Unit_Heal and BU_ApplyDamage through the
// routine exports below, which the routines of the same names in Calculator/dos_attack.js wrap,
// and the module's preparation calls all three on its engine state's battle records through the
// functions at the end of this file, so preparation and the click execute the same statements.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The signed word a 16-bit store or local leaves.
static int64_t word(int64_t value){
  uint16_t bits=(uint16_t)value;
  return (int16_t)bits;
}

// --- The trace ---
//
// What a traced run of the module's routines did, in its order: each record store a routine makes
// (TRACE_STORE, the record word REC_*), each value a routine's local takes (TRACE_VALUE, its
// quantity QUANTITY_*), each call of a traced routine and its return (TRACE_ENTER and TRACE_LEAVE,
// the routine PORT_ROUTINE_*), before each of BU_AttackTarget's attack calls, the call's slot
// (TRACE_SLOT, SLOT_*), and before each resistance query BU_ProcessAttack makes, its roll and the
// riders the roll's outcome is booked in (TRACE_ROLL, ATTACK_ROLL_*, CARD_RIDER_* bits). A store
// or value names its statement's site (PORT_SITE_*). The kinds, quantities, routines, sites,
// slots, rolls and riders are declared in Calculator/dos_native.js (DOS_NATIVE_TRACE_*,
// DOS_NATIVE_ATTACK_SLOTS, DOS_NATIVE_ATTACK_ROLLS, DOS_NATIVE_CARD_RIDERS), which decodes the
// trace (dosNativeReplay, dosNativeClickChains). The entry and the trace, TraceEntry and Trace,
// are declared there too (DOS_NATIVE_ROUTINE_STRUCTS). A routine run without a trace (a null `trace`, as the matrix runs
// them) lists nothing, at one test per statement. Past TRACE_CAP entries only the count grows.
static void trace_entry(Trace *trace,int kind,int code,int64_t value,int site){
  if(!trace)return;
  if(trace->count<TRACE_CAP)trace->entry[trace->count]=(TraceEntry){kind,code,(int32_t)value,site};
  trace->count++;
}
static void trace_value(Trace *trace,int quantity,int64_t value,int site){
  trace_entry(trace,TRACE_VALUE,quantity,value,site);
}
// A call of the traced routine `routine` with its arguments, between its enter and its leave.
// Its arguments are evaluated after the enter, so none of them is itself a traced call.
#define ROUTINE_CALL(trace,routine,...) ({                                                      \
  trace_entry((trace),TRACE_ENTER,PORT_ROUTINE_##routine,0,-1);                                  \
  __typeof__(routine(__VA_ARGS__)) routine_result_=routine(__VA_ARGS__);                          \
  trace_entry((trace),TRACE_LEAVE,PORT_ROUTINE_##routine,0,-1);                                  \
  routine_result_; })
// A store of `value` into word `word` of the battle record `record` at `site`.
static void record_store(int64_t *record,int word,int64_t value,int site,Trace *trace){
  record[word]=value;
  trace_entry(trace,TRACE_STORE,word,value,site);
}

// --- The battle record: REC_WORDS words in the order of DOS_NATIVE_RECORD_WORDS ---
//
// The damage kinds, the front figure's damage, the figure count, Extra_Hits and hits. The
// deliberate HP deviation (CLAUDE.md) keeps front_figure_damage, Extra_Hits and hits integers;
// every other store narrows as the record's field does.

// BU_ApplyDamage (combat.c:3296; 131:0x8739D..0x87518) of `damage_types` on `record`, whose
// unit's status is or is not bus_Active, up to the return of a unit left with a figure standing.
// Whether the elimination tail (131:0x8751B..0x876B5) follows is its caller's: a record left with
// no figure is the one it sets aside. SOLVE_NATIVE_GAP where it reaches the signed division by
// zero hits (131:0x8747E).
static SolveStatus BU_ApplyDamage(int64_t *record,const int64_t *damage_types,int active,
                                  Trace *trace){
  int64_t total=0;
  for(int i=0;i<3;i++)total=word(total+damage_types[i]);                       // 131:0x873AF
  if(total<=0)return SOLVE_OK;                                                 // 131:0x873B7
  if(!active)return SOLVE_OK;                                                  // 131:0x873CE
  for(int i=0;i<3;i++){                                                        // 131:0x87447
    int64_t held=(uint8_t)record[REC_DAMAGE+i];
    if(word(held+damage_types[i])>BU_DAMAGE_CEILING)                           // 131:0x873F8
      record_store(record,REC_DAMAGE+i,BU_DAMAGE_CEILING,PORT_SITE_BU_ApplyDamage_0x87409,trace);
    else record_store(record,REC_DAMAGE+i,(uint8_t)(held+(uint8_t)damage_types[i]),
      PORT_SITE_BU_ApplyDamage_0x8743F,trace);
  }
  total=word(total+record[REC_FRONT_FIGURE_DAMAGE]);
  if(total>0){                                                                 // 131:0x87464
    int64_t hits=record[REC_HITS];
    if(hits==0)return SOLVE_NATIVE_GAP;
    // Two signed divide idioms, `cwd / idiv`: C's truncating `/` and `%`.
    int64_t lost=total/hits;                                                   // 131:0x8747E
    if(record[REC_CUR_FIGURES]<lost)lost=record[REC_CUR_FIGURES];
    record_store(record,REC_CUR_FIGURES,(int8_t)(record[REC_CUR_FIGURES]-lost),
      PORT_SITE_BU_ApplyDamage_0x874D3,trace);
    record_store(record,REC_FRONT_FIGURE_DAMAGE,total%hits,PORT_SITE_BU_ApplyDamage_0x87500,trace);
  }
  return SOLVE_OK;                                                             // 131:0x87518
}

// Battle_Unit_Heal (combat.c:3649; 131:0x7FCC2..0x7FF3D) of `record` by `healing`, for a unit of
// `max_figures` figures, with `temp_hits` its third argument. Its rebuild (BU_Construct and
// BU_Apply_Battlefield_Effects, 131:0x7FEF7..0x7FF29) moves only `hits`, to its value less the old
// Extra_Hits plus the new, on every record the calculator constructs
// (Reference docs/DOS reconstructed/F659.heal-rebuild.evidence.md); the hits store is the
// rebuild's, at its last call. The `movement_points` it saves and restores around the rebuild are
// not on the record. SOLVE_NATIVE_GAP where it would restore a figure of no hits;
// SOLVE_INVALID_DESCRIPTOR for a negative heal or a unit of no figures.
static SolveStatus Battle_Unit_Heal(int64_t *record,int64_t max_figures,int64_t healing,
                                    int temp_hits,Trace *trace){
  if(healing<0||max_figures<=0)return SOLVE_INVALID_DESCRIPTOR;
  int64_t healable=(uint8_t)record[REC_DAMAGE+DMG_UNDEATH]
    +(uint8_t)record[REC_DAMAGE+DMG_REGULAR];                                  // 131:0x7FCC5..0x7FCF2
  int64_t top=0;                                                               // 131:0x7FCF2
  if(temp_hits==TEMP_HITS_DISABLED&&healing>healable)healing=healable;         // 131:0x7FCF7..0x7FD05
  int64_t damages[3];
  for(int i=0;i<3;i++)damages[i]=(uint8_t)record[REC_DAMAGE+i];                // 131:0x7FD0B..0x7FD4D
  damages[DMG_REGULAR]-=healing;                                               // 131:0x7FD4D
  if(damages[DMG_REGULAR]<0){                                                  // 131:0x7FD53
    damages[DMG_UNDEATH]+=damages[DMG_REGULAR];                                // 131:0x7FD59
    damages[DMG_REGULAR]=0;                                                    // 131:0x7FD5F
    if(damages[DMG_UNDEATH]<0)damages[DMG_UNDEATH]=0;                          // 131:0x7FD64, 0x7FD6A
  }
  for(int i=0;i<3;i++)                                                         // 131:0x7FD6F, 0x7FD94
    record_store(record,REC_DAMAGE+i,(uint8_t)damages[i],PORT_SITE_Battle_Unit_Heal_0x7FD73,trace);
  record_store(record,REC_FRONT_FIGURE_DAMAGE,record[REC_FRONT_FIGURE_DAMAGE]-healing,
    PORT_SITE_Battle_Unit_Heal_0x7FD99,trace);
  if(record[REC_FRONT_FIGURE_DAMAGE]<0){                                       // 131:0x7FDC0
    top=record[REC_FRONT_FIGURE_DAMAGE];                                       // 131:0x7FDD7..0x7FDEC
    record_store(record,REC_FRONT_FIGURE_DAMAGE,0,PORT_SITE_Battle_Unit_Heal_0x7FDEC,trace);
    while(top<0&&max_figures>record[REC_CUR_FIGURES]){                         // 131:0x7FE26, 0x7FE2C..0x7FE52
      if(record[REC_HITS]<=0)return SOLVE_NATIVE_GAP;
      record_store(record,REC_CUR_FIGURES,(int8_t)(record[REC_CUR_FIGURES]+1),
        PORT_SITE_Battle_Unit_Heal_0x7FE00,trace);
      top+=record[REC_HITS];                                                   // 131:0x7FE11..0x7FE26
    }
    if(top>0)record_store(record,REC_FRONT_FIGURE_DAMAGE,top,
      PORT_SITE_Battle_Unit_Heal_0x7FE58,trace);                               // 131:0x7FE52
  }
  if(temp_hits==TEMP_HITS_DISABLED&&top<0)top=0;                               // 131:0x7FE6C..0x7FE78
  if(top<0)top=-top;                                                           // 131:0x7FE7D..0x7FE89
  int64_t extra=record[REC_EXTRA_HITS];
  if(max_figures<=top)                                                         // 131:0x7FE89..0x7FEA0
    record_store(record,REC_EXTRA_HITS,extra+top/max_figures,
      PORT_SITE_Battle_Unit_Heal_0x7FEC8,trace);                               // 131:0x7FEA0..0x7FEC8
  record_store(record,REC_HITS,record[REC_HITS]-extra+record[REC_EXTRA_HITS],
    PORT_SITE_Battle_Unit_Heal_0x7FF10,trace);
  return SOLVE_OK;
}

// --- The combat grid ---

// Range_To_Battle_Unit (combat.c:2776; 131:0x9B53F..0x9B585) between two units' squares.
static int Range_To_Battle_Unit(Square first,Square second){
  int dx=first.cgx-second.cgx,dy=first.cgy-second.cgy;
  if(dx<0)dx=-dx;                                                              // 131:0x9B53F
  if(dy<0)dy=-dy;                                                              // 131:0x9B56D
  return dx>dy?dx:dy;                                                          // 131:0x9B57C..0x9B585
}
// Battle_Unit_In_City_Wall_Box (combat.c:3063; 131:0x9EFF6..0x9F045) of a unit on `s`: whether
// the square is in the city's 4x4.
static int Battle_Unit_In_City_Wall_Box(Square s){
  return s.cgx>=CITY_WALL_BOX_CGX_FIRST&&s.cgx<=CITY_WALL_BOX_CGX_LAST
    &&s.cgy>=CITY_WALL_BOX_CGY_FIRST&&s.cgy<=CITY_WALL_BOX_CGY_LAST;
}
// Combat_Grid_Cell_Has_City_Wall (combat.c:4394; 131:0x9F051..0x9F0AE) on the battlefield whose
// `walled` and `walls` words are given: whether `s`, a square of the 4x4 other than the inner
// four, carries an intact wall.
static int Combat_Grid_Cell_Has_City_Wall(int walled,const int16_t *walls,Square s){
  if(walled!=ST_TRUE)return 0;                                                 // 131:0x9F05D
  if(!Battle_Unit_In_City_Wall_Box(s))return 0;                                // 131:0x9F062..0x9F071
  if((s.cgx==WALL_PATCH_X_FIRST||s.cgx==WALL_PATCH_X_LAST)
     &&(s.cgy==WALL_PATCH_Y_FIRST||s.cgy==WALL_PATCH_Y_LAST))return 0;         // 131:0x9F073..0x9F085
  // int16_t[4][4], row stride 8, column stride 2 (131:0x9F087..0x9F0A5).
  return walls[(s.cgy-CITY_WALL_BOX_CGY_FIRST)*4+s.cgx-CITY_WALL_BOX_CGX_FIRST]
    ==WALLS_CELL_UNKNOWN_1;                                                    // 131:0x9F0A7
}

// --- A target's resistance ---

// Combat_Effective_Resistance (combat.c:2585; 131:0x9903C..0x99146) against `realm` of a target
// whose record holds `resist` and `attribs` (Attribs_1), whose merged enchantment set is
// `enchantments`, and which is or is not a hero with Charmed. The engine passes the target by
// value; nothing here writes it.
static int Combat_Effective_Resistance(int resist,int attribs,uint32_t enchantments,
                                       int hero_charmed,int realm,Trace *trace){
  int resistance=resist;
  trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x9903C);
  if(hero_charmed){                                                            // 131:0x9905A..0x990A4
    resistance+=30;
    trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x990A6);
  }
  if((attribs&USA_IMMUNITY_MAGIC)&&realm>=sbr_Nature){                         // 131:0x990AE, 0x990B4
    resistance+=30;
    trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x990B6);
  }
  if((enchantments&UE_RIGHTEOUSNESS)&&(realm==sbr_Chaos||realm==sbr_Death)){   // 131:0x990C7..0x990D3
    resistance+=30;
    trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x990D5);
  }
  if(realm==sbr_Chaos||realm==sbr_Nature){                                     // 131:0x990D8..0x990E2
    if(enchantments&UE_ELEMENTAL_ARMOR){                                       // 131:0x990F3
      resistance+=10;
      trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x990F5);
    }else if(enchantments&UE_RESIST_ELEMENTS){                                 // 131:0x99109
      resistance+=3;
      trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x9910B);
    }
  }
  if((enchantments&UE_BLESS)&&(realm==sbr_Chaos||realm==sbr_Death)){           // 131:0x9911C..0x99128
    resistance+=3;
    trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x9912A);
  }
  if((enchantments&UE_RESIST_MAGIC)&&realm>=sbr_Nature){                       // 131:0x9913B, 0x99141
    resistance+=5;
    trace_value(trace,QUANTITY_RESISTANCE,resistance,PORT_SITE_Combat_Effective_Resistance_0x99143);
  }
  return resistance;                                                           // 131:0x99146
}

// --- The routine exports ---
//
// Unit preparation calls the routines above through these (dosRoutineCall,
// Calculator/dos_native.js). It packs a battle record and an operand into the routine area,
// calls, and reads back the record the routine left and its trace, which it replays on its own
// engine record. A record routine returns its SolveStatus, with SOLVE_CAPACITY where its trace
// outgrew the area and SOLVE_INVALID_DESCRIPTOR where its record outgrew 32 bits. A card click
// (native_card_resolve, native/plan.c) leaves its trace in the same area (RoutineArea, declared by
// DOS_NATIVE_ROUTINE_STRUCTS).
static RoutineArea routine_area;

__attribute__((export_name("native_routine_area")))
int32_t native_routine_area(void){return (int32_t)(uintptr_t)&routine_area;}

static void routine_record_load(int64_t *record){
  routine_area.trace.count=0;
  for(int i=0;i<REC_WORDS;i++)record[i]=routine_area.record[i];
}
static int32_t routine_record_unload(const int64_t *record,SolveStatus status){
  if(routine_area.trace.count>TRACE_CAP)return SOLVE_CAPACITY;
  for(int i=0;i<REC_WORDS;i++){
    if(record[i]<INT32_MIN||record[i]>INT32_MAX)return SOLVE_INVALID_DESCRIPTOR;
    routine_area.record[i]=(int32_t)record[i];
  }
  return status;
}

// BU_ApplyDamage of the operand's first three words on the area's record.
__attribute__((export_name("native_bu_apply_damage")))
int32_t native_bu_apply_damage(int32_t active){
  int64_t record[REC_WORDS];
  routine_record_load(record);
  int64_t damage_types[3];
  for(int i=0;i<3;i++)damage_types[i]=routine_area.operand[i];
  return routine_record_unload(record,
    BU_ApplyDamage(record,damage_types,active,&routine_area.trace));
}
// Battle_Unit_Heal of the area's record.
__attribute__((export_name("native_battle_unit_heal")))
int32_t native_battle_unit_heal(int32_t max_figures,int32_t healing,int32_t temp_hits){
  int64_t record[REC_WORDS];
  routine_record_load(record);
  return routine_record_unload(record,
    Battle_Unit_Heal(record,max_figures,healing,temp_hits,&routine_area.trace));
}
// Combat_Effective_Resistance, whose values the area's trace lists.
__attribute__((export_name("native_combat_effective_resistance")))
int32_t native_combat_effective_resistance(int32_t resist,int32_t attribs,uint32_t enchantments,
                                           int32_t hero_charmed,int32_t realm){
  routine_area.trace.count=0;
  return Combat_Effective_Resistance(resist,attribs,enchantments,hero_charmed,realm,
    &routine_area.trace);
}

// --- On the engine state's battle records ---
//
// Unit preparation runs Battle_Unit_Heal and BU_ApplyDamage on a battle record of its engine state
// (Rec_BATTLE_UNIT) through the functions above, as the JavaScript port does through the routine
// exports (dosRoutineCall, dosRoutineStatus and dosRoutineReplay, Calculator/dos_native.js; the
// ports in Calculator/dos_attack.js): the record's words are loaded, the routine runs on them with
// a trace of its own, its status is checked, and each store the trace lists is then made on the
// record through the recorder, in its order, at the site the trace names; the record must then
// hold the words the routine left. The click's calls are unchanged.
static Trace record_routine_trace;
static const char routine_name_Battle_Unit_Heal[]="Battle_Unit_Heal";
static const char routine_name_BU_ApplyDamage[]="BU_ApplyDamage";
static const char routine_name_Combat_Effective_Resistance[]="Combat_Effective_Resistance";

// The field descriptor of record word `word` (REC_*) in a battle record, and its index.
static int32_t record_word_field(int word,int64_t *index){
  *index=RECORD_NO_INDEX;
  switch(word){
    case REC_DAMAGE:case REC_DAMAGE+1:case REC_DAMAGE+2:
      *index=word-REC_DAMAGE;return record_field_index_BATTLE_UNIT.damage;
    case REC_FRONT_FIGURE_DAMAGE:return record_field_index_BATTLE_UNIT.front_figure_damage;
    case REC_CUR_FIGURES:return record_field_index_BATTLE_UNIT.Cur_Figures;
    case REC_EXTRA_HITS:return record_field_index_BATTLE_UNIT.Extra_Hits;
    case REC_HITS:return record_field_index_BATTLE_UNIT.hits;
  }
  HALT("Native trace: a record word has no field.");
}
// The value record word `word` holds in the battle record `bu`.
static int64_t record_word(const Rec_BATTLE_UNIT *bu,int word){
  switch(word){
    case REC_DAMAGE:case REC_DAMAGE+1:case REC_DAMAGE+2:return bu->damage[word-REC_DAMAGE];
    case REC_FRONT_FIGURE_DAMAGE:return bu->front_figure_damage;
    case REC_CUR_FIGURES:return bu->Cur_Figures;
    case REC_EXTRA_HITS:return bu->Extra_Hits;
    case REC_HITS:return bu->hits;
  }
  HALT("Native trace: a record word has no field.");
}
static void record_routine_load(const Rec_BATTLE_UNIT *bu,int64_t *words){
  record_routine_trace.count=0;
  for(int i=0;i<REC_WORDS;i++)words[i]=record_word(bu,i);
}
// The routine `routine` (PORT_ROUTINE_*), whose frame is named `name`, left `words` with `status`;
// a status other than OK halts, SOLVE_NATIVE_GAP as the support gap `gap`. Its stores are made on
// `bu`.
static void record_routine_replay(Rec_BATTLE_UNIT *bu,const int64_t *words,SolveStatus status,
                                  int routine,const char *name,const char *gap){
  if(record_routine_trace.count>TRACE_CAP)HALT("Native routine: status CAPACITY.");
  for(int i=0;i<REC_WORDS;i++)
    if(words[i]<INT32_MIN||words[i]>INT32_MAX)HALT("Native routine: status INVALID_DESCRIPTOR.");
  if(status==SOLVE_NATIVE_GAP)SUPPORT_GAP(gap);
  if(status==SOLVE_INVALID_DESCRIPTOR)HALT("Native routine: status INVALID_DESCRIPTOR.");
  if(status!=SOLVE_OK)halt_value(HALT_ERROR,"Native routine: status %d.",status);
  for(int32_t k=0;k<record_routine_trace.count;k++){
    const TraceEntry *e=&record_routine_trace.entry[k];
    if(e->kind!=TRACE_STORE)HALT("Native trace: an entry kind is not expected here.");
    if(e->site<0||e->site>=PORT_SITE_COUNT||PORT_SITE_ROUTINE[e->site]!=routine)
      HALT("Native trace: a store's site is not one of its routine's.");
    int64_t index;
    int32_t field=record_word_field(e->code,&index);
    record_put(&bu->head,field,index,e->value,name,PORT_SITE_ADDRESS[e->site],0);
  }
  for(int i=0;i<REC_WORDS;i++)
    if(record_word(bu,i)!=(int32_t)words[i])
      HALT("Native routine: the record holds a word other than the one the module left.");
}

// Battle_Unit_Heal(battle_unit_idx, healing, temp_hits) -- combat.c:3451 [R6.5b], on
// BATTLE_UNIT[idx]: the port of Calculator/dos_attack.js's.
static void Battle_Unit_Heal_Record(EngineState *g,int64_t idx,int64_t healing,int64_t temp_hits){
  ROUTINE_NAMED(routine_name_Battle_Unit_Heal);
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,idx);
  int64_t words[REC_WORDS];
  record_routine_load(bu,words);
  SolveStatus status=Battle_Unit_Heal(words,bu->Max_Figures,healing,(int)temp_hits,
    &record_routine_trace);
  record_routine_replay(bu,words,status,PORT_ROUTINE_Battle_Unit_Heal,
    routine_name_Battle_Unit_Heal,
    "Battle_Unit_Heal (MoM 1.31 0x7FE11) restores a figure of no hits.");
}

// BU_ApplyDamage(battle_unit_idx, damage_types) -- combat.c:3296 [R6.2f], on BATTLE_UNIT[idx]:
// the port of Calculator/dos_attack.js's. The tail that eliminates a unit (131:0x8751B..0x876B5:
// `Eliminated_Opponent`, the summon test and the status by damage kind) is not ported.
static void BU_ApplyDamage_Record(EngineState *g,int64_t idx,const int64_t *damage_types){
  ROUTINE_NAMED(routine_name_BU_ApplyDamage);
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,idx);
  int64_t words[REC_WORDS];
  record_routine_load(bu,words);
  SolveStatus status=BU_ApplyDamage(words,damage_types,bu->status==bus_Active,
    &record_routine_trace);
  record_routine_replay(bu,words,status,PORT_ROUTINE_BU_ApplyDamage,routine_name_BU_ApplyDamage,
    "BU_ApplyDamage (MoM 1.31 0x8747E) reaches a signed division by zero hits.");
  // A call that returned before its stores (131:0x873B7, 0x873CE) makes no figure test.
  if(!record_routine_trace.count||bu->Cur_Figures>0)return;                    // 131:0x87518
  NOT_PORTED("BU_ApplyDamage's elimination tail (131:0x8751B..0x876B5)");
}

// The merged 32-bit enchantment set the attack routines test of the battle record `bu`
// (dosMergedEnchantments, Calculator/dos_attack.js): the persistent unit record's, the battle
// unit's own and its item enchantments (`combat.c`, `BU_ProcessAttack`, its `enchantments` local).
static uint32_t record_merged_enchantments(EngineState *g,const Rec_BATTLE_UNIT *bu){
  return engine_unit(g,bu->unit_idx)->enchantments|bu->enchantments|bu->item_enchantments;
}
// Whether the unit whose persistent record is `unit` is a hero whose owner's hero record has
// Charmed (dosHeroCharmed, Calculator/dos_attack.js): Combat_Effective_Resistance's hero test.
static int record_hero_charmed(EngineState *g,const Rec__UNITS *unit){
  return unit->Hero_Slot>HERO_SLOT_NONE                                        // 131:0x9905A
    &&(engine_hero_record(g,unit->owner_idx,unit->type)->abilities&HA_CHARMED)!=0; // 131:0x9905C..0x990A4
}

// Combat_Effective_Resistance(target, magic_realm) -- combat.c:2585 [R6.2d], of the battle record
// `target`: the port of Calculator/dos_attack.js's, which calls the routine above through its
// export. The engine passes the target by value; nothing here writes it, and the values its local
// takes are not logged.
static int64_t Combat_Effective_Resistance_Record(EngineState *g,const Rec_BATTLE_UNIT *target,
                                                  int64_t magic_realm){
  ROUTINE_NAMED(routine_name_Combat_Effective_Resistance);
  uint32_t enchantments=record_merged_enchantments(g,target);                  // 131:0x99015..0x99039
  int charmed=record_hero_charmed(g,engine_unit(g,target->unit_idx));
  return Combat_Effective_Resistance(target->resist,target->Attribs_1,enchantments,charmed,
    (int)magic_realm,0);                                                       // 131:0x99146
}
