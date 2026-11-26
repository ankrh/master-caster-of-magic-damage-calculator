// Unit calculation: the routines of `Reference docs/DOS reconstructed/unitcalc.c` that unit
// preparation runs, in MoM 1.31, CP 1.60 and CoM 1, whose differences are the reconstruction's
// `#if BUILD` branches at its sites. Each function is the routine of its name, with its arguments
// (the engine state `g` first), control flow, call order and the reconstruction's address
// annotation for each statement in the module's build (AT, native/engine.c); every record store
// goes through the recorder at that address. CP 1.60 keeps 1.31's record layouts; CoM 1's are
// its own (DOS_BINARY_LAYOUTS). In CoM 1 the loader, the constructor family (BU_Construct and its
// callees), the recompute (BU_Apply_Battlefield_Effects, BU_Recompute_Hit_Points) and
// Calc_Unit_Level are ported; the hero arms and the request writers halt as not ported. Predefined
// heroes require a complete native starting-talent outcome, stated by Calculator/dos_heroes.js.
// Hero equipment remains deferred, and an equipped slot halts where its unported item path would
// run. Movement is out of scope (CLAUDE.md, *Purpose and scope*): the movement stores these
// routines make are named at their sites and not made.
// Part of the engine module; included by native/engine.c, not compiled alone.

// A ranged type's class (RAT_CLASS, Calculator/dos_records.js): C's signed division truncates
// toward zero, as the engine's signed `idiv` by 10 does (131:0x9919A..0x991B5).
#define RAT_CLASS(ranged_type) ((ranged_type)/RAT_CLASS_DIVISOR)

// `_UNITS[unit_idx]`: one of the engine state's two, or a halt.
static Rec__UNITS *engine_unit(EngineState *g,int64_t unit_idx){
  if(unit_idx<0||unit_idx>=(int64_t)(sizeof g->_UNITS/sizeof g->_UNITS[0]))
    HALT("_UNITS: no unit of that index in the engine state.");
  return &g->_UNITS[unit_idx];
}
// `players[player]`, or a halt.
static Rec_players *engine_player(EngineState *g,int64_t player){
  if(player<0||player>=(int64_t)(sizeof g->players/sizeof g->players[0]))
    HALT("players: no player of that index in the engine state.");
  return &g->players[player];
}
// `BATTLE_UNIT[k]`, or a halt.
static Rec_BATTLE_UNIT *engine_battle_unit(EngineState *g,int64_t k){
  if(k<0||k>=DOS_BATTLE_UNIT_SLOTS)HALT("BATTLE_UNIT: no battle unit of that index.");
  return &g->BATTLE_UNIT[k];
}
// The index of side `controller` into a per-side array of `count` words, or a halt.
static int64_t side_index(int64_t controller,int64_t count){
  if(controller<0||controller>=count)
    HALT("A per-side battlefield array has no word for that side.");
  return controller;
}
#define SIDE_VALUE(rec,controller) \
  ((rec).value[side_index((controller),(int64_t)(sizeof (rec).value/sizeof (rec).value[0]))])

// A store adding `amount` to, or ORing `bits` into, the field `field` of the battle record `bu`,
// for the cause `cause`.
#define ADD(field,amount,cause,address) PUT(bu,field,(int64_t)bu->field+(amount),(cause),(address))
#define OR_BITS(field,bits,cause,address) \
  PUT(bu,field,(int64_t)(bu->field|(bits)),(cause),(address))

static void BU_Construct(EngineState *g,Rec_BATTLE_UNIT *bu);

// Load_Battle_Unit(unit_idx, bu) -- unitcalc.c:1995 [D41]. CoM 1 runs its own block between the
// row copy's clears and the damage loop (com1:0x8EB3A..0x8EC17) and its own damage snapshot
// (com1:0x8ECA9..0x8ECFF); the rest is 1.31's statements at CoM 1's addresses.
static void Load_Battle_Unit(EngineState *g,int64_t unit_idx,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  // `_fmemcpy(bu, &unit_types[_UNITS[unit_idx].type].Melee, 0x24)`: the row's bytes from +0x02,
  // including the two-byte over-copy into Combat_Effects that the next store clears. Each battle
  // record field lying within the copy is stored from the table's bytes at its offset in the
  // engine's record, in the layout's order.
  // 131:0x8EAC1,0x8EAD5,0x8EAEA
  if(unit->type>=UNIT_TYPE_ROWS)HALT("Load_Battle_Unit: the unit's type has no unit_types row.");
  const unsigned char *row=g->unit_types_bytes+(int64_t)unit->type*UNIT_TYPE_STRIDE+2;
  for(int32_t i=0;i<RECORD_FIELD_COUNT;i++){
    const RecordField *f=&RECORD_FIELDS[i];
    if(f->family!=RECORD_BATTLE_UNIT||f->store==FIELD_STORE_ABSENT
        ||f->layout_offset+f->width*(f->count?f->count:1)>BATTLE_UNIT_TYPE_COPY_BYTES)continue;
    if(f->count)HALT("Load_Battle_Unit: an array field lies within the row copy.");
    record_put(&bu->head,i,RECORD_NO_INDEX,field_decode(row+f->layout_offset,f),__func__,0x8EAEA,0,
      CAUSE_UNIT_TYPE);
  }
  PUT(bu,Combat_Effects,0,CAUSE_INITIAL,0x8EAF5);
  PUT(bu,melee_tohit,0,CAUSE_INITIAL,AT(0x8EAFE,0x8EAFE,0x8EAFB));
  PUT(bu,ranged_tohit,0,CAUSE_INITIAL,AT(0x8EB06,0x8EB06,0x8EB00));
  PUT(bu,tohit,0,CAUSE_INITIAL,AT(0x8EB0E,0x8EB0E,0x8EB05));
  PUT(bu,toblock,0,CAUSE_INITIAL,AT(0x8EB16,0x8EB16,0x8EB0A));
  PUT(bu,Weapon_Plus1,0,CAUSE_INITIAL,AT(0x8EB1E,0x8EB1E,0x8EB0F));
  PUT(bu,melee_attack_attributes,0,CAUSE_INITIAL,AT(0x8EB26,0x8EB26,0x8EB14));
  PUT(bu,ranged_attack_attributes,0,CAUSE_INITIAL,AT(0x8EB2F,0x8EB2F,0x8EB1A));
  PUT(bu,item_enchantments,0,CAUSE_INITIAL,AT(0x8EB3E,0x8EB3E,0x8EB26));
  PUT(bu,Extra_Hits,0,CAUSE_INITIAL,AT(0x8EB47,0x8EB47,0x8EB2C));
  PUT(bu,unit_idx,unit_idx,CAUSE_PERSISTENT_UNIT,AT(0x8EB4F,0x8EB4F,0x8EB31));
  PUT(bu,Web_HP,0,CAUSE_INITIAL,AT(0x8EB56,0x8EB56,0x8EB35));
#if BUILD == COM1
  // Word stores clear the accumulators two at a time (com1:0x8EB3A..0x8EB52), and the movement
  // cache `+0x6D` takes Battle_Unit_Moves2's unset mark, -1 (com1:0x8EB57).
  PUT(bu,Gold_Melee,0,CAUSE_INITIAL,0x8EB3A);
  PUT(bu,Gold_Ranged,0,CAUSE_INITIAL,0x8EB3A);
  PUT(bu,Gold_Defense,0,CAUSE_INITIAL,0x8EB40);
  PUT(bu,Gold_Resist,0,CAUSE_INITIAL,0x8EB40);
  PUT(bu,Gold_Hits,0,CAUSE_INITIAL,0x8EB46);
  PUT(bu,Grey_Melee,0,CAUSE_INITIAL,0x8EB46);
  PUT(bu,Grey_Ranged,0,CAUSE_INITIAL,0x8EB4C);
  PUT(bu,Grey_Defense,0,CAUSE_INITIAL,0x8EB4C);
  PUT(bu,Grey_Resist,0,CAUSE_INITIAL,0x8EB52);
  PUT(bu,Grey_Hits,-1,CAUSE_INITIAL,0x8EB57);
  PUT(bu,bufpi,BU_PICTURE_UNASSIGNED,CAUSE_INITIAL,0x8EB67);
  PUT(bu,status,bus_Active,CAUSE_INITIAL,0x8EB6D);
  // The table of `Unused_1Bh` by level (com1:0x8DD5B, read through cs:0x018B at com1:0x8EC12):
  // the item-power summons' budget its one reader spends (com1:0x85546, F449.5b).
  static const int8_t com1_unknown_1b_by_level[9]={0x0A,0x0D,0x11,0x15,0x1C,0x24,0x2C,0x37,0x42};
  // The owner and the Level are read here and kept (com1:0x8EB7E, 0x8EB82).
  int64_t owner=unit->owner_idx;
  int64_t level=unit->Level;
  if(unit->enchantments&UE_FOCUS_MAGIC){                                       // com1:0x8EB87
    if(bu->ammo<=COM1_FOCUS_MAGIC_AMMO_FLOOR)                                  // com1:0x8EB94, signed
      PUT(bu,ammo,COM1_FOCUS_MAGIC_AMMO_FLOOR,CAUSE_FOCUS_MAGIC,0x8EB9B);
  }
  if(unit->Hero_Slot>HERO_SLOT_NONE&&owner>PLAYER_NONE)                        // com1:0x8EBA2, 0x8EBB3
    NOT_PORTED("Load_Battle_Unit's CoM 1 hero ammunition (com1:0x8EBB8..0x8EBFC)");
  PUT(bu,controller_idx,owner,CAUSE_PERSISTENT_UNIT,0x8EC04);
  PUT(bu,Move_Flags,bu->Move_Flags&0x00FFu,CAUSE_INITIAL,0x8EC08);              // high byte
  if(level<0||level>=(int64_t)sizeof com1_unknown_1b_by_level)
    HALT("Load_Battle_Unit: CoM 1's level table is read past its nine bytes (com1:0x8EC12).");
  PUT(bu,Unused_1Bh,com1_unknown_1b_by_level[level],CAUSE_UNIT_LEVEL,0x8EC17);
#else
  PUT(bu,Gold_Melee,0,CAUSE_INITIAL,0x8EB5E);
  PUT(bu,Gold_Ranged,0,CAUSE_INITIAL,0x8EB66);
  PUT(bu,Gold_Defense,0,CAUSE_INITIAL,0x8EB6E);
  PUT(bu,Gold_Resist,0,CAUSE_INITIAL,0x8EB76);
  PUT(bu,Gold_Hits,0,CAUSE_INITIAL,0x8EB7E);
  PUT(bu,Grey_Melee,0,CAUSE_INITIAL,0x8EB86);
  PUT(bu,Grey_Ranged,0,CAUSE_INITIAL,0x8EB8E);
  PUT(bu,Grey_Defense,0,CAUSE_INITIAL,0x8EB96);
  PUT(bu,Grey_Resist,0,CAUSE_INITIAL,0x8EB9E);
  PUT(bu,bufpi,BU_PICTURE_UNASSIGNED,CAUSE_INITIAL,0x8EBA6);
  PUT(bu,status,bus_Active,CAUSE_INITIAL,0x8EBAF);
  PUT(bu,controller_idx,unit->owner_idx,CAUSE_PERSISTENT_UNIT,0x8EBC7);
#endif
  for(int i=0;i<BATTLE_DAMAGE_KIND_COUNT;++i)
    PUT_AT(bu,damage,i,0,CAUSE_INITIAL,AT(0x8EBCF,0x8EBCF,0x8EC25));
  PUT(bu,enchantments,0,CAUSE_INITIAL,AT(0x8EBE8,0x8EBE8,0x8EC39));
  PUT(bu,Suppression,0,CAUSE_INITIAL,AT(0x8EBF1,0x8EBF1,0x8EC3F));
  PUT(bu,mana_max,0,CAUSE_INITIAL,AT(0x8EBF9,0x8EBF9,0x8EC44));
  PUT(bu,Item_Charges,0,CAUSE_INITIAL,AT(0x8EC01,0x8EC01,0x8EC49));
  PUT(bu,target_battle_unit_idx,BU_TARGET_NONE,CAUSE_INITIAL,AT(0x8EC09,0x8EC09,0x8EC4E));
  PUT(bu,Poison_Strength,0,CAUSE_INITIAL,AT(0x8EC11,0x8EC11,0x8EC53));
  // 131:0x8EC16..0x8EC20 (com1:0x8EC58..0x8EC62): `bu->upkeep = Unit_Upkeep_0x961F3(unit_idx)`.
  // The callee is not reconstructed and nothing modelled reads upkeep, so this store is not made.
  if(bu->attack_attributes&ATT_POISON){                                        // 131:0x8EC27  com1:0x8EC69
    PUT(bu,Poison_Strength,bu->Spec_Att_Attrib,CAUSE_POISON,AT(0x8EC39,0x8EC39,0x8EC7B));
    if(bu->ranged_type!=RAT_MULTIPLE_GAZE)                                     // 131:0x8EC40  com1:0x8EC82
      PUT(bu,Spec_Att_Attrib,0,CAUSE_POISON,AT(0x8EC4A,0x8EC4A,0x8EC8C));
  }
  BU_Construct(g,bu);                                                          // 131:0x8EC57  com1:0x8EC99
  PUT(bu,mana,bu->mana_max,CAUSE_INITIAL,AT(0x8EC66,0x8EC66,0x8ECA5));
#if BUILD == COM1
  // The persistent record's Damage and moves2_max are read while it is current (com1:0x8ECB5,
  // 0x8ECB9). `bu` is a battle unit of `[0x922A]`, never the display buffer `[0x9226]` it is
  // compared with (com1:0x8ECC4..0x8ECD4; F475, F739), so the moves2_max store (com1:0x8ECD6) is
  // not reached.
  int64_t damage=unit->Damage;
  PUT_AT(bu,damage,0,damage,CAUSE_PERSISTENT_UNIT,0x8ECC0);
  // `cbw; idiv byte [bu+0x10]`: signed 16-by-8 division, quotient AL, remainder AH (com1:0x8ECDA).
  if(!bu->hits)HALT("Load_Battle_Unit: the unit's hits are 0, which its Damage is divided by "
    "(com1:0x8ECDD).");
  int64_t quotient=damage/bu->hits;
  if(quotient<-128||quotient>127)HALT("Load_Battle_Unit: CoM 1's byte division overflows its "
    "quotient (com1:0x8ECDD).");
  PUT(bu,front_figure_damage,damage%bu->hits,CAUSE_PERSISTENT_UNIT,0x8ECE1);
  PUT(bu,Cur_Figures,(int8_t)(bu->Max_Figures-quotient),CAUSE_PERSISTENT_UNIT,0x8ECEB);
  if(bu->Cur_Figures<=0){                                                      // com1:0x8ECEF, 0x8ECF2
    PUT(bu,Cur_Figures,1,CAUSE_PERSISTENT_UNIT,0x8ECF4);
    PUT(bu,front_figure_damage,(int64_t)bu->hits-1,CAUSE_PERSISTENT_UNIT,0x8ECFF);  // `dec dl`
  }
#else
  PUT_AT(bu,damage,0,unit->Damage,CAUSE_PERSISTENT_UNIT,0x8EC7D);
  // Two signed divide idioms, `cbw / cwd / idiv bx`: C's truncating `/` and `%`.
  if(!bu->hits)HALT("Load_Battle_Unit: the unit's hits are 0, which its Damage is divided by "
    "(131:0x8EC9F).");
  PUT(bu,front_figure_damage,(int64_t)unit->Damage%bu->hits,CAUSE_PERSISTENT_UNIT,0x8EC9F);
  PUT(bu,Cur_Figures,bu->Max_Figures-(int64_t)unit->Damage/bu->hits,CAUSE_PERSISTENT_UNIT,0x8ECD4);
#if BUILD == CP160
  // `cmp dl,0 / jg` on the byte the store just made (160:0x8ECD8, 0x8ECDB).
  if(bu->Cur_Figures<=0){
    PUT(bu,Cur_Figures,1,CAUSE_PERSISTENT_UNIT,0x8ECDD);
    PUT(bu,front_figure_damage,(int64_t)bu->hits-1,CAUSE_PERSISTENT_UNIT,0x8ECE8);  // `dec dl`
  }
#endif
#endif
  PUT(bu,Atk_FigLoss,0,CAUSE_INITIAL,AT(0x8ECDB,0x8ECFF,0x8ED30));
  PUT(bu,Confusion_State,0,CAUSE_INITIAL,AT(0x8ECE4,0x8ED05,0x8ED34));
  PUT(bu,gibs,0,CAUSE_INITIAL,AT(0x8ECEC,0x8ED0A,0x8ED38));
  PUT(bu,Unknown_5A,0,CAUSE_INITIAL,AT(0x8ECF5,0x8ED10,0x8ED3C));
  PUT(bu,Unknown_5A,0,CAUSE_INITIAL,AT(0x8ECFE,0x8ED16,0x8ED40));
  PUT(bu,Melee_Anim,0,CAUSE_INITIAL,AT(0x8ED07,0x8ED1C,0x8ED44));
  PUT(bu,outline_magic_realm,0,CAUSE_INITIAL,AT(0x8ED10,0x8ED22,0x8ED48));
  PUT(bu,move_anim_ctr,0,CAUSE_INITIAL,AT(0x8ED19,0x8ED28,0x8ED4C));
  PUT(bu,Moving,0,CAUSE_INITIAL,AT(0x8ED22,0x8ED2E,0x8ED50));
  PUT(bu,action,0,CAUSE_INITIAL,AT(0x8ED2B,0x8ED34,0x8ED54));
  PUT(bu,Always_Animate,0,CAUSE_INITIAL,AT(0x8ED34,0x8ED3A,0x8ED58));
  PUT(bu,Image_Effect,0,CAUSE_INITIAL,AT(0x8ED3D,0x8ED40,0x8ED5C));
  PUT(bu,Move_Bob,0,CAUSE_INITIAL,AT(0x8ED46,0x8ED46,0x8ED60));
  // ENGINE-CLAIM[heroEmptyItemCharges]
  // PROVENANCE[heroEmptyItemCharges]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:2dd56ea47e0b7e9184477867
  if(unit->Hero_Slot>HERO_SLOT_NONE){                                          // 131:0x8ED5D  com1:0x8ED75
    // D41: the first equipped item supplies charges only for a signed item index > -1.
    // HeroSlot_Create_Unit_AC2B6 initializes each empty slot to -1 (F505, 131:0xAC396).
    // 131:0x8ED92..0x8ED97
    if(engine_hero_slot(g,unit->owner_idx,unit->Hero_Slot)->Items[0]>ITEM_SLOT_EMPTY)
      NOT_PORTED("Load_Battle_Unit's equipped-item charge read (131:0x8ED99..0x8EDF3)");
  }
}

