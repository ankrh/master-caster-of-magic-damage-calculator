// Shared routines: the engine routines unit preparation shares with the click, implemented once,
// here. Preparation calls them on its engine state's records and the click on the prepared units'
// (NativeUnit), Battle_Unit_Heal and BU_ApplyDamage through the record functions at the end of
// this file, so preparation and the click execute the same statements.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The signed word a 16-bit store or local leaves.
static int64_t word(int64_t value){
  uint16_t bits=(uint16_t)value;
  return (int16_t)bits;
}

// --- The battle record: REC_WORDS words in the order of DOS_NATIVE_RECORD_WORDS ---
//
// The damage kinds, the front figure's damage, the figure count, Extra_Hits and hits. The
// deliberate HP deviation (CLAUDE.md) keeps front_figure_damage, Extra_Hits and hits integers;
// every other store narrows as the record's field does.
//
// A routine on the words stores each one through PUT_WORD. Where the words stand for a battle
// record of the engine state, the routine's sink names that record and the cause its caller
// states for the call, and each store is made on the record too, through the recorder at the
// routine's site, for that cause; the solver and the sampler pass no sink.
// In CoM 1 a sink also names the engine state `g` the record is in, which the elimination tail
// reads (BU_ApplyDamage).
typedef struct { Rec_BATTLE_UNIT *bu; int32_t cause; int stores; EngineState *g; } RecordSink;

// The value record word `word` (REC_*) holds in the battle record `bu`: its field's
// (RECORD_WORDS).
static int64_t record_word(const Rec_BATTLE_UNIT *bu,int word){
  if(word<0||word>=REC_WORDS)HALT("A record word has no field.");
  const RecordField *f=&RECORD_FIELDS[RECORD_WORDS[word].field];
  int32_t element=RECORD_WORDS[word].element;
  return record_load((const unsigned char *)bu+f->offset+(element<0?0:element)*f->bytes,f);
}
// The store of `value` into word `word` of the sink's battle record by the routine `site` at
// `address`, out of line: a run with no sink makes none.
__attribute__((noinline)) static void record_sink_store(RecordSink *sink,int word,int64_t value,
                                                        const char *site,int64_t address){
  int32_t element=RECORD_WORDS[word].element;
  record_put(&sink->bu->head,RECORD_WORDS[word].field,element<0?RECORD_NO_INDEX:element,value,
    site,address,0,sink->cause);
  sink->stores++;
}
// The value `value` leaves in record word `word` once narrowed as its field's store narrows it
// (record_put, native/common/record_store.c): CoM 1's binary keeps its HP fields at their own widths, which
// the integer-HP deviation names for MoM 1.31's alone (dosIntegerHPField,
// Calculator/dos_records.js), so its words wrap as the record does. The other builds' stores narrow
// at each site.
#if BUILD == COM1
static int64_t record_word_narrow(int word,int64_t value){
  const RecordField *f=&RECORD_FIELDS[RECORD_WORDS[word].field];
  int64_t half=INT64_C(1)<<(8*f->width-1);
  switch(f->store){
    case FIELD_STORE_SIGNED:{
      int64_t after=(int64_t)((uint64_t)value&(((uint64_t)half<<1)-1));
      return after>=half?after-(half<<1):after;
    }
    case FIELD_STORE_UNSIGNED:return (int64_t)((uint64_t)value&(((uint64_t)half<<1)-1));
    default:return value;
  }
}
#endif
// A store of `value` into word `word` of `record` by the routine `site` at `address`, and into
// the sink's battle record where there is one.
__attribute__((always_inline)) static inline void record_store(int64_t *record,RecordSink *sink,
    int word,int64_t value,const char *site,int64_t address){
#if BUILD == COM1
  value=record_word_narrow(word,value);
#endif
  record[word]=value;
  if(sink)record_sink_store(sink,word,value,site,address);
}
// A store by the enclosing routine into word `word` of `record`, at the reconstruction's
// `address` (MoM 1.31).
#define PUT_WORD(record,sink,word,value,address) \
  record_store((record),(sink),(word),(value),__func__,(address))

