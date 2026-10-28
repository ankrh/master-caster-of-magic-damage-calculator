// Translation: the engine state one card's preparation starts from, stated from its packed
// preparation input. JavaScript translates the card and decides what is supported, and packs the
// input (CasterPreparation, casterPreparationInput in Calculator/caster_translate.js); this
// states every record of the engine state from it, each with its source, through the recorder.
// The translation conventions each statement follows are listed in Calculator/caster_translate.js.
// The records are the engine state's (CasterEngineState), each the instance of its family its
// index names; JavaScript reads them at native_prep_state.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

static CasterPreparation prep_input;
static CasterEngineState prep_state;

__attribute__((export_name("native_prep_input")))
int32_t native_prep_input(void){return (int32_t)(uintptr_t)&prep_input;}
__attribute__((export_name("native_prep_state")))
int32_t native_prep_state(void){return (int32_t)(uintptr_t)&prep_state;}

// --- The records ---

// `GD.BaseUnits[u]` and `GD.Units[u]`: the engine state holds units 1 and 2, the two cards'.
// Another index halts: no record of it is stated.
static Rec_BaseUnits *base_unit(CasterEngineState *g,int64_t u){
  if(u<1||u>2)HALT("GD.BaseUnits: no stated record of that index.");
  return &g->BaseUnits[u-1];
}
static Rec_Units *calc_unit(CasterEngineState *g,int64_t u){
  if(u<1||u>2)HALT("GD.Units: no stated record of that index.");
  return &g->Units[u-1];
}
// `GD.Cities[c]`: the engine state holds city 1, the stated one.
static Rec_Cities *city_record(CasterEngineState *g,int64_t c){
  if(c!=1)HALT("GD.Cities: no stated record of that index.");
  return &g->Cities;
}
// `GD.Wizards[w]`: the engine state holds players 0 and 1, the two cards' sides.
static Rec_Wizards *wizard_record(CasterEngineState *g,int64_t w){
  if(w<0||w>=(int64_t)(sizeof g->Wizards/sizeof g->Wizards[0]))
    HALT("GD.Wizards: no stated record of that player.");
  return &g->Wizards[w];
}
// `[$00709BF4]^[j]`, the aura table's entry j, `array[1..10000]` ($005973DB): the engine state
// holds entries 1..CASTER_AURA_ENTRIES.
static Rec_Aura *aura_entry(CasterEngineState *g,int64_t j){
  if(j<1||j>10000)HALT("The aura table: the entry is outside its declared [1..10000].");
  if(j>CASTER_AURA_ENTRIES)HALT("The aura table: the engine state holds no entry of that index.");
  return &g->Aura[j-1];
}
// The instance of the tile (p, x, y) in the families Map, TileCityCount and NodeAuraOn.
static int32_t tile_instance(int64_t p,int64_t x,int64_t y){
  if(p<1||p>2||x<1||x>200||y<1||y>200)
    HALT("GD.Map: the tile is outside the declared [1..2, 1..200, 1..200].");
  return (int32_t)(p*40000+x*200+y);
}
// `GD.Map[p, x, y]`, `@Vars@TileCityCount[p, x, y]` and `@Vars@NodeAuraOn[p, x, y]`: a stated
// tile's records, or for any other tile the zeroed tile the translation states the map as
// (caster_translate.js, conventions).
static const Rec_Map unstated_tile;
static const Rec_TileCityCount unstated_tile_count;
static const Rec_NodeAuraOn unstated_node_aura;
static const Rec_Map *map_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  int32_t instance=tile_instance(p,x,y);
  for(int32_t k=0;k<g->tile_count;k++)if(g->Map[k].head.instance==instance)return &g->Map[k];
  return &unstated_tile;
}
static const Rec_TileCityCount *tile_city_count(const CasterEngineState *g,int64_t p,int64_t x,
                                                int64_t y){
  int32_t instance=tile_instance(p,x,y);
  for(int32_t k=0;k<g->tile_count;k++)
    if(g->TileCityCount[k].head.instance==instance)return &g->TileCityCount[k];
  return &unstated_tile_count;
}
static const Rec_NodeAuraOn *node_aura_on(const CasterEngineState *g,int64_t p,int64_t x,
                                          int64_t y){
  int32_t instance=tile_instance(p,x,y);
  for(int32_t k=0;k<g->tile_count;k++)
    if(g->NodeAuraOn[k].head.instance==instance)return &g->NodeAuraOn[k];
  return &unstated_node_aura;
}
// `@Vars@CityOn[p, x, y]` and `@Vars@NodeOn[p, x, y]`: the zeroed map's 0, no city and no node, on
// every tile but the stated city's own, whose `CityOn` the translation does not state.
static int64_t city_on_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  (void)tile_instance(p,x,y);
  if(g->Cities.plane==p&&g->Cities.x==x&&g->Cities.y==y)
    SUPPORT_GAP("CityOn: the tile of the city that built the unit, which the translation does "
      "not state as a combat city.");
  return 0;
}
// `nodeontile` reads `NodeOn` with no index check (F459.6.evidence.md T4), and `RecalculateUnits`
// reads it on the combat square's cells outside combat too, where they hold -1 and its result is
// unused ($0059DF6D): such a read is answered 0.
static int64_t node_on_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  if(g->Vars.CombatPlane!=-1)(void)tile_instance(p,x,y);
  return 0;
}

