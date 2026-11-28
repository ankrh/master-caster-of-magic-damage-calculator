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
// `GD.Cities[c]`: the engine state holds cities 1 and 2, the city that built the unit and the
// combat city, each where it is stated (its `plane` is not 0).
static Rec_Cities *city_record(CasterEngineState *g,int64_t c){
  if(c<1||c>2||g->Cities[c-1].plane==0)HALT("GD.Cities: no stated record of that index.");
  return &g->Cities[c-1];
}
// `GD.Wizards[w]`: the engine state holds players 0..13, `GD.Wizards[0..13]`.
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
// every tile but the stated cities' own, each of which holds its city's index, as
// `@Map@RefreshCityNodeLairStatus` stores it: the combat city's tile 2, and the tile of the city
// that built the unit 1, which a recalculation of the unit before it leaves the city reads
// (`UnitCalcPre.CAS`'s `C`, native/caster/scripts_warlord.c).
static int64_t city_on_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  (void)tile_instance(p,x,y);
  const Rec_Cities *combat=&g->Cities[1];
  if(combat->plane!=0&&combat->plane==p&&combat->x==x&&combat->y==y)return 2;
  const Rec_Cities *built=&g->Cities[0];
  if(built->plane!=0&&built->plane==p&&built->x==x&&built->y==y)return 1;
  return 0;
}
// `nodeontile` reads `NodeOn` with no index check (F459.6.evidence.md T4), and `RecalculateUnits`
// reads it on the combat square's cells outside combat too, where they hold -1 and its result is
// unused ($0059DF6D): such a read is answered 0.
static int64_t node_on_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  if(g->Vars.CombatPlane!=-1)(void)tile_instance(p,x,y);
  return 0;
}
// `@Map@lairontile(p, x, y)` (F459.6.evidence.md T2, its call at $0053F81F): the stated map holds
// no lair (Calculator/caster_translate.js, conventions).
static int64_t lair_on_tile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  (void)g;(void)tile_instance(p,x,y);
  return 0;
}

// --- The statements ---

// The combat square, on which a unit no city built is created and to which a unit the stated city
// built has moved (Calculator/caster_translate.js, conventions).
#define COMBAT_PLANE 1
#define COMBAT_X 10
#define COMBAT_Y 10

// `@Map@NofUnitsOn[p, x, y]` and `UnitsOnTile[p, x, y, k]`, the tile unit lists
// `@Map@RefreshUnitsOnMapStatus` keeps (`Reference docs/Caster binary/F928.evidence.md` T9, T10):
// the combat square holds the two cards' units, units 1 and 2 in index order (CLAUDE.md, *Rulings*:
// a Warlord script's loop over the units on the combat tile visits the two cards' units, which
// stand on the combat tile), the other card's slot dead (engine_state_new); no other tile's lists
// are stated. The unit at position k of the list is its unit index.
static int64_t tile_unit_count(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  (void)g;
  if(p<1||p>2)SUPPORT_GAP("NofUnitsOn: a plane outside [1..2] reads the tile array before it, "
    "which the engine state does not hold (F928.evidence.md, *Findings*).");
  (void)tile_instance(p,x,y);
  if(p==COMBAT_PLANE&&x==COMBAT_X&&y==COMBAT_Y)return 2;
  SUPPORT_GAP("NofUnitsOn: no unit list of a tile but the combat square's is stated.");
}
static int64_t tile_unit(const CasterEngineState *g,int64_t p,int64_t x,int64_t y,int64_t k){
  const int64_t n=tile_unit_count(g,p,x,y);
  if(k<1||k>n)HALT("UnitsOnTile: the position is outside the tile's stated list.");
  return k;
}
// MASTER.CAS's `LTOCean` and `LTGrassland`.
#define LAND_TYPE_OCEAN 0
#define LAND_TYPE_GRASSLAND 4
// The combat-map kinds of square (MASTER.CAS `CT…`) 1..12, a bit per kind: every kind a rewrite's
// test of a square accepts (UnitCalc_CAS, native/caster/scripts_warlord.c).
#define CITY_SQUARE_ANY_KIND 0x1FFEu

// A source naming the card `card` (0 for a, 1 for b): `card a:<rest>` or `card b:<rest>`.
#define CARD_SOURCE(card,rest) ((card)?"card b:" rest:"card a:" rest)

