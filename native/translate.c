// Translation: the engine state one card's preparation starts from, stated from its packed
// preparation input. JavaScript translates the card and the fixed settings, decides what is
// supported, and packs the input (NativePreparation, dosPreparationInput in
// Calculator/dos_translate.js); this states every record of the engine state from it, each with its
// source, through the recorder. The translation conventions each statement follows are listed in
// Calculator/dos_translate.js. The records are the engine state's (EngineState), each the instance
// of its family its index names; JavaScript reads them at native_prep_state.
// Part of the engine module; included by native/engine.c, not compiled alone.

static NativePreparation prep_input;
static EngineState prep_state;

__attribute__((export_name("native_prep_input")))
int32_t native_prep_input(void){return (int32_t)(uintptr_t)&prep_input;}
__attribute__((export_name("native_prep_state")))
int32_t native_prep_state(void){return (int32_t)(uintptr_t)&prep_state;}

// --- The tables ---

// Decodes the engine's raw bytes `bytes` of a record into the record `rec`, whose head names its
// family and instance: each field the module's binary lays out from its offset in the engine's
// record (layout_offset), as field_decode (native/common/record_store.c) reads it.
static void record_decode(RecordHead *rec,const unsigned char *bytes){
  for(int32_t i=0;i<RECORD_FIELD_COUNT;i++){
    const RecordField *f=&RECORD_FIELDS[i];
    if(f->family!=rec->family||f->store==FIELD_STORE_ABSENT)continue;
    for(int32_t e=0;e<(f->count?f->count:1);e++)
      record_member_write((unsigned char *)rec+f->offset+e*f->bytes,f,
        field_decode(bytes+f->layout_offset+e*f->width,f));
  }
}

// The row of `type` in `g`'s `unit_types` table, decoded into `row` as the record
// `unit_types[type]`, as dosDecodeUnitTypeRow (Calculator/dos_records.js) decodes a row. The
// zero row after the table is no type's.
static void engine_unit_type(const EngineState *g,int64_t type,Rec_unit_types *row){
  if(type<0||type>=UNIT_TYPE_ROWS)HALT("unit_types: no row of that type in the stated table.");
  RECORD_INIT(row,(int32_t)type);
  record_decode(&row->head,g->unit_types_bytes+type*UNIT_TYPE_STRIDE);
}

// The field SPELL_FIELD_* `field` of SPELLDAT record `spell_idx`, as the engine reads it through
// `_SPELL_DATA[spell_idx]` (SPELL_DATA, the build's records of DOS_SPELL_DATA in
// Calculator/dos_records.js): a record or a field the port does not state halts.
static int32_t spell_field(int64_t spell_idx,int field){
  if(spell_idx<0||spell_idx>=SPELL_DATA_COUNT||!SPELL_DATA[spell_idx].name)
    HALT("spell_field: the SPELLDAT record is not stated.");
  if(field<0||field>=SPELL_FIELD_COUNT)HALT("spell_field: no SPELLDAT field of that index.");
  if(SPELL_DATA[spell_idx].unstated[field])HALT(SPELL_DATA[spell_idx].unstated[field]);
  return SPELL_DATA[spell_idx].value[field];
}

// The `_HEROES2` record of player `owner`'s hero type `type`: the one the translation states, or
// a halt. The per-owner template and the owned slot are distinct native records. A missing
// retained template or slot is never replaced with zero abilities, zero CastingSkill, or empty
// items.
// ENGINE-CLAIM[heroRecordOwnerType]
// PROVENANCE[heroRecordOwnerType]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:12:03ef08e5916a2ba160656134
static Rec_s_HERO *engine_hero_record(EngineState *g,int64_t owner,int64_t type){
  if(g->hero_owner<0||owner!=g->hero_owner||type!=g->hero_type)
    HALT("_HEROES2: no stated hero record for that player and type.");
  return &g->hero;
}

// The hero slot `slot` of player `player`: the one the translation states, the player's first,
// or a halt.
// ENGINE-CLAIM[heroOwnedSlotSelection]
// PROVENANCE[heroOwnedSlotSelection]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:5:9c235ef00a34c653bbb11d51
static Rec_hero_slots *engine_hero_slot(EngineState *g,int64_t player,int64_t slot){
  if(g->hero_slot_player<0||player!=g->hero_slot_player||slot!=0)
    HALT("players[].Heroes: no stated slot of that index for that player.");
  return &g->hero_slot;
}

