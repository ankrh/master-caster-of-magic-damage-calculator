// The script interpreter's statement and function arms the ported scripts reach, each a compiled
// routine of its own, shared by both versions' scripts (one executable): the function arms
// (F854.3c.evidence.md) and the SETENCHANTMENTFLAG, SETSTAT (F854.3a.evidence.md) and
// SETCOMBATENCHANTMENTFLAG (F464.2.evidence.md) arms. Each version's scripts are its own file,
// scripts_com2.c or scripts_warlord.c.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// --- The function arms (`@Scripts@EvaluateExpression`, F854.3c) ---

// `RETORT(w, k)` ($005843CF): 0 for player 15, else whether `Wizards[w].Retorts[k]` is nonzero.
static int64_t script_RETORT(CasterEngineState *g,int64_t w,int64_t k){
  if(w==15)return 0;                                            // $005843F5
  if(k<1||k>18)HALT("RETORT: the retort index reads past Retorts[1..18].");
  return wizard_record(g,w)->Retorts[k-1]!=0;                   // $0058441C
}
// `HASGLOBAL(w, k)` ($00584CBF): 0 for player 15, else whether `Wizards[w].GlobalEnchantments[k]`
// is nonzero.
static int64_t script_HASGLOBAL(CasterEngineState *g,int64_t w,int64_t k){
  if(w==15)return 0;                                            // $00584CE5
  if(k<1||k>100)HALT("HASGLOBAL: the index reads past GlobalEnchantments[1..100].");
  return wizard_record(g,w)->GlobalEnchantments[k-1]!=0;        // $00584D0C
}
// `ISBUILT(c, k)` ($005877A5): whether `Cities[c].Buildings[k]` is at least 1, signed.
static int64_t script_ISBUILT(CasterEngineState *g,int64_t c,int64_t k){
  if(k<1||k>100)HALT("ISBUILT: the index reads past Buildings[1..100].");
  return city_record(g,c)->Buildings[k-1]>=1;                   // $005877E5
}
// `CITYENCHANT(c, k)` ($00587809): `Cities[c].Enchantments[k]`, sign-extended.
static int64_t script_CITYENCHANT(CasterEngineState *g,int64_t c,int64_t k){
  if(k<1||k>100)HALT("CITYENCHANT: the index reads past Enchantments[1..100].");
  return city_record(g,c)->Enchantments[k-1];                   // $00587849
}
// `CITYOWNER(c)` ($005878CF) and `CITYRACE(c)` ($00587985).
static int64_t script_CITYOWNER(CasterEngineState *g,int64_t c){
  return city_record(g,c)->Owner;                               // $005878EB
}
static int64_t script_CITYRACE(CasterEngineState *g,int64_t c){
  return city_record(g,c)->Race;                                // $005879A1
}

// `@Game@incityrange(x, y)` ($005F8184): within 2 on each axis, the four corners excluded.
static int incityrange(int64_t x,int64_t y){
  int result=1;                                                 // $005F8190
  if(x>2||x<-2)result=0;                                        // $005F81A0
  if(y>2||y<-2)result=0;                                        // $005F81B0
  if((x<0?-x:x)==2&&(y<0?-y:y)==2)result=0;                     // $005F81DC
  return result;
}
// `@Map@EffectiveXCoord(plane, x)` ($005D948C): x wrapped into 1..PlaneSizeX[plane] where the
// plane's size is positive.
static int64_t EffectiveXCoord(const CasterEngineState *g,int64_t plane,int64_t x){
  if(plane<1||plane>2)HALT("EffectiveXCoord: the plane reads past PlaneSizeX[1..2].");
  int64_t sx=g->GD.PlaneSizeX[plane-1];                         // $005D9492
  if(sx>0){                                                     // $005D949D
    while(x<1)x+=sx;                                            // $005D94A7
    while(x>sx)x-=sx;                                           // $005D94B7
  }
  return x;
}
// `@Map@GetOreAtCity(plane, x, y, oretype)` ($005DB7E4): over the 21 tiles in city range, 2 for
// each uncorrupted tile of the ore that fewer than 2 cities count, and 1 for each other.
static int64_t GetOreAtTile(const CasterEngineState *g,int64_t plane,int64_t x,int64_t y,
                            int64_t oretype){
  if(plane<1||plane>2)HALT("GetOreAtCity: the plane reads past PlaneSizeY[1..2].");
  int64_t result=0;                                             // $005DB7F7
  for(int64_t dx=-2;dx<=2;dx++)for(int64_t dy=-2;dy<=2;dy++){   // $005DB7FA..$005DB967
    if(!incityrange(dx,dy))continue;                            // $005DB808
    if(y+dy<=0||y+dy>g->GD.PlaneSizeY[plane-1])continue;        // $005DB823, $005DB839
    int64_t xx=EffectiveXCoord(g,plane,x+dx);                   // $005DB84D
    const Rec_Map *tile=map_tile(g,plane,xx,y+dy);
    if(tile->OreType!=oretype)continue;                         // $005DB898
    if(tile->Corruption)continue;                               // $005DB8F5
    if(tile_city_count(g,plane,xx,y+dy)->count<2)result++;      // $005DB941, $005DB943
    result++;                                                   // $005DB94E
  }
  return result;
}
// `OREINRANGE(c, ore)` ($00587902), through `@Map@GetOreAtCity(city, oretype)` ($005DBB48).
static int64_t script_OREINRANGE(CasterEngineState *g,int64_t c,int64_t ore){
  const Rec_Cities *city=city_record(g,c);
  return GetOreAtTile(g,city->plane,city->x,city->y,ore);       // $005DBB73
}