// MASTER.CAS's `BCityWalls`.
#define BUILDING_CITY_WALLS 37
// MASTER.CAS's `HosHostile` and `TSNone`.
#define HOSTILITY_HOSTILE 2
#define TREATY_NONE 0
// The population of the combat city (Calculator/caster_translate.js, conventions): the least that
// `CentralStructure` does not read as an outpost's ($0053F7E2, F459.6.evidence.md T2).
#define COMBAT_CITY_POPULATION 1000
// The population of the city that built the unit, in Warlord (Calculator/caster_translate.js,
// conventions).
#define CREATION_CITY_POPULATION 1000

// The combat city, `Cities[2]`, on the combat square (CLAUDE.md, *Rulings*: a city combat; the
// conventions in Calculator/caster_translate.js): the strategic defender's, with City Walls where
// the globals state walls, and each enchantment the globals state held by its owner or, for one
// another wizard casts on the city, by that wizard. In Warlord its race and its unrest
// (`Custom[CDUNREST]`, which `EcoUnrest.CAS` stores) are the globals'; in CoM2 no control states
// them, and they are not stated: a script's read of either is a support gap (script_CITYRACE,
// script_GETCITYDATA, native/caster/scripts.c). Damaged walls are stated after the combat
// starts (prepare_combat, native/caster/prepare.c).
static void state_combat_city(CasterEngineState *g,const CasterPreparation *in){
  Rec_Cities *c=&g->Cities[1];
  PUT_STATED(c,Owner,in->strategic_defender,CAUSE_RULING,
    "ruling:the city belongs to the strategic defender");
  PUT_STATED(c,plane,COMBAT_PLANE,CAUSE_RULING,"ruling:a city on the combat square");
  PUT_STATED(c,x,COMBAT_X,CAUSE_RULING,"ruling:a city on the combat square");
  PUT_STATED(c,y,COMBAT_Y,CAUSE_RULING,"ruling:a city on the combat square");
  PUT_STATED(c,Population,COMBAT_CITY_POPULATION,CAUSE_CONVENTION,
    "convention:the combat city is no outpost");
  if(in->city_walls>2)HALT("The preparation input names no City walls state.");
  if(in->city_walls)
    PUT_STATED_AT(c,Buildings,BUILDING_CITY_WALLS-1,1,CAUSE_GLOBALS,"globals:City walls");
  // Each enchantment's byte is its holder's player, -1 where the city lacks it: the strategic
  // defender's, the strategic attacker's, or a wizard's who owns neither card's side
  // (CASTER_CITY_ENCHANTMENT_GLOBALS, Calculator/caster_translate.js).
  for(int k=0;k<CASTER_CITY_ENCHANTMENTS;k++){
    const int holder=in->combat_city_enchantment_holders[k];
    if(holder<-1||holder>=CASTER_PLAYERS)
      HALT("The preparation input names no holder of a city enchantment.");
    if(holder<0)
      PUT_STATED_AT(c,Enchantments,k,-1,CAUSE_CONVENTION,"convention:no other city enchantment");
    else PUT_STATED_AT(c,Enchantments,k,holder,CAUSE_GLOBALS,
      holder==in->strategic_defender?"globals:the city's enchantments"
      :holder==1-in->strategic_defender?"globals:the strategic attacker's enchantment of the city"
      :"globals:a third wizard's enchantment of the city");
  }
  if(in->combat_city_building_count>CASTER_CITY_BUILDINGS)
    HALT("The preparation input's combat city buildings overrun.");
#if BUILD != WARLORD
  if(in->combat_city_building_count)
    HALT("The preparation input states a combat city building, which no CoM2 control states.");
#endif
  for(int k=0;k<in->combat_city_building_count;k++){
    const int b=in->combat_city_buildings[k];
    if(b<1||b>CASTER_CITY_BUILDINGS)HALT("The preparation input names no building of the city.");
    PUT_STATED_AT(c,Buildings,b-1,1,CAUSE_GLOBALS,"globals:the city's buildings");
  }
#if BUILD == WARLORD
  PUT_STATED(c,Race,in->combat_city_race,CAUSE_GLOBALS,"globals:City race");
  PUT_STATED_AT(c,Custom,CAS_CDUNREST-1,in->combat_city_unrest,CAUSE_GLOBALS,
    "globals:Gospel of Evangelism: city unrest");
#else
  if(in->combat_city_race||in->combat_city_unrest)
    HALT("The preparation input states a combat city's race or unrest, which no CoM2 control "
      "states.");
#endif
}