static void BU_Apply_Level_Bonus(EngineState *g,int64_t unit_idx,Rec_BATTLE_UNIT *bu);
static void BU_Apply_Specials(EngineState *g,Rec_BATTLE_UNIT *bu,uint32_t ench,int64_t mut);
static void BU_Apply_Hero_Abilities(EngineState *g,int64_t unit_idx,Rec_BATTLE_UNIT *bu);
static uint32_t BU_Apply_Hero_Items(EngineState *g,int64_t si,Rec_BATTLE_UNIT *bu);
// BU_HitPoints's return: the hits in AX in 1.31, and in CP 1.60 and CoM 1 the hits in AX and the
// Gold_Hits in DX (the caller's stores, 131:0x8F306; 160:0x8F2F3, 0x8F2F7).
#if BUILD == MOM131
typedef int64_t HitPoints;
#elif BUILD == CP160 || BUILD == COM1
typedef struct {int64_t hits,gold_hits;} HitPoints;
#endif
static HitPoints BU_HitPoints(EngineState *g,int64_t si);

#if BUILD == COM1
// Set_Mana_Max_From_Table -- unitcalc.c, section R6.1b (com1:0x8F379). The constructor's near
// helper: the mana of the three unit types its `cs:0x17D7` table names, Angel 24, Apprentices 14
// and Djinn 35, over the Caster store before it. It shares the constructor's `si` and battle unit.
static void Set_Mana_Max_From_Table(EngineState *g,int64_t si,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  static const uint8_t mana_override_table[6]={COM1_UT_ANGEL,24,COM1_UT_APPRENTICES,14,
    COM1_UT_DJINN,35};                                                         // com1:0x8F3A7..0x8F3AD
  int64_t type=engine_unit(g,si)->type;                                        // com1:0x8F385
  for(int di=0;di<5;di+=2){                                                    // com1:0x8F389..0x8F397
    if(mana_override_table[di]==type){                                         // com1:0x8F38B
      PUT(bu,mana_max,mana_override_table[di+1],CAUSE_UNIT_TYPE,0x8F3A2);      // com1:0x8F39A
      return;                                                                  // com1:0x8F3A6
    }
  }
}                                                                              // com1:0x8F399

// Eternal_Night_Penalty_0x90B11 -- unitcalc.c, section R6.1c/R6.1d (com1:0x90B11). The near body
// the constructor calls (com1:0x8F2A3), reading its battle unit: each player holding Eternal Night
// other than the unit's controller takes 1 resistance from a unit whose race is not Death.
static void Eternal_Night_Penalty_0x90B11(EngineState *g,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  int64_t p=0;                                                                 // com1:0x90B11
  do{
    if(engine_player(g,p)->Globals[OE_ETERNAL_NIGHT]!=0                        // com1:0x90B1A
        &&bu->controller_idx!=p                                                // com1:0x90B24
        &&bu->race!=rt_Death){                                                 // com1:0x90B2A
      ADD(resist,-1,CAUSE_ETERNAL_NIGHT_HELD,0x90B31);
      ADD(Grey_Resist,1,CAUSE_ETERNAL_NIGHT_HELD,0x90B35);
    }
    p++;                                                                       // com1:0x90B39
  }while(p<g->DGROUP.num_players);                                             // com1:0x90B3A
}
#endif

// BU_Construct(bu) -- unitcalc.c:2829 [R6.1b].
static void BU_Construct(EngineState *g,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  int64_t si=bu->unit_idx;                                                     // 131:0x8EE05  com1:=
#if BUILD == COM1
  PUT(bu,toblock,0,CAUSE_INITIAL,0x8EE0C);
#endif
  Rec__UNITS *unit=engine_unit(g,si);
  int64_t mutations=unit->mutations;                                           // 131:0x8EE0C  com1:0x8EE11
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
#if BUILD == COM1
  if(unit->type==COM1_UT_ZOMBIES)ADD(toblock,-1,CAUSE_ZOMBIES_TO_BLOCK,0x8EE31);           // com1:0x8EE28
  if(unit->type==COM1_UT_GOLEM)                                                // com1:0x8EE37
    OR_BITS(item_enchantments,UE_RESIST_ELEMENTS,CAUSE_GOLEM_RESIST_ELEMENTS,0x8EE40);
#endif
  PUT(bu,tohit,type.To_Hit,CAUSE_UNIT_TYPE,AT(0x8EE1F,0x8EE1F,0x8EE47));
  PUT(bu,melee_tohit,0,CAUSE_INITIAL,AT(0x8EE48,0x8EE48,0x8EE5B));
  PUT(bu,ranged_tohit,0,CAUSE_INITIAL,AT(0x8EE53,0x8EE4D,0x8EE60));
#if BUILD == MOM131 || BUILD == CP160
  PUT(bu,toblock,0,CAUSE_INITIAL,AT(0x8EE5B,0x8EE52));
#endif
  PUT(bu,Gold_Melee,0,CAUSE_INITIAL,AT(0x8EE63,0x8EE57,0x8EE65));
  PUT(bu,Gold_Ranged,0,CAUSE_INITIAL,AT(0x8EE6B,0x8EE5C,0x8EE6A));
  PUT(bu,Gold_Defense,0,CAUSE_INITIAL,AT(0x8EE73,0x8EE61,0x8EE6F));
  PUT(bu,Gold_Resist,0,CAUSE_INITIAL,AT(0x8EE7B,0x8EE66,0x8EE74));
  PUT(bu,Gold_Hits,0,CAUSE_INITIAL,AT(0x8EE83,0x8EE6B,0x8EE79));
  PUT(bu,Grey_Melee,0,CAUSE_INITIAL,AT(0x8EE8B,0x8EE70,0x8EE7E));
  PUT(bu,Grey_Ranged,0,CAUSE_INITIAL,AT(0x8EE93,0x8EE75,0x8EE83));
  PUT(bu,Grey_Defense,0,CAUSE_INITIAL,AT(0x8EE9B,0x8EE7A,0x8EE88));
  PUT(bu,Grey_Resist,0,CAUSE_INITIAL,AT(0x8EEA3,0x8EE7F,0x8EE8D));
#if BUILD == COM1
  // The persistent record's weapon quality; `mutations` keeps the value read above, and the
  // quality read below re-reads the record.
  if(unit->type==COM1_UT_CATAPULT&&unit->wp==COM1_CATAPULT_MAGIC_WP)           // com1:0x8EEA4, 0x8EEA8
    PUT(unit,mutations,UM_MAGIC_WEAPONS,CAUSE_CATAPULT_WEAPON,0x8EEAF);
#endif
  PUT(bu,resist,type.Resist,CAUSE_UNIT_TYPE,AT(0x8EEA8,0x8EE84,0x8EEDE));
#if BUILD == CP160
  // The type row's attribute bits copied again over those the record holds (160:0x8EE90): the
  // Attribs_2 bits USA2_TYPE_IMPORT_MASK, the Attribs_1 high byte's Weapon Immunity bit and its
  // whole low byte, the Abilities low byte, and the Move_Flags byte. The Attribs_2 store is a byte
  // store (`26 80 67 1A D7`, 160:0x8EED8), which leaves the byte after it as it was.
  PUT(bu,Attribs_2,(bu->Attribs_2&USA2_TYPE_IMPORT_KEEP)|(type.Attribs_2&USA2_TYPE_IMPORT_MASK),
    CAUSE_UNIT_TYPE,0x8EED8);
  PUT(bu,Attribs_1,(bu->Attribs_1&~(uint32_t)USA_IMMUNITY_WEAPON)
    |(type.Attribs_1&USA_IMMUNITY_WEAPON),CAUSE_UNIT_TYPE,0x8EEE5);           // high byte
  PUT(bu,Attribs_1,(bu->Attribs_1&0xFF00u)|(type.Attribs_1&0x00FFu),
    CAUSE_UNIT_TYPE,0x8EEEF);                                                  // low byte
  PUT(bu,Abilities,(bu->Abilities&0xFF00u)|(type.Abilities&0x00FFu),
    CAUSE_UNIT_TYPE,0x8EEF4);                                                  // low byte
  PUT(bu,Move_Flags,type.Move_Flags,CAUSE_UNIT_TYPE,0x8EEF9);
#elif BUILD == COM1
  // The same re-copy (com1:0x8EE9E), with the whole Abilities word, and the Move_Flags word's low
  // byte, which the row's one-byte Move_Flags is.
  PUT(bu,Attribs_2,(bu->Attribs_2&USA2_TYPE_IMPORT_KEEP)|(type.Attribs_2&USA2_TYPE_IMPORT_MASK),
    CAUSE_UNIT_TYPE,0x8EEE6);
  PUT(bu,Attribs_1,(bu->Attribs_1&~(uint32_t)USA_IMMUNITY_WEAPON)
    |(type.Attribs_1&USA_IMMUNITY_WEAPON),CAUSE_UNIT_TYPE,0x8EEF3);           // high byte
  PUT(bu,Attribs_1,(bu->Attribs_1&0xFF00u)|(type.Attribs_1&0x00FFu),
    CAUSE_UNIT_TYPE,0x8EEFD);                                                  // low byte
  PUT(bu,Abilities,type.Abilities,CAUSE_UNIT_TYPE,0x8EF02);
  PUT(bu,Move_Flags,(bu->Move_Flags&0xFF00u)|type.Move_Flags,CAUSE_UNIT_TYPE,0x8EF07);
#endif
#if BUILD == COM1
  // Defense is loaded first and melee stored first (com1:0x8EF0D, 0x8EF12).
  PUT(bu,melee,type.Melee,CAUSE_UNIT_TYPE,0x8EF19);
  PUT(bu,defense,type.Defense,CAUSE_UNIT_TYPE,0x8EF1D);
#else
  PUT(bu,defense,type.Defense,CAUSE_UNIT_TYPE,AT(0x8EECC,0x8EEFF));
  PUT(bu,melee,type.Melee,CAUSE_UNIT_TYPE,AT(0x8EEF0,0x8EF04));
#endif
  PUT(bu,ranged,type.Ranged,CAUSE_UNIT_TYPE,AT(0x8EF13,0x8EF13,0x8EF21));
#if BUILD == COM1
  // One store of 0, 40 or 20 (com1:0x8EF45..0x8EF59), then the type's mana table.
  int64_t mana=0;
  if(bu->Attribs_1&USA_CASTER_40)mana=40;                                      // com1:0x8EF47, 0x8EF4F
  if(bu->Attribs_1&USA_CASTER_20)mana=20;                                      // com1:0x8EF51, 0x8EF59
  PUT(bu,mana_max,mana,mana?CAUSE_CASTER:CAUSE_INITIAL,0x8EF5B);
  Set_Mana_Max_From_Table(g,si,bu);                                            // com1:0x8EF5F
#else
  if(bu->Attribs_1&USA_CASTER_40)PUT(bu,mana_max,40,CAUSE_CASTER,0x8EF45);
  if(bu->Attribs_1&USA_CASTER_20)PUT(bu,mana_max,20,CAUSE_CASTER,0x8EF58);
#endif
  BU_Apply_Level_Bonus(g,si,bu);                                               // 131:0x8EF66  com1:0x8EF6A
#if BUILD == COM1
  // The hero block comes before Lucky in CoM 1 (com1:0x8EF7C).
  if(unit->Hero_Slot>HERO_SLOT_NONE)
    NOT_PORTED("BU_Construct's CoM 1 hero block (com1:0x8EF83..0x8EFAB)");
#endif
  if(bu->Attribs_1&USA_LUCKY){                                                 // 131:0x8EF6F  com1:0x8EFB1
    ADD(tohit,1,CAUSE_LUCKY,AT(0x8EF7A,0x8EF7A,0x8EFB9));
    ADD(toblock,1,CAUSE_LUCKY,AT(0x8EF8A,0x8EF8A,0x8EFC3));
    ADD(resist,1,CAUSE_LUCKY,AT(0x8EF9A,0x8EF9A,0x8EFCD));
    ADD(Gold_Resist,1,CAUSE_LUCKY,AT(0x8EFAA,0x8EFAA,0x8EFD7));
  }
#if BUILD == MOM131 || BUILD == CP160
  // ENGINE-CLAIM[heroConstructorPrerequisites]
  // PROVENANCE[heroConstructorPrerequisites]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:7e3e0ac26de010a212e0acb5
  if(unit->Hero_Slot>HERO_SLOT_NONE){                                          // 131:0x8EFC3
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_HERO_WEAPON,0x8EFD7);
    BU_Apply_Hero_Abilities(g,si,bu);                                          // 131:0x8EFE5
    BU_Apply_Hero_Items(g,si,bu);                                              // 131:0x8EFF3
  }
#endif
#if BUILD == COM1
  PUT(bu,item_enchantments,bu->item_enchantments&~UE_LAND_LINK,CAUSE_LAND_LINKING,0x8EFFA);
#endif
  uint32_t ench=unit->enchantments|bu->item_enchantments;                      // 131:0x8F005  160:0x8F007  com1:0x8EFEF
#if BUILD == CP160
  // 160:0x8F020..0x8F029: a test of Endurance's bit, whose `inc toblock` the jump after it leaves
  // unreachable.
  if(ench&UE_INVISIBILITY)                                                     // 160:0x8F02D
    OR_BITS(Abilities,UA_INVISIBILITY,CAUSE_ENCHANTMENT_INVISIBILITY,0x8F034);
#endif
  int64_t quality=unit->mutations&UM_WEAPON_QUALITY_MASK;                      // 131:0x8F02A  160:0x8F03D  com1:0x8F024, re-read
  if(quality>0){                                                               // 131:0x8F035  160:0x8F048  com1:0x8F02F
    if(bu->melee>0){                                                           // 131:0x8F041  160:0x8F053  com1:0x8F03A
      ADD(melee,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F055,0x8F067,0x8F048));
      ADD(Gold_Melee,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F067,0x8F079,0x8F054));
      ADD(melee_tohit,1,CAUSE_WEAPON_QUALITY,AT(0x8F077,0x8F089,0x8F05E));
    }
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE                           // 131:0x8F089  160:0x8F09B  com1:0x8F070
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_BOULDER                        // 131:0x8F09C  160:0x8F0AE  com1:0x8F083
        ||bu->ranged_type==RAT_THROWN){                                        // 131:0x8F0A4  160:0x8F0B6  com1:0x8F08B
#if BUILD == COM1
      if(!(ench&UE_FOCUS_MAGIC))                                               // com1:0x8F095
#endif
      {
        ADD(ranged,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F0BA,0x8F0CC,0x8F0A1));
        ADD(Gold_Ranged,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F0CD,0x8F0DF,0x8F0A5));
        ADD(ranged_tohit,1,CAUSE_WEAPON_QUALITY,AT(0x8F0DD,0x8F0EC,0x8F0AF));
      }
    }
    ADD(defense,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F0F0,0x8F0F9,0x8F0BC));
    ADD(Gold_Defense,quality-1,CAUSE_WEAPON_QUALITY,AT(0x8F103,0x8F106,0x8F0C9));
    PUT(bu,Weapon_Plus1,quality+1,CAUSE_WEAPON_QUALITY,AT(0x8F10F,0x8F10F,0x8F0D2));
  }
#if BUILD == COM1
  BU_Apply_Specials(g,bu,ench,mutations);                                      // com1:0x8F0E8, before Chaos Surge
#endif
#if BUILD == MOM131 || BUILD == CP160
  int chaos_flag=0;                                                            // 131:0x8F113
#endif
#if BUILD == MOM131
  // Chaos Surge. The loop's read carries no player term: every iteration reads player 0's byte
  // (DS:0xA356, `unitcalc.c`, `BU_Construct`, 131:0x8F11C), so any positive count of players
  // leaves the flag at that one byte's answer.
  for(int64_t di=0;di<g->DGROUP.num_players;di++){                             // 131:0x8F118..0x8F12D
    if(engine_player(g,PLAYER0_CHAOS_SURGE_PLAYER)->Globals[OE_CHAOS_SURGE]>0) // 131:0x8F11C
      chaos_flag=1;                                                            // 131:0x8F123
  }
#elif BUILD == CP160
  // Chaos Surge: each player's byte, read by the loop body CP 1.60 relocated to 160:0x8F177.
  for(int64_t di=0;di<g->DGROUP.num_players;di++){                             // 160:0x8F118..0x8F12D
    if(engine_player(g,di)->Globals[OE_CHAOS_SURGE]>0)                         // 160:0x8F17E
      chaos_flag=1;                                                            // 160:0x8F185
  }
#endif
#if BUILD == MOM131 || BUILD == CP160
  if(chaos_flag==1&&bu->race==rt_Chaos){                                       // 131:0x8F12F, 0x8F138
    if(bu->ranged>0){                                                          // 131:0x8F142
      ADD(ranged,2,CAUSE_CHAOS_SURGE_HELD,AT(0x8F155,0x8F14F));
      ADD(Gold_Ranged,2,CAUSE_CHAOS_SURGE_HELD,AT(0x8F165,0x8F159));
    }
    if(bu->melee>0){                                                           // 131:0x8F16C  160:0x8F15D
      ADD(melee,2,CAUSE_CHAOS_SURGE_HELD,AT(0x8F17D,0x8F168));
      ADD(Gold_Melee,2,CAUSE_CHAOS_SURGE_HELD,AT(0x8F18C,0x8F171));
    }
  }
#elif BUILD == COM1
  // Chaos Surge counts the players whose byte is not 0 (`cmp 0 / je`, com1:0x8F0F9), and a Chaos
  // unit takes the count plus one, to melee one more, and to resistance unguarded.
  int64_t holders=0;                                                           // com1:0x8F0EE
  for(int64_t di=0;di<g->DGROUP.num_players;di++){                             // com1:0x8F0F0..0x8F106
    if(engine_player(g,di)->Globals[OE_CHAOS_SURGE]!=0)holders++;              // com1:0x8F0F9, 0x8F100
  }
  if(holders!=0){                                                              // com1:0x8F108
    holders++;                                                                 // com1:0x8F10C
    if(bu->race==rt_Chaos){                                                    // com1:0x8F110
      if(bu->ranged>0){                                                        // com1:0x8F117
        ADD(ranged,holders,CAUSE_CHAOS_SURGE_HELD,0x8F11E);
        ADD(Gold_Ranged,holders,CAUSE_CHAOS_SURGE_HELD,0x8F122);
      }
      if(bu->melee>0){                                                         // com1:0x8F126
        ADD(melee,holders,CAUSE_CHAOS_SURGE_HELD,0x8F12C);
        ADD(Gold_Melee,holders,CAUSE_CHAOS_SURGE_HELD,0x8F12F);
        ADD(melee,1,CAUSE_CHAOS_SURGE_HELD,0x8F133);
        ADD(Gold_Melee,1,CAUSE_CHAOS_SURGE_HELD,0x8F136);
      }
      ADD(resist,holders,CAUSE_CHAOS_SURGE_HELD,0x8F13A);
      ADD(Gold_Resist,holders,CAUSE_CHAOS_SURGE_HELD,0x8F13E);
    }
  }