// --- The statement arms (`@Scripts@Run`, F854.3a) ---

// SETENCHANTMENTFLAG u, f, b, v (E20, $0058B804..$0058B983): `ord(v <> 0)` into
// `BaseUnits[u].EnchantmentFlags[f]` when b = 1, else into `Units[u].EnchantmentFlags[f]`.
static void Run_SETENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t b,
                                   int64_t v){
  ROUTINE();
  if(f<1||f>100)HALT("SETENCHANTMENTFLAG: the flag is outside EnchantmentFlags[1..100].");
  if(b==1)PUT_AT(base_unit(g,u),EnchantmentFlags,f-1,v!=0,CAUSE_CITY_PRODUCTION,0x0058B8EC);
  else NOT_PORTED("SETENCHANTMENTFLAG's Units arm ($0058B804..$0058B983)");
}
// SETSTAT u, 26, b, v (E21, E22, $0058DD93..$0058DE88): when b = 1, `BaseUnits[u].level := v`,
// then `BaseUnits[u].experience := ExpToLevel[v]`. CreateUnit.CAS sets no other stat.
static void Run_SETSTAT(CasterEngineState *g,int64_t u,int64_t stat,int64_t b,int64_t v){
  ROUTINE();
  if(stat!=26)NOT_PORTED("SETSTAT for a stat other than 26 ($0058CCB0..$0058CD24)");
  if(b!=1)NOT_PORTED("SETSTAT 26's Units arm ($0058DD93..$0058DE88)");
  Rec_BaseUnits *rec=base_unit(g,u);
  if(v<-128||v>127)HALT("SETSTAT: the level fails its shortint range check.");
  PUT(rec,level,v,CAUSE_CITY_PRODUCTION,0x0058DDD7);
  if(v<1||v>20)HALT("SETSTAT: ExpToLevel[v] is outside its [1..20].");
  PUT(rec,experience,VAR_EXPTOLEVEL[v-1],CAUSE_CITY_PRODUCTION,0x0058DE32);
}
// SETCOMBATENCHANTMENTFLAG u, f, b, v ($0058B506..$0058B685, F464.2.evidence.md): `ord(v <> 0)`
// into `BaseUnits[u].CombatEnchantmentFlags[f]` when b = 1, else into
// `Units[u].CombatEnchantmentFlags[f]`. `cause` is the script's.
static void Run_SETCOMBATENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t b,
                                         int64_t v,int32_t cause){
  ROUTINE();
  if(f<1||f>100)HALT("SETCOMBATENCHANTMENTFLAG: the flag is outside CombatEnchantmentFlags[1..100].");
  if(b==1){
    if(v==0)PUT_AT(base_unit(g,u),CombatEnchantmentFlags,f-1,0,cause,0x0058B5AB);
    else PUT_AT(base_unit(g,u),CombatEnchantmentFlags,f-1,1,cause,0x0058B5EE);
  }else{
    if(v==0)PUT_AT(calc_unit(g,u),CombatEnchantmentFlags,f-1,0,cause,0x0058B635);
    else PUT_AT(calc_unit(g,u),CombatEnchantmentFlags,f-1,1,cause,0x0058B678);
  }
}
// APPLYCHAOSCHANNEL u.
static void Run_APPLYCHAOSCHANNEL(CasterEngineState *g,int64_t u){
  (void)g;(void)u;
  NOT_PORTED("the script statement APPLYCHAOSCHANNEL");
}