// --- The statements ---

// A source naming the card `card` (0 for a, 1 for b): `card a:<rest>` or `card b:<rest>`.
#define CARD_SOURCE(card,rest) ((card)?"card b:" rest:"card a:" rest)
// The cause and source of a store the translation makes for a unit summoned during the combat
// (card_summoned_in_combat): CoM 1's Combat Summoned control, and in MoM 1.31 and CP 1.60 the
// Ruling on a roster card of a type that exists only as a combat summon (CLAUDE.md, *Rulings*).
#if BUILD == COM1
static const int32_t summoned_cause=CAUSE_COMBAT_SUMMONED;
#define SUMMONED_SOURCE(card) CARD_SOURCE(card,"Combat Summoned; Create_Unit")
#else
static const int32_t summoned_cause=CAUSE_RULING;
#define SUMMONED_SOURCE(card) CARD_SOURCE(card,"unit; ruling:a combat-summon type was created by "   "its summon; Create_Unit")
#endif

// A fresh engine state for one click: the records the combat-entry routines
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
  RECORD_INIT(&g->events,0);
#if BUILD == COM1
  // The Bad Moon and Conjunction of Nature events, which the globals state (dos_translate.js,
  // `bad_moon`, `nature_conjunction`); BU_Apply_Battlefield_Effects tests each against
  // EVENT_ACTIVE (com1:0x90374, 0x9038C).
  PUT_STATED(&g->events,Bad_Moon,in->bad_moon?EVENT_ACTIVE:0,CAUSE_BAD_MOON,
    in->bad_moon?"globals:Bad Moon":"globals:no Bad Moon");
  PUT_STATED(&g->events,Conjunction_Nature,in->nature_conjunction?EVENT_ACTIVE:0,
    CAUSE_NATURE_CONJUNCTION,
    in->nature_conjunction?"globals:Nature Conjunction":"globals:no Nature Conjunction");
  // The Guardian and Tactician retorts are the card's owner's (translate_unit_state); no other
  // player holds either.
  for(int i=0;i<(int)(sizeof g->players/sizeof g->players[0]);i++){
    PUT_STATED(&g->players[i],guardian,0,CAUSE_CONVENTION,"convention:no Guardian retort");
    PUT_STATED(&g->players[i],tactician,0,CAUSE_CONVENTION,"convention:no Tactician retort");
  }
#else
  if(in->bad_moon||in->nature_conjunction||in->tactician||in->guardian||in->spell_wards
      ||in->strategic_defender_a)
    HALT("Translation: only CoM 1 offers Bad Moon, Nature Conjunction, the Tactician and Guardian "
      "retorts, the Spell Ward checkboxes and the Overland defender control.");
#endif
  g->received_count=0;
  g->ally_wind_walking=0;
  g->node_count=g->city_count=0;
  g->special_type_word=0x00BE;
  RECORD_INIT(&g->entry_battle,0);
  RECORD_INIT(&g->entry_unit,0);
  g->entry_stated=0;
  __builtin_memset(g->unsupported,0,sizeof g->unsupported);
  g->no_figure_standing=0;
  __builtin_memset(g->outcome,REQUEST_OUTCOME_NOT_RUN,sizeof g->outcome);
  __builtin_memset(g->outcome_caster,0,sizeof g->outcome_caster);
  __builtin_memset(g->outcome_overland,0,sizeof g->outcome_overland);
  __builtin_memset(g->outcome_site,0,sizeof g->outcome_site);
  __builtin_memset(g->outcome_stage,0,sizeof g->outcome_stage);
  __builtin_memset(g->outcome_admitted,0,sizeof g->outcome_admitted);
  // Two players take part, and more where the globals state further players holding Chaos Surge
  // or Eternal Night (dosHolderPlayers, Calculator/dos_translate.js): the players below the
  // highest holder's index.
  int64_t players=2;
  for(int p=0;p<(int)(sizeof g->players/sizeof g->players[0]);p++)
    if(((in->chaos_surge_players|in->eternal_night_players)>>p)&1){if(p+1>players)players=p+1;}
  if(players==2)
    PUT_STATED(&g->DGROUP,num_players,2,CAUSE_CONVENTION,"convention:two players");
  else PUT_STATED(&g->DGROUP,num_players,players,CAUSE_GLOBALS,
    "globals:the players holding Chaos Surge or Eternal Night");
  PUT_STATED(&g->DGROUP,g_BD92,2,CAUSE_CONVENTION,"convention:two units");
  PUT_STATED(&g->DGROUP,g_709C,0,CAUSE_CONVENTION,"convention:g_709C holds its file-image 0");
  PUT_STATED(&g->battlefield,walled,0,
    CAUSE_CONVENTION,"convention:walled is 0 before the battlefield builder");
}