#endif
#if BUILD == MOM131
  // Holy Arms / Holy Weapon, inline in 1.31 (CP 1.60 and CoM 1 run them in BU_Apply_Specials).
  // `players[].holy_arms` is `Globals[0x13]` (DS 0x9ECA + 0x495,
  // `Reference docs/DOS reconstructed/F398.records.evidence.md`, *Player record*).
  int32_t grant_cause=0;
  if(engine_player(g,unit->owner_idx)->Globals[OE_HOLY_ARMS]>0                 // 131:0x8F1A8
      &&!(bu->Abilities&UA_FANTASTIC)                                          // 131:0x8F1B2
      &&!(mutations&UM_UNDEAD)){                                               // 131:0x8F1BA
    grant_cause=CAUSE_HOLY_ARMS;                                               // 131:0x8F1D0
  }else if(ench&UE_HOLY_WEAPON){                                               // 131:0x8F1C9
    grant_cause=CAUSE_HOLY_WEAPON;
  }
  if(grant_cause){
    OR_BITS(enchantments,UE_HOLY_WEAPON,grant_cause,0x8F1E8);
    ADD(melee_tohit,1,grant_cause,0x8F1EF);
    if(bu->ranged_type==RAT_THROWN                                             // 131:0x8F1FF
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_BOULDER                        // 131:0x8F214
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE){                      // 131:0x8F227
      ADD(ranged_tohit,1,grant_cause,0x8F22F);
    }
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,grant_cause,0x8F249);
  }
  if((bu->Abilities&UA_FANTASTIC)||bu->race>=rt_Generic){                      // 131:0x8F251, 0x8F25C
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_FANTASTIC_WEAPON,0x8F270);
  }
#endif
  if(bu->Abilities&UA_NONCORPOREAL)                                            // 131:0x8F278  com1:0x8F250
    OR_BITS(Move_Flags,MV_SWIMMING,CAUSE_NON_CORPOREAL,AT(0x8F28C,0x8F28C,0x8F264));
#if BUILD == MOM131 || BUILD == CP160
  BU_Apply_Specials(g,bu,ench,mutations);                                      // 131:0x8F2A2
  // 131:0x8F2A9..0x8F2B2: `bu->movement_points = Unit_Moves2(si)`, and 131:0x8F2C2..0x8F2F8,
  // the merged-enchantment recompute feeding Flight's `movement_points = 6`, which CP 1.60 jumps
  // over (160:0x8F2B6). Movement is out of scope; neither store is made.
#elif BUILD == COM1
  // Survival Instinct, read for the battle controller: `cmp 0 / je` (com1:0x8F277).
  if(engine_player(g,bu->controller_idx)->Globals[OE_SURVIVAL_INSTINCT]!=0     // com1:0x8F277
      &&bu->race>=RACE_FIRST_FANTASTIC){                                       // com1:0x8F27F
    ADD(resist,2,CAUSE_SURVIVAL_INSTINCT,0x8F286);
    ADD(Gold_Resist,2,CAUSE_SURVIVAL_INSTINCT,0x8F28B);
    ADD(tohit,1,CAUSE_SURVIVAL_INSTINCT,0x8F290);
    ADD(defense,1,CAUSE_SURVIVAL_INSTINCT,0x8F299);
    ADD(Gold_Defense,1,CAUSE_SURVIVAL_INSTINCT,0x8F29E);
  }
  Eternal_Night_Penalty_0x90B11(g,bu);                                         // com1:0x8F2A3
  // com1:0x8F2C2..0x8F2D8 recompute the merged enchantments, which nothing reads after; CoM 1
  // stores no movement here.
#endif
#if BUILD == MOM131
  PUT(bu,hits,BU_HitPoints(g,si),CAUSE_HIT_POINTS,0x8F306);
#elif BUILD == CP160 || BUILD == COM1
  HitPoints hit_points=BU_HitPoints(g,si);                                     // 160:0x8F2FF  com1:0x8F2FB
  PUT(bu,hits,hit_points.hits,CAUSE_HIT_POINTS,AT(0x8F2F3,0x8F2F3,0x8F302));   // AL
  PUT(bu,Gold_Hits,hit_points.gold_hits,CAUSE_GOLD_HITS,AT(0x8F2F7,0x8F2F7,0x8F306));  // DL
#endif
}

// BU_Apply_Level_Bonus(unit_idx, bu) -- unitcalc.c:2756 [R6.1f].
static void BU_Apply_Level_Bonus(EngineState *g,int64_t unit_idx,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  int64_t di=unit_idx;                                                         // 131:0x8F886  com1:=
  Rec__UNITS *unit=engine_unit(g,di);
  int64_t si=unit->Level;                                                      // 131:0x8F889..0x8F899  com1:=
#if BUILD == MOM131 || BUILD == CP160
  if((unit->enchantments&UE_HEROISM)||(bu->enchantments&UE_HEROISM)){          // 131:0x8F8A8..0x8F8C8
    if(si<3)si=3;                                                              // 131:0x8F8CF, 0x8F8D4
  }
#elif BUILD == COM1
  // Heroism's floor is 3, and below the type bound one more for the owner's Warlord retort and
  // one more for its Crusade; the floored level, or 0 for a type at or above the bound, is stored
  // on the persistent record (com1:0x8F8EE). Where the floor raises the level, its steps are
  // traced as terms with their causes (TRACE_TERM); otherwise the store leaves the level as it was.
  if((unit->enchantments&UE_HEROISM)||(bu->enchantments&UE_HEROISM)){          // com1:0x8F89C, 0x8F8A4
    int64_t cx=UNIT_LEVEL_HEROISM;                                             // com1:0x8F8B3
    int warlord=0,crusade=0;
    if(unit->type<COM1_UNITTYPE_NORMAL_CEILING){                               // com1:0x8F8B6, unsigned
      const Rec_players *owner=engine_player(g,unit->owner_idx);               // com1:0x8F8BD
      warlord=owner->warlord>0;                                                // com1:0x8F8CA
      if(warlord)cx++;                                                         // com1:0x8F8D1
      crusade=owner->Globals[OE_CRUSADE]>0;                                    // com1:0x8F8D2
      if(crusade)cx++;                                                         // com1:0x8F8D9
    }
    if(si<cx){                                                                 // com1:0x8F8DB
      si=cx;                                                                   // com1:0x8F8DF
      int64_t floor=UNIT_LEVEL_HEROISM;
      TRACE_TERM("level",floor,CAUSE_HEROISM,0x8F8B3);
      if(warlord)TRACE_TERM("level",++floor,CAUSE_WARLORD_RETORT,0x8F8D1);
      if(crusade)TRACE_TERM("level",++floor,CAUSE_CRUSADE,0x8F8D9);
    }
    PUT(unit,Level,si,CAUSE_HEROISM,0x8F8EE);
  }else if(unit->type>=COM1_UNITTYPE_NORMAL_CEILING){                          // com1:0x8F8E3
    si=0;                                                                      // com1:0x8F8EA
    PUT(unit,Level,si,CAUSE_UNIT_LEVEL,0x8F8EE);
  }
#endif
  #define INC(field,address) ADD(field,1,CAUSE_LEVEL_BONUS,address)
  if(unit->Hero_Slot>HERO_SLOT_NONE){                                          // 131:0x8F8D7..0x8F8E8  com1:0x8F8F7
#if BUILD == COM1
    NOT_PORTED("BU_Apply_Level_Bonus's CoM 1 hero ladder (com1:0x8F901..0x8FA7D)");
#else
    if(si>0){
      INC(resist,0x8F8F4);
      if(bu->ranged>0)INC(ranged,0x8F905);
      if(bu->melee>0)INC(melee,0x8F915);
      INC(defense,0x8F91B);
    }
    if(si>1){
      INC(tohit,0x8F927);
      INC(resist,0x8F92E);
      if(bu->ranged>0)INC(ranged,0x8F93F);
      if(bu->melee>0)INC(melee,0x8F94F);
    }
    if(si>2){
      INC(resist,0x8F95A);
      if(bu->ranged>0)INC(ranged,0x8F96B);
      if(bu->melee>0)INC(melee,0x8F97B);
      INC(defense,0x8F981);
    }
    if(si>3){
      INC(resist,0x8F98D);
      if(bu->ranged>0)INC(ranged,0x8F99E);
      if(bu->melee>0)INC(melee,0x8F9AE);
    }
    if(si>4){
      INC(tohit,0x8F9B9);
      INC(resist,0x8F9C0);
      if(bu->ranged>0)INC(ranged,0x8F9D1);
      if(bu->melee>0)INC(melee,0x8F9E1);
      INC(defense,0x8F9E7);
    }
    if(si>5){
      INC(resist,0x8F9F3);
      if(bu->ranged>0)INC(ranged,0x8FA04);
      if(bu->melee>0)INC(melee,0x8FA14);
    }
    if(si>6){
      INC(resist,0x8FA1F);
      if(bu->ranged>0)INC(ranged,0x8FA30);
      if(bu->melee>0)INC(melee,0x8FA40);
      INC(defense,0x8FA46);
    }
    if(si>7){
      INC(tohit,0x8FA52);
      INC(resist,0x8FA59);
      if(bu->ranged>0)INC(ranged,0x8FA6A);
      if(bu->melee>0)INC(melee,0x8FA7A);
    }
    return;                                                                    // 131:0x8FA7D jmp 0x8FB3E
#endif
  }
#if BUILD == MOM131 || BUILD == CP160
  // The normal ladder. 131:0x8FA80
  if(si>0){
    INC(resist,0x8FA87);
    if(bu->ranged>0)INC(ranged,0x8FA98);
    if(bu->melee>0)INC(melee,0x8FAA8);
  }
  if(si>1){
    INC(resist,0x8FAB3);
    INC(defense,0x8FABA);
  }
  if(si>2){
    INC(tohit,0x8FAC6);
    INC(resist,0x8FACD);
    if(bu->ranged>0)INC(ranged,0x8FADE);
    if(bu->melee>0)INC(melee,0x8FAEE);
  }
  if(si>3){
    INC(tohit,0x8FAF9);
    INC(resist,0x8FB00);
    INC(defense,0x8FB07);
  }
  if(si>4){
    INC(tohit,0x8FB13);
    INC(resist,0x8FB1A);
    if(bu->ranged>0)INC(ranged,0x8FB2B);
    if(bu->melee>0)INC(melee,0x8FB3B);
  }
#elif BUILD == COM1
  // The normal ladder as a table walk (com1:0x8FA80..0x8FAC8): for each level step below the
  // level, each of the battle record's bytes `+0x00..+0x06` its table cell names goes up by one.
  // A breath, gaze or Thrown attack takes the ranged step only at the second step; melee and
  // ranged only where they are positive. The walk tests no row bound: a level above five would
  // read the code bytes after the table (com1:0x8FAED), which no level a card states reaches
  // (F449.5c).
  static const int8_t com1_level_bonus_table[COM1_LEVEL_TABLE_ROWS][COM1_LEVEL_TABLE_STRIDE]={
    {1,1,0,0,0,0,1},{1,1,0,0,0,1,0},{0,0,0,0,0,1,1},{1,1,0,0,0,1,0},{0,0,0,0,1,0,0}}; // com1:0x8FACA
  if(si>COM1_LEVEL_TABLE_ROWS)
    HALT("BU_Apply_Level_Bonus: CoM 1's level table walk reads past its five rows.");
  for(int64_t cx=0;cx<si;cx++){                                                // com1:0x8FA80..0x8FA84
    for(int64_t dx=0;dx<=6;dx++){                                              // com1:0x8FA86, 0x8FAC1..0x8FAC5
      int64_t al=com1_level_bonus_table[cx][dx];                               // com1:0x8FA88..0x8FA92
      if(dx==1&&bu->ranged_type>=RAT_THROWN&&cx!=1)continue;                   // com1:0x8FA9A..0x8FAA9
      if(dx<=1&&(dx==0?bu->melee:bu->ranged)<=0)continue;                      // com1:0x8FAAD..0x8FAB8
      if(al==0)continue;                                                       // com1:0x8FABA
      switch(dx){                                                              // the byte at bu + dx
        case 0:INC(melee,0x8FABE);break;
        case 1:INC(ranged,0x8FABE);break;
        case 4:INC(tohit,0x8FABE);break;
        case 5:INC(defense,0x8FABE);break;
        case 6:INC(resist,0x8FABE);break;
        default:HALT("BU_Apply_Level_Bonus: CoM 1's level table names ranged_type or ammo.");
      }
    }
  }
#endif
  #undef INC
}

// BU_Apply_Specials(bu, ench, mut) -- unitcalc.c:1141 [R6.1a]. CP 1.60 runs the Holy Arms and Holy
// Weapon block, the magic-weapon upgrade and a to-hit normalisation at its end, in the tail it
// relocated to 160:0x8F197; CoM 1 runs its own body and the tail it relocated to com1:0x8F15C.
static void BU_Apply_Specials(EngineState *g,Rec_BATTLE_UNIT *bu,uint32_t ench,int64_t mut){
  ROUTINE();
  (void)g;
#if BUILD == MOM131 || BUILD == CP160
  if(ench&UE_WATER_WALKING)OR_BITS(Move_Flags,MV_SWIMMING,CAUSE_ENCHANTMENT_WATER_WALKING,0x8F32F);
  if(ench&UE_TRUE_SIGHT)OR_BITS(Attribs_1,USA_IMMUNITY_ILLUSION,CAUSE_TRUE_SIGHT,0x8F34F);
  if(ench&UE_INVULNERABILITY)OR_BITS(Attribs_1,USA_IMMUNITY_WEAPON,CAUSE_INVULNERABILITY,0x8F370);
  if(ench&UE_FLIGHT)OR_BITS(Move_Flags,MV_FLYING,CAUSE_ENCHANTMENT_FLYING,0x8F391);
  if(ench&UE_WRAITH_FORM){                                                     // 131:0x8F39A
    OR_BITS(Abilities,UA_NONCORPOREAL,CAUSE_WRAITH_FORM,0x8F3B1);
    OR_BITS(Attribs_1,USA_IMMUNITY_WEAPON,CAUSE_WRAITH_FORM,0x8F3C2);
    OR_BITS(Move_Flags,MV_SWIMMING,CAUSE_WRAITH_FORM,0x8F3D3);
  }
  if(mut&UM_UNDEAD){                                                           // 131:0x8F3DC
    PUT(bu,race,rt_Death,CAUSE_UNDEAD,0x8F3E4);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_UNDEAD,0x8F3F0);
  }
  if(ench&UE_BLACK_CHANNELS){                                                  // 131:0x8F3FA
    if(bu->melee>0){                                                           // 131:0x8F410
      ADD(melee,2,CAUSE_BLACK_CHANNELS,0x8F41C);
      ADD(Gold_Melee,2,CAUSE_BLACK_CHANNELS,0x8F42B);
    }
    if(bu->ranged_type!=RAT_NONE){                                             // 131:0x8F437
      ADD(ranged,1,CAUSE_BLACK_CHANNELS,0x8F445);
      ADD(Gold_Ranged,1,CAUSE_BLACK_CHANNELS,0x8F455);
    }
    ADD(defense,1,CAUSE_BLACK_CHANNELS,0x8F465);
    ADD(Gold_Defense,1,CAUSE_BLACK_CHANNELS,0x8F475);
    ADD(resist,1,CAUSE_BLACK_CHANNELS,0x8F485);
    ADD(Gold_Resist,1,CAUSE_BLACK_CHANNELS,0x8F495);
    PUT(bu,race,rt_Death,CAUSE_BLACK_CHANNELS,0x8F4A1);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_BLACK_CHANNELS,0x8F4AD);
    OR_BITS(Attribs_1,USA_IMMUNITY_ILLUSION|USA_IMMUNITY_COLD|USA_IMMUNITY_POISON,
      CAUSE_BLACK_CHANNELS,0x8F4BE);
  }
  if(ench&UE_IRON_SKIN){                                                       // 131:0x8F4C8
    ADD(defense,5,CAUSE_IRON_SKIN,0x8F4E0);
    ADD(Gold_Defense,5,CAUSE_IRON_SKIN,0x8F4F0);
  }else if(ench&UE_STONE_SKIN){                                                // 131:0x8F4FB
    ADD(defense,1,CAUSE_STONE_SKIN,0x8F513);
    ADD(Gold_Defense,1,CAUSE_STONE_SKIN,0x8F523);
  }
  if(ench&UE_GUARDIAN_WIND)OR_BITS(Attribs_1,USA_IMMUNITY_MISSILES,CAUSE_GUARDIAN_WIND,0x8F543);
  if(ench&UE_MAGIC_IMMUNITY)OR_BITS(Attribs_1,USA_IMMUNITY_MAGIC,
    CAUSE_ENCHANTMENT_MAGIC_IMMUNITY,0x8F564);
  if(ench&UE_FLAME_BLADE){                                                     // 131:0x8F56E
    if(bu->melee>0){                                                           // 131:0x8F581
      ADD(melee,2,CAUSE_FLAME_BLADE,0x8F58D);
      ADD(Gold_Melee,2,CAUSE_FLAME_BLADE,0x8F59C);
    }
    if(bu->ranged_type==RAT_THROWN                                             // 131:0x8F5A8
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE){                      // 131:0x8F5B2
      ADD(ranged,2,CAUSE_FLAME_BLADE,0x8F5C9);
      ADD(Gold_Ranged,2,CAUSE_FLAME_BLADE,0x8F5D9);
    }
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_FLAME_BLADE,0x8F5EF);
  }
  if(ench&UE_GIANT_STRENGTH){                                                  // 131:0x8F5F4
    if(bu->melee>0){                                                           // 131:0x8F607
      ADD(melee,1,CAUSE_GIANT_STRENGTH,0x8F613);
      ADD(Gold_Melee,1,CAUSE_GIANT_STRENGTH,0x8F622);
    }
    if(bu->ranged_type==RAT_THROWN){                                           // 131:0x8F62E
      ADD(ranged,1,CAUSE_GIANT_STRENGTH,0x8F63C);
      ADD(Gold_Ranged,1,CAUSE_GIANT_STRENGTH,0x8F64C);
    }
  }
  if(ench&UE_IMMOLATION)OR_BITS(Attribs_2,USA2_IMMOLATION,CAUSE_ENCHANTMENT_IMMOLATION,0x8F66C);
  if(ench&UE_ELDRITCH_WEAPON){                                                 // 131:0x8F675
    OR_BITS(melee_attack_attributes,ATT_ELDRITCH_WEAPON,CAUSE_ELDRITCH_WEAPON,0x8F68C);
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE                           // 131:0x8F699
        ||bu->ranged_type==RAT_THROWN){                                        // 131:0x8F6AC
      OR_BITS(ranged_attack_attributes,ATT_ELDRITCH_WEAPON,CAUSE_ELDRITCH_WEAPON,0x8F6BA);
    }
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_ELDRITCH_WEAPON,0x8F6D1);
  }
  if(mut&UM_CHAOS_CHANNELS_ARMOR){                                             // 131:0x8F6D6
    ADD(defense,3,CAUSE_CC_DEFENSE,0x8F6E2);
    ADD(Gold_Defense,3,CAUSE_CC_DEFENSE,0x8F6F2);
    PUT(bu,race,rt_Chaos,CAUSE_CC_DEFENSE,0x8F6FE);
  }
  if(mut&UM_CHAOS_CHANNELS_WINGS){                                             // 131:0x8F703
    OR_BITS(Move_Flags,MV_FLYING,CAUSE_CC_FLIGHT,0x8F70F);
    PUT(bu,race,rt_Chaos,CAUSE_CC_FLIGHT,0x8F71B);
  }
  if(mut&UM_CHAOS_CHANNELS_BREATH){                                            // 131:0x8F720
    PUT(bu,ranged,2,CAUSE_CC_FIRE_BREATH,0x8F728);
    PUT(bu,ranged_type,RAT_FIRE_BREATH,CAUSE_CC_FIRE_BREATH,0x8F730);
    PUT(bu,race,rt_Chaos,CAUSE_CC_FIRE_BREATH,0x8F738);
  }
  if(ench&UE_LION_HEART){                                                      // 131:0x8F73D
    if(bu->melee>0){                                                           // 131:0x8F753
      ADD(melee,3,CAUSE_LIONHEART,0x8F75F);
      ADD(Gold_Melee,3,CAUSE_LIONHEART,0x8F76E);
    }
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE                           // 131:0x8F77A
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_BOULDER                        // 131:0x8F78D
        ||bu->ranged_type==RAT_THROWN){                                        // 131:0x8F7A0
      ADD(ranged,3,CAUSE_LIONHEART,0x8F7AE);
      ADD(Gold_Ranged,3,CAUSE_LIONHEART,0x8F7BE);
    }
    ADD(resist,3,CAUSE_LIONHEART,0x8F7CE);
    ADD(Gold_Resist,3,CAUSE_LIONHEART,0x8F7DE);
  }
  if(ench&UE_HOLY_ARMOR){                                                      // 131:0x8F7E7
    ADD(defense,2,CAUSE_HOLY_ARMOR,0x8F7FE);
    ADD(Gold_Defense,2,CAUSE_HOLY_ARMOR,0x8F80E);
  }
