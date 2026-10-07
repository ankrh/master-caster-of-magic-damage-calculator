// Translation: the engine state one card's preparation starts from, stated from its packed
// preparation input. JavaScript translates the card and the fixed settings, decides what is
// supported, and packs the input (NativePreparation, dosNativePreparationInput in
// Calculator/dos_native.js); this states every record dosNewEngineState and dosTranslateUnitState
// (Calculator/dos_translate.js) state, in their order and with their sources, through the
// recorder. The conventions each statement follows are dos_translate.js's. The records are the
// engine state's (EngineState), each the instance of its family its index names; JavaScript
// reads them at native_prep_state.
// Part of the engine module; included by native/engine.c, not compiled alone.

static NativePreparation prep_input;
static EngineState prep_state;

__attribute__((export_name("native_prep_input")))
int32_t native_prep_input(void){return (int32_t)(uintptr_t)&prep_input;}
__attribute__((export_name("native_prep_state")))
int32_t native_prep_state(void){return (int32_t)(uintptr_t)&prep_state;}

// --- The tables ---

// Decodes the engine's raw bytes `bytes` of a record into the record `rec`, whose head names its
// family and instance: each field from its offset in the engine's record (layout_offset), at
// its width, read back signed or unsigned as dosDecodeField reads it. An unresolved signedness is
// read unsigned there; a value outside [0, half), which that reading and the member's would
// disagree on, halts.
static void record_decode(RecordHead *rec,const unsigned char *bytes){
  for(int32_t i=0;i<RECORD_FIELD_COUNT;i++){
    const RecordField *f=&RECORD_FIELDS[i];
    if(f->family!=rec->family)continue;
    int64_t half=INT64_C(1)<<(8*f->width-1);
    for(int32_t e=0;e<(f->count?f->count:1);e++){
      int64_t value=0;
      for(int32_t b=f->width-1;b>=0;b--)value=value*256+bytes[f->layout_offset+e*f->width+b];
      switch(f->store){
        case FIELD_STORE_SIGNED:if(value>=half)value-=2*half;break;
        case FIELD_STORE_UNSIGNED:break;
        case FIELD_STORE_UNRESOLVED:
          if(value>=half)HALT("A decoded field of unresolved signedness holds a value its two "
            "readings disagree on.");
          break;
        default:HALT("A decoded field's store is not a width's.");
      }
      unsigned char *at=(unsigned char *)rec+f->offset+e*f->bytes;
      switch(f->bytes){
        case 1:*(uint8_t *)at=(uint8_t)value;break;
        case 2:*(uint16_t *)at=(uint16_t)value;break;
        case 4:*(uint32_t *)at=(uint32_t)value;break;
        default:HALT("A decoded field's element is not 1, 2 or 4 bytes.");
      }
    }
  }
}

// The row of `type` in `g`'s `unit_types` table, decoded into `row` as the record
// `unit_types[type]` (dosUnitType, Calculator/dos_unitcalc.js; dosDecodeUnitTypeRow,
// Calculator/dos_records.js). The zero row after the table is no type's.
static void engine_unit_type(const EngineState *g,int64_t type,Rec_unit_types *row){
  if(type<0||type>=UNIT_TYPE_ROWS)HALT("unit_types: no row of that type in the stated table.");
  RECORD_INIT(row,(int32_t)type);
  record_decode(&row->head,g->unit_types_bytes+type*UNIT_TYPE_STRIDE);
}

// The field SPELL_FIELD_* `field` of SPELLDAT record `spell_idx`, as the engine reads it through
// `_SPELL_DATA[spell_idx]` (dosSpellField, Calculator/dos_records.js): a record or a field the
// port does not state halts.
static int32_t spell_field(int64_t spell_idx,int field){
  if(spell_idx<0||spell_idx>=SPELL_DATA_COUNT||!SPELL_DATA[spell_idx].name)
    HALT("dosSpellField: the SPELLDAT record is not stated.");
  if(field<0||field>=SPELL_FIELD_COUNT)HALT("dosSpellField: no SPELLDAT field of that index.");
  if(SPELL_DATA[spell_idx].unstated[field])HALT(SPELL_DATA[spell_idx].unstated[field]);
  return SPELL_DATA[spell_idx].value[field];
}