static void Calc_Battlefield_Bonuses(EngineState *g,int64_t combat_structure);
static void record_routine_load(const Rec_BATTLE_UNIT *bu,int64_t *words);

// BU_ApplyDamage (combat.c:3296; 131:0x8739D..0x87518) of `damage_types` on `record`, whose
// unit's status is or is not bus_Active, up to the return of a unit left with a figure standing,
// which CoM 1 runs at 1.31's addresses (com1:=).
// Whether the elimination tail (131:0x8751B..0x876B5) follows is its caller's: a record left with
// no figure is the one it sets aside. SOLVE_NATIVE_GAP where it reaches the signed division by
// zero hits (131:0x8747E). In CoM 1, on a battle record of an engine state (a sink naming one), the
// tail runs (com1:0x87523..0x876B5): status 4 and no figures; the eliminated side's winner, whose
// word `_combat_winner` (DS:0xC972) no ported routine reads, and the summon test, whose result CoM 1
// does not read, are not computed; `Calc_Battlefield_Bonuses`, whose tail rebuilds every unit
// (com1:0x87540), after which the words are reloaded from the record; and the status by the
// damage kinds: 6 where irreversible damage is the most, 5 where undeath damage is (6 on the
// combat-summon plane), 4 where regular damage is, unsigned (com1:0x87560..0x876B0). Its call of
// `Update_Sees_Illusions` (com1:0x876B5) writes the two reveal words the click derives itself
// (native/click_admission.c).
static SolveStatus BU_ApplyDamage(int64_t *record,const int64_t *damage_types,int active,
                                  RecordSink *sink){
  ROUTINE_IF(sink);
  int64_t total=0;
  for(int i=0;i<3;i++)total=word(total+damage_types[i]);                       // 131:0x873AF
  if(total<=0)return SOLVE_OK;                                                 // 131:0x873B7
  if(!active)return SOLVE_OK;                                                  // 131:0x873CE
  for(int i=0;i<3;i++){                                                        // 131:0x87447
    int64_t held=(uint8_t)record[REC_DAMAGE+i];
    if(word(held+damage_types[i])>BU_DAMAGE_CEILING)                           // 131:0x873F8
      PUT_WORD(record,sink,REC_DAMAGE+i,BU_DAMAGE_CEILING,0x87409);
    else PUT_WORD(record,sink,REC_DAMAGE+i,(uint8_t)(held+(uint8_t)damage_types[i]),0x8743F);
  }
  total=word(total+record[REC_FRONT_FIGURE_DAMAGE]);
  if(total>0){                                                                 // 131:0x87464
    int64_t hits=record[REC_HITS];
    if(hits==0)return SOLVE_NATIVE_GAP;
    // Two signed divide idioms, `cwd / idiv`: C's truncating `/` and `%`.
    int64_t lost=total/hits;                                                   // 131:0x8747E
    if(record[REC_CUR_FIGURES]<lost)lost=record[REC_CUR_FIGURES];
    PUT_WORD(record,sink,REC_CUR_FIGURES,(int8_t)(record[REC_CUR_FIGURES]-lost),0x874D3);
    PUT_WORD(record,sink,REC_FRONT_FIGURE_DAMAGE,total%hits,0x87500);
  }
#if BUILD == COM1
  if(sink&&sink->g&&record[REC_CUR_FIGURES]<=0){                               // com1:0x87504..0x87516
    Rec_BATTLE_UNIT *bu=sink->bu;
    EngineState *g=sink->g;
    PUT(bu,status,BUS_DEAD,sink->cause,0x87523);
    PUT_WORD(record,sink,REC_CUR_FIGURES,0,0x87528);
    Calc_Battlefield_Bonuses(g,g->DGROUP.g_C520);                              // com1:0x87540
    record_routine_load(bu,record);
    uint8_t regular=(uint8_t)bu->damage[DMG_REGULAR],undeath=(uint8_t)bu->damage[DMG_UNDEATH],
      irreversible=(uint8_t)bu->damage[DMG_IRREVERSIBLE];
    if(irreversible>=undeath&&irreversible>=regular){                          // com1:0x87560..0x875AA
      PUT(bu,status,BUS_GONE,sink->cause,0x875B9);
    }else if(undeath>irreversible&&undeath>=regular){                          // com1:0x875C1..0x8760B
      if(engine_unit(g,bu->unit_idx)->wp==UNITS_WP_COMBAT_SUMMON)              // com1:0x8760D..0x8762D
        PUT(bu,status,BUS_GONE,sink->cause,0x8763C);
      else PUT(bu,status,BUS_DRAINED,sink->cause,0x87650);
    }else if(regular>irreversible&&regular>undeath){                           // com1:0x87657..0x876A1
      PUT(bu,status,BUS_DEAD,sink->cause,0x876B0);
    }
  }
#endif
  return SOLVE_OK;                                                             // 131:0x87518
}