#if BUILD == MOM131
  if(bu->race==rt_Death)OR_BITS(Attribs_1,USA_IMMUNITY_DEATH,CAUSE_DEATH_RACE,0x8F828);         // 131:0x8F817
#elif BUILD == CP160
  if(bu->race==rt_Death)OR_BITS(Attribs_1,USA_IMMUNITY_DEATH|USA_IMMUNITY_POISON|USA_IMMUNITY_COLD
    |USA_IMMUNITY_ILLUSION,CAUSE_DEATH_RACE,0x8F828);                          // raw 0x00D8; 160:0x8F817
#endif
  if(ench&UE_BERSERK){                                                         // 131:0x8F832
    if(bu->melee>0){                                                           // 131:0x8F845
      ADD(Gold_Melee,bu->melee,CAUSE_BERSERK,0x8F856);
      PUT(bu,melee,(int64_t)bu->melee*2,CAUSE_BERSERK,0x8F860);                              // `shl 1`
    }
    PUT(bu,Grey_Defense,bu->defense,CAUSE_BERSERK,0x8F872);
    PUT(bu,defense,-20,CAUSE_BERSERK,AT(0x8F879,0x8F876));
  }
#if BUILD == CP160
  // The relocated tail (160:0x8F87E jumps to 0x8F197). Holy Arms reads the battle controller's
  // `holy_arms`, `Globals[0x13]` ([bx-0x5CA1], 160:0x8F1A6), and grants the bit on the battle
  // record. The Holy Weapon block tests the `ench` argument, so a grant made here takes effect at
  // the routine's next call (BU_Apply_Battlefield_Effects passes the battle-only bits). Its writes
  // state Holy Weapon where the persistent record or the items carry the enchantment, and the Holy
  // Arms grant otherwise.
  if(engine_player(g,bu->controller_idx)->Globals[OE_HOLY_ARMS]>0             // 160:0x8F1A6
      &&!(bu->Abilities&UA_FANTASTIC)                                          // 160:0x8F1B0
      &&!(mut&UM_UNDEAD))                                                      // 160:0x8F1B8
    OR_BITS(enchantments,UE_HOLY_WEAPON,CAUSE_HOLY_ARMS,0x8F1BE);
  if(ench&UE_HOLY_WEAPON){                                                     // 160:0x8F1C5
    int32_t holy_cause=((engine_unit(g,bu->unit_idx)->enchantments|bu->item_enchantments)
      &UE_HOLY_WEAPON)?CAUSE_HOLY_WEAPON:CAUSE_HOLY_ARMS;
    ADD(melee_tohit,1,holy_cause,0x8F1DD);
    // The class is the signed quotient `ranged_type / 10`: RAT_NONE's is 0 (160:0x8F1F0..0x8F201).
    if(bu->ranged_type==RAT_THROWN                                             // 160:0x8F1E9
        ||RAT_CLASS(bu->ranged_type)<=RAT_CLASS_MISSILE)                       // 160:0x8F1FB
      ADD(ranged_tohit,1,holy_cause,0x8F203);
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,holy_cause,0x8F20E);          // 160:0x8F207
  }
  if((bu->Abilities&UA_FANTASTIC)||bu->race>=RACE_FIRST_FANTASTIC){            // 160:0x8F216, 0x8F221
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_FANTASTIC_WEAPON,0x8F235);  // 160:0x8F22B
  }
  // The to-hit normalisation: the to-hit both attack kinds share moves into `tohit`. A unit with
  // no ranged attack takes the shared subtraction unguarded, a negative `melee_tohit` included,
  // and its `ranged_tohit` is cleared. The byte arithmetic wraps as the record's signed bytes do.
  int64_t common=bu->melee_tohit;                                              // 160:0x8F23A
  int shift=1;
  if(bu->ranged_type!=RAT_NONE){                                               // 160:0x8F23E
    if(common>bu->ranged_tohit)common=bu->ranged_tohit;                        // 160:0x8F245, 0x8F24B
    if(common<=0)shift=0;                                                      // 160:0x8F24F
    else ADD(ranged_tohit,-common,CAUSE_TOHIT_NORMALISATION,0x8F253);
  }
  if(shift){
    ADD(melee_tohit,-common,CAUSE_TOHIT_NORMALISATION,0x8F257);
    ADD(tohit,common,CAUSE_TOHIT_NORMALISATION,0x8F25B);
  }
  if(bu->ranged_type==RAT_NONE)                                                // 160:0x8F25F
    PUT(bu,ranged_tohit,0,CAUSE_TOHIT_NORMALISATION,0x8F266);
#endif
#elif BUILD == COM1
  // CoM 1's body runs many of the same blocks in another order, with bits repurposed (README,
  // *One source, three builds*), then the tail it relocated to com1:0x8F15C. `ench`'s words and
  // `mut` stay live from com1:0x8F317..0x8F31D; Blood Lust ORs Undead into `mut`.
  if(ench&UE_WATER_WALKING)OR_BITS(Move_Flags,MV_SWIMMING,CAUSE_ENCHANTMENT_WATER_WALKING,0x8F326); // com1:0x8F320
  if(ench&UE_INVISIBILITY)OR_BITS(Abilities,UA_INVISIBILITY,CAUSE_ENCHANTMENT_INVISIBILITY,0x8F330); // com1:0x8F32B
  if(ench&UE_TRUE_SIGHT)OR_BITS(Attribs_1,USA_IMMUNITY_ILLUSION,CAUSE_TRUE_SIGHT,0x8F33A);         // com1:0x8F335
  if(ench&UE_INVULNERABILITY)OR_BITS(Attribs_1,USA_IMMUNITY_WEAPON,CAUSE_INVULNERABILITY,0x8F344); // com1:0x8F33F
  if(ench&UE_FLIGHT)OR_BITS(Move_Flags,MV_FLYING,CAUSE_ENCHANTMENT_FLYING,0x8F34F);                 // com1:0x8F34A
  if(ench&UE_WRAITH_FORM){                                                     // com1:0x8F354
    OR_BITS(Abilities,UA_NONCORPOREAL,CAUSE_WRAITH_FORM,0x8F35A);
    OR_BITS(Attribs_1,USA_IMMUNITY_WEAPON,CAUSE_WRAITH_FORM,0x8F360);
    OR_BITS(Move_Flags,MV_SWIMMING,CAUSE_WRAITH_FORM,0x8F366);
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_WRAITH_FORM,0x8F372);   // com1:0x8F36B
  }
  // com1:0x8F377 jumps over the constructor's mana helper and its fill to com1:0x8F3B9.
  if(ench&UE_ENDURANCE){                                                       // com1:0x8F439
    ADD(defense,2,CAUSE_ENDURANCE,0x8F43F);
    ADD(Gold_Defense,2,CAUSE_ENDURANCE,0x8F444);
  }
  if(mut&UM_CHAOS_CHANNELS_WINGS){                                             // com1:0x8F457
    OR_BITS(Move_Flags,MV_FLYING,CAUSE_CC_FLIGHT,0x8F463);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_CC_FLIGHT,0x8F469);
    PUT(bu,race,rt_Chaos,CAUSE_CC_FLIGHT,0x8F46F);
  }
  if(mut&UM_CHAOS_CHANNELS_BREATH){                                            // com1:0x8F474
    PUT(bu,ranged,4,CAUSE_CC_FIRE_BREATH,0x8F47C);
    PUT(bu,ranged_type,RAT_FIRE_BREATH,CAUSE_CC_FIRE_BREATH,0x8F481);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_CC_FIRE_BREATH,0x8F486);
    PUT(bu,race,rt_Chaos,CAUSE_CC_FIRE_BREATH,0x8F48C);
  }
  if(ench&UE_BLOOD_LUST){                                                      // com1:0x8F491
    // The persistent record's Undead bit, and the local one, so the next block runs now.
    PUT(bu,race,rt_Death,CAUSE_BLOOD_LUST,0x8F49A);
    Rec__UNITS *unit=engine_unit(g,bu->unit_idx);
    PUT(unit,mutations,unit->mutations|UM_UNDEAD,CAUSE_BLOOD_LUST,0x8F4AC);
    mut|=UM_UNDEAD;                                                            // com1:0x8F4B1
  }
  if(mut&UM_UNDEAD){                                                           // com1:0x8F4B4
    PUT(bu,race,rt_Death,CAUSE_UNDEAD,0x8F4BC);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_UNDEAD,0x8F4C1);
    OR_BITS(Attribs_1,USA_IMMUNITY_DEATH|USA_IMMUNITY_COLD|USA_IMMUNITY_ILLUSION,
      CAUSE_UNDEAD,0x8F4C6);                                                   // raw 0x0058
    PUT(bu,Abilities,bu->Abilities&~(uint32_t)UA_CREATEOUTPOST,CAUSE_UNDEAD,0x8F4CB);  // raw 0xDF
  }
  if(ench&UE_ANIMATED){                                                        // com1:0x8F4D0
    if(bu->melee>0){                                                           // com1:0x8F4DE
      ADD(melee,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4E4);
      ADD(Gold_Melee,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4E7);
    }
    if(bu->ranged_type!=RAT_NONE){                                             // com1:0x8F4EB
      ADD(ranged,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4F2);
      ADD(Gold_Ranged,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4F6);
    }
    ADD(defense,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4FA);
    ADD(Gold_Defense,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F4FE);
    ADD(tohit,1,CAUSE_ANIMATED_ENCHANTMENT,0x8F502);
    OR_BITS(Attribs_1,USA_IMMUNITY_WEAPON,CAUSE_ANIMATED_ENCHANTMENT,0x8F506);
    PUT(bu,race,rt_Death,CAUSE_ANIMATED_ENCHANTMENT,0x8F50B);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_ANIMATED_ENCHANTMENT,0x8F510);
    OR_BITS(Attribs_1,USA_IMMUNITY_DEATH|USA_IMMUNITY_COLD|USA_IMMUNITY_ILLUSION,
      CAUSE_ANIMATED_ENCHANTMENT,0x8F515);                                                 // raw 0x0058
  }
  if(ench&UE_GUARDIAN_WIND)OR_BITS(Attribs_1,USA_IMMUNITY_MISSILES,CAUSE_GUARDIAN_WIND,0x8F531);   // com1:0x8F51A
  if(ench&UE_MAGIC_IMMUNITY)OR_BITS(Attribs_1,USA_IMMUNITY_MAGIC,
    CAUSE_ENCHANTMENT_MAGIC_IMMUNITY,0x8F552);                                 // com1:0x8F53B
  if(ench&UE_FLAME_BLADE){                                                     // com1:0x8F55C
    if(bu->melee>0){                                                           // com1:0x8F56F
      ADD(melee,3,CAUSE_FLAME_BLADE,0x8F57B);
      ADD(Gold_Melee,3,CAUSE_FLAME_BLADE,0x8F58A);
    }
    // The Thrown compare at com1:0x8F596 is dead: its jump is two `nop` (com1:0x8F59B).
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE){                         // com1:0x8F5A0
      ADD(ranged,2,CAUSE_FLAME_BLADE,0x8F5B7);
      ADD(Gold_Ranged,2,CAUSE_FLAME_BLADE,0x8F5C7);
    }
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_FLAME_BLADE,0x8F5DD);   // com1:0x8F5D3
  }
  if(ench&UE_IMMOLATION)OR_BITS(Attribs_2,USA2_IMMOLATION,CAUSE_ENCHANTMENT_IMMOLATION,0x8F5F6);   // com1:0x8F5E7
  if(ench&UE_MYSTIC_SURGE){                                                    // com1:0x8F5FF
    OR_BITS(melee_attack_attributes,ATT_MYSTIC_SURGE,CAUSE_MYSTIC_SURGE,0x8F616);
    // The class compare at com1:0x8F62E is dead: its jump is a `jmp` (com1:0x8F631), so every
    // ranged type takes the ranged attributes.
    OR_BITS(ranged_attack_attributes,ATT_MYSTIC_SURGE,CAUSE_MYSTIC_SURGE,0x8F644);
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_MYSTIC_SURGE,0x8F65B);  // com1:0x8F651
  }
  if(ench&UE_LION_HEART){                                                      // com1:0x8F660
    if(bu->melee>0){                                                           // com1:0x8F676
      ADD(melee,3,CAUSE_LIONHEART,0x8F682);
      ADD(Gold_Melee,3,CAUSE_LIONHEART,0x8F691);
    }
    // The Thrown compare at com1:0x8F6C3 is dead: its jump is a `jmp` (com1:0x8F6C8).
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE                           // com1:0x8F69D
        ||RAT_CLASS(bu->ranged_type)==RAT_CLASS_BOULDER){                      // com1:0x8F6B0
      ADD(ranged,3,CAUSE_LIONHEART,0x8F6D1);
      ADD(Gold_Ranged,3,CAUSE_LIONHEART,0x8F6E1);
    }
    ADD(resist,3,CAUSE_LIONHEART,0x8F6F1);
    ADD(Gold_Resist,3,CAUSE_LIONHEART,0x8F701);
  }
  if(ench&UE_IRON_SKIN){                                                       // com1:0x8F71F, no else-arm
    ADD(defense,5,CAUSE_IRON_SKIN,0x8F72B);
    ADD(Gold_Defense,5,CAUSE_IRON_SKIN,0x8F730);
  }
  if(mut&UM_CHAOS_CHANNELS_ARMOR){                                             // com1:0x8F735
    ADD(defense,3,CAUSE_CC_DEFENSE,0x8F741);
    ADD(Gold_Defense,3,CAUSE_CC_DEFENSE,0x8F74B);
    OR_BITS(Abilities,UA_FANTASTIC,CAUSE_CC_DEFENSE,0x8F751);
    PUT(bu,race,rt_Chaos,CAUSE_CC_DEFENSE,0x8F757);
  }
  if(ench&UE_LAND_LINK){                                                       // com1:0x8F75C
    // The only gate on the melee and defense is race; the ranged arm admits every type above
    // Thrown, signed (F449.5a, *Points F455.1 relies on*).
    if(bu->race>=RACE_FIRST_FANTASTIC){                                        // com1:0x8F765
      ADD(melee,2,CAUSE_LAND_LINKING,0x8F76C);
      ADD(Gold_Melee,2,CAUSE_LAND_LINKING,0x8F770);
      ADD(defense,2,CAUSE_LAND_LINKING,0x8F775);
      ADD(Gold_Defense,2,CAUSE_LAND_LINKING,0x8F77A);
      if(bu->ranged_type>RAT_THROWN){                                          // com1:0x8F77F
        ADD(ranged,2,CAUSE_LAND_LINKING,0x8F786);
        ADD(Gold_Ranged,2,CAUSE_LAND_LINKING,0x8F78B);
      }
    }
    OR_BITS(Move_Flags,MV_LAND_LINK,CAUSE_LAND_LINKING,0x8F790);               // raw 0x0060
  }
  if(ench&UE_MYSTIC_SURGE){                                                    // com1:0x8F795
    PUT(bu,race,rt_Fantastic_No_Realm,CAUSE_MYSTIC_SURGE,0x8F79E);
    ADD(defense,2,CAUSE_MYSTIC_SURGE,0x8F7A3);
    ADD(Gold_Defense,2,CAUSE_MYSTIC_SURGE,0x8F7A8);
    ADD(resist,-2,CAUSE_MYSTIC_SURGE,0x8F7AD);
    ADD(Grey_Resist,2,CAUSE_MYSTIC_SURGE,0x8F7B2);
    PUT(bu,Attribs_1,bu->Attribs_1&~(uint32_t)USA_UNKNOWN_8000,CAUSE_MYSTIC_SURGE,0x8F7B7);  // raw 0x7F
    PUT(bu,enchantments,bu->enchantments&~UE_SHADOW_ATTACK,CAUSE_MYSTIC_SURGE,0x8F7BC);      // raw 0xBF
  }
  if(ench&UE_HOLY_ARMOR){                                                      // com1:0x8F7C1
    if(bu->defense<=5){                                                        // com1:0x8F7CC, the running defense
      ADD(defense,2,CAUSE_HOLY_ARMOR,0x8F7D3);
      ADD(Gold_Defense,2,CAUSE_HOLY_ARMOR,0x8F7D8);
    }else{
      ADD(toblock,1,CAUSE_HOLY_ARMOR,0x8F7DF);
    }
  }
  if(ench&UE_FOCUS_MAGIC){                                                     // com1:0x8F7E6
    if(bu->mana_max!=0)ADD(mana_max,15,CAUSE_FOCUS_MAGIC,0x8F7F6);             // com1:0x8F7EF
    if(bu->ammo>0){                                                            // com1:0x8F7FB
      Rec_unit_types row;
      engine_unit_type(g,engine_unit(g,bu->unit_idx)->type,&row);              // com1:0x8F804..0x8F81F
      int64_t base_rt=row.ranged_type;
      // Signed: a row with no ranged attack takes the fallback (com1:0x8F827).
      if((base_rt>=RAT_MAGIC_FIRST&&base_rt!=RAT_THROWN)                       // com1:0x8F825, 0x8F829
          ||bu->ranged_type>RAT_THROWN){                                       // com1:0x8F839
        ADD(ranged,3,CAUSE_FOCUS_MAGIC,0x8F82D);
        ADD(Gold_Ranged,3,CAUSE_FOCUS_MAGIC,0x8F832);
      }else{
        PUT(bu,ranged_type,RAT_MAGIC_TYPE_34,CAUSE_FOCUS_MAGIC,0x8F840);
        if(bu->ranged<3)PUT(bu,ranged,3,CAUSE_FOCUS_MAGIC,0x8F84C);            // com1:0x8F845
      }
    }
  }
  if(ench&UE_ORIHALCON){                                                       // com1:0x8F853
    ADD(resist,1,CAUSE_ORIHALCON,0x8F85E);
    ADD(Gold_Resist,1,CAUSE_ORIHALCON,0x8F862);
    if(bu->ranged_type>=RAT_MAGIC_FIRST&&bu->ranged_type<RAT_THROWN){          // com1:0x8F866, 0x8F86D
      ADD(ranged,2,CAUSE_ORIHALCON,0x8F874);
      ADD(Gold_Ranged,2,CAUSE_ORIHALCON,0x8F879);
    }
  }
  // The relocated tail (com1:0x8F87E jumps to 0x8F15C). Holy Arms grants the bit on the battle
  // record below the type bound, unsigned (com1:0x8F172), for the battle controller's
  // `Globals[0x13]` ([bx-0x5CA1], com1:0x8F183), with neither of CP 1.60's exclusions. The Holy
  // Weapon block tests the `ench` argument (com1:0x8F192), so a grant made here takes effect at
  // the routine's next call; its writes state Holy Weapon where the persistent record or the
  // items carry the enchantment, and the Holy Arms grant otherwise.
  if(engine_unit(g,bu->unit_idx)->type<COM1_UNITTYPE_NORMAL_CEILING            // com1:0x8F16C, 0x8F170
      &&engine_player(g,bu->controller_idx)->Globals[OE_HOLY_ARMS]>0)          // com1:0x8F183
    OR_BITS(enchantments,UE_HOLY_WEAPON,CAUSE_HOLY_ARMS,0x8F18D);
  if(ench&UE_HOLY_WEAPON){                                                     // com1:0x8F192
    int32_t holy_cause=((engine_unit(g,bu->unit_idx)->enchantments|bu->item_enchantments)
      &UE_HOLY_WEAPON)?CAUSE_HOLY_WEAPON:CAUSE_HOLY_ARMS;
    ADD(melee_tohit,1,holy_cause,0x8F1A2);
    // The class is the signed quotient `ranged_type / 10`: RAT_NONE's is 0 (com1:0x8F1B5..0x8F1C6).
    if(bu->ranged_type==RAT_THROWN                                             // com1:0x8F1AE
        ||RAT_CLASS(bu->ranged_type)<=RAT_CLASS_MISSILE)                       // com1:0x8F1C0
      ADD(ranged_tohit,1,holy_cause,0x8F1C8);
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,holy_cause,0x8F1D3);          // com1:0x8F1CC
  }
  if((bu->Abilities&UA_FANTASTIC)||bu->race>=RACE_FIRST_FANTASTIC){            // com1:0x8F1DB, 0x8F1E6
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_FANTASTIC_WEAPON,0x8F1FA);  // com1:0x8F1F0
  }
  // The to-hit normalisation, as CP 1.60's: a unit with no ranged attack takes the shared
  // subtraction unguarded, and its `ranged_tohit` is cleared.
  int64_t common=bu->melee_tohit;                                              // com1:0x8F1FF
  int shift=1;
  if(bu->ranged_type!=RAT_NONE){                                               // com1:0x8F203
    if(common>bu->ranged_tohit)common=bu->ranged_tohit;                        // com1:0x8F20A, 0x8F210
    if(common<=0)shift=0;                                                      // com1:0x8F214
    else ADD(ranged_tohit,-common,CAUSE_TOHIT_NORMALISATION,0x8F218);
  }
  if(shift){
    ADD(melee_tohit,-common,CAUSE_TOHIT_NORMALISATION,0x8F21C);
    ADD(tohit,common,CAUSE_TOHIT_NORMALISATION,0x8F220);
  }
  if(bu->ranged_type==RAT_NONE)                                                // com1:0x8F224
    PUT(bu,ranged_tohit,0,CAUSE_TOHIT_NORMALISATION,0x8F22B);