// Whether the card's unit is one a summon creates during the combat, which has no overland
// existence (CLAUDE.md, *Rulings*: a card that states an already-converted unit): in CoM 1 a card
// marking Combat Summoned (native/translate.c); in MoM 1.31 and CP 1.60 a roster card of a type
// that exists only as a combat summon, the six `Battle_Unit_Is_Summoned_Creature` names
// (UT_COMBAT_SUMMON_ROWS, 131:0x9F0B2, 160:=), which no wizard owns but through the resolver's
// class-0 case (131:0x82EFF) or the Demon Lord's summon (131:0x87C8C), each on the combat-summon
// plane (`Reference docs/DOS reconstructed/SUM.mom-combat-summons.evidence.md`). No custom card
// takes such a row (DOS_CUSTOM_UNIT_TYPES, Calculator/dos_translate.js), and a hero is none. The
// translation states the unit as its summon's Create_Unit makes it, and preparation runs the summon
// after the combat start (native/prepare.c).
static int card_summoned_in_combat(const NativePreparation *in){
#if BUILD == COM1
  return in->combat_summoned;
#else
  if(in->hero)return 0;
  for(int k=0;k<(int)(sizeof UT_COMBAT_SUMMON_ROWS/sizeof UT_COMBAT_SUMMON_ROWS[0]);k++)
    if(in->unit.type==UT_COMBAT_SUMMON_ROWS[k])return 1;
  return 0;
#endif
}

