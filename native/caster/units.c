// The unit-creation routines of Caster.exe's `Units` unit, ported on the engine state's records:
// `NewUnit` (Reference docs/Caster binary/F273.1e.reconstruction.md, its opening and nonhero
// tail; F854.1.evidence.md, its hero-template branch), `Newunitfromcity` and `UnitEXPToLevel`
// (F854.1.evidence.md), `Iscombat` (F273.1e) and `RecalculateUnit` (F346.evidence.md), which call
// `RecalculateUnits` (native/caster/recalculate.c). Every
// record index is the engine's, range-checked by the record accessors (native/caster/translate.c).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Combat@Iscombat` ($005B9C54..$005B9C6A): combat is active while the combat plane cell is not
// -1 ($005B9C5D).
static int Iscombat(const CasterEngineState *g){
  return g->Vars.CombatPlane!=-1;
}

// `@Units@RecalculateUnit(u)` ($005A8BD8..$005A8C6B, F346.evidence.md): RecalculateUnits(False,
// BaseUnits[u].plane, overlandx, overlandy) ($005A8C63).
static void RecalculateUnit(CasterEngineState *g,int64_t u){
  const Rec_BaseUnits *b=base_unit(g,u);
  RecalculateUnits(g,0,b->plane,b->overlandx,b->overlandy);
}

// `@Units@UnitEXPToLevel(u)` ($005A7F30..$005A8084): the level the unit's experience reaches in
// `@Vars@ExpToLevel`, at most `@Vars@Maxlevel`, for a unit that is no hero at most
// `@Vars@MaxNormalLevel`, and 1 for a Fantastic unit. Every read and the write are on BaseUnits.
static void UnitEXPToLevel(CasterEngineState *g,int64_t u){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,u);
  int64_t i=1;                                                  // $005A7F39
  while(i<VAR_MAXLEVEL){                                        // $005A7F54
    if(i+1<1||i+1>20)HALT("UnitEXPToLevel: ExpToLevel[i+1] is outside its [1..20].");
    if(!(VAR_EXPTOLEVEL[i]<=b->experience))break;               // $005A7F78, $005A7FA9
    i++;                                                        // $005A7F42
  }
  if(i>VAR_MAXLEVEL)i=VAR_MAXLEVEL;                             // $005A7FB4, $005A7FC0
  if(!b->ishero&&i>VAR_MAXNORMALLEVEL)i=VAR_MAXNORMALLEVEL;     // $005A7FE7, $005A7FF8, $005A8004
  if(b->Fantastic)i=1;                                          // $005A802B, $005A8035
  if(i<-128||i>127)HALT("UnitEXPToLevel: the level fails its shortint range check.");
  PUT(b,level,i,CAUSE_UNIT_LEVEL,0x005A8079);
}

// Whether template row `t` (`@Vars@Unittable[t]`) is the one the card's own section states,
// which the engine state's `Unittable` holds (native/caster/init.c).
static int stated_template(const CasterEngineState *g,int64_t t){
  return g->Unittable.head.family==RECORD_Unittable&&g->Unittable.head.instance==t;
}
_Static_assert(sizeof(Rec_Unittable)==sizeof(Rec_BaseUnits),
  "Unittable and BaseUnits are both whole unitT records, member for member");

// The value template row `t` (`@Vars@Unittable[t]`) holds in the BaseUnits field `field`'s
// element `element`: the stated row's member (stated_template), else the shipped row's listed
// value, or 0 (CASTER_NATIVE_UNIT_TEMPLATES).
static int64_t template_value(const CasterEngineState *g,int64_t t,int32_t field,int32_t element){
  if(stated_template(g,t)){
    const RecordField *f=&RECORD_FIELDS[field];
    if(f->family!=RECORD_BaseUnits)HALT("template_value: the field is no BaseUnits field.");
    return record_load((const unsigned char *)&g->Unittable+f->offset+element*f->bytes,f);
  }
  if(t<0||t>=UNIT_TEMPLATE_ROWS)HALT("Unittable: no template row of that index is loaded.");
  for(int32_t k=UNIT_TEMPLATE_START[t];k<UNIT_TEMPLATE_START[t+1];k++)
    if(UNIT_TEMPLATE_ENTRIES[k].field==field&&UNIT_TEMPLATE_ENTRIES[k].element==element)
      return UNIT_TEMPLATE_ENTRIES[k].value;
  return 0;
}