#endif
}

// BU_Apply_Hero_Abilities(unit_idx, bu) -- unitcalc.c [R6.1f].
// ENGINE-CLAIM[heroTemplateAbilities]
// PROVENANCE[heroTemplateAbilities]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:a83a69595e12e8ead794af5f | Reference docs/DOS reconstructed/unitcalc.c@span:29:d668ec3b5679aa3975f5a496 | Reference docs/DOS reconstructed/unitcalc.c@span:16:051c05a8b71da49f707a6702 | Reference docs/DOS reconstructed/unitcalc.c@span:21:28e86a1fcb3997ce6456fea4 | Reference docs/DOS reconstructed/unitcalc.c@span:26:bdd5381b7eb0e71abd8e68ca | Reference docs/DOS reconstructed/unitcalc.c@span:36:97f80c7d68f359ed5a8d030d | Reference docs/DOS reconstructed/unitcalc.c@span:22:c19db6c807806a57198a556d | Reference docs/DOS reconstructed/unitcalc.c@span:27:bbf75e252540096b897ea713
static void BU_Apply_Hero_Abilities(EngineState *g,int64_t unit_idx,Rec_BATTLE_UNIT *bu){
  ROUTINE();
#if BUILD == COM1
  NOT_PORTED("BU_Apply_Hero_Abilities for CoM 1");
#else
  Rec__UNITS *unit=engine_unit(g,unit_idx);                                    // 131:0x8FB47..0x8FB6E
  Rec_s_HERO *hero=engine_hero_record(g,unit->owner_idx,unit->type);
  int64_t level=unit->Level;
  if((hero->abilities&HA_NOBLE)||engine_player(g,unit->owner_idx)->famous>0)   // 131:0x8FB83..0x8FBA3
    PUT(bu,upkeep,0,(hero->abilities&HA_NOBLE)?CAUSE_HERO_NOBLE:CAUSE_FAMOUS,0x8FBA8);
  if(hero->abilities&HA_AGILITY)                                               // 131:0x8FBC0..0x8FBD0
    ADD(defense,(level&0xFF)+1,CAUSE_HERO_AGILITY,0x8FBEF);
  if(hero->abilities&HA_SUPER_AGILITY)                                         // 131:0x8FC06..0x8FC16
    ADD(defense,(level+1)*3/2,CAUSE_HERO_SUPER_AGILITY,0x8FC41);
  if(hero->abilities&HA_BLADEMASTER)                                           // 131:0x8FC58..0x8FC68
    ADD(tohit,(level+1)/2,CAUSE_HERO_BLADEMASTER,0x8FC8E);
  if(hero->abilities&HA_SUPER_BLADEMASTER)                                     // 131:0x8FCA5..0x8FCB6
    ADD(tohit,(level+1)*3/4,CAUSE_HERO_SUPER_BLADEMASTER,0x8FCE2);
  if(hero->abilities&HA_MIGHT)                                                 // 131:0x8FCF9..0x8FD0A
    ADD(melee,(level&0xFF)+1,CAUSE_HERO_MIGHT,0x8FD28);
  if(hero->abilities&HA_SUPER_MIGHT)                                           // 131:0x8FD3E..0x8FD4E
    ADD(melee,(level+1)*3/2,CAUSE_HERO_SUPER_MIGHT,0x8FD78);
  if((hero->abilities&HA_ARCANE_POWER)                                         // 131:0x8FD8E..0x8FD9E
      &&RAT_CLASS(bu->ranged_type)==RAT_CLASS_MAGIC)                           // 131:0x8FDA3..0x8FDB1
    ADD(ranged,(level&0xFF)+1,CAUSE_HERO_ARCANE_POWER,0x8FDD0);
  if((hero->abilities&HA_SUPER_ARCANE_POWER)                                   // 131:0x8FDE7..0x8FDF7
      &&RAT_CLASS(bu->ranged_type)==RAT_CLASS_MAGIC)                           // 131:0x8FDFC..0x8FE0A
    ADD(ranged,(level+1)*3/2,CAUSE_HERO_SUPER_ARCANE_POWER,0x8FE35);
  if(hero->CastingSkill>0){                                                    // 131:0x8FE4C..0x8FE51
    int64_t v=((int64_t)hero->CastingSkill+1)*(level+1);                       // 131:0x8FE66..0x8FE83
    // 131:0x8FE85..0x8FE88: AX of the 16-bit IMUL.
    v=(int16_t)(uint16_t)(v*5);
    PUT(bu,mana_max,v/2,CAUSE_HERO_CASTING_SKILL,0x8FE92);                                              // 131:0x8FE8A..0x8FE8D
  }else{
    PUT(bu,mana_max,0,CAUSE_INITIAL,0x8FE9B);
  }
  if(hero->abilities&HA_LUCKY){                                                // 131:0x8FEB3..0x8FEC3
    ADD(tohit,1,CAUSE_HERO_LUCKY,0x8FED1);
    ADD(toblock,1,CAUSE_HERO_LUCKY,0x8FEE1);
    ADD(resist,1,CAUSE_HERO_LUCKY,0x8FEF1);
    ADD(Gold_Resist,1,CAUSE_HERO_LUCKY,0x8FF01);
  }
#endif
}

// BU_Apply_Hero_Items(si, bu) -- unitcalc.c [R6.1e]; empty equipment only. Returns the battle
// record's item_enchantments.
// ENGINE-CLAIM[heroEmptyEquipment]
// PROVENANCE[heroEmptyEquipment]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:16:bfedc026ac2dac41e25003e6
static uint32_t BU_Apply_Hero_Items(EngineState *g,int64_t si,Rec_BATTLE_UNIT *bu){
  ROUTINE();
#if BUILD == COM1
  NOT_PORTED("BU_Apply_Hero_Items for CoM 1");
#else
  PUT(bu,item_enchantments,0,CAUSE_INITIAL,0x8DBDB);
  PUT(bu,melee_attack_attributes,0,CAUSE_INITIAL,0x8DBEA);
  PUT(bu,ranged_attack_attributes,0,CAUSE_INITIAL,0x8DBF3);
  Rec__UNITS *unit=engine_unit(g,si);
  if(unit->Hero_Slot==HERO_SLOT_NONE)return 0;                                 // 131:0x8DC23..0x8DC2D
  for(int i=0;i<HERO_ITEM_SLOTS;i++){                                          // 131:0x8DC3A..0x8E013
    // 131:0x8DC59..0x8DC60
    if(engine_hero_slot(g,unit->owner_idx,unit->Hero_Slot)->Items[i]==ITEM_SLOT_EMPTY)continue;
    NOT_PORTED("BU_Apply_Hero_Items's equipped-item path (131:0x8DC63..0x8E00A)");
  }
  return bu->item_enchantments;                                                // 131:0x8E013..0x8E030
#endif
}

// BU_HitPoints(si) -- unitcalc.c:1926 [R6.1e]; 1.31 returns the hits in AX alone, CP 1.60 and
// CoM 1 the hits in AX and the Gold_Hits in DX.
// Each change of `hits` and of `level` is traced as a term with its cause (TRACE_TERM); the
// Gold_Hits total is read by no chain (`DOS_STAT_CHAINS`, Calculator/dos_prepare.js).
static HitPoints BU_HitPoints(EngineState *g,int64_t si){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,si);
#if BUILD == CP160 || BUILD == COM1
  int64_t gold_hits=0;                                                         // `xor si,si` 160:0x8E6E8  com1:0x8E690
#endif
#if BUILD == COM1
  // CoM 1 reads the stored level, which BU_Apply_Level_Bonus has floored for Heroism.
  int64_t level=unit->Level;                                                   // com1:0x8E673
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
  int64_t hits=type.Hits;                                                      // com1:0x8E67C..0x8E68E
  TRACE_TERM("hits",hits,CAUSE_UNIT_TYPE,0x8E68E);
  if(unit->enchantments&UE_LION_HEART){                                        // com1:0x8E693, 0x8E699
    // `div byte`: 8 over the row's figures, unsigned (com1:0x8E6B3, 0x8E6B6).
    if((uint8_t)type.Figures==0)HALT("BU_HitPoints: Lion Heart divides by the row's 0 figures.");
    int64_t bonus=(COM1_LION_HEART_HITS_PER_UNIT/(uint8_t)type.Figures)&0xFF;
    hits+=bonus;                                                               // com1:0x8E6BB
    gold_hits+=bonus;                                                          // com1:0x8E6BD
    TRACE_TERM("hits",hits,CAUSE_LIONHEART,0x8E6BB);
  }
  if(unit->Hero_Slot>HERO_SLOT_NONE)                                           // com1:0x8E6DA, 0x8E6DC
    NOT_PORTED("BU_HitPoints's CoM 1 hero arm (com1:0x8E6DE..0x8E757)");
  if((int8_t)level>2){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E75D);}  // com1:0x8E759, 0x8E75F
  if((int8_t)level>4){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E764);}  // com1:0x8E760, 0x8E766
  if(engine_player(g,unit->owner_idx)->Globals[OE_CHARM_OF_LIFE]>0){           // com1:0x8E780, 0x8E785
    int64_t bonus=hits/4;                                                      // signed idiv com1:0x8E787..0x8E78F
    if(bonus<1)bonus++;                                                        // com1:0x8E795, `inc` 0x8E797
    gold_hits+=bonus;                                                          // com1:0x8E79A
    hits+=bonus;                                                               // com1:0x8E79D
    TRACE_TERM("hits",hits,CAUSE_CHARM_OF_LIFE,0x8E79D);
  }
  return (HitPoints){.hits=hits,.gold_hits=gold_hits};                         // AX=DI, DX=SI com1:0x8E7A0..0x8E7A2
#else
  int64_t level=unit->Level;                                                   // 0x8E67D
  if((unit->enchantments&UE_HEROISM)&&level<3){                                // 0x8E6A2..0x8E6AA
    level=3;
    TRACE_TERM("level",level,CAUSE_HEROISM,0x8E6AA);
  }
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
  int64_t hits=type.Hits;                                                      // 131:0x8E6BC..0x8E6CE
  TRACE_TERM("hits",hits,CAUSE_UNIT_TYPE,0x8E6CE);
#if BUILD == MOM131
  if(unit->enchantments&UE_BLACK_CHANNELS){                                    // 0x8E6ED
    hits++;                                                                    // 0x8E6EF
    TRACE_TERM("hits",hits,CAUSE_BLACK_CHANNELS,0x8E6EF);
  }
  if(unit->enchantments&UE_LION_HEART){                                        // 0x8E70D
    hits+=3;                                                                   // 0x8E70F
    TRACE_TERM("hits",hits,CAUSE_LIONHEART,0x8E70F);
  }
#elif BUILD == CP160
  if(unit->enchantments&UE_BLACK_CHANNELS){                                    // 160:0x8E6EC
    gold_hits++;                                                               // 160:0x8E6EE
    hits++;                                                                    // 160:0x8E6EF
    TRACE_TERM("hits",hits,CAUSE_BLACK_CHANNELS,0x8E6EF);
  }
  if(unit->enchantments&UE_LION_HEART){                                        // 160:0x8E70D
    hits+=3;                                                                   // 160:0x8E70F
    TRACE_TERM("hits",hits,CAUSE_LIONHEART,0x8E70F);
    gold_hits+=3;                                                              // 160:0x8E712
  }
#endif
  // ENGINE-CLAIM[heroHitPointPrerequisites]
  // PROVENANCE[heroHitPointPrerequisites]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:32:9e155c400dbe87e32f750c81
  if(unit->Hero_Slot>HERO_SLOT_NONE){                                          // 0x8E724
    if(level>0){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E729);}     // 131:0x8E729..0x8E72F
#if BUILD == CP160
    // The equipped items' Lion Heart, read while the Gold_Hits is at most 1 (160:0x8E73A).
    if(gold_hits<=1){
      for(int i=0;i<HERO_ITEM_SLOTS;i++){                                      // 160:0x8E753..0x8E76A
        if(engine_hero_slot(g,unit->owner_idx,unit->Hero_Slot)->Items[i]>ITEM_SLOT_EMPTY)
          NOT_PORTED("BU_HitPoints's equipped-item Lion Heart read (160:0x8E75B..0x8E776)");
      }
    }
#endif
    if(engine_hero_record(g,unit->owner_idx,unit->type)->abilities&HA_CONSTITUTION){
      hits+=level+1;                                                           // 131:0x8E730..0x8E77F  160:0x8E78E
      TRACE_TERM("hits",hits,CAUSE_HERO_CONSTITUTION,AT(0x8E730,0x8E78E));
    }
    if(engine_hero_record(g,unit->owner_idx,unit->type)->abilities&HA_SUPER_CONSTITUTION){
      hits+=(level+1)*3/2;                                                     // 131:0x8E781..0x8E7DA
      TRACE_TERM("hits",hits,CAUSE_HERO_SUPER_CONSTITUTION,AT(0x8E781,0x8E7CC));
    }
    if(level>1){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E7DC);}     // 131:0x8E7DC..0x8E7E2
    if(level>3){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E7E3);}     // 131:0x8E7E3..0x8E7E9
  }
  if(level>2){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E7EE);}       // 0x8E7EE
  if(level>4){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E7F5);}       // 0x8E7F5
  if(level>5){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E7FC);}       // 0x8E7FC
  if(level>6){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E803);}       // 0x8E803
  if(level>7){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E80A);}       // 0x8E80A
  if(engine_player(g,unit->owner_idx)->Globals[OE_CHARM_OF_LIFE]>0){           // 131:0x8E82B
    int64_t bonus=hits/4;                                                      // signed idiv 0x8E82D..0x8E835
#if BUILD == MOM131
    if(bonus<1)bonus=1;                                                        // 0x8E83C, 0x8E83E
    hits+=bonus;                                                               // 0x8E843
#elif BUILD == CP160
    if(bonus<1)bonus++;                                                        // 160:0x8E83B, `inc` 0x8E83D
    gold_hits+=bonus;                                                          // 160:0x8E840
    hits+=bonus;                                                               // 160:0x8E843
#endif
    TRACE_TERM("hits",hits,CAUSE_CHARM_OF_LIFE,0x8E843);
  }
#if BUILD == MOM131
  return hits;                                                                 // AX=DI 0x8E846
#elif BUILD == CP160
  return (HitPoints){.hits=hits,.gold_hits=gold_hits};                         // AX=DI, DX=SI 160:0x8E846..0x8E848
#endif
#endif
}

static int64_t BU_Recompute_Hit_Points(EngineState *g,Rec_BATTLE_UNIT *bu);
#if BUILD == COM1
static int64_t Battle_Unit_Moves2(EngineState *g,int64_t bu_idx);
// CoM 1's per-side hero-aura maximum of group `group` (COM1_AURA_*) for side `side`: the byte
// `0x3AAC + 7 * group + side` Calc_Battlefield_Bonuses keeps (`DGROUP.hero_aura_maxima`;
// F449.5b, *Hero auras*), or a halt for a side past the group's seven.
static int64_t com1_aura_max(const EngineState *g,int64_t group,int64_t side){
  if(group<0||group>=COM1_AURA_GROUPS||side<0||side>=COM1_AURA_GROUP_BYTES)
    HALT("A CoM 1 hero-aura maximum has no byte for that group and side.");
  return g->DGROUP.hero_aura_maxima[group*COM1_AURA_GROUP_BYTES+side];
}
#endif