// Battle_Unit_Heal (combat.c:3649; 131:0x7FCC2..0x7FF3D) of `record` by `healing`, for a unit of
// `max_figures` figures, with `temp_hits` its third argument. Its rebuild (BU_Construct and
// BU_Apply_Battlefield_Effects, 131:0x7FEF7..0x7FF29) moves only `hits`, to its value less the old
// Extra_Hits plus the new, on every record the calculator constructs
// (Reference docs/DOS reconstructed/F659.heal-rebuild.evidence.md); the hits store is the
// rebuild's, at its last call. The `movement_points` it saves and restores around the rebuild are
// not on the record. CP 1.60 restores no figure its irreversible damage has destroyed, clears the
// low byte of a positive remainder once it is stored as front_figure_damage, so that remainder
// adds no Extra_Hits, and turns the healing beyond its figures into Extra_Hits and irreversible
// damage (combat.c, its CP160 branches). SOLVE_NATIVE_GAP where it would restore a figure of no
// hits, or where one of CP 1.60's two divisions would divide by zero or overflow its byte quotient;
// SOLVE_INVALID_DESCRIPTOR for a negative heal or a unit of no figures. CoM 1 restores figures as
// 1.31 does, stores a positive remainder as CP 1.60 does, and turns the healing beyond its figures
// into Extra_Hits up to COM1_EXTRA_HITS_CAP (combat.c, its COM1 branches). Its rebuild is taken to
// move only `hits`, as in 1.31; F659 established that for 1.31's routines only.
static SolveStatus Battle_Unit_Heal(int64_t *record,int64_t max_figures,int64_t healing,
                                    int temp_hits,RecordSink *sink){
  ROUTINE_IF(sink);
  if(healing<0||max_figures<=0)return SOLVE_INVALID_DESCRIPTOR;
  int64_t healable=(uint8_t)record[REC_DAMAGE+DMG_UNDEATH]
    +(uint8_t)record[REC_DAMAGE+DMG_REGULAR];                                  // 131:0x7FCC5..0x7FCF2
#if BUILD == CP160
  // The figures the irreversible damage has destroyed: `DIV CL`, its quotient in AL
  // (160:0x7FCE0..0x7FCEF).
  if(record[REC_HITS]<=0||record[REC_HITS]>0xFF)return SOLVE_NATIVE_GAP;
  int64_t destroyed=(uint8_t)record[REC_DAMAGE+DMG_IRREVERSIBLE]/record[REC_HITS];
#endif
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
    PUT_WORD(record,sink,REC_DAMAGE+i,(uint8_t)damages[i],0x7FD73);
  PUT_WORD(record,sink,REC_FRONT_FIGURE_DAMAGE,record[REC_FRONT_FIGURE_DAMAGE]-healing,0x7FD99);
  if(record[REC_FRONT_FIGURE_DAMAGE]<0){                                       // 131:0x7FDC0
    top=record[REC_FRONT_FIGURE_DAMAGE];                                       // 131:0x7FDD7..0x7FDEC
    PUT_WORD(record,sink,REC_FRONT_FIGURE_DAMAGE,0,0x7FDEC);
#if BUILD == MOM131 || BUILD == COM1
    int64_t restorable=max_figures;                                            // 131:0x7FE2C..0x7FE52  com1:=
#elif BUILD == CP160
    int64_t restorable=(int8_t)(uint8_t)(max_figures-destroyed);               // 160:0x7FE2C..0x7FE52
#endif
    while(top<0&&restorable>record[REC_CUR_FIGURES]){                          // 131:0x7FE26
      if(record[REC_HITS]<=0)return SOLVE_NATIVE_GAP;
      PUT_WORD(record,sink,REC_CUR_FIGURES,(int8_t)(record[REC_CUR_FIGURES]+1),0x7FE00);
      top+=record[REC_HITS];                                                   // 131:0x7FE11..0x7FE26
    }
    if(top>0){                                                                 // 131:0x7FE52
      PUT_WORD(record,sink,REC_FRONT_FIGURE_DAMAGE,top,AT(0x7FE58,0x7FE68,0x7FE68));
#if BUILD == CP160 || BUILD == COM1
      top&=~(int64_t)0xFF;                    // the local's low byte, cleared (160:0x7FE5B  com1:0x7FE5B)
#endif
    }
  }
  if(temp_hits==TEMP_HITS_DISABLED&&top<0)top=0;                               // 131:0x7FE6C..0x7FE78
  if(top<0)top=-top;                                                           // 131:0x7FE7D..0x7FE89
  int64_t extra=record[REC_EXTRA_HITS];
#if BUILD == MOM131
  if(max_figures<=top)                                                         // 131:0x7FE89..0x7FEA0
    PUT_WORD(record,sink,REC_EXTRA_HITS,extra+top/max_figures,0x7FEC8);       // 131:0x7FEA0..0x7FEC8
#elif BUILD == CP160
  int64_t standing=(uint8_t)(max_figures-destroyed);                           // 160:0x7FE89..0x7FE9D
  if((int8_t)standing<=(int8_t)(uint8_t)top&&standing!=0){                     // 160:0x7FE9D, 0x7FEA4
    // `DIV DL` of the word `top`, its quotient in AL (160:0x7FEA8..0x7FEAE).
    if((uint16_t)top/standing>0xFF)return SOLVE_NATIVE_GAP;
    int64_t per_figure=(uint16_t)top/standing;
    PUT_WORD(record,sink,REC_EXTRA_HITS,extra+per_figure,0x7FEAA);
    int64_t irreversible=per_figure*destroyed
      +(uint8_t)record[REC_DAMAGE+DMG_IRREVERSIBLE];                          // 160:0x7FEAE..0x7FEBB
    if(irreversible>CP160_IRREVERSIBLE_DAMAGE_CAP)                             // 160:0x7FEBB
      irreversible=CP160_IRREVERSIBLE_DAMAGE_CAP;                              // the low byte, 160:0x7FEC0
    PUT_WORD(record,sink,REC_DAMAGE+DMG_IRREVERSIBLE,(uint8_t)irreversible,0x7FEC2);
  }
#elif BUILD == COM1
  // A signed compare with the figures, a signed quotient of the zero-extended figures, and the
  // byte's signed sum capped (com1:0x7FE89..0x7FECA).
  if((int8_t)max_figures<=top){                                                // com1:0x7FE9E..0x7FEA0
    int64_t per_figure=top/(uint8_t)max_figures;                               // com1:0x7FEA0..0x7FEBB
    int64_t new_extra=(int8_t)extra+per_figure;                                // com1:0x7FEBB..0x7FEC2
    if(new_extra>=COM1_EXTRA_HITS_CAP)new_extra=COM1_EXTRA_HITS_CAP;           // com1:0x7FEC2, 0x7FEC7
    PUT_WORD(record,sink,REC_EXTRA_HITS,(int8_t)new_extra,0x7FECA);
  }
#endif
  PUT_WORD(record,sink,REC_HITS,record[REC_HITS]-extra+record[REC_EXTRA_HITS],0x7FF10);
  return SOLVE_OK;
}