// `@Units@NewUnit(t, owner, plane, x, y)` ($00596848..$00596D63): a new unit slot, the whole
// template t copied into it, its owner, plane, square and type; for a hero template the
// hero-template branch; `incombat` in combat; and the recalculation.
static void NewUnit(CasterEngineState *g,int64_t t,int64_t owner,int64_t plane,int64_t x,
                    int64_t y){
  ROUTINE();
  if(g->GD.Maxunits==INT32_MAX)HALT("NewUnit: Inc(Maxunits) overflows (IntOver, $00596868).");
  PUT(&g->GD,Maxunits,g->GD.Maxunits+1,CAUSE_UNIT_CREATION,0x0059685F);
  if(t<0||t>400)HALT("NewUnit: the template index fails its 0..400 check ($00596877).");
  if(t>=UNIT_TEMPLATE_ROWS&&!stated_template(g,t))
    HALT("NewUnit: no template row of that index is loaded.");
  int64_t u=g->GD.Maxunits;
  if(u<1||u>40000)HALT("NewUnit: Maxunits fails its 1..40000 check ($005968A4).");
  Rec_BaseUnits *b=base_unit(g,u);
  // BaseUnits[Maxunits] := Templates^[t], 481 dwords ($005968CC): every member, the template's
  // value or 0.
  for(int32_t f=0;f<RECORD_FIELD_COUNT;f++){
    const RecordField *field=&RECORD_FIELDS[f];
    if(field->family!=RECORD_BaseUnits)continue;
    for(int32_t e=0;e<(field->count?field->count:1);e++)
      record_put(&b->head,f,field->count?e:RECORD_NO_INDEX,template_value(g,t,f,e),__func__,
        0x005968CC,0,CAUSE_UNIT_TEMPLATE);
  }
  if(owner<-128||owner>127)HALT("NewUnit: owner fails its shortint range check ($0059690B).");
  PUT(b,owner,owner,CAUSE_UNIT_CREATION,0x00596913);
  PUT(b,plane,plane,CAUSE_UNIT_CREATION,0x00596949);
  PUT(b,overlandx,x,CAUSE_UNIT_CREATION,0x0059697F);
  PUT(b,overlandy,y,CAUSE_UNIT_CREATION,0x005969B5);
  if(t>32767)HALT("NewUnit: t fails its smallint range check ($005969F9).");
  PUT(b,unittype,t,CAUSE_UNIT_CREATION,0x00596A04);
  // The fresh source-table test of the template's `ishero` byte ($00596A2E).
  if(template_value(g,t,RECORD_FIELD(b,ishero),0)!=0)
    NOT_PORTED("NewUnit's hero-template branch ($00596A3C..$00596D09)");
  if(Iscombat(g))PUT(b,incombat,1,CAUSE_UNIT_CREATION,0x00596D3E);  // $00596D09, $00596D3E
  RecalculateUnits(g,Iscombat(g),plane,x,y);                         // $00596D4A, $00596D55
}

// `@Units@Newunitfromcity(c, t, newgame)` ($00596D64..$00597182): the unit city c builds, its
// rally point, the city's `CreateUnit` script, its level from its experience and its
// recalculation.
static void Newunitfromcity(CasterEngineState *g,int64_t c,int64_t t,int newgame){
  ROUTINE();
  (void)newgame;
  Rec_Cities *city=city_record(g,c);
  if(t==44)                                                     // $00596D74
    NOT_PORTED("Newunitfromcity's settler branch, CreateSettler ($00596E3D..$00596FF9)");
  NewUnit(g,t,city->Owner,city->plane,city->x,city->y);         // $00596E33
  int64_t u=g->GD.Maxunits;
  Rec_BaseUnits *b=base_unit(g,u);
  if(city->RallyX!=-1){                                         // $0059701D
    PUT(b,overlandcommand,3,CAUSE_RALLY_POINT,0x00597058);
    PUT(b,overlandtox,city->RallyX,CAUSE_RALLY_POINT,0x005970BA);
    PUT(b,overlandtoy,city->RallyY,CAUSE_RALLY_POINT,0x0059711B);
  }
  CreateUnit_CAS(g,c,u);                                        // $0059712F..$00597158
  UnitEXPToLevel(g,u);                                          // $00597168
  RecalculateUnit(g,u);                                         // $00597178
}