// The cause of the True Light or the Darkness BU_Apply_Battlefield_Effects applies, from the
// pair's combat-enchantment bytes, the attacker's where both are set: a byte
// COMBAT_ENCHANTMENT_FROM_CITY is the city enchantment's (`city`; Calc_Battlefield_Bonuses,
// 131:0x9A8BF, 0x9A8D4, and FUN_9E8C0), COMBAT_ENCHANTMENT_FROM_GLOBAL the overland global's
// (`global`; Calc_Battlefield_Bonuses, 131:0x9A902..0x9A927), and any other the cast's (`cast`;
// F402_Resolve_Combat_Enchantment, 131:0x827ED, 0x827F9). A byte naming an origin the pair has no
// cause for halts.
static int32_t combat_enchantment_cause(int8_t attacker,int8_t defender,int32_t cast,int32_t city,
                                        int32_t global){
  int8_t origin=attacker?attacker:defender;
  int32_t cause=origin==COMBAT_ENCHANTMENT_FROM_CITY?city
    :origin==COMBAT_ENCHANTMENT_FROM_GLOBAL?global:cast;
  if(origin&&!cause)HALT("A combat enchantment's byte names an origin it has no cause for.");
  return cause;
}

// BU_Apply_Battlefield_Effects(bu) -- unitcalc.c:3318 [R6.1c/R6.1d]. CoM 1 rewrites the second
// half of R6.1c (com1:0x90374..0x905B8) and runs the tail it relocated to com1:0x90B8E, the hero
// auras and Battle_Unit_Moves2, before its Heavenly Light block (com1:0x905BB) and R6.1d.
static void BU_Apply_Battlefield_Effects(EngineState *g,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  const Rec_DGROUP *D=&g->DGROUP;
  const int8_t *CE=g->combat_enchantments.CE;
  int64_t si=bu->unit_idx;                                                     // 131:0x8FF11  com1:=
  int node_match=0;                                                            // 131:0x8FF1B  com1:=
  if(D->_combat_node_type==CMB_NODE_SORCERY&&bu->race==rt_Sorcery){            // 131:0x8FF20, 0x8FF2A
    node_match=1;                                                              // 131:0x8FF31
  }else if(D->_combat_node_type==CMB_NODE_CHAOS&&bu->race==rt_Chaos){          // 131:0x8FF38, 0x8FF42
    node_match=1;                                                              // 131:0x8FF49
  }else if(D->_combat_node_type==CMB_NODE_NATURE&&bu->race==rt_Nature){        // 131:0x8FF50, 0x8FF5A
    node_match=1;                                                              // 131:0x8FF61
  }
  if(node_match!=0){                                                           // 131:0x8FF66
    ADD(melee,2,CAUSE_NODE_AURA,0x8FF6F);
    ADD(Gold_Melee,2,CAUSE_NODE_AURA,0x8FF7D);
    if(bu->ranged>0){                                                          // 131:0x8FF8D
      ADD(ranged,2,CAUSE_NODE_AURA,0x8FF97);
      ADD(Gold_Ranged,2,CAUSE_NODE_AURA,0x8FFA7);
    }
    ADD(resist,2,CAUSE_NODE_AURA,0x8FFB7);
    ADD(Gold_Resist,2,CAUSE_NODE_AURA,0x8FFC7);
    ADD(defense,2,CAUSE_NODE_AURA,0x8FFD7);
    ADD(Gold_Defense,2,CAUSE_NODE_AURA,0x8FFE7);
  }
  int64_t controller=bu->controller_idx;
  // The three per-side arrays are read as their low byte, `(int8_t)` at every site.
  #define LOW_BYTE(value) ((int64_t)(int8_t)(uint8_t)(value))
  if(bu->melee>0&&bu->race<RACE_FIRST_FANTASTIC){                              // 131:0x8FFF7
    ADD(melee,LOW_BYTE(SIDE_VALUE(g->leadership_bonus,controller)),CAUSE_LEADERSHIP_SIDE,0x9000A);
    ADD(Gold_Melee,LOW_BYTE(SIDE_VALUE(g->leadership_bonus,controller)),
      CAUSE_LEADERSHIP_SIDE,0x9002B);
  }
  if(bu->ranged>0&&bu->race<RACE_FIRST_FANTASTIC
      &&RAT_CLASS(bu->ranged_type)!=RAT_CLASS_MAGIC){                          // 131:0x9004E
    ADD(ranged,SIDE_VALUE(g->leadership_bonus,controller)/2,CAUSE_LEADERSHIP_SIDE,0x90075);
    ADD(Gold_Ranged,SIDE_VALUE(g->leadership_bonus,controller)/2,CAUSE_LEADERSHIP_SIDE,0x9009D);
  }
#if BUILD == COM1
  // The side's Holy Bonus also raises a ranged attack (com1:0x900C5..0x900F3).
  int64_t holy=LOW_BYTE(SIDE_VALUE(g->holy_bonus,controller));                 // com1:0x900C5
  if(bu->melee>0){                                                             // com1:0x900D8
    ADD(melee,holy,CAUSE_HOLY_BONUS_SIDE,0x900E1);
    ADD(Gold_Melee,holy,CAUSE_HOLY_BONUS_SIDE,0x900E4);
  }
  if(bu->ranged>0){                                                            // com1:0x900E8
    ADD(ranged,holy,CAUSE_HOLY_BONUS_SIDE,0x900EF);
    ADD(Gold_Ranged,holy,CAUSE_HOLY_BONUS_SIDE,0x900F3);
  }
#else
  if(bu->melee>0){                                                             // 131:0x900C5
    ADD(melee,LOW_BYTE(SIDE_VALUE(g->holy_bonus,controller)),CAUSE_HOLY_BONUS_SIDE,0x900CE);
    ADD(Gold_Melee,LOW_BYTE(SIDE_VALUE(g->holy_bonus,controller)),CAUSE_HOLY_BONUS_SIDE,0x900EF);
  }
#endif
  ADD(resist,LOW_BYTE(SIDE_VALUE(g->resistance_to_all,controller)),
    CAUSE_RESISTANCE_TO_ALL_SIDE,0x90112);
  ADD(Gold_Resist,LOW_BYTE(SIDE_VALUE(g->resistance_to_all,controller)),
    CAUSE_RESISTANCE_TO_ALL_SIDE,0x90135);
  ADD(defense,LOW_BYTE(SIDE_VALUE(g->holy_bonus,controller)),CAUSE_HOLY_BONUS_SIDE,0x90158);
  ADD(Gold_Defense,LOW_BYTE(SIDE_VALUE(g->holy_bonus,controller)),CAUSE_HOLY_BONUS_SIDE,0x9017B);
  #undef LOW_BYTE
  // ENGINE-CLAIM[heroEmptyItemHaste]
  // PROVENANCE[heroEmptyItemHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:14:74a0ffafeeff00592019ac71
  if(engine_unit(g,si)->Hero_Slot>HERO_SLOT_NONE){                             // 131:0x9019E
    for(int i=0;i<HERO_ITEM_SLOTS;i++){                                        // 131:0x901B5..0x90234
      Rec__UNITS *unit=engine_unit(g,si);
      // 131:0x901B9..0x901F8
      if(engine_hero_slot(g,unit->owner_idx,unit->Hero_Slot)->Items[i]>ITEM_SLOT_EMPTY)
        NOT_PORTED("BU_Apply_Battlefield_Effects's equipped-item Haste read "
          "(131:0x9020C..0x90230)");
    }
  }
  int64_t mutations=engine_unit(g,bu->unit_idx)->mutations;                    // 131:0x90236
  int is_attacker=controller==D->_combat_attacker_player;
  int is_defender=controller==D->_combat_defender_player;
  int prayed=0;
  if((CE[CE_HIGH_PRAYER_ATTACKER]==CE_PRAYER_ON&&is_attacker)
      ||(CE[CE_HIGH_PRAYER_DEFENDER]==CE_PRAYER_ON&&is_defender)){             // 131:0x9024E
    ADD(tohit,1,CAUSE_HIGH_PRAYER,0x90286);
    ADD(toblock,1,CAUSE_HIGH_PRAYER,0x90296);
    ADD(resist,1,CAUSE_HIGH_PRAYER,0x902A6);
    ADD(Gold_Resist,1,CAUSE_HIGH_PRAYER,0x902B6);
    if(bu->melee>0){                                                           // 131:0x902C6
      ADD(melee,2,CAUSE_HIGH_PRAYER,0x902CF);
      ADD(Gold_Melee,2,CAUSE_HIGH_PRAYER,0x902DD);
    }
    ADD(resist,2,CAUSE_HIGH_PRAYER,AT(0x902ED,0x902ED,0x902F0));
    ADD(Gold_Resist,2,CAUSE_HIGH_PRAYER,AT(0x902FD,0x902FD,0x902F5));
    ADD(defense,2,CAUSE_HIGH_PRAYER,AT(0x9030D,0x9030D,0x902FA));
    ADD(Gold_Defense,2,CAUSE_HIGH_PRAYER,AT(0x9031D,0x9031D,0x902FF));
    prayed=1;                                                                  // 131:0x9032D -> 0x903A1
  }
  if(!prayed&&((CE[CE_PRAYER_ATTACKER]==CE_PRAYER_ON&&is_attacker)
      ||(CE[CE_PRAYER_DEFENDER]==CE_PRAYER_ON&&is_defender))){                 // 131:0x9032F
#if BUILD == COM1
    ADD(tohit,1,CAUSE_PRAYER,0x90364);
    ADD(resist,1,CAUSE_PRAYER,0x90368);
    ADD(toblock,1,CAUSE_PRAYER,0x9036C);
    ADD(Gold_Resist,1,CAUSE_PRAYER,0x90370);
#else
    ADD(tohit,1,CAUSE_PRAYER,0x90361);
    ADD(toblock,1,CAUSE_PRAYER,0x90371);
    ADD(resist,1,CAUSE_PRAYER,0x90381);
    ADD(Gold_Resist,1,CAUSE_PRAYER,0x90391);
#endif
  }
  int32_t dark_cause=combat_enchantment_cause(CE[CE_DARKNESS_ATTACKER],
    CE[CE_DARKNESS_DEFENDER],CAUSE_DARKNESS,CAUSE_CLOUD_OF_SHADOW,CAUSE_ETERNAL_NIGHT_HELD);
  int darkness=CE[CE_DARKNESS_ATTACKER]!=0||CE[CE_DARKNESS_DEFENDER]!=0;
#if BUILD == COM1
  (void)mutations;
  // The events table's Bad Moon and Conjunction of Nature (far [0x9998] +0x50, +0x58).
  if(g->events.Bad_Moon==EVENT_ACTIVE){                                        // com1:0x90374
    ADD(resist,-2,CAUSE_BAD_MOON,0x90382);
    ADD(Grey_Resist,2,CAUSE_BAD_MOON,0x90387);
  }
  if(g->events.Conjunction_Nature==EVENT_ACTIVE){                              // com1:0x9038C
    if(bu->race>=RACE_FIRST_FANTASTIC&&bu->race!=rt_Death){                    // com1:0x90306
      ADD(resist,2,CAUSE_NATURE_CONJUNCTION,0x90317);
      ADD(Gold_Resist,2,CAUSE_NATURE_CONJUNCTION,0x9031C);
      ADD(defense,2,CAUSE_NATURE_CONJUNCTION,0x90321);
      ADD(Gold_Defense,2,CAUSE_NATURE_CONJUNCTION,0x90326);
    }
  }
  // com1:0x9039A..0x903C1: the merged enchantments, which the Blazing March block's dead test
  // reads (com1:0x9040A..0x9041A).
  // Blazing March, CoM 1's Metal Fires slots: its Fantastic and Flame Blade tests are dead (an
  // unconditional jump at com1:0x90405, nops at 0x90418), and Thrown takes nothing (0x9045C).
  if((CE[CE_BLAZING_MARCH_ATTACKER]!=0&&is_attacker)
      ||(CE[CE_BLAZING_MARCH_DEFENDER]!=0&&!is_attacker)){                     // com1:0x903C4..0x903F7
    if(bu->melee>0){                                                           // com1:0x9041A
      ADD(melee,3,CAUSE_BLAZING_MARCH,0x90426);
      ADD(Gold_Melee,3,CAUSE_BLAZING_MARCH,0x90434);
    }
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE){                         // com1:0x90441, 0x90452
      ADD(ranged,3,CAUSE_BLAZING_MARCH,0x90461);
      ADD(Gold_Ranged,3,CAUSE_BLAZING_MARCH,0x90471);
    }
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_BLAZING_MARCH,0x9048B); // com1:0x9047E
  }
  if((CE[CE_MASS_INVISIBILITY_ATTACKER]!=0&&is_attacker)
      ||(CE[CE_MASS_INVISIBILITY_DEFENDER]!=0&&!is_attacker))                  // com1:0x90490..0x904C0
    OR_BITS(Abilities,UA_INVISIBILITY,CAUSE_MASS_INVISIBILITY,0x904C5);
  if((CE[CE_WARP_REALITY_ATTACKER]!=0||CE[CE_WARP_REALITY_DEFENDER]!=0)
      &&bu->race!=rt_Chaos)                                                    // com1:0x904DF..0x904FD
    ADD(tohit,-2,CAUSE_WARP_REALITY,0x90502);
  if((CE[CE_BLACK_PRAYER_ATTACKER]!=0&&!is_attacker)
      ||(CE[CE_BLACK_PRAYER_DEFENDER]!=0&&is_attacker)){                       // com1:0x9050F..0x90542
    ADD(melee,-1,CAUSE_BLACK_PRAYER,0x90547);
    ADD(ranged,-1,CAUSE_BLACK_PRAYER,0x9054A);
    ADD(defense,-1,CAUSE_BLACK_PRAYER,0x9054E);
    ADD(resist,-2,CAUSE_BLACK_PRAYER,0x90552);
    ADD(Grey_Melee,1,CAUSE_BLACK_PRAYER,0x90557);
    ADD(Grey_Ranged,1,CAUSE_BLACK_PRAYER,0x9055B);
    ADD(Grey_Defense,1,CAUSE_BLACK_PRAYER,0x9055F);
    ADD(Grey_Resist,2,CAUSE_BLACK_PRAYER,0x90563);
  }
  // Terror's mark (the preparation pass's, com1:0x6C73D) takes 1 To Hit whether or not the unit
  // cowered.
  if(bu->Move_Flags&MV_COM1_TERROR)ADD(tohit,-1,CAUSE_TERROR,0x90572);        // com1:0x9056B
  // The Guardian retort (player byte +0x6A) of a city's defender. `cmp byte [0x9284],1` reads
  // `g_9284`'s low byte only; the controller is zero-extended (com1:0x9057A).
  int guardian=1;                                                              // com1:0x9057C
  if(engine_player(g,(uint8_t)bu->controller_idx)->guardian==0)guardian=0;     // com1:0x90582..0x90590
  if((uint8_t)D->g_9284==1
      &&(uint8_t)bu->controller_idx==D->_combat_defender_player
      &&guardian!=0){                                                          // com1:0x90595, 0x905A6
    ADD(tohit,1,CAUSE_GUARDIAN_RETORT,0x905A8);
    ADD(resist,1,CAUSE_GUARDIAN_RETORT,0x905AC);
    ADD(toblock,1,CAUSE_GUARDIAN_RETORT,0x905B0);
    ADD(Gold_Resist,1,CAUSE_GUARDIAN_RETORT,0x905B4);
  }
  // com1:0x905B8 jumps to the relocated tail at com1:0x90B8E, in this frame: the side's hero-aura
  // maxima Calc_Battlefield_Bonuses keeps, indexed by the unsigned controller (com1:0x90B8E).
  int64_t side=(uint8_t)bu->controller_idx;
  int64_t cl=com1_aura_max(g,COM1_AURA_GUIDING_BEACON,side);                    // com1:0x90B96
  if(bu->ranged_type>0&&bu->ranged_type<RAT_THROWN){                           // com1:0x90B9A, signed
    ADD(ranged,cl,CAUSE_GUIDING_BEACON_AURA,0x90BA8);
    ADD(Gold_Ranged,cl,CAUSE_GUIDING_BEACON_AURA,0x90BAC);
  }
  cl=com1_aura_max(g,COM1_AURA_DIVINE_BARRIER,side);                            // com1:0x90BB0
  ADD(defense,cl,CAUSE_DIVINE_BARRIER_AURA,0x90BB4);
  ADD(Gold_Defense,cl,CAUSE_DIVINE_BARRIER_AURA,0x90BB8);
  cl=com1_aura_max(g,COM1_AURA_SOUL_LINKER,side);                               // com1:0x90BBC
  if(bu->Abilities&UA_FANTASTIC){                                              // com1:0x90BC0
    // `xor ah,ah; mov cl,2; idiv cl`: the byte zero-extended, AL its half and AH its remainder.
    ADD(tohit,(uint8_t)cl/2,CAUSE_SOUL_LINKER_AURA,0x90BC9);
    ADD(toblock,(uint8_t)cl/2,CAUSE_SOUL_LINKER_AURA,0x90BD1);
    ADD(tohit,(uint8_t)cl%2,CAUSE_SOUL_LINKER_AURA,0x90BD5);
  }
  // The far call 03E0:003E is Battle_Unit_Moves2, of the battle unit `bu` is (its index from bu's
  // offset); its return is discarded (com1:0x90BD9..0x90BEE). It stores movement_points and the
  // movement cache +0x6D.
  Battle_Unit_Moves2(g,bu-g->BATTLE_UNIT);                                     // com1:0x90BE9
  // com1:0x90BFD returns to 0x905BB, which reads the controller through the ES:BX
  // Battle_Unit_Moves2 returned with, `bu`'s; `cmp al,[0xC584]` compares its low byte.
  if((uint8_t)bu->controller_idx==(uint8_t)D->_combat_defender_player
      &&g->battlefield.city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT]!=0){     // com1:0x905BB, 0x905C8
    int64_t weapon=engine_unit(g,si)->mutations;                               // com1:0x905D6
    if(engine_unit(g,si)->type>=COM1_UNITTYPE_NORMAL_CEILING)                  // com1:0x905E7
      weapon=UM_MAGIC_WEAPONS;                                                 // com1:0x905EE
    if(bu->melee>0){                                                           // com1:0x905F3
      ADD(melee,1,CAUSE_HEAVENLY_LIGHT,0x905F9);
      ADD(Gold_Melee,1,CAUSE_HEAVENLY_LIGHT,0x905FC);
      if(!(weapon&UM_WEAPON_QUALITY_MASK))ADD(melee_tohit,1,CAUSE_HEAVENLY_LIGHT,0x90605);  // com1:0x90600
    }
    if(bu->ranged>0){                                                          // com1:0x90609
      ADD(ranged,1,CAUSE_HEAVENLY_LIGHT,0x90610);
      ADD(Gold_Ranged,1,CAUSE_HEAVENLY_LIGHT,0x90614);
      if(!(weapon&UM_WEAPON_QUALITY_MASK)
          &&(bu->ranged_type==RAT_THROWN||bu->ranged_type<RAT_MAGIC_FIRST))    // com1:0x90618, 0x90629
        ADD(ranged_tohit,1,CAUSE_HEAVENLY_LIGHT,0x9062B);
    }
    ADD(defense,1,CAUSE_HEAVENLY_LIGHT,0x9062F);
    ADD(resist,1,CAUSE_HEAVENLY_LIGHT,0x90633);
    ADD(Gold_Defense,1,CAUSE_HEAVENLY_LIGHT,0x90637);
    ADD(Gold_Resist,1,CAUSE_HEAVENLY_LIGHT,0x9063B);
    if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_HEAVENLY_LIGHT,0x90646); // com1:0x9063F
  }
  // com1:0x9064B: R6.1d. Vertigo and Weakness take more, Mind Storm less melee.
  if(bu->Combat_Effects&BUE_VERTIGO){                                          // com1:0x90651
    ADD(tohit,-3,CAUSE_VERTIGO,0x90659);
    ADD(toblock,-1,CAUSE_VERTIGO,0x9065E);
  }
  if(bu->Combat_Effects&BUE_WEAKNESS){                                         // com1:0x90662
    ADD(melee,-3,CAUSE_WEAKNESS,0x9066A);
    ADD(Grey_Melee,3,CAUSE_WEAKNESS,0x90675);
    // A unit with no ranged attack is of class 0, which passes (RAT_CLASS of RAT_NONE).
    if(RAT_CLASS(bu->ranged_type)<=RAT_CLASS_MAGIC||bu->ranged_type==RAT_THROWN){  // com1:0x9067F, 0x906A0
      ADD(ranged,-3,CAUSE_WEAKNESS,0x906A5);
      ADD(Grey_Ranged,3,CAUSE_WEAKNESS,0x906B5);
    }
  }
  if(bu->Combat_Effects&BUE_MIND_STORM){                                       // com1:0x906C5
    ADD(melee,-3,CAUSE_MIND_STORM,0x906CD);
    ADD(ranged,-5,CAUSE_MIND_STORM,0x906D1);
    ADD(defense,-5,CAUSE_MIND_STORM,0x906D6);
    ADD(resist,-5,CAUSE_MIND_STORM,0x906DB);
    ADD(Grey_Melee,3,CAUSE_MIND_STORM,0x906E0);
    ADD(Grey_Ranged,5,CAUSE_MIND_STORM,0x906E5);
    ADD(Grey_Defense,5,CAUSE_MIND_STORM,0x906EA);
    ADD(Grey_Resist,5,CAUSE_MIND_STORM,0x906EF);
  }