// --- The combat grid ---
//
// The three routines are byte-identical in the three builds (combat.c, their `com1:=` fields).

// Range_To_Battle_Unit (combat.c:2776; 131:0x9B53F..0x9B585) between two units' squares.
static int Range_To_Battle_Unit(Square first,Square second){
  ROUTINE();
  int dx=first.cgx-second.cgx,dy=first.cgy-second.cgy;
  if(dx<0)dx=-dx;                                                              // 131:0x9B53F
  if(dy<0)dy=-dy;                                                              // 131:0x9B56D
  return dx>dy?dx:dy;                                                          // 131:0x9B57C..0x9B585
}
// Battle_Unit_In_City_Wall_Box (combat.c:3063; 131:0x9EFF6..0x9F045) of a unit on `s`: whether
// the square is in the city's 4x4.
static int Battle_Unit_In_City_Wall_Box(Square s){
  ROUTINE();
  return s.cgx>=CITY_WALL_BOX_CGX_FIRST&&s.cgx<=CITY_WALL_BOX_CGX_LAST
    &&s.cgy>=CITY_WALL_BOX_CGY_FIRST&&s.cgy<=CITY_WALL_BOX_CGY_LAST;
}
// Combat_Grid_Cell_Has_City_Wall (combat.c:4394; 131:0x9F051..0x9F0AE) on the battlefield `bf`:
// whether `s`, a square of the 4x4 other than the inner four, carries an intact wall. It tests the
// 4x4 itself rather than calling Battle_Unit_In_City_Wall_Box.
static int Combat_Grid_Cell_Has_City_Wall(const Rec_battlefield *bf,Square s){
  ROUTINE();
  if(bf->walled!=ST_TRUE)return 0;                                             // 131:0x9F05D
  if(s.cgx<CITY_WALL_BOX_CGX_FIRST||s.cgx>CITY_WALL_BOX_CGX_LAST
     ||s.cgy<CITY_WALL_BOX_CGY_FIRST||s.cgy>CITY_WALL_BOX_CGY_LAST)return 0;  // 131:0x9F05F..0x9F071
  if((s.cgx==WALL_PATCH_X_FIRST||s.cgx==WALL_PATCH_X_LAST)
     &&(s.cgy==WALL_PATCH_Y_FIRST||s.cgy==WALL_PATCH_Y_LAST))return 0;         // 131:0x9F073..0x9F085
  // int16_t[4][4], row stride 8, column stride 2 (131:0x9F087..0x9F0A5).
  return bf->walls[(s.cgy-CITY_WALL_BOX_CGY_FIRST)*4+s.cgx-CITY_WALL_BOX_CGX_FIRST]
    ==WALLS_CELL_UNKNOWN_1;                                                    // 131:0x9F0A7
}