// The `_HEROES2` record of player `owner`'s hero type `type` (dosHeroRecord,
// Calculator/dos_unitcalc.js): the one the translation states, or a halt.
static Rec_s_HERO *engine_hero_record(EngineState *g,int64_t owner,int64_t type){
  if(g->hero_owner<0||owner!=g->hero_owner||type!=g->hero_type)
    HALT("_HEROES2: no stated hero record for that player and type.");
  return &g->hero;
}

// The hero slot `slot` of player `player` (dosHeroSlot, Calculator/dos_unitcalc.js): the one the
// translation states, the player's first, or a halt.
static Rec_hero_slots *engine_hero_slot(EngineState *g,int64_t player,int64_t slot){
  if(g->hero_slot_player<0||player!=g->hero_slot_player||slot!=0)
    HALT("players[].Heroes: no stated slot of that index for that player.");
  return &g->hero_slot;
}

// --- The statements ---

// A source naming the card `card` (0 for a, 1 for b): `card a:<rest>` or `card b:<rest>`.
#define CARD_SOURCE(card,rest) ((card)?"card b:" rest:"card a:" rest)

// A fresh engine state for one click (dosNewEngineState): the records the combat-entry routines
// allocate, zeroed, the shipped `unit_types` table with a custom card's row in place, and the
// DGROUP words the path reads before writing.
static void engine_state_new(EngineState *g,const NativePreparation *in){
  __builtin_memcpy(g->unit_types_bytes,UNIT_TYPE_BYTES,sizeof g->unit_types_bytes);
  if(in->custom){
    if(in->unit.type>=UNIT_TYPE_ROWS)HALT("A custom card's row index is no row of the table.");
    __builtin_memcpy(g->unit_types_bytes+in->unit.type*UNIT_TYPE_STRIDE,in->row,UNIT_TYPE_STRIDE);
  }
  RECORD_INIT(&g->DGROUP,0);
  for(int i=0;i<2;i++)RECORD_INIT(&g->_UNITS[i],i);
  for(int k=0;k<DOS_BATTLE_UNIT_SLOTS;k++)RECORD_INIT(&g->BATTLE_UNIT[k],k);
  for(int i=0;i<(int)(sizeof g->players/sizeof g->players[0]);i++)RECORD_INIT(&g->players[i],i);
  RECORD_INIT(&g->hero,0);
  RECORD_INIT(&g->hero_slot,0);
  g->hero_owner=g->hero_type=g->hero_slot_player=-1;
  RECORD_INIT(&g->battlefield,0);
  RECORD_INIT(&g->combat_enchantments,0);
  RECORD_INIT(&g->holy_bonus,0);
  RECORD_INIT(&g->resistance_to_all,0);
  RECORD_INIT(&g->leadership_bonus,0);
  RECORD_INIT(&g->grid,0);
  g->received_count=0;
  g->node_count=g->city_count=0;
  g->special_type_word=0x00BE;
  PUT_STATED(&g->DGROUP,num_players,2,"convention:two players");
  PUT_STATED(&g->DGROUP,g_BD92,2,"convention:two units");
  PUT_STATED(&g->DGROUP,g_709C,0,"convention:g_709C holds its file-image 0");
  PUT_STATED(&g->battlefield,walled,0,"convention:walled is 0 before the battlefield builder");
}