#else
  int true_light=CE[CE_TRUE_LIGHT_ATTACKER]!=0||CE[CE_TRUE_LIGHT_DEFENDER]!=0;
  int32_t light_cause=combat_enchantment_cause(CE[CE_TRUE_LIGHT_ATTACKER],
    CE[CE_TRUE_LIGHT_DEFENDER],CAUSE_TRUE_LIGHT,CAUSE_HEAVENLY_LIGHT,0);
  if(bu->race==rt_Life){                                                       // 131:0x903A1
    if(true_light){                                                            // 131:0x903AE
      if(bu->melee>0){                                                         // 131:0x903C6
        ADD(melee,1,light_cause,0x903CF);ADD(Gold_Melee,1,light_cause,0x903DD);
      }
      if(bu->ranged>0){                                                        // 131:0x903ED
        ADD(ranged,1,light_cause,0x903F7);ADD(Gold_Ranged,1,light_cause,0x90407);
      }
      ADD(resist,1,light_cause,0x90417);
      ADD(Gold_Resist,1,light_cause,0x90427);
      ADD(defense,1,light_cause,0x90437);
      ADD(Gold_Defense,1,light_cause,0x90447);
    }
    if(darkness){                                                              // 131:0x90457
      ADD(melee,-1,dark_cause,0x9046D);
      ADD(Grey_Melee,1,dark_cause,0x9047B);
      ADD(ranged,-1,dark_cause,0x9048B);
      ADD(Grey_Ranged,1,dark_cause,0x9049B);
      ADD(resist,-1,dark_cause,0x904AB);
      ADD(Grey_Resist,1,dark_cause,0x904BB);
      ADD(defense,-1,dark_cause,0x904CB);
      ADD(Grey_Defense,1,dark_cause,0x904DB);
    }
  }
  if(bu->race==rt_Death){                                                      // 131:0x904EB
    if(darkness){                                                              // 131:0x904F8
      if(bu->melee>0){                                                         // 131:0x90511
        ADD(melee,1,dark_cause,0x9051A);ADD(Gold_Melee,1,dark_cause,0x90528);
      }
      if(bu->ranged>0){                                                        // 131:0x90538
        ADD(ranged,1,dark_cause,0x90542);ADD(Gold_Ranged,1,dark_cause,0x90552);
      }
      ADD(resist,1,dark_cause,0x90562);
      ADD(Gold_Resist,1,dark_cause,0x90572);
      ADD(defense,1,dark_cause,0x90582);
      ADD(Gold_Defense,1,dark_cause,0x90592);
    }
    if(true_light){                                                            // 131:0x905A2
      ADD(melee,-1,light_cause,0x905B7);
      ADD(Grey_Melee,1,light_cause,0x905C5);
      ADD(ranged,-1,light_cause,0x905D5);
      ADD(Grey_Ranged,1,light_cause,0x905E5);
      ADD(resist,-1,light_cause,0x905F5);
      ADD(Grey_Resist,1,light_cause,0x90605);
      ADD(defense,-1,light_cause,0x90615);
      ADD(Grey_Defense,1,light_cause,0x90625);
    }
  }
  uint32_t ench=engine_unit(g,bu->unit_idx)->enchantments|bu->enchantments;    // 131:0x90635..0x9065C
  if((CE[CE_METAL_FIRES_ATTACKER]!=0&&is_attacker)
      ||(CE[CE_METAL_FIRES_DEFENDER]!=0&&!is_attacker)){                       // 131:0x9065F
    if(!(bu->Abilities&UA_FANTASTIC)&&!(ench&UE_FLAME_BLADE)){                 // 131:0x9069A, 0x906A5
      if(bu->melee>0){ADD(melee,1,
        CAUSE_METAL_FIRES,0x906C1);ADD(Gold_Melee,1,CAUSE_METAL_FIRES,0x906CF);}
      if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE||bu->ranged_type==RAT_THROWN){ // 131:0x906DC
        ADD(ranged,1,CAUSE_METAL_FIRES,0x906FC);
        ADD(Gold_Ranged,1,CAUSE_METAL_FIRES,0x9070C);
      }
      if(bu->Weapon_Plus1==0)PUT(bu,Weapon_Plus1,1,CAUSE_METAL_FIRES,0x90723);
    }
  }
  if((CE[CE_MASS_INVISIBILITY_ATTACKER]!=0&&is_attacker)
      ||(CE[CE_MASS_INVISIBILITY_DEFENDER]!=0&&!is_attacker)){                 // 131:0x9072B
    OR_BITS(enchantments,UE_INVISIBILITY,CAUSE_MASS_INVISIBILITY,0x9075D);
  }
  if((CE[CE_WARP_REALITY_ATTACKER]!=0||CE[CE_WARP_REALITY_DEFENDER]!=0)
      &&bu->race!=rt_Chaos){                                                   // 131:0x9077A
    ADD(tohit,-2,CAUSE_WARP_REALITY,0x9079D);
  }
  if((CE[CE_BLACK_PRAYER_ATTACKER]!=0&&!is_attacker)
      ||(CE[CE_BLACK_PRAYER_DEFENDER]!=0&&is_attacker)){                       // 131:0x907AA
    ADD(melee,-1,CAUSE_BLACK_PRAYER,0x907E2);
    ADD(ranged,-1,CAUSE_BLACK_PRAYER,0x907F0);
    ADD(resist,-2,CAUSE_BLACK_PRAYER,0x90800);
    ADD(Grey_Melee,1,CAUSE_BLACK_PRAYER,0x90810);
    ADD(Grey_Ranged,1,CAUSE_BLACK_PRAYER,0x90820);
    ADD(Grey_Resist,2,CAUSE_BLACK_PRAYER,0x90830);
    ADD(defense,-1,CAUSE_BLACK_PRAYER,0x90840);
    ADD(Grey_Defense,1,CAUSE_BLACK_PRAYER,0x90850);
  }
#if BUILD == MOM131
  if(bu->Combat_Effects&BUE_UNKNOWN_0400){                                     // 131:0x90860
    ADD(tohit,-1,CAUSE_COMBAT_EFFECT0400,0x9086B);
    ADD(resist,-1,CAUSE_COMBAT_EFFECT0400,0x9087B);
    ADD(Gold_Resist,1,CAUSE_COMBAT_EFFECT0400,0x9088B);
  }
#elif BUILD == CP160
  // Black Sleep clears the Move_Flags byte (160:0x90860). The block after it, 160:0x9086D..0x908BC,
  // tests the controller's retort byte +0x6A and `g_9284` and jumps over both stores it guards.
  if(bu->Combat_Effects&BUE_BLACK_SLEEP)PUT(bu,Move_Flags,0,CAUSE_BLACK_SLEEP,0x90868);
#endif
  if(bu->Combat_Effects&BUE_VERTIGO){                                          // 131:0x9089B  160:0x908BC
    ADD(tohit,-2,CAUSE_VERTIGO,AT(0x908A6,0x908C4));
    ADD(defense,-1,CAUSE_VERTIGO,AT(0x908B6,0x908CE));
    ADD(Grey_Defense,1,CAUSE_VERTIGO,AT(0x908C6,0x908D8));
  }
  if(bu->Combat_Effects&BUE_WEAKNESS){                                         // 131:0x908D6  160:0x908E2
    ADD(melee,-2,CAUSE_WEAKNESS,AT(0x908E1,0x908EA));
    ADD(Grey_Melee,2,CAUSE_WEAKNESS,AT(0x908EF,0x908F5));
#if BUILD == MOM131
    // The second class divide at 0x90912 makes the raw Thrown comparison unreachable.
    int thrown=RAT_CLASS(bu->ranged_type)==RAT_THROWN;                         // 131:0x90912
#elif BUILD == CP160
    // CP 1.60 replaces the second divide with NOPs (160:0x90917), so Thrown is compared raw.
    int thrown=bu->ranged_type==RAT_THROWN;                                    // 160:0x90920
#endif
    if(RAT_CLASS(bu->ranged_type)==RAT_CLASS_MISSILE||thrown){                 // 131:0x908FF
      ADD(ranged,-2,CAUSE_WEAKNESS,0x90925);
      ADD(Grey_Ranged,2,CAUSE_WEAKNESS,0x90935);
    }
  }
  if(bu->Combat_Effects&BUE_MIND_STORM){                                       // 131:0x90945
    ADD(melee,-5,CAUSE_MIND_STORM,0x90950);
    ADD(ranged,-5,CAUSE_MIND_STORM,0x9095E);
    ADD(resist,-5,CAUSE_MIND_STORM,0x9096E);
    ADD(defense,-5,CAUSE_MIND_STORM,0x9097E);
    ADD(Grey_Defense,5,CAUSE_MIND_STORM,0x9098E);
    ADD(Grey_Melee,5,CAUSE_MIND_STORM,0x9099E);
    ADD(Grey_Ranged,5,CAUSE_MIND_STORM,0x909AE);
    ADD(Grey_Resist,5,CAUSE_MIND_STORM,0x909BE);
  }
#endif
  // The battle-only enchantments: bits the battle record carries and the permanent one does not.
  // 131:0x909CB..0x90A09  com1:0x906F4..0x9072F
  uint32_t battle_only=(engine_unit(g,bu->unit_idx)->enchantments^bu->enchantments)
    &bu->enchantments;
#if BUILD == MOM131
  BU_Apply_Specials(g,bu,battle_only,mutations);                               // 131:0x90A1D
#else
  (void)mutations;
  BU_Apply_Specials(g,bu,battle_only,0);                                       // 160:0x90A1D  com1:0x90743
#endif
#if BUILD == COM1
  if(bu->Combat_Effects&BUE_WARPED_ATTACK){                                    // com1:0x9074C
    int64_t old_melee=bu->melee;                                               // com1:0x90754
    PUT(bu,melee,old_melee>>1,CAUSE_WARP_ATTACK,0x9075B);                      // `sar`
    ADD(Grey_Melee,old_melee-bu->melee,CAUSE_WARP_ATTACK,0x90760);
    int64_t old_ranged=bu->ranged;                                             // com1:0x90764
    PUT(bu,ranged,old_ranged>>1,CAUSE_WARP_ATTACK,0x9076E);
    ADD(Grey_Ranged,old_ranged-bu->ranged,CAUSE_WARP_ATTACK,0x90772);
  }
  if(bu->Combat_Effects&BUE_WARPED_DEFENSE){                                   // com1:0x90776
    int64_t old_defense=bu->defense;
    int64_t third=old_defense/3;                                               // signed `idiv` com1:0x90785
    ADD(Grey_Defense,old_defense-third,CAUSE_WARP_DEFENSE,0x9078D);
    PUT(bu,defense,third,CAUSE_WARP_DEFENSE,0x90791);
  }
#else
  if(bu->Combat_Effects&BUE_WARPED_ATTACK){                                    // 131:0x90A26
    int64_t half=((int64_t)bu->melee+1)/2;
    ADD(Grey_Melee,half,CAUSE_WARP_ATTACK,0x90A31);
    ADD(melee,-(((int64_t)bu->melee+1)/2),CAUSE_WARP_ATTACK,0x90A4E);
  }
  if(bu->Combat_Effects&BUE_WARPED_DEFENSE){                                   // 131:0x90A69
    ADD(Grey_Defense,((int64_t)bu->defense+1)/2,CAUSE_WARP_DEFENSE,0x90A74);
    ADD(defense,-(((int64_t)bu->defense+1)/2),CAUSE_WARP_DEFENSE,0x90A92);
  }
#endif
  if(bu->Combat_Effects&BUE_WARPED_RESIST){                                    // 131:0x90AB0  com1:0x90795
    ADD(Grey_Resist,bu->resist,CAUSE_WARP_RESIST,AT(0x90ABB,0x90ABB,0x9079D));
    PUT(bu,resist,0,CAUSE_WARP_RESIST,AT(0x90AC9,0x90AC9,0x907A5));
  }
#if BUILD == COM1
  // Black Sleep clears the Move_Flags low byte (com1:0x907AD), and Flying Fortress lets the city's
  // defenders fly (com1:0x907BF).
  if(bu->Combat_Effects&BUE_BLACK_SLEEP)
    PUT(bu,Move_Flags,bu->Move_Flags&0xFF00u,CAUSE_BLACK_SLEEP,0x907B5);
  if(bu->controller_idx==D->_combat_defender_player
      &&g->battlefield.city_enchantments[CITY_ENCHANT_FLYING_FORTRESS]!=0)
    OR_BITS(Move_Flags,MV_FLYING,CAUSE_FLYING_FORTRESS,0x907D4);
#endif
  if(bu->Combat_Effects&BUE_SHATTER){                                          // 131:0x90AD1  com1:0x907DC
#if BUILD == MOM131 || BUILD == COM1
    if(bu->melee>1){
      PUT(bu,melee,1,CAUSE_SHATTER,AT(0x90AE5,0x90AE5,0x907F0));
      PUT(bu,Grey_Melee,(int64_t)bu->melee-1,CAUSE_SHATTER,AT(0x90AF0,0x90AF0,0x907FB));
    }
    if(bu->ranged>1){
      PUT(bu,ranged,1,CAUSE_SHATTER,AT(0x90B07,0x90B07,0x90812));
      PUT(bu,Grey_Ranged,(int64_t)bu->ranged-1,CAUSE_SHATTER,AT(0x90B0F,0x90B0F,0x9081A));
    }
#elif BUILD == CP160
    if(bu->melee>1){                                                           // 160:0x90ADC
      ADD(Grey_Melee,(int64_t)bu->melee-1,CAUSE_SHATTER,0x90AF0);
      PUT(bu,melee,1,CAUSE_SHATTER,0x90AF6);
    }
    if(bu->ranged>1){                                                          // 160:0x90AFD
      int64_t excess=(int64_t)bu->ranged-1;                                    // `dec al` 160:0x90B0B
      ADD(Grey_Ranged,excess,CAUSE_SHATTER,0x90B0F);
      ADD(ranged,-excess,CAUSE_SHATTER,0x90B18);
    }
#endif
  }