// --- A target's resistance ---

// Combat_Effective_Resistance (combat.c:2585; 131:0x9903C..0x99146) against `realm` of a target
// whose record holds `resist` and `attribs` (Attribs_1), whose merged enchantment set is
// `enchantments`, and which is or is not a hero with Charmed. The engine passes the target by
// value; nothing here writes it. Each value its `resistance` local takes after the stored one is
// traced as a term with its cause (TRACE_TERM). CoM 1 gives Elemental Armor nothing, Resist
// Elements +4 against Nature alone and Bless +5 (combat.c, its COM1 branches).
static int Combat_Effective_Resistance(int resist,int attribs,uint32_t enchantments,
                                       int hero_charmed,int realm){
  ROUTINE();
  int resistance=resist;
  TRACE_VALUE("resistance",resistance,0x9903C);
  if(hero_charmed){                                                            // 131:0x9905A..0x990A4
    resistance+=30;
    TRACE_TERM("resistance",resistance,CAUSE_HERO_CHARMED,0x990A6);
  }
  if((attribs&USA_IMMUNITY_MAGIC)&&realm>=sbr_Nature){                         // 131:0x990AE, 0x990B4
    resistance+=30;
    TRACE_TERM("resistance",resistance,CAUSE_MAGIC_IMMUNITY,0x990B6);
  }
  if((enchantments&UE_RIGHTEOUSNESS)&&(realm==sbr_Chaos||realm==sbr_Death)){   // 131:0x990C7..0x990D3
    resistance+=30;
    TRACE_TERM("resistance",resistance,CAUSE_RIGHTEOUSNESS,0x990D5);
  }
#if BUILD == COM1
  // CoM 1 jumps over Elemental Armor (com1:0x990F3) and tests Resist Elements against Nature alone,
  // the Chaos compare's jump a NOP field (com1:0x990DC..0x990E2).
  if(realm==sbr_Nature&&(enchantments&UE_RESIST_ELEMENTS)){                    // com1:0x99109
    resistance+=COM1_RESIST_ELEMENTS_RESISTANCE;
    TRACE_TERM("resistance",resistance,CAUSE_RESIST_ELEMENTS,0x9910B);
  }
#else
  if(realm==sbr_Chaos||realm==sbr_Nature){                                     // 131:0x990D8..0x990E2
    if(enchantments&UE_ELEMENTAL_ARMOR){                                       // 131:0x990F3
      resistance+=10;
      TRACE_TERM("resistance",resistance,CAUSE_ELEMENTAL_ARMOR,0x990F5);
    }else if(enchantments&UE_RESIST_ELEMENTS){                                 // 131:0x99109
      resistance+=3;
      TRACE_TERM("resistance",resistance,CAUSE_RESIST_ELEMENTS,0x9910B);
    }
  }
#endif
  if((enchantments&UE_BLESS)&&(realm==sbr_Chaos||realm==sbr_Death)){           // 131:0x9911C..0x99128
#if BUILD == COM1
    resistance+=COM1_BLESS_RESISTANCE;
#else
    resistance+=3;
#endif
    TRACE_TERM("resistance",resistance,CAUSE_BLESS,0x9912A);
  }
  if((enchantments&UE_RESIST_MAGIC)&&realm>=sbr_Nature){                       // 131:0x9913B, 0x99141
    resistance+=5;
    TRACE_TERM("resistance",resistance,CAUSE_RESIST_MAGIC,0x99143);
  }
  return resistance;                                                           // 131:0x99146
}