// The engine state of one card's preparation (dosTranslateUnitState, after its checks): the
// combat square and the card's unit standing on it, the other card's absent unit, the hero
// record, the owning wizard, Chaos Surge, the node and the city.
static void translate_unit_state(EngineState *g,const NativePreparation *in){
  engine_state_new(g,in);
  g->combat_square.wx=10;
  g->combat_square.wy=10;
  g->combat_square.wp=0;
  PUT_STATED(&g->grid,square,1,"convention:preparation has no opponent-dependent terrain");
  for(int i=0;i<2;i++){
    Rec__UNITS *unit=&g->_UNITS[i];
    if(i!=in->card){
      PUT_STATED(unit,wx,-1,"translation:no other unit is present during preparation");
      PUT_STATED(unit,owner_idx,i,"convention:card side");
      continue;
    }
    PUT_STATED(unit,wx,g->combat_square.wx,"convention:combat square");
    PUT_STATED(unit,wy,g->combat_square.wy,"convention:combat square");
    PUT_STATED(unit,wp,g->combat_square.wp,"convention:combat square");
    PUT_STATED(unit,owner_idx,i,"convention:card side");
    g->received_count=1;
    g->received_owner=i;
    for(int r=0;r<RECEIVED_COUNT;r++)g->received[r]=in->received[r];
    PUT_STATED(unit,type,in->unit.type,CARD_SOURCE(i,"unit"));
    PUT_STATED(unit,Hero_Slot,in->hero?0:HERO_SLOT_NONE,CARD_SOURCE(i,"hero identity"));
    if(in->hero){
      PUT_STATED(&g->hero,abilities,in->hero_record.abilities,
        CARD_SOURCE(i,"fixed hero talents and stated random outcome"));
      PUT_STATED(&g->hero,CastingSkill,in->hero_record.CastingSkill,
        CARD_SOURCE(i,"fixed hero casting skill and stated random outcome"));
      g->hero_owner=i;
      g->hero_type=in->unit.type;
      PUT_STATED(&g->hero_slot,unit_idx,i,CARD_SOURCE(i,"owned hero slot"));
      for(int item=0;item<HERO_ITEM_SLOTS;item++)
        PUT_STATED_AT(&g->hero_slot,Items,item,ITEM_SLOT_EMPTY,
          "convention:hero equipment is empty");
      g->hero_slot_player=i;
    }
    PUT_STATED(unit,Level,in->unit.Level,
      in->hero?CARD_SOURCE(i,"hero rank"):CARD_SOURCE(i,"level"));
    PUT_STATED(unit,XP,in->unit.XP,in->hero?CARD_SOURCE(i,"hero rank"):CARD_SOURCE(i,"level"));
    PUT_STATED(&g->players[i],warlord,in->warlord?1:0,
      CARD_SOURCE(i,"owning wizard's Warlord retort"));
    PUT_STATED(unit,mutations,in->unit.mutations,CARD_SOURCE(i,"weapon and undead"));
    PUT_STATED(unit,Damage,0,"ruling:the unit enters the combat undamaged");
    // The side's wizard is the unit's owner, player `i`.
    for(int k=0;k<in->wizard_global_count;k++)
      PUT_STATED_AT(&g->players[i],Globals,in->wizard_globals[k],1,
        CARD_SOURCE(i,"owning wizard"));
  }
  // Card A's side is player 0, the human player (CLAUDE.md, *Rulings*).
  if(g->_UNITS[0].owner_idx!=HUMAN_PLAYER_IDX||g->DGROUP.g_BD8C!=HUMAN_PLAYER_IDX
      ||PLAYER0_CHAOS_SURGE_PLAYER!=HUMAN_PLAYER_IDX)
    HALT("Preparation: card a's unit, g_BD8C and the human player are not all player 0, which "
      "the Ruling that card A's side is player 0, the human player, requires.");
  // 1.31 reads player 0's Chaos Surge byte for the units of both sides (UC:2519-2539).
  if(in->chaos_surge)
    PUT_STATED_AT(&g->players[PLAYER0_CHAOS_SURGE_PLAYER],Globals,OE_CHAOS_SURGE,1,
      "globals:player 0 holds Chaos Surge");
  if(in->node){
    if(g->node_count>=(int32_t)(sizeof g->nodes/sizeof g->nodes[0]))
      HALT("The engine state holds no further node row.");
    Rec_nodes *row=&g->nodes[g->node_count];
    RECORD_INIT(row,g->node_count);
    PUT_STATED(row,wp,g->combat_square.wp,"globals:node aura");
    PUT_STATED(row,count,1,"globals:node aura");
    PUT_STATED_AT(row,wx,0,g->combat_square.wx,"globals:node aura");
    PUT_STATED_AT(row,wy,0,g->combat_square.wy,"globals:node aura");
    PUT_STATED(row,node_type,in->node_type,"globals:node aura");
    PUT_STATED(row,unknown_00,0,"convention:the node is not on the combat square");
    PUT_STATED(row,unknown_01,0,"convention:the node is not on the combat square");
    g->node_count++;
  }
  if(!in->city){
    PUT_STATED(&g->DGROUP,g_9284,0,"convention:no control states a city");
    PUT_STATED(&g->DGROUP,num_cities,0,"convention:no control states a city");
  }else{
    if(g->city_count>=(int32_t)(sizeof g->_CITIES/sizeof g->_CITIES[0]))
      HALT("The engine state holds no further city row.");
    Rec__CITIES *city=&g->_CITIES[g->city_count];
    RECORD_INIT(city,g->city_count);
    PUT_STATED(city,wx,g->combat_square.wx,"convention:the city is on the combat square");
    PUT_STATED(city,wy,g->combat_square.wy,"convention:the city is on the combat square");
    PUT_STATED(city,wp,g->combat_square.wp,"convention:the city is on the combat square");
    PUT_STATED(city,unknown_14,1,"convention:the city record's byte +0x14 is 1");
    PUT_STATED(city,city_walls,in->city_walled?1:-1,"globals:city walls");
    for(int k=0;k<(int)(sizeof city->city_enchantments/sizeof city->city_enchantments[0]);k++){
      if(k==CITY_ENCHANT_WALL_OF_FIRE)
        PUT_STATED_AT(city,city_enchantments,k,in->wall_of_fire?1:0,"globals:wall of fire");
      else if(k==CITY_ENCHANT_WALL_OF_DARKNESS)
        PUT_STATED_AT(city,city_enchantments,k,in->wall_of_darkness?1:0,
          "globals:wall of darkness");
      else if(k==CITY_ENCHANT_CLOUD_OF_SHADOW)
        PUT_STATED_AT(city,city_enchantments,k,in->cloud_of_shadow?1:0,
          "globals:cloud of shadow");
      else if(k==CITY_ENCHANT_HEAVENLY_LIGHT)
        PUT_STATED_AT(city,city_enchantments,k,in->heavenly_light?1:0,"globals:heavenly light");
      else PUT_STATED_AT(city,city_enchantments,k,0,"convention:the city has no other enchantment");
    }
    g->city_count++;
    PUT_STATED(&g->DGROUP,num_cities,1,"convention:the city is on the combat square");
    PUT_STATED(&g->DGROUP,g_9284,1,"convention:an overland move into an enemy city");
    PUT_STATED(&g->DGROUP,g_9286,0,"convention:an overland move into an enemy city");
  }
}