// --- The statements ---

// The square a unit no city built is created on and the combat is fought on
// (Calculator/caster_translate.js, conventions).
#define UNCITIED_PLANE 1
#define UNCITIED_X 10
#define UNCITIED_Y 10
// MASTER.CAS's `LTOCean` and `LTGrassland`.
#define LAND_TYPE_OCEAN 0
#define LAND_TYPE_GRASSLAND 4

// A source naming the card `card` (0 for a, 1 for b): `card a:<rest>` or `card b:<rest>`.
#define CARD_SOURCE(card,rest) ((card)?"card b:" rest:"card a:" rest)

// The engine state the card's preparation starts from: every record zeroed, then the statements
// below.
static void engine_state_new(CasterEngineState *g,const CasterPreparation *in){
  RECORD_INIT(&g->GD,0);
  RECORD_INIT(&g->Vars,0);
  RECORD_INIT(&g->CD,0);
  // No template row is the card's own until its section is loaded (native/caster/init.c).
  __builtin_memset(&g->Unittable,0,sizeof g->Unittable);
  for(int u=1;u<=2;u++){RECORD_INIT(&g->BaseUnits[u-1],u);RECORD_INIT(&g->Units[u-1],u);}
  RECORD_INIT(&g->Cities,1);
  for(int w=0;w<(int)(sizeof g->Wizards/sizeof g->Wizards[0]);w++)RECORD_INIT(&g->Wizards[w],w);
  for(int j=1;j<=CASTER_AURA_ENTRIES;j++)RECORD_INIT(&g->Aura[j-1],j);
  g->tile_count=0;
  if(in->card>1)HALT("The preparation input names no card.");
  // The units before the card's: card a's unit is unit 1 and card b's unit 2, so the units
  // created before it are the card's index (conventions).
  PUT_STATED(&g->GD,Maxunits,in->card,CAUSE_CONVENTION,
    in->card?"convention:card b's unit is unit 2":"convention:card a's unit is unit 1");
  // The players are the cards' sides, 0 and 1 (conventions).
  PUT_STATED(&g->GD,Maxwizards,1,CAUSE_CONVENTION,"convention:the players are the cards' sides");
  // The unit is created outside combat: the combat square's cells hold SetOutsideCombat's -1
  // ($005B9B37, $005B9B42, $005B9B4D), which Iscombat ($005B9C54) reads as no combat.
  PUT_STATED(&g->Vars,CombatX,-1,CAUSE_CONVENTION,"convention:the unit is created outside combat");
  PUT_STATED(&g->Vars,CombatY,-1,CAUSE_CONVENTION,"convention:the unit is created outside combat");
  PUT_STATED(&g->Vars,CombatPlane,-1,CAUSE_CONVENTION,
    "convention:the unit is created outside combat");
  // Each side's wizard: the retorts and global enchantments the card and the globals state.
  for(int w=0;w<(int)(sizeof g->Wizards/sizeof g->Wizards[0]);w++){
    for(int k=0;k<18;k++)if(in->retorts[w*18+k])
      PUT_STATED_AT(&g->Wizards[w],Retorts,k,1,CAUSE_CARD,"card:retort");
    for(int k=0;k<100;k++)if(in->globals[w*100+k])
      PUT_STATED_AT(&g->Wizards[w],GlobalEnchantments,k,1,CAUSE_CARD,"card:global enchantment");
  }
  if(!in->city){
    // The unit no city built stands on the combat square, whose land type states water where
    // the card states it and land otherwise (CLAUDE.md, *Rulings*: with no stated city, either
    // unit's Sailing states water; without it the terrain selects no special rule): Ocean, else
    // Grassland (conventions).
    int32_t instance=tile_instance(UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);
    RECORD_INIT(&g->Map[0],instance);
    RECORD_INIT(&g->TileCityCount[0],instance);
    RECORD_INIT(&g->NodeAuraOn[0],instance);
    g->tile_count=1;
    PUT_STATED(&g->Map[0],LandType,in->water?LAND_TYPE_OCEAN:LAND_TYPE_GRASSLAND,CAUSE_RULING,
      in->water?"ruling:a card's Sailing states water":"ruling:the terrain selects no special rule");
    return;
  }
  // The city that built the unit, Cities[1], and the map around it.
  Rec_Cities *c=&g->Cities;
  PUT_STATED(c,Race,in->city_race,CAUSE_RULING,"ruling:the city that built the unit");
  PUT_STATED(c,Owner,in->city_owner,CAUSE_RULING,"ruling:the city that built the unit");
  PUT_STATED(c,plane,in->city_plane,CAUSE_RULING,"ruling:the city that built the unit");
  PUT_STATED(c,x,in->city_x,CAUSE_RULING,"ruling:the city that built the unit");
  PUT_STATED(c,y,in->city_y,CAUSE_RULING,"ruling:the city that built the unit");
  // No rally point: @City@EmptyCitySlot's -1, which Newunitfromcity tests ($0059701D).
  PUT_STATED(c,RallyX,-1,CAUSE_CONVENTION,"convention:the city has no rally point");
  PUT_STATED(c,RallyY,-1,CAUSE_CONVENTION,"convention:the city has no rally point");
  // Every enchantment absent, -1, as @City@EmptyCitySlot leaves it, but the stated ones.
  for(int k=0;k<CASTER_CITY_ENCHANTMENTS;k++)
    PUT_STATED_AT(c,Enchantments,k,-1,CAUSE_CONVENTION,"convention:no other city enchantment");
  if(in->building_count>CASTER_CITY_BUILDINGS||in->enchantment_count>CASTER_CITY_ENCHANTMENTS
     ||in->tile_count>CASTER_STATED_TILES)HALT("The preparation input's city lists overrun.");
  for(int k=0;k<in->building_count;k++){
    if(in->buildings[k]<1||in->buildings[k]>CASTER_CITY_BUILDINGS)
      HALT("The preparation input names no building of the city.");
    PUT_STATED_AT(c,Buildings,in->buildings[k]-1,1,CAUSE_RULING,"ruling:the city's buildings");
  }
  for(int k=0;k<in->enchantment_count;k++){
    if(in->enchantments[k]<1||in->enchantments[k]>CASTER_CITY_ENCHANTMENTS)
      HALT("The preparation input names no enchantment of the city.");
    PUT_STATED_AT(c,Enchantments,in->enchantments[k]-1,in->enchantment_values[k],CAUSE_RULING,
      "ruling:the city's enchantments");
  }
  PUT_STATED_AT(&g->GD,PlaneSizeX,in->city_plane-1,in->plane_size_x,CAUSE_CONVENTION,
    "convention:the city's plane");
  PUT_STATED_AT(&g->GD,PlaneSizeY,in->city_plane-1,in->plane_size_y,CAUSE_CONVENTION,
    "convention:the city's plane");
  for(int k=0;k<in->tile_count;k++){
    const CasterTile *t=&in->tiles[k];
    int32_t instance=tile_instance(t->plane,t->x,t->y);
    for(int j=0;j<k;j++)if(g->Map[j].head.instance==instance)
      HALT("The preparation input states a tile twice.");
    RECORD_INIT(&g->Map[k],instance);
    RECORD_INIT(&g->TileCityCount[k],instance);
    RECORD_INIT(&g->NodeAuraOn[k],instance);
    g->tile_count=k+1;
    PUT_STATED(&g->Map[k],OreType,t->ore,CAUSE_RULING,"ruling:the ore near the city");
    PUT_STATED(&g->Map[k],Corruption,t->corrupted,CAUSE_RULING,"ruling:the ore near the city");
    PUT_STATED(&g->TileCityCount[k],count,t->city_count,CAUSE_RULING,
      "ruling:the ore near the city");
  }
}