// --- On the engine state's battle records ---
//
// Unit preparation runs Battle_Unit_Heal and BU_ApplyDamage on a battle record of its engine state
// (Rec_BATTLE_UNIT) through the functions above: the record's words are loaded, and the routine
// runs on them with the record as its sink, so that each store it makes is made on the record
// through the recorder, at its site. Its status is then checked, and the record must hold the
// words the routine left.

static void record_routine_load(const Rec_BATTLE_UNIT *bu,int64_t *words){
  for(int i=0;i<REC_WORDS;i++)words[i]=record_word(bu,i);
}
// The routine left `words` on `bu` with `status`; a status other than OK halts, SOLVE_NATIVE_GAP
// as the support gap `gap`, the reason in plain words the page shows after the card's side
// (dosPrepareUnit, Calculator/dos_prepare.js).
static void record_routine_check(const Rec_BATTLE_UNIT *bu,const int64_t *words,
                                 SolveStatus status,const char *gap){
  if(status==SOLVE_NATIVE_GAP)SUPPORT_GAP(gap);
  if(status==SOLVE_INVALID_DESCRIPTOR)HALT("Native routine: status INVALID_DESCRIPTOR.");
  if(status!=SOLVE_OK)halt_value(HALT_ERROR,"Native routine: status %d.",status);
  for(int i=0;i<REC_WORDS;i++)
    if(record_word(bu,i)!=words[i])
      HALT("Native routine: the record holds a word other than the one the routine left.");
}

// Battle_Unit_Heal(battle_unit_idx, healing, temp_hits) -- combat.c:3451 [R6.5b], on
// BATTLE_UNIT[idx], for the cause `cause`.
static void Battle_Unit_Heal_Record(EngineState *g,int64_t idx,int64_t healing,int64_t temp_hits,
                                    int32_t cause){
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,idx);
  int64_t words[REC_WORDS];
  record_routine_load(bu,words);
  RecordSink sink={.bu=bu,.cause=cause};
  // The gap: the restore of a figure of no hits (131:0x7FE11).
  record_routine_check(bu,words,Battle_Unit_Heal(words,bu->Max_Figures,healing,(int)temp_hits,
    &sink),"Healing a unit with 0 hit points per figure cannot be calculated");
}