// One card's preparation from the input at native_prep_input, traced or not: for now, the
// engine state it starts from, at native_prep_state. An input outside the ranges JavaScript packs
// halts.
__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  const NativePreparation *in=&prep_input;
  if(in->card>1||in->strategic_defender>1||in->request_count>PREPARATION_REQUESTS
      ||in->wizard_global_count>sizeof in->wizard_globals)
    HALT("The preparation input is not one JavaScript packs.");
  prep_begin(traced);
  translate_unit_state(&prep_state,in);
}

// --- Probe exports ---
//
// scaffolding — delete when F688.8 closes: the exports tools/unit_checks/f688_translation.js
// drives, each a read of the state's tables and records.
static Rec_unit_types probe_unit_type;
__attribute__((export_name("native_probe_unit_type")))
int32_t native_probe_unit_type(int32_t type){
  engine_unit_type(&prep_state,type,&probe_unit_type);
  return (int32_t)(uintptr_t)&probe_unit_type;
}
__attribute__((export_name("native_probe_spell_field")))
int32_t native_probe_spell_field(int32_t spell_idx,int32_t field){
  return spell_field(spell_idx,field);
}
__attribute__((export_name("native_probe_hero_record")))
int32_t native_probe_hero_record(int32_t owner,int32_t type){
  return (int32_t)(uintptr_t)engine_hero_record(&prep_state,owner,type);
}
__attribute__((export_name("native_probe_hero_slot")))
int32_t native_probe_hero_slot(int32_t player,int32_t slot){
  return (int32_t)(uintptr_t)engine_hero_slot(&prep_state,player,slot);
}