// The engine state the card's preparation starts from: every record zeroed, then the statements
// below.
static void engine_state_new(CasterEngineState *g,const CasterPreparation *in){
  RECORD_INIT(&g->GD,0);
  RECORD_INIT(&g->Vars,0);
  RECORD_INIT(&g->CD,0);
  // No template row is the card's own until its section is loaded (native/caster/init.c).
  __builtin_memset(&g->Unittable,0,sizeof g->Unittable);
  for(int u=1;u<=2;u++){RECORD_INIT(&g->BaseUnits[u-1],u);RECORD_INIT(&g->Units[u-1],u);}
  for(int c=1;c<=2;c++)RECORD_INIT(&g->Cities[c-1],c);
  for(int w=0;w<(int)(sizeof g->Wizards/sizeof g->Wizards[0]);w++)RECORD_INIT(&g->Wizards[w],w);
  for(int j=1;j<=CASTER_AURA_ENTRIES;j++)RECORD_INIT(&g->Aura[j-1],j);
  RECORD_INIT(&g->Master,0);
  g->tile_count=0;
  if(in->card>1)HALT("The preparation input names no card.");
  g->card=in->card;
  // The units before the card's: card a's unit is unit 1 and card b's unit 2, so the units
  // created before it are the card's index (conventions).
  PUT_STATED(&g->GD,Maxunits,in->card,CAUSE_CONVENTION,
    in->card?"convention:card b's unit is unit 2":"convention:card a's unit is unit 1");
  // The other card's slot holds no record of its unit (each card is prepared independently of
  // its opponent) and is dead, as a unit `Dealdamage` killed is ($005B44B5): every unit loop
  // skips it (conventions). Card a's slot in card b's preparation is a unit before card b's; card
  // b's in card a's lies above `Maxunits`, where only the combat square's unit list reaches it
  // (tile_unit_count).
  if(in->card)PUT_STATED(base_unit(g,1),dead,1,CAUSE_CONVENTION,
    "convention:card a's slot in card b's preparation is dead");
  else PUT_STATED(base_unit(g,2),dead,1,CAUSE_CONVENTION,
    "convention:card b's slot in card a's preparation is dead");
  // The players are the cards' sides, 0 and 1, and the other holders the globals state, players
  // 2 upward: `Maxwizards`, the highest player, is the highest that holds a stated retort, global
  // or city enchantment, and at least 1 (conventions).
  int64_t maxwizards=1;
  for(int w=2;w<CASTER_PLAYERS;w++){
    for(int k=0;k<18;k++)if(in->retorts[w*18+k])maxwizards=w;
    for(int k=0;k<100;k++)if(in->globals[w*100+k])maxwizards=w;
    for(int k=0;k<CASTER_CITY_ENCHANTMENTS;k++)
      if(in->combat_city_enchantment_holders[k]==w)maxwizards=w;
  }
  PUT_STATED(&g->GD,Maxwizards,maxwizards,CAUSE_CONVENTION,
    "convention:the players are the cards' sides and the holders the globals state");
  // The unit is created outside combat: the combat square's cells hold SetOutsideCombat's -1
  // ($005B9B37, $005B9B42, $005B9B4D), which Iscombat ($005B9C54) reads as no combat.
  PUT_STATED(&g->Vars,CombatX,-1,CAUSE_CONVENTION,"convention:the unit is created outside combat");
  PUT_STATED(&g->Vars,CombatY,-1,CAUSE_CONVENTION,"convention:the unit is created outside combat");
  PUT_STATED(&g->Vars,CombatPlane,-1,CAUSE_CONVENTION,
    "convention:the unit is created outside combat");
  // Each player's retorts and global enchantments: the cards' sides' from their cards' controls,
  // and the other holders' from the globals (Calculator/caster_translate.js).
  for(int w=0;w<CASTER_PLAYERS;w++){
    for(int k=0;k<18;k++)if(in->retorts[w*18+k])
      PUT_STATED_AT(&g->Wizards[w],Retorts,k,1,w<=1?CAUSE_CARD:CAUSE_GLOBALS,
        w==0?"card a:retort":w==1?"card b:retort":"globals:holders of a retort");
    for(int k=0;k<100;k++)if(in->globals[w*100+k])
      PUT_STATED_AT(&g->Wizards[w],GlobalEnchantments,k,1,w<=1?CAUSE_CARD:CAUSE_GLOBALS,
        w==0?"card a:global enchantment":w==1?"card b:global enchantment"
        :"globals:holders of a global enchantment");
  }
  // The strategic attacker's wizard is hostile to the strategic defender's and holds no treaty
  // with it (CLAUDE.md, *Rulings*): its `Diplomacy[defender]`, `Hostility` MASTER.CAS's
  // `HosHostile` and `Treaty` its `TSNone`, which `nonlaircombat` reads (native/caster/prepare.c).
  if(in->strategic_defender>1)HALT("The preparation input names no strategic defender.");
  Rec_Wizards *attacker=&g->Wizards[1-in->strategic_defender];
  if(in->strategic_defender){
    PUT_STATED(attacker,Diplomacy_1_Hostility,HOSTILITY_HOSTILE,CAUSE_RULING,
      "ruling:the strategic attacker is hostile to the strategic defender");
    PUT_STATED(attacker,Diplomacy_1_Treaty,TREATY_NONE,CAUSE_RULING,
      "ruling:the strategic attacker holds no treaty with the strategic defender");
  }else{
    PUT_STATED(attacker,Diplomacy_0_Hostility,HOSTILITY_HOSTILE,CAUSE_RULING,
      "ruling:the strategic attacker is hostile to the strategic defender");
    PUT_STATED(attacker,Diplomacy_0_Treaty,TREATY_NONE,CAUSE_RULING,
      "ruling:the strategic attacker holds no treaty with the strategic defender");
  }
  // The card's side's wizard's research and its `Custom` data, and the game options the globals
  // state (Calculator/caster_translate.js).
  for(int k=0;k<400;k++)if(in->research[k])
    PUT_STATED_AT(&g->Wizards[in->card],Spells,k,2,CAUSE_CARD,
      CARD_SOURCE(in->card,"the wizard's research"));
  for(int k=0;k<100;k++)if(in->wizard_data[k])
    PUT_STATED_AT(&g->Wizards[in->card],Custom,k,in->wizard_data[k],CAUSE_CARD,
      CARD_SOURCE(in->card,"the wizard's data"));
  for(int k=0;k<100;k++)if(in->options[k])
    PUT_STATED_AT(&g->GD,options,k,1,CAUSE_GLOBALS,"globals:game option");
#if BUILD == WARLORD
  // The master variables the ported scripts read (CLAUDE.md, *Rulings*: in Warlord the master
  // variables a script reads hold what their writers left): `OVERLANDACTIVEPLAYER`, the strategic
  // attacker's player, in whose overland turn the combat is fought; and `ETERNALNIGHTCOUNT`, the
  // count `OLSpell.CAS!GLOBALCOUNT!` makes over every player of the Eternal Night holders the
  // controls state.
  PUT_STATED(&g->Master,OVERLANDACTIVEPLAYER,1-in->strategic_defender,CAUSE_RULING,
    "ruling:the combat is fought in the strategic attacker's overland turn");
  int64_t eternal_night=0;
  for(int w=0;w<CASTER_PLAYERS;w++)if(in->globals[w*100+CAS_GEETERNALNIGHT-1])eternal_night++;
  PUT_STATED(&g->Master,ETERNALNIGHTCOUNT,eternal_night,CAUSE_RULING,
    "ruling:the holders of Eternal Night the controls state");
  // `TACTICALCOMBAT`, which `EnterCombat.CAS` raises, as the game's load leaves it: 0 (CLAUDE.md,
  // *Rulings*).
  PUT_STATED(&g->Master,TACTICALCOMBAT,0,CAUSE_RULING,
    "ruling:the last combat or the game's load left TACTICALCOMBAT 0");
  // `ICEAGECOUNT`, the count `OLSpell.CAS!GLOBALCOUNT!` makes of the Ice Age holders: no control
  // states Ice Age, so it is 0 (CLAUDE.md, *Rulings*: a count of an enchantment no control states).
  PUT_STATED(&g->Master,ICEAGECOUNT,0,CAUSE_RULING,
    "ruling:no control states an Ice Age holder");
  // `TIMESTOPCOUNT`, likewise the count of the Time Stop holders, which no control states (Time
  // Stop is not offered, CLAUDE.md, *Purpose and scope*).
  PUT_STATED(&g->Master,TIMESTOPCOUNT,0,CAUSE_RULING,
    "ruling:no control states a Time Stop holder");
  // `COMBATTURN`, `SNEAKATTACK`, `COMBATACTIVESIDE` and the combat-map switches, which
  // `EnterCombat.CAS` stores and `CombatEndTurn.CAS` advances, as the last combat or the game's
  // load left them: 0 (CLAUDE.md, *Rulings*; `EndofCombat.CAS~"MASTERVARSET COMBATTURN = 0;"`).
#define STATE_MASTER_ZERO(name) PUT_STATED(&g->Master,name,0,CAUSE_RULING,     "ruling:the last combat or the game's load left " #name " 0")
  STATE_MASTER_ZERO(COMBATTURN);STATE_MASTER_ZERO(SNEAKATTACK);STATE_MASTER_ZERO(COMBATACTIVESIDE);
  STATE_MASTER_ZERO(ROCKYHILLCOMBAT);STATE_MASTER_ZERO(SWAMPYRIVERCOMBAT);
  STATE_MASTER_ZERO(WETGRASSLANDCOMBAT);STATE_MASTER_ZERO(WETFORESTCOMBAT);
  STATE_MASTER_ZERO(ICYSEACOMBAT);STATE_MASTER_ZERO(ICYMOUNTAINCOMBAT);
  STATE_MASTER_ZERO(GREENVOLCANOCOMBAT);STATE_MASTER_ZERO(DEADLYVOLCANOCOMBAT);
  STATE_MASTER_ZERO(WINTERFOREST);STATE_MASTER_ZERO(CORRUPTTILECOMBAT);
  STATE_MASTER_ZERO(MOATCOMBAT);STATE_MASTER_ZERO(HILLFORTCOMBAT);STATE_MASTER_ZERO(BARAYCOMBAT);
#undef STATE_MASTER_ZERO
  // The cards' sides' wizards' home races, `StartingRace`, which `HOMERACE` reads: the card's own
  // and the other card's, a fixed setting from that card's control (CLAUDE.md, *Rulings*: in
  // Warlord a script's read of the other card's wizard); no other wizard's is stated
  // (script_HOMERACE, native/caster/scripts.c).
  PUT_STATED(&g->Wizards[in->card],StartingRace,in->home_race,CAUSE_CARD,
    CARD_SOURCE(in->card,"Home race"));
  PUT_STATED(&g->Wizards[1-in->card],StartingRace,in->other_home_race,CAUSE_CARD,
    CARD_SOURCE(1-in->card,"Home race"));
  g->home_races_stated=1;
#else
  if(in->home_race||in->other_home_race)
    HALT("The preparation input states a home race, which no CoM2 control states.");
  g->home_races_stated=0;
#endif
  // The events under way: `GD.Events[k].startturn`, the turn the event began, which the
  // recalculation reads only as nonzero ($005A2741, $005A2863, $005A2BBB) and `DamageSpell` only
  // as positive ($005C1141, $005C1190; native/caster/apply_attack.c); an event the globals state
  // began on turn 1 (conventions). The Plague's record, `Events[15]`, keeps the 0s it starts with:
  // no Plague random event is active (CLAUDE.md, *Rulings*).
  if(in->bad_moon)PUT_STATED(&g->GD,Events_5_startturn,1,CAUSE_GLOBALS,"globals:Bad Moon");
  if(in->good_moon)PUT_STATED(&g->GD,Events_4_startturn,1,CAUSE_GLOBALS,"globals:Good Moon");
  if(in->nature_conjunction)
    PUT_STATED(&g->GD,Events_3_startturn,1,CAUSE_GLOBALS,"globals:Nature Conjunction");
  if(in->chaos_conjunction)
    PUT_STATED(&g->GD,Events_2_startturn,1,CAUSE_GLOBALS,"globals:Chaos Conjunction");
  // The card's received contributions, entered by `BuildAuraTable` for its unit (CLAUDE.md,
  // *Rulings*; native/caster/recalculate.c).
  for(int k=0;k<4;k++)g->received[k]=0;
  for(int r=0;r<2;r++)g->received[in->card*2+r]=in->received[r];
  // The card's Wind Walking ally, read by `InitIncombatStatus` for its unit (CLAUDE.md, *Rulings*;
  // native/caster/combat_start.c).
  for(int k=0;k<2;k++)g->ally_wind_walking[k]=0;
  g->ally_wind_walking[in->card]=in->ally_wind_walking;
  // The combat square, whose land type states water where the card states it and land otherwise
  // (CLAUDE.md, *Rulings*: with no stated city, either unit's Sailing states water; without it the
  // terrain selects no special rule): Ocean, else Grassland (conventions).
  int32_t instance=tile_instance(COMBAT_PLANE,COMBAT_X,COMBAT_Y);
  RECORD_INIT(&g->Map[0],instance);
  RECORD_INIT(&g->TileCityCount[0],instance);
  RECORD_INIT(&g->NodeAuraOn[0],instance);
  g->tile_count=1;
  // The combat square's node aura, which every participant reads at its own persistent tile, the
  // combat square (`RecalculateUnits` $005A2671, F897.evidence.md; user, 2026-11-04).
  if(in->node_aura>3)HALT("The preparation input states a node aura outside 0..3.");
  if(in->node_aura)PUT_STATED(&g->NodeAuraOn[0],value,in->node_aura,CAUSE_GLOBALS,
    "globals:Node aura");
#if BUILD == WARLORD
  // In Warlord the combat tile is stated (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): Land,
  // Water or a Sorcery Node, with the kind of the card's unit's square, which the scripts read as
  // its square at every recalculation (script_unit_square, native/caster/scripts_warlord.c). The
  // reads that tell one land type from another, the climate and corruption change no number, so
  // Land is stated as Grassland (`LTGrassland`) and Water as Ocean (`LTOCean`), under a Normal
  // climate (`CliNormal`) on an uncorrupted tile; under Land the combat city's squares can hold
  // any kind a land city tile's can (city_generation_kinds, native/caster/combat_start.c). On
  // Water the combat map is a sea map: `GenerateCombatTerrain` fills every square of a tile of a
  // land type below Grassland with sea ($0053FE65, F459.3.evidence.md), so squares (1, 11) and
  // (1, 12), which the scripts read, are sea. The rest of the combat map is not stated: no other
  // square is read (GenerateCombatTerrain, native/caster/combat_start.c).
  static const int land_types[]={-1,CAS_LTGRASSLAND,CAS_LTOCEAN,CAS_LTSORCERYNODE};
  if(in->combat_tile<1||in->combat_tile>3)HALT("The preparation input names no combat tile.");
  if(in->water!=(in->combat_tile==2))
    HALT("The preparation input's water disagrees with its combat tile.");
  PUT_STATED(&g->Map[0],LandType,land_types[in->combat_tile],CAUSE_GLOBALS,"globals:Combat tile");
  // The ore on the combat tile's overland square (CLAUDE.md, *Rulings*: the Warlord mineral
  // Ruling), which `COSpell.CAS`'s Earth Elemental block reads
  // (`GETTERRAIN(COMBATX(),COMBATY(),COMBATP()+2)`, its `OreType`).
  if(in->combat_mineral>12)HALT("The preparation input names no ore.");
  if(in->combat_mineral)
    PUT_STATED(&g->Map[0],OreType,in->combat_mineral,CAUSE_GLOBALS,"globals:Combat tile mineral");
  PUT_STATED(&g->GD,Climate,CAS_CLINORMAL,CAUSE_RULING,"ruling:the climate changes no number");
  if(in->combat_tile==2){
    // `CD.Terrain[x][y]` is element (x-1)*29 + (y-1) (terrain_index, combat_start.c).
    PUT_STATED_AT(&g->CD,Terrain,(1-1)*29+(11-1),CAS_CTSEA,CAUSE_GLOBALS,"globals:Combat tile");
    PUT_STATED_AT(&g->CD,Terrain,(1-1)*29+(12-1),CAS_CTSEA,CAUSE_GLOBALS,"globals:Combat tile");
  }
  if(in->square_kind<1||in->square_kind>12||in->square_kind==CAS_CTCENTER)
    HALT("The preparation input names no kind of square the card can state.");
  for(int k=0;k<2;k++)g->square_kind[k]=0;
  g->square_kind[in->card]=in->square_kind;
  // The kind of the square a card's Earth Elemental summon targeted (the same Ruling), which only
  // that summon's block reads (CoSpell_CAS, native/caster/scripts_warlord.c).
  if((in->summon==CAS_SEARTHELEMENTAL)!=(in->summon_square_kind!=0))
    HALT("The preparation input states a summon square for no Earth Elemental summon, or none "
      "for one.");
  if(in->summon_square_kind>12||in->summon_square_kind==CAS_CTCENTER)
    HALT("The preparation input names no kind of square the card can state.");
  g->summon_square_kind=in->summon_square_kind;
  g->placement_kind=0;
  // The combat city's squares hold no kind until `GenerateCombatCity` makes them
  // (city_generation_kinds, native/caster/combat_start.c).
  for(int k=0;k<16;k++)g->city_square_kinds[k]=0;
  g->terrain_refusal=0;
  g->aura_refusal=0;
  for(int k=0;k<2;k++)g->city_placed[k]=0;
  // The game is past its first turn: `GD.CurrentTurn`, which `BASETURN()` reads, is 1, the turn
  // the stated events began on (conventions).
  PUT_STATED(&g->GD,CurrentTurn,1,CAUSE_CONVENTION,"convention:the game is on turn 1");
  // The outcomes the card states for its unit's creation draws (CreateUnit_CAS,
  // native/caster/scripts_warlord.c), each only where the city that built it makes that draw.
  if(in->chaos_rift_warp>3)HALT("The preparation input names no Chaos Rift warp.");
  if((in->pillar_lucky||in->chaos_rift_warp||in->city_famine)&&!in->city)
    HALT("The preparation input states a city that built a unit no city built.");
  g->pillar_lucky=in->pillar_lucky;
  g->chaos_rift_warp=in->chaos_rift_warp;
  // The dice flag the card states Gods Play Dices' hash stored on its unit at combat entry
  // (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling), which `EnterCombat.CAS` reads only under the
  // option and only for a unit on the combat tile at entry, which a summoned unit is not.
  if(in->dice>4)HALT("The preparation input names no dice flag.");
  if(in->dice&&(!in->options[CAS_SGODSPLAYDICES-1]||in->summon))
    HALT("The preparation input states a dice flag no hash of combat entry stores.");
  g->dice=in->dice;
  // The Poxbearers units of each side in the combat that the preparation's records do not hold
  // (CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed setting), which `CombatInitialize`'s
  // Goblin Pox statement and `CombatEndTurn.CAS`'s count read (native/caster/scripts_warlord.c).
  for(int k=0;k<2;k++){
    if(in->poxbearers[k]>1)HALT("The preparation input's Poxbearers statement is not a flag.");
    g->poxbearers[k]=in->poxbearers[k];
  }
  // The off-card units of the card's original side in the combat that its ally controls state
  // (CLAUDE.md, *Rulings*: a Warlord script's loop over the units on the combat tile), which the
  // scripts' loops visit (ally_units, native/caster/scripts_warlord.c).
  if(in->ally_lucky_star>1||in->ally_warboss>1||in->ally_engineer>1)
    HALT("The preparation input's ally statement is not a flag.");
  if(in->ally_goblins>6)HALT("The preparation input states more than 6 ally Goblins.");
  g->ally_lucky_star=in->ally_lucky_star;
  g->ally_goblins=in->ally_goblins;
  g->ally_warboss=in->ally_warboss;
  g->ally_engineer=in->ally_engineer;
  // The `CGHurricane` slots the globals' Hurricane holders state (CLAUDE.md, *Rulings*: the storm's
  // Hurricane is stated by the Hurricane holders), which `EnterCombat.CAS`'s statement of them reads
  // (hurricane_stated, native/caster/scripts_warlord.c).
  if(in->hurricane_holders>2)HALT("The preparation input states more than two Hurricane holders.");
  g->hurricane_holders=in->hurricane_holders;
  // The strategic side the globals' Uphill Battle names as the computer's (CLAUDE.md, *Rulings*),
  // which `UnitCalcPre.CAS`'s Uphill Battle block reads (native/caster/scripts_warlord.c); the
  // option `SUphillBattle` is on exactly where it names one.
  if(in->uphill_battle>2)HALT("The preparation input names no Uphill Battle side.");
  if(!in->uphill_battle!=!in->options[CAS_SUPHILLBATTLE-1])
    HALT("The preparation input states Uphill Battle's option apart from its side.");
  g->uphill_battle=in->uphill_battle;
  // A stated city on a water tile is an invalid matchup (CLAUDE.md, *Rulings*: the Warlord terrain
  // Ruling), under which both cards are still prepared (user, 2026-11-23): the matchup alone is
  // refused (casterPreparedStats, Calculator/caster_card.js).
#else
  PUT_STATED(&g->Map[0],LandType,in->water?LAND_TYPE_OCEAN:LAND_TYPE_GRASSLAND,CAUSE_RULING,
    in->water?"ruling:a card's Sailing states water":"ruling:the terrain selects no special rule");
  if(in->combat_tile||in->square_kind
     ||in->combat_mineral||in->summon_square_kind)
    HALT("The preparation input states Warlord's terrain, which no CoM2 control states.");
  for(int k=0;k<2;k++)g->square_kind[k]=0;
  g->summon_square_kind=0;
  g->placement_kind=0;
  for(int k=0;k<16;k++)g->city_square_kinds[k]=0;
  g->terrain_refusal=0;
  g->aura_refusal=0;
  for(int k=0;k<2;k++)g->city_placed[k]=0;
  if(in->city_famine||in->pillar_lucky||in->chaos_rift_warp)
    HALT("The preparation input states a Warlord creation city, which no CoM2 control states.");
  g->pillar_lucky=0;
  g->chaos_rift_warp=0;
  if(in->dice)HALT("The preparation input states a dice flag, which no CoM2 control states.");
  g->dice=0;
  for(int k=0;k<2;k++){
    if(in->poxbearers[k])
      HALT("The preparation input states a Poxbearers unit, which no CoM2 control states.");
    g->poxbearers[k]=0;
  }
  if(in->ally_lucky_star||in->ally_goblins||in->ally_warboss||in->ally_engineer)
    HALT("The preparation input states a Warlord ally unit, which no CoM2 control states.");
  g->ally_lucky_star=0;
  g->ally_goblins=0;
  g->ally_warboss=0;
  g->ally_engineer=0;
  if(in->hurricane_holders)
    HALT("The preparation input states a Hurricane holder, which no CoM2 control states.");
  g->hurricane_holders=0;
  if(in->uphill_battle)
    HALT("The preparation input states an Uphill Battle side, which no CoM2 control states.");
  g->uphill_battle=0;
  for(int r=0;r<in->request_count&&r<CASTER_REQUESTS;r++)
    if(in->requests[r].statement)
      HALT("The preparation input states a Warlord statement, which no CoM2 control states.");
  // In CoM2 the combat square is water only where no city is stated (conventions).
  if(in->combat_city&&in->water)HALT("The preparation input states a combat city on water.");
#endif
  for(int k=0;k<2;k++)g->city_position[k]=0;
  if(in->combat_city){
    state_combat_city(g,in);
    g->city_position[in->card]=in->city_position;
  }else{
    if(in->city_walls||in->city_position)
      HALT("The preparation input states a combat city's settings with no combat city.");
    for(int k=0;k<CASTER_CITY_ENCHANTMENTS;k++)if(in->combat_city_enchantment_holders[k]!=-1)
      HALT("The preparation input states a combat city's settings with no combat city.");
  }
  if(!in->city)return;
  // The city that built the unit, Cities[1], off the combat square, and the map around it.
  if(in->city_plane==COMBAT_PLANE&&in->city_x==COMBAT_X&&in->city_y==COMBAT_Y)
    HALT("The preparation input states the city that built the unit on the combat square.");
  Rec_Cities *c=&g->Cities[0];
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
     ||in->tile_count>CASTER_STATED_TILES-1)HALT("The preparation input's city lists overrun.");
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
#if BUILD == WARLORD
  // In Warlord the city's population and its food
  // (Calculator/caster_translate.js, conventions): 1000,
  // the least of a city that is no outpost, so that `POPUNITS`, `Population div 1000`, is 1
  // (`Reference docs/Caster binary/F929.evidence.md` T13); `Custom[CDFOOD]` 0 where it
  // starves and 2, twice `POPUNITS`, otherwise. It is no wizard's fortress: no `FortressCity` is
  // stated, so `ISFORTRESS` (F929.evidence.md T14, T16) is false.
  PUT_STATED(c,Population,CREATION_CITY_POPULATION,CAUSE_CONVENTION,
    "convention:the city that built the unit is no outpost");
  PUT_STATED_AT(c,Custom,CAS_CDFOOD-1,in->city_famine?0:2,CAUSE_CARD,
    in->city_famine?CARD_SOURCE(in->card,"Creation city famine")
    :CARD_SOURCE(in->card,"the creation city feeds its population"));
  if(in->city_owner<0||in->city_owner>=CASTER_PLAYERS)
    HALT("The preparation input names no owner of the city that built the unit.");