// BU_ApplyDamage(battle_unit_idx, damage_types) -- combat.c:3296 [R6.2f], on BATTLE_UNIT[idx],
// for the cause `cause`.
// The tail that eliminates a unit (131:0x8751B..0x876B5:
// `Eliminated_Opponent`, the summon test and the status by damage kind) is ported for CoM 1 alone
// (BU_ApplyDamage).
static void BU_ApplyDamage_Record(EngineState *g,int64_t idx,const int64_t *damage_types,
                                  int32_t cause){
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,idx);
  int64_t words[REC_WORDS];
  record_routine_load(bu,words);
  RecordSink sink={.bu=bu,.cause=cause,.g=g};
  // The gap: the signed division by zero hits (131:0x8747E).
  record_routine_check(bu,words,BU_ApplyDamage(words,damage_types,bu->status==bus_Active,&sink),
    "Damage to a unit with 0 hit points per figure cannot be calculated");
#if BUILD == MOM131 || BUILD == CP160
  // A call that returned before its stores (131:0x873B7, 0x873CE) makes no figure test.
  if(!sink.stores||bu->Cur_Figures>0)return;                                   // 131:0x87518
  NOT_PORTED("BU_ApplyDamage's elimination tail (131:0x8751B..0x876B5)");
#endif
}

// --- On a unit's records ---
//
// A unit's battle record with its persistent and hero records: the engine state's, which
// preparation reads, or a prepared unit's, which the click reads.

// The merged 32-bit enchantment set the attack routines test of the battle record `bu`, whose
// persistent unit record is `unit`: the persistent record's, the battle unit's own and its item
// enchantments (`combat.c`, `BU_ProcessAttack`, its `enchantments` local).
static uint32_t record_merged_enchantments(const Rec__UNITS *unit,const Rec_BATTLE_UNIT *bu){
  return unit->enchantments|bu->enchantments|bu->item_enchantments;
}
// Whether the unit whose persistent record is `unit` is a hero whose owner's hero record of its
// type, `hero`, has Charmed: Combat_Effective_Resistance's hero test (131:0x9905A..0x990A4). The
// hero record is read only for a hero.
static int record_hero_charmed(const Rec__UNITS *unit,const Rec_s_HERO *hero){
  // ENGINE-CLAIM[heroCharmedResistance]
  // PROVENANCE[heroCharmedResistance]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:74ef0dc0feb25f1dee8657e4
  return unit->Hero_Slot>HERO_SLOT_NONE                                        // 131:0x9905A
    &&(hero->abilities&HA_CHARMED)!=0;                                         // 131:0x9905C..0x990A4
}
// The `_HEROES2` record of the engine state's unit whose persistent record is `unit`: its owner's
// record of its type where it is a hero, else none.
static const Rec_s_HERO *record_hero(EngineState *g,const Rec__UNITS *unit){
  return unit->Hero_Slot>HERO_SLOT_NONE?engine_hero_record(g,unit->owner_idx,unit->type):0;
}

// Combat_Effective_Resistance(target, magic_realm) -- combat.c:2585 [R6.2d], of the battle record
// `target`, whose persistent record is `unit` and hero record `hero` (record_hero_charmed), which
// calls the routine above. The engine passes the target by value; nothing here writes it.
static int64_t Combat_Effective_Resistance_Record(const Rec_BATTLE_UNIT *target,
                                                  const Rec__UNITS *unit,const Rec_s_HERO *hero,
                                                  int64_t magic_realm){
  uint32_t enchantments=record_merged_enchantments(unit,target);              // 131:0x99015..0x99039
  return Combat_Effective_Resistance(target->resist,target->Attribs_1,enchantments,
    record_hero_charmed(unit,hero),(int)magic_realm);                          // 131:0x99146
}