// The engine state of one card's preparation, after JavaScript's checks
// (dosCreatePreparationContext, dosPreparationInput, Calculator/dos_translate.js): the combat
// square and the card's unit standing on it, the other card's absent unit, the hero record, the
// owning wizard, Chaos Surge, Eternal Night, the node and the city. The attacker's unit is the
// combat routine's list; the defender's is found by the loader on the square
// (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
static void translate_unit_state(EngineState *g,const NativePreparation *in){
  engine_state_new(g,in);
  g->combat_square.wx=10;
  g->combat_square.wy=10;
  g->combat_square.wp=0;
  // The combat square's grid word is 1, which selects none of the terrain tests (CLAUDE.md,
  // *Rulings*), save that in CP 1.60 and CoM 1, with no stated city, the card's own Sailing states
  // water: word 0, Ocean (`Reference docs/DOS reconstructed/F443.terrain-source.evidence.md`).
  // Their loaders read the class `0x9E8C0` makes of the word, 6 on Ocean, and set a sailing
  // transport aside on any other (`FUN_75D93`, 160:0x761C8, com1:0x761C8). MoM 1.31's preparation
  // reads the class only in `Calc_Battlefield_Bonuses`, which tests it against 1 (131:0x9A98F),
  // and states word 1.
  int64_t square_word=1;
#if BUILD == CP160 || BUILD == COM1
  if(!in->city){
    Rec_unit_types row;
    engine_unit_type(g,in->unit.type,&row);
    if(row.Move_Flags&MV_SAILING)square_word=0;
  }
#endif
  if(square_word==0)
    PUT_STATED(&g->grid,square,0,CAUSE_RULING,
      CARD_SOURCE(in->card,"Sailing; ruling:with no stated city, Sailing states water"));
  else PUT_STATED(&g->grid,square,1,
    CAUSE_CONVENTION,"convention:preparation has no opponent-dependent terrain");
  for(int i=0;i<2;i++){
    Rec__UNITS *unit=&g->_UNITS[i];
    if(i!=in->card){
      PUT_STATED(unit,wx,-1,
        CAUSE_CONVENTION,"translation:no other unit is present during preparation");
      PUT_STATED(unit,owner_idx,i,CAUSE_CONVENTION,"convention:card side");
      continue;
    }
#if BUILD != COM1
    if(in->combat_summoned||in->demon_lost_draw)
      HALT("Translation: only CoM 1 offers Combat Summoned and Demon: no grant.");
#endif
    // A unit summoned during the combat (card_summoned_in_combat) is the one its summon creates,
    // `Create_Unit(type, owner, 0, 0, UNITS_WP_COMBAT_SUMMON, CREATE_UNIT_NO_CITY)`: the
    // resolver's class-0 case's (131:0x82EFF..0x82F21, 160:=, com1:0x82F04..0x82F21) or, for a
    // MoM 1.31 or CP 1.60 Demon, the Demon Lord's summon's (131:0x87C67..0x87C91, 160:=). Its
    // square is (0, 0) on plane 9 (unitcalc.c, Create_Unit, 131:0x97B7B, 0x97B8E, 0x97BA2;
    // com1:0x97B7B, 0x97B81, 0x97C31), so the combat start does not load it; preparation runs the
    // summon after the combat start (native/prepare.c). No combat-start rebuild reaches its slot
    // (F841.com1-summon-vacant-slot.evidence.md; F847.mom-combat-summon.evidence.md).
    if(card_summoned_in_combat(in)){
      if(in->hero)HALT("Translation: a hero card states a unit summoned during the combat.");
      PUT_STATED(unit,wx,0,summoned_cause,SUMMONED_SOURCE(i));
      PUT_STATED(unit,wy,0,summoned_cause,SUMMONED_SOURCE(i));
      PUT_STATED(unit,wp,UNITS_WP_COMBAT_SUMMON,summoned_cause,SUMMONED_SOURCE(i));
    }else{
      PUT_STATED(unit,wx,g->combat_square.wx,CAUSE_CONVENTION,"convention:combat square");
      PUT_STATED(unit,wy,g->combat_square.wy,CAUSE_CONVENTION,"convention:combat square");
      PUT_STATED(unit,wp,g->combat_square.wp,CAUSE_CONVENTION,"convention:combat square");
    }
    PUT_STATED(unit,owner_idx,i,CAUSE_CONVENTION,"convention:card side");
    g->received_count=1;
    g->received_owner=i;
    for(int r=0;r<RECEIVED_COUNT;r++)g->received[r]=in->received[r];
    // Another unit of the card's original side holds Wind Walking (control_tables.js, the ally
    // row); FUN_9E979's water test reads it beside the card's own unit (match_prepared_units,
    // native/click_admission.c).
    g->ally_wind_walking=in->ally_wind_walking;
    // A roster card of an in-place row states the High Men Spearmen unit its conversion makes it
    // from (Calculator/dos_translate.js, conventions; in_place_conversion, native/prepare.c).
    if(in->in_place>=0)
      PUT_STATED(unit,type,in->unit.type,CAUSE_RULING,
        "ruling:the unit was converted from High Men Spearmen");
    else PUT_STATED(unit,type,in->unit.type,CAUSE_CARD,CARD_SOURCE(i,"unit"));
    // ENGINE-CLAIM[heroStartingRecords]
    // PROVENANCE[heroStartingRecords]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/hero_init.c@span:40:f0957da00c011197b3f42b75 | Reference docs/DOS reconstructed/hero_init.c@span:21:9a5863f28579719269130aac | Reference docs/DOS reconstructed/unitcalc.c@span:11:34fc78dbe1e4aa8118059ac4
    PUT_STATED(unit,Hero_Slot,in->hero?0:HERO_SLOT_NONE,CAUSE_CARD,CARD_SOURCE(i,"hero identity"));
    if(in->hero){
      PUT_STATED(&g->hero,abilities,in->hero_record.abilities,CAUSE_CARD,
        CARD_SOURCE(i,"fixed hero talents and stated random outcome"));
      PUT_STATED(&g->hero,CastingSkill,in->hero_record.CastingSkill,CAUSE_CARD,
        CARD_SOURCE(i,"fixed hero casting skill and stated random outcome"));
      g->hero_owner=i;
      g->hero_type=in->unit.type;
      PUT_STATED(&g->hero_slot,unit_idx,i,CAUSE_CARD,CARD_SOURCE(i,"owned hero slot"));
      for(int item=0;item<HERO_ITEM_SLOTS;item++)
        PUT_STATED_AT(&g->hero_slot,Items,item,ITEM_SLOT_EMPTY,CAUSE_CONVENTION,
          "convention:hero equipment is empty");
      g->hero_slot_player=i;
    }
    // A unit of a type at or above Magic Spirit's row is stated as the game creates every unit of
    // such a type, whatever the card's Level and Weapon state (Calculator/dos_translate.js,
    // conventions): level 0, XP 0 and no weapon quality. The bound is the one `Calc_Unit_Level`'s
    // type gate compares with, which keeps such a type's stored level: the SPELLDAT word it reads
    // (131:0x97654), and in CoM 1 its immediate (com1:0x97656; F449.5c).
#if BUILD == COM1
    int fantastic_row=!in->hero&&in->unit.type>=COM1_UNITTYPE_NORMAL_CEILING;
#else
    int fantastic_row=!in->hero
      &&in->unit.type>=spell_field(SPELL_MAGIC_SPIRIT,SPELL_FIELD_EFFECT_LO);
#endif
    // A summoned unit is at level 0, XP 0 and no weapon quality: Create_Unit's stores
    // (131:0x97C9A, 0x97CAC, 0x97CFC, 160:=; com1:0x97CF5, 0x97CFA, 0x97D1B), which its no-city
    // path leaves (131:0x97D2C -> 0x97FC7, 160:=, com1:=; F449.5c).
    if(card_summoned_in_combat(in)){
      PUT_STATED(unit,Level,0,summoned_cause,SUMMONED_SOURCE(i));
      PUT_STATED(unit,XP,0,summoned_cause,SUMMONED_SOURCE(i));
    }else if(fantastic_row){
      PUT_STATED(unit,Level,0,CAUSE_CONVENTION,"convention:a Fantastic-type unit is at level 0");
      PUT_STATED(unit,XP,0,CAUSE_CONVENTION,"convention:a Fantastic-type unit is at level 0");
    }else{
      PUT_STATED(unit,Level,in->unit.Level,CAUSE_CARD,
        in->hero?CARD_SOURCE(i,"hero rank"):CARD_SOURCE(i,"level"));
      PUT_STATED(unit,XP,in->unit.XP,
        CAUSE_CARD,in->hero?CARD_SOURCE(i,"hero rank"):CARD_SOURCE(i,"level"));
    }
    PUT_STATED(&g->players[i],warlord,in->warlord?1:0,CAUSE_CARD,
      CARD_SOURCE(i,"owning wizard's Warlord retort"));
#if BUILD == COM1
    PUT_STATED(&g->players[i],tactician,in->tactician?1:0,CAUSE_CARD,
      CARD_SOURCE(i,"owning wizard's Tactician retort"));
    PUT_STATED(&g->players[i],guardian,in->guardian?1:0,CAUSE_CARD,
      CARD_SOURCE(i,"owning wizard's Guardian retort"));
#endif
    if(in->unit.mutations&~UM_WEAPON_QUALITY_MASK)
      HALT("Translation: the card states mutations other than its weapon quality.");
    if(card_summoned_in_combat(in))
      PUT_STATED(unit,mutations,0,summoned_cause,SUMMONED_SOURCE(i));
    else if(fantastic_row)
      PUT_STATED(unit,mutations,0,CAUSE_CONVENTION,
        "convention:a Fantastic-type unit has no weapon quality");
    else PUT_STATED(unit,mutations,in->unit.mutations,CAUSE_CARD,CARD_SOURCE(i,"weapon"));
    // The card's Armor Orihalcon states that `City_Best_Weapon` granted the unit Orihalcon, which
    // `Create_Unit` stores beside the weapon quality (com1:0xED376, 0x97DEE..0x97DF2; F290). The
    // grant is made only inside the gated loop that also gives a weapon quality, so the mark is
    // refused on a unit stated with none (CLAUDE.md, *Rulings*): a Fantastic-type, combat-summoned
    // or Normal-weapon unit, whose weapon quality is stated 0 above, and a hero, whose creation
    // passes no city (com1:0xAC2C4).
#if BUILD == COM1
    if(in->orihalcon){
      if(!in->hero&&(unit->mutations&UM_WEAPON_QUALITY_MASK))
        PUT_STATED(unit,enchantments,unit->enchantments|UE_ORIHALCON,CAUSE_CARD,
          CARD_SOURCE(i,"armor"));
      else PUT_STATED(unit,enchantments,unit->enchantments,CAUSE_RULING,
        "ruling:Orihalcon is granted only with a weapon quality");
    }
#else
    if(in->orihalcon)HALT("Translation: the card states Orihalcon, which this build has not.");
#endif
    PUT_STATED(unit,Damage,0,CAUSE_RULING,"ruling:the unit enters the combat undamaged");
    // The side's wizard is the unit's owner, player `i`.
    for(int k=0;k<in->wizard_global_count;k++)
      PUT_STATED_AT(&g->players[i],Globals,in->wizard_globals[k],1,CAUSE_CARD,
        CARD_SOURCE(i,"owning wizard"));
  }
  // Card A's side is player 0, the human player (CLAUDE.md, *Rulings*).
  if(g->_UNITS[0].owner_idx!=HUMAN_PLAYER_IDX||g->DGROUP.g_BD8C!=HUMAN_PLAYER_IDX
      ||PLAYER0_CHAOS_SURGE_PLAYER!=HUMAN_PLAYER_IDX)
    HALT("Preparation: card a's unit, g_BD8C and the human player are not all player 0, which "
      "the Ruling that card A's side is player 0, the human player, requires.");
  // The players holding Chaos Surge and Eternal Night (dosHolderPlayers,
  // Calculator/dos_translate.js). 1.31 reads player 0's Chaos Surge byte for the units of both
  // sides (UC:2519-2539) and CP 1.60 every player's (160:0x8F177), so their control states player
  // 0's; CoM 1 counts the holders (com1:0x8F0F2..0x8F106). Eternal Night sets the Darkness slot
  // of its holder's combat side, which every unit reads (Calc_Battlefield_Bonuses, 131:0x9A8E1;
  // BU_Apply_Battlefield_Effects), and in CoM 1 also costs each unit of another side 1 resistance
  // (Eternal_Night_Penalty_0x90B11).
  for(int p=0;p<(int)(sizeof g->players/sizeof g->players[0]);p++){
#if BUILD == COM1
    if((in->chaos_surge_players>>p)&1)
      PUT_STATED_AT(&g->players[p],Globals,OE_CHAOS_SURGE,1,CAUSE_CHAOS_SURGE_HELD,
        "globals:the count of players holding Chaos Surge");
    if((in->eternal_night_players>>p)&1)
      PUT_STATED_AT(&g->players[p],Globals,OE_ETERNAL_NIGHT,1,CAUSE_ETERNAL_NIGHT_HELD,
        p<2?CARD_SOURCE(p,"Eternal Night; the owning wizard holds Eternal Night")
          :"globals:the count of other players holding Eternal Night");
#else
    if(p!=PLAYER0_CHAOS_SURGE_PLAYER&&(((in->chaos_surge_players|in->eternal_night_players)>>p)&1))
      HALT("Translation: in MoM 1.31 and CP 1.60 only player 0 holds Chaos Surge or Eternal Night.");
    if((in->chaos_surge_players>>p)&1)
      PUT_STATED_AT(&g->players[p],Globals,OE_CHAOS_SURGE,1,CAUSE_CHAOS_SURGE_HELD,
        "globals:player 0 holds Chaos Surge");
    if((in->eternal_night_players>>p)&1)
      PUT_STATED_AT(&g->players[p],Globals,OE_ETERNAL_NIGHT,1,CAUSE_ETERNAL_NIGHT_HELD,
        "globals:player 0 holds Eternal Night");
#endif
  }
  if(in->node){
    if(g->node_count>=(int32_t)(sizeof g->nodes/sizeof g->nodes[0]))
      HALT("The engine state holds no further node row.");
    Rec_nodes *row=&g->nodes[g->node_count];
    RECORD_INIT(row,g->node_count);
    PUT_STATED(row,wp,g->combat_square.wp,CAUSE_NODE_AURA,"globals:node aura");
    PUT_STATED(row,count,1,CAUSE_NODE_AURA,"globals:node aura");
    PUT_STATED_AT(row,wx,0,g->combat_square.wx,CAUSE_NODE_AURA,"globals:node aura");
    PUT_STATED_AT(row,wy,0,g->combat_square.wy,CAUSE_NODE_AURA,"globals:node aura");
    PUT_STATED(row,node_type,in->node_type,CAUSE_NODE_AURA,"globals:node aura");
    PUT_STATED(row,unknown_00,0,CAUSE_CONVENTION,"convention:the node is not on the combat square");
    PUT_STATED(row,unknown_01,0,CAUSE_CONVENTION,"convention:the node is not on the combat square");
#if BUILD == COM1
    PUT_STATED(row,flags,0,CAUSE_CONVENTION,"convention:the node is no Guardian node");
#endif
    g->node_count++;
  }
  if(!in->city){
    PUT_STATED(&g->DGROUP,g_9284,0,CAUSE_CONVENTION,"convention:no control states a city");
    PUT_STATED(&g->DGROUP,num_cities,0,CAUSE_CONVENTION,"convention:no control states a city");
  }else{
    if(g->city_count>=(int32_t)(sizeof g->_CITIES/sizeof g->_CITIES[0]))
      HALT("The engine state holds no further city row.");
    Rec__CITIES *city=&g->_CITIES[g->city_count];
    RECORD_INIT(city,g->city_count);
    PUT_STATED(city,wx,g->combat_square.wx,
      CAUSE_CONVENTION,"convention:the city is on the combat square");
    PUT_STATED(city,wy,g->combat_square.wy,
      CAUSE_CONVENTION,"convention:the city is on the combat square");
    PUT_STATED(city,wp,g->combat_square.wp,
      CAUSE_CONVENTION,"convention:the city is on the combat square");
    PUT_STATED(city,unknown_14,1,CAUSE_CONVENTION,"convention:the city record's byte +0x14 is 1");
    PUT_STATED(city,city_walls,in->walls_word?1:-1,CAUSE_GLOBALS,"globals:city walls");
#if BUILD == MOM131
    if(in->flying_fortress)HALT("MoM 1.31 offers no Flying Fortress.");
#endif
#if BUILD == COM1
    // CoM 1's Spell Wards: city enchantment CITY_ENCHANT_WARD_FIRST + realm race - Nature, the
    // byte BU_Apply_Battlefield_Effects tests (com1:0x90A70..0x90A7F), a bit of `spell_wards` per
    // realm in race order (DOS_SPELL_WARD_REALMS).
    int ward_first=CITY_ENCHANT_WARD_FIRST,ward_count=5;
#else
    int ward_first=-1,ward_count=0;
#endif
    for(int k=0;k<(int)(sizeof city->city_enchantments/sizeof city->city_enchantments[0]);k++){
      if(k==CITY_ENCHANT_WALL_OF_FIRE)
        PUT_STATED_AT(city,city_enchantments,k,in->wall_of_fire?1:0,
          CAUSE_GLOBALS,"globals:wall of fire");
      else if(k==CITY_ENCHANT_WALL_OF_DARKNESS)
        PUT_STATED_AT(city,city_enchantments,k,in->wall_of_darkness?1:0,CAUSE_GLOBALS,
          "globals:wall of darkness");
      else if(k==CITY_ENCHANT_CLOUD_OF_SHADOW)
        PUT_STATED_AT(city,city_enchantments,k,in->cloud_of_shadow?1:0,CAUSE_GLOBALS,
          "globals:cloud of shadow");
      else if(k==CITY_ENCHANT_HEAVENLY_LIGHT)
        PUT_STATED_AT(city,city_enchantments,k,in->heavenly_light?1:0,
          CAUSE_GLOBALS,"globals:heavenly light");
      else if(k>=ward_first&&k<ward_first+ward_count)
        PUT_STATED_AT(city,city_enchantments,k,((in->spell_wards>>(k-ward_first))&1)?1:0,
          CAUSE_SPELL_WARD,"globals:spell ward");
#if BUILD == CP160 || BUILD == COM1
      // CP 1.60 and CoM 1 offer Flying Fortress (`control_tables.js`); a 1.31 card states none.
      else if(k==CITY_ENCHANT_FLYING_FORTRESS)
        PUT_STATED_AT(city,city_enchantments,k,in->flying_fortress?1:0,
          CAUSE_GLOBALS,"globals:flying fortress");
#endif
      else PUT_STATED_AT(city,city_enchantments,k,0,
        CAUSE_CONVENTION,"convention:the city has no other enchantment");
    }
    g->city_count++;
    PUT_STATED(&g->DGROUP,num_cities,1,
      CAUSE_CONVENTION,"convention:the city is on the combat square");
    PUT_STATED(&g->DGROUP,g_9284,1,
      CAUSE_CONVENTION,"convention:an overland move into an enemy city");
    PUT_STATED(&g->DGROUP,g_9286,0,
      CAUSE_CONVENTION,"convention:an overland move into an enemy city");
  }
}