#endif
  PUT_STATED_AT(&g->GD,PlaneSizeX,in->city_plane-1,in->plane_size_x,CAUSE_CONVENTION,
    "convention:the city's plane");
  PUT_STATED_AT(&g->GD,PlaneSizeY,in->city_plane-1,in->plane_size_y,CAUSE_CONVENTION,
    "convention:the city's plane");
  // Its tiles follow the combat square's.
  for(int k=0;k<in->tile_count;k++){
    const CasterTile *t=&in->tiles[k];
    int32_t m=k+1;
    int32_t tile=tile_instance(t->plane,t->x,t->y);
    for(int j=0;j<m;j++)if(g->Map[j].head.instance==tile)
      HALT("The preparation input states a tile twice.");
    RECORD_INIT(&g->Map[m],tile);
    RECORD_INIT(&g->TileCityCount[m],tile);
    RECORD_INIT(&g->NodeAuraOn[m],tile);
    g->tile_count=m+1;
    PUT_STATED(&g->Map[m],OreType,t->ore,CAUSE_RULING,"ruling:the ore near the city");
    PUT_STATED(&g->Map[m],Corruption,t->corrupted,CAUSE_RULING,"ruling:the ore near the city");
    PUT_STATED(&g->TileCityCount[m],count,t->city_count,CAUSE_RULING,
      "ruling:the ore near the city");
  }
}