#if BUILD == COM1
  if((bu->Combat_Effects&BUE_WEB)&&(bu->Move_Flags&MV_FLYING))                 // com1:0x9082A
    PUT(bu,Move_Flags,bu->Move_Flags^MV_FLYING,CAUSE_WEBBED,0x9083F);
  // Darkness, on either side's slot, lowers Life and raises Death (com1:0x9084F, 0x908F0).
  if(bu->race==rt_Life&&darkness){                                             // com1:0x9084F
    ADD(melee,-1,dark_cause,0x90872);
    ADD(Grey_Melee,1,dark_cause,0x90880);
    ADD(ranged,-1,dark_cause,0x90890);
    ADD(Grey_Ranged,1,dark_cause,0x908A0);
    ADD(resist,-1,dark_cause,0x908B0);
    ADD(Grey_Resist,1,dark_cause,0x908C0);
    ADD(defense,-1,dark_cause,0x908D0);
    ADD(Grey_Defense,1,dark_cause,0x908E0);
  }
  if(bu->race==rt_Death&&darkness){                                            // com1:0x908F0
    if(bu->melee>0){                                                           // com1:0x9091A
      ADD(melee,1,dark_cause,0x9091F);
      ADD(Gold_Melee,1,dark_cause,0x9092D);
    }
    if(bu->ranged>0){                                                          // com1:0x90942
      ADD(ranged,1,dark_cause,0x90947);
      ADD(Gold_Ranged,1,dark_cause,0x90957);
    }
    ADD(resist,1,dark_cause,0x90967);
    ADD(Gold_Resist,1,dark_cause,0x90971);
    ADD(defense,1,dark_cause,0x9097B);
    ADD(Gold_Defense,1,dark_cause,0x90985);
  }
  // Supreme Light, CoM 1's True Light slots, on an active unit of the caster's side, with no
  // first-turn test (com1:0x90992..0x909D8): a magic ranged attack, a Life race, mana, the
  // persistent Focus Magic or a magic ranged row.
  if(bu->status==bus_Active                                                    // com1:0x90992
      &&((CE[CE_SUPREME_LIGHT_ATTACKER]!=0&&is_attacker)
        ||(CE[CE_SUPREME_LIGHT_DEFENDER]!=0&&!is_attacker))){                  // com1:0x909A4..0x909D6
    Rec_unit_types row;
    engine_unit_type(g,engine_unit(g,bu->unit_idx)->type,&row);
    if((bu->ranged_type>RAT_MAGIC_FIRST&&bu->ranged_type<RAT_THROWN)           // com1:0x909DB, 0x909E2
        ||bu->race==rt_Life                                                    // com1:0x909EB
        ||bu->mana_max!=0                                                      // com1:0x909F2
        ||(engine_unit(g,bu->unit_idx)->enchantments&UE_FOCUS_MAGIC)           // com1:0x90A07
        ||(row.ranged_type>=RAT_MAGIC_FIRST&&row.ranged_type<RAT_THROWN)){     // com1:0x90A1B, 0x90A22
      ADD(melee,2,CAUSE_SUPREME_LIGHT,0x90A2C);                                // ungated
      ADD(Gold_Melee,2,CAUSE_SUPREME_LIGHT,0x90A30);
      if(bu->ranged>0){                                                        // com1:0x90A35
        ADD(ranged,2,CAUSE_SUPREME_LIGHT,0x90A3C);
        ADD(Gold_Ranged,2,CAUSE_SUPREME_LIGHT,0x90A41);
      }
      int64_t third=(int64_t)bu->resist/3;                                     // signed `idiv cl` com1:0x90A4D
      ADD(defense,third,CAUSE_SUPREME_LIGHT,0x90A4F);
      ADD(Gold_Defense,third,CAUSE_SUPREME_LIGHT,0x90A53);
      OR_BITS(Move_Flags,MV_COM1_REGENERATES,CAUSE_SUPREME_LIGHT,0x90A57);
    }
  }
  // The Spell Ward of the unit's realm: city enchantment 9 + race - Nature, for a realm race
  // other than no realm's (com1:0x90A64..0x90A7F).
  if(bu->race!=rt_Fantastic_No_Realm&&bu->race>RACE_FIRST_FANTASTIC){          // com1:0x90A64, 0x90A69
    int64_t ward=CITY_ENCHANT_WARD_FIRST+(int64_t)(uint8_t)(bu->race-rt_Nature); // com1:0x90A70
    if(ward>=(int64_t)(sizeof g->battlefield.city_enchantments
        /sizeof g->battlefield.city_enchantments[0]))
      HALT("BU_Apply_Battlefield_Effects: CoM 1's ward test reads past the city enchantments.");
    if(g->battlefield.city_enchantments[ward]!=0){                             // com1:0x90A7F
      ADD(tohit,-2,CAUSE_SPELL_WARD,0x90A87);
      ADD(defense,-3,CAUSE_SPELL_WARD,0x90A8C);
      ADD(resist,-3,CAUSE_SPELL_WARD,0x90A91);
      ADD(Grey_Defense,3,CAUSE_SPELL_WARD,0x90A96);
      ADD(Grey_Resist,3,CAUSE_SPELL_WARD,0x90A9B);
    }
  }
  // The Tactician retort (player byte +0x67) of the unsigned controller; a hero takes more.
  if(engine_player(g,(uint8_t)bu->controller_idx)->tactician!=0){              // com1:0x90AA0..0x90AB2
    ADD(defense,1,CAUSE_TACTICIAN_RETORT,0x90AB4);
    ADD(Gold_Defense,1,CAUSE_TACTICIAN_RETORT,0x90AB8);
    if(engine_unit(g,si)->Hero_Slot>HERO_SLOT_NONE){                           // com1:0x90ACB
      ADD(defense,1,CAUSE_TACTICIAN_RETORT,0x90AD4);
      ADD(Gold_Defense,1,CAUSE_TACTICIAN_RETORT,0x90AD8);
      ADD(melee,2,CAUSE_TACTICIAN_RETORT,0x90ADC);
      ADD(Gold_Melee,2,CAUSE_TACTICIAN_RETORT,0x90AE0);
      if(bu->ranged_type>RAT_NONE){                                            // com1:0x90AE5
        ADD(ranged,2,CAUSE_TACTICIAN_RETORT,0x90AEC);
        ADD(Gold_Ranged,2,CAUSE_TACTICIAN_RETORT,0x90AF1);
      }
      ADD(resist,2,CAUSE_TACTICIAN_RETORT,0x90AF6);
      ADD(Gold_Resist,2,CAUSE_TACTICIAN_RETORT,0x90AFB);
    }
  }
  if(bu->tohit<COM1_TOHIT_FLOOR)PUT(bu,tohit,COM1_TOHIT_FLOOR,CAUSE_TOHIT_FLOOR,0x90B07);  // com1:0x90B00
  // com1:0x90B0F jumps over the near helper at com1:0x90B11 (Eternal_Night_Penalty_0x90B11).
#endif
  if(bu->melee<0)PUT(bu,melee,0,CAUSE_FLOOR_AT_ZERO,AT(0x90B28,0x90B28,0x90B4D));  // 131:0x90B1F  com1:0x90B44
  if(bu->ranged<0)PUT(bu,ranged,0,CAUSE_FLOOR_AT_ZERO,AT(0x90B39,0x90B39,0x90B5E)); // 131:0x90B2F  com1:0x90B54
  if(bu->defense<0)PUT(bu,defense,0,CAUSE_FLOOR_AT_ZERO,AT(0x90B4B,0x90B4B,0x90B70));  // 131:0x90B41  com1:0x90B66
#if BUILD == MOM131 || BUILD == CP160
  if((bu->Combat_Effects&BUE_WEB)&&(bu->Move_Flags&MV_FLYING))                 // 131:0x90B53
    PUT(bu,Move_Flags,bu->Move_Flags^MV_FLYING,CAUSE_WEBBED,0x90B68);
#endif
  PUT(bu,hits,BU_Recompute_Hit_Points(g,bu),CAUSE_HIT_POINTS,0x90B81);         // com1:=
}

// BU_Recompute_Hit_Points(bu) -- unitcalc.c:1654 [R6.1g].
// Each change of `hits`, and of `level`, is traced as a term with its cause (TRACE_TERM).
static int64_t BU_Recompute_Hit_Points(EngineState *g,Rec_BATTLE_UNIT *bu){
  ROUTINE();
  int64_t si=bu->unit_idx;                                                     // 131:0x8E858..0x8E85F  com1:=
  Rec__UNITS *unit=engine_unit(g,si);
  int64_t level=unit->Level;                                                   // 131:0x8E86F..0x8E874
  uint32_t ench=unit->enchantments|bu->enchantments|bu->item_enchantments;     // 131:0x8E884..0x8E89E
  if((ench&UE_HEROISM)&&level<3){                                              // 131:0x8E8AE..0x8E8BE
    level=3;
    TRACE_TERM("level",level,CAUSE_HEROISM,0x8E8BE);
  }
  Rec_unit_types type;
#if BUILD == MOM131
  if(engine_player(g,bu->controller_idx)->Globals[OE_CRUSADE]>0){              // 131:0x8E8C3..0x8E8F9
    engine_unit_type(g,unit->type,&type);
    if(!(type.Abilities&UA_FANTASTIC)){                                        // 131:0x8E8FB
      level++;
      TRACE_TERM("level",level,CAUSE_CRUSADE,0x8E8FB);
    }
  }
#endif
  // CP 1.60 and CoM 1 fill the Crusade block with NOPs (160:0x8E8C3..0x8E8FD, com1:=).
  engine_unit_type(g,unit->type,&type);
  int64_t hits=type.Hits;                                                      // 131:0x8E8FE..0x8E91D  com1:=
  TRACE_TERM("hits",hits,CAUSE_UNIT_TYPE,0x8E91D);
#if BUILD == COM1
  // CoM 1 fills the Black Channels block with NOPs (com1:0x8E91F..0x8E92F). Lion Heart's share is
  // 8 over the battle record's figures, unsigned, and only the battle record's own Lion Heart adds
  // it to Gold_Hits.
  if(ench&UE_LION_HEART){                                                      // com1:0x8E930, 0x8E93E
    if((uint8_t)bu->Max_Figures==0)
      HALT("BU_Recompute_Hit_Points: Lion Heart divides by the record's 0 figures (com1:0x8E946).");
    int64_t share=(COM1_LION_HEART_HITS_PER_UNIT/(uint8_t)bu->Max_Figures)&0xFF;  // `div byte` com1:0x8E943..0x8E94A
    hits+=share;                                                               // com1:0x8E94C
    TRACE_TERM("hits",hits,CAUSE_LIONHEART,0x8E94C);
    if(bu->enchantments&UE_LION_HEART)ADD(Gold_Hits,share,CAUSE_LIONHEART,0x8E95E);  // com1:0x8E956, 0x8E95C
  }
  if(unit->Hero_Slot>HERO_SLOT_NONE)                                           // com1:0x8E970
    NOT_PORTED("BU_Recompute_Hit_Points's CoM 1 hero arm (com1:0x8E97A..0x8EA3A)");
#else
  if(ench&UE_BLACK_CHANNELS){                                                  // 131:0x8E91F
    hits++;                                                                    // 131:0x8E92F
    TRACE_TERM("hits",hits,CAUSE_BLACK_CHANNELS,0x8E92F);
#if BUILD == MOM131
    ADD(Gold_Hits,1,CAUSE_BLACK_CHANNELS,0x8E930);
#endif
  }
  if(ench&UE_LION_HEART){                                                      // 131:0x8E940
    hits+=3;                                                                   // 131:0x8E950
    TRACE_TERM("hits",hits,CAUSE_LIONHEART,0x8E950);
#if BUILD == MOM131
    ADD(Gold_Hits,3,CAUSE_LIONHEART,0x8E953);
#elif BUILD == CP160
    // Only the battle record's own Lion Heart adds to Gold_Hits (160:0x8E956, 0x8E95C).
    if(bu->enchantments&UE_LION_HEART)ADD(Gold_Hits,3,CAUSE_LIONHEART,0x8E95E);
#endif
  }
  // ENGINE-CLAIM[heroRecomputedHitPoints]
  // PROVENANCE[heroRecomputedHitPoints]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:23:2d77a81f2a45c3e25b57e432
  if(unit->Hero_Slot>HERO_SLOT_NONE){                                          // 131:0x8E970
    if(level>0){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8E97A);}     // 131:0x8E97A..0x8E980
    if(engine_hero_record(g,unit->owner_idx,unit->type)->abilities&HA_CONSTITUTION){
      hits+=level+1;                                                           // 131:0x8E981..0x8E9D0
      TRACE_TERM("hits",hits,CAUSE_HERO_CONSTITUTION,0x8E981);
    }
    if(engine_hero_record(g,unit->owner_idx,unit->type)->abilities&HA_SUPER_CONSTITUTION){
      hits+=(level+1)*3/2;                                                     // 131:0x8E9D2..0x8EA2B
      TRACE_TERM("hits",hits,CAUSE_HERO_SUPER_CONSTITUTION,0x8E9D2);
    }
    if(level>1){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA2D);}     // 131:0x8EA2D..0x8EA33
    if(level>3){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA34);}     // 131:0x8EA34..0x8EA3A
  }
#endif
  if(level>2){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA3B);}       // 131:0x8EA3B
  if(level>4){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA42);}       // 131:0x8EA42
  if(level>5){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA49);}       // 131:0x8EA49
  if(level>6){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA50);}       // 131:0x8EA50
  if(level>7){hits++;TRACE_TERM("hits",hits,CAUSE_LEVEL_BONUS,0x8EA57);}       // 131:0x8EA57
  if(engine_player(g,unit->owner_idx)->Globals[OE_CHARM_OF_LIFE]>0){           // 131:0x8EA5E..0x8EA7C
    int64_t charm=hits/4;                                                      // 131:0x8EA7E..0x8EA86
    if(charm<1)charm=1;                                                        // 131:0x8EA89, 0x8EA8F
    hits+=charm;                                                               // 131:0x8EA94
    TRACE_TERM("hits",hits,CAUSE_CHARM_OF_LIFE,0x8EA94);
  }
  hits+=bu->Extra_Hits;                                                        // 131:0x8EA97..0x8EA9F
  TRACE_TERM("hits",hits,CAUSE_EXTRA_HITS,0x8EA9F);
  ADD(Gold_Hits,bu->Extra_Hits,CAUSE_EXTRA_HITS,0x8EAA1);
  return hits;                                                                 // 131:0x8EAAF
}

// Apply_Chaos_Channels(unit_idx) -- unitcalc.c:404 [F6].
// Overlay 129 entry 7 (131:0xA4DEF). It draws `Random(3) - 1` until the option passes the
// reroll's tests, then ORs the option's bit into the persistent record's `mutations`. The draw is
// the random-outcome Ruling's (CLAUDE.md, *Rulings*): `draw` is the `Random(3)` face the request's
// control states, assumed drawn: 1 Wings, 2 Fire Breath, 3 Armor. An option the reroll rejects
// for the unit's type is one the loop can never store; the port refuses it, storing nothing.
// Returns 0 when the routine stored, or the address of the test whose rejection refuses the
// stated draw (JavaScript's `<build>:<address>`). CoM 1's routine is CP 1.60's but that its Wings
// option is never rejected for Sailing (F449.5c.com1-level-creation.evidence.md).
static int32_t Apply_Chaos_Channels(EngineState *g,int64_t unit_idx,int64_t draw){
  ROUTINE();
  if(draw<1||draw>3)HALT("Apply_Chaos_Channels: the stated draw is not a face of Random(3).");
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);                                        // 131:0xA4DFD
  int64_t option=draw-1;                                                       // 131:0xA4E14..0xA4E18
  if(option==CHAOS_CHANNELS_OPTION_WINGS){                                     // 131:0xA4E21
    if(type.Move_Flags&MV_FLYING)return 0xA4E25;                               // -> 0xA4E47
#if BUILD == MOM131 || BUILD == CP160
    if(type.Move_Flags&MV_SAILING)return 0xA4E36;                              // -> 0xA4E47
#endif
    // CoM 1 tests Sailing and jumps past the invalidation whatever it finds (com1:0xA4E36,
    // 0xA4E45).
  }
  if(option==CHAOS_CHANNELS_OPTION_BREATH){                                    // 131:0xA4E4A
#if BUILD == MOM131
    if(type.Ranged>MOM131_CHAOS_BREATH_RANGED_MAX)return 0xA4E5E;              // 0xA4E4F -> 0xA4E82
#else
    if(type.Ranged>CP160_CHAOS_BREATH_RANGED_MAX)return 0xA4E5E;               // 160:0xA4E4F -> 0xA4E82  com1:=
#endif
    if(type.ranged_type!=RAT_NONE                                              // 131:0xA4E60
        &&type.ranged_type!=RAT_THROWN)return 0xA4E71;                         // -> 0xA4E82
  }
  int64_t bit=option==CHAOS_CHANNELS_OPTION_WINGS?UM_CHAOS_CHANNELS_WINGS
    :option==CHAOS_CHANNELS_OPTION_BREATH?UM_CHAOS_CHANNELS_BREATH
    :UM_CHAOS_CHANNELS_ARMOR;                                                  // 131:0xA4E8A
  int32_t option_cause=option==CHAOS_CHANNELS_OPTION_WINGS?CAUSE_CC_FLIGHT
    :option==CHAOS_CHANNELS_OPTION_BREATH?CAUSE_CC_FIRE_BREATH
    :CAUSE_CC_DEFENSE;
  PUT(unit,mutations,unit->mutations|bit,option_cause,0xA4EBA);
  return 0;
}

// Calc_Unit_Level(unit_idx) -- unitcalc.c, section F486.
// Overlay 120 entry 22 (far 03C0:008E, 131:0x9761F). Returns the unit's level from its XP, and
// clamps the XP and clears Heroism on the persistent record. The caller stores the return in
// `_UNITS[].Level`. A unit type at or above Magic Spirit's SPELLDAT word +0x20 keeps its stored
// level (131:0x9765B). The Crusade test compares the type with the routine's own immediate,
// `UT_MAGIC_SPIRIT` (131:0x977EF), not with that word. CoM 1 compares the type with the immediate
// `COM1_UNITTYPE_NORMAL_CEILING` at both (com1:0x97656, signed; 0x977EF, unsigned), and reads its
// own `TBL_EXPERIENCE` (F449.5c).
// Each change of the local `level` is traced as a term with its cause (TRACE_TERM), from the
// experience level on; a type at or above the bound traces none.
static int64_t Calc_Unit_Level(EngineState *g,int64_t unit_idx){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  int64_t level=unit->Level;                                                   // 131:0x97636..0x9763B
#if BUILD == COM1
  if(unit->type<COM1_UNITTYPE_NORMAL_CEILING){                                 // com1:0x9764A..0x97659
#else
  if(unit->type<spell_field(SPELL_MAGIC_SPIRIT,SPELL_FIELD_EFFECT_LO)){        // 131:0x9764A..0x97659
#endif
    for(int i=0;i<UNIT_LEVEL_NORMAL_XP_END;i++){                               // 131:0x9765E..0x9768D
      if(unit->XP>=TBL_EXPERIENCE[i])level=i;                                  // 131:0x97671..0x97683
    }
    if(unit->Hero_Slot>HERO_SLOT_NONE){                                        // 131:0x9769B
      for(int i=UNIT_LEVEL_NORMAL_XP_END;i<UNIT_LEVEL_HERO_XP_END;i++){        // 131:0x976A2..0x976D1
        if(unit->XP>=TBL_EXPERIENCE[i])level=i;                                // 131:0x976B5..0x976C7
      }
    }
    TRACE_TERM("level",level,CAUSE_UNIT_LEVEL,0x97683);
    if(unit->Hero_Slot>HERO_SLOT_NONE){
      int64_t cap=TBL_EXPERIENCE[UNIT_LEVEL_HERO_XP_END-1];
      if(unit->XP>=cap)PUT(unit,XP,cap,CAUSE_EXPERIENCE_CAP,0x976F8);                               // 131:0x976DF..0x976E7
    }else{
      int64_t cap=TBL_EXPERIENCE[UNIT_LEVEL_NORMAL_XP_END-1];
      if(unit->XP>=cap)PUT(unit,XP,cap,CAUSE_EXPERIENCE_CAP,0x97723);                               // 131:0x9770A..0x97712
    }
    if(level>=UNIT_LEVEL_HEROISM&&(unit->enchantments&UE_HEROISM))             // 131:0x97727..0x97749
      PUT(unit,enchantments,unit->enchantments^UE_HEROISM,CAUSE_HEROISM,0x97775);
    if((unit->enchantments&UE_HEROISM)&&level<UNIT_LEVEL_HEROISM){             // 131:0x97785..0x9779B
      level=UNIT_LEVEL_HEROISM;                                                // 131:0x9779D
      TRACE_TERM("level",level,CAUSE_HEROISM,0x9779D);
    }
    if(engine_player(g,unit->owner_idx)->warlord>0){                           // 131:0x977BA
      level++;                                                                 // 131:0x977C1
      TRACE_TERM("level",level,CAUSE_WARLORD_RETORT,0x977C1);
    }
    if(engine_player(g,unit->owner_idx)->Globals[OE_CRUSADE]>0                 // 131:0x977DC
#if BUILD == COM1
        &&unit->type<COM1_UNITTYPE_NORMAL_CEILING                              // com1:0x977EF
#else
        &&unit->type<UT_MAGIC_SPIRIT                                           // 131:0x977EF
#endif
        &&!(unit->mutations&UM_UNDEAD)){                                       // 131:0x97802
      level++;                                                                 // 131:0x97809
      TRACE_TERM("level",level,CAUSE_CRUSADE,0x97809);
    }
  }
  if(level>UNIT_LEVEL_MAX){                                                    // 131:0x9780C
    level=UNIT_LEVEL_MAX;                                                      // 131:0x97812
    TRACE_TERM("level",level,CAUSE_LEVEL_CAP,0x97812);
  }
  return level;                                                                // 131:0x97817
}

#undef ADD
#undef OR_BITS
