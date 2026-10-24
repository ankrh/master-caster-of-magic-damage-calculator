// Combat start: the routines of `Reference docs/DOS reconstructed/combat.c` from the combat start
// through FUN_6B110, with Battle_Unit_Moves2: `Calc_Battlefield_Bonuses` and the combat-start path
// of MoM 1.31, CP 1.60 and CoM 1, the combat routine's entry to its loop (F399), the unit loader,
// the all-unit preparation pass, the non-input side turn, the combat-entry writers F424
// reconstructed and the battlefield builder (F425, F426), with CP 1.60's and CoM 1's differences
// as the reconstruction's `#if BUILD` branches. CoM 1 runs CP 1.60's combat-start schedule, one
// pass before the click (F399, *CoM 1*). Conventions are native/unitcalc.c's: each function is the routine of its
// name, with its arguments, control flow, call order and the reconstruction's address for each
// store in the module's build, made through the recorder.
//
// The path's opaque callees are named where they are called and do nothing: those that write
// nothing the stat and attack routines read (screen, sound, picture and graphics setup; F399
// *Census of the path's callees*), and the first actions of a turn (F399 open question 1), which
// are not modelled: no action precedes the click. Callees whose effects the port does not execute
// halt as not ported, at sites the support table keeps unreachable.
//
// The path prepares one card's unit (CLAUDE.md, *Architecture*). The combat-start tests that
// remove a unit from the battle or end it before the click are matchup queries
// (native/click_admission.c), not stores here: the loader's exclusion of the special type
// (131:0x75DF8..0x75E39, 0x75FB4..0x75FF5), the per-side status pass (`0x9E979`, which the
// loader's calls of `0x87823` reach, 131:0x76242..0x76250), and the end-of-combat test after the
// combat-start passes (131:0x6B3EE). MoM 1.31's exclusion of a non-flying sailing transport in a
// city combat (131:0x761C8..0x76233) is not reached by any admitted matchup: Sailing with a stated
// city refuses the matchup (CLAUDE.md, *Deliberate deviations*). CP 1.60's exclusion of such a
// transport wherever `g_C520` is not 6 (160:0x761C1..0x76233) depends only on the unit and the
// combat square, and preparation makes it.
// Part of the engine module; included by native/engine.c, not compiled alone.

// `_CITIES[i]`, a record the translation states, or a halt.
static Rec__CITIES *engine_city(EngineState *g,int64_t i){
  if(i<0||i>=g->city_count)HALT("_CITIES: no stated record below num_cities.");
  return &g->_CITIES[i];
}

// The grid word of square (a, b, c): the translation states only the combat square's, and a read of
// any other square's halts.
static int64_t combat_square_word(const EngineState *g,int64_t a,int64_t b,int64_t c){
  if(g->combat_square.wx!=a||g->combat_square.wy!=b||g->combat_square.wp!=c)
    HALT("The grid word of a square other than the combat square is read, and the translation "
      "states only the combat square's.");
  return g->grid.square;
}

// The received battlefield bonuses: the off-card contributions each original side states
// (CLAUDE.md, *Rulings*), stated on the side's word of each record where they exceed it. Called
// after the native clear and before its provider scan; the native final fold follows.
static void apply_received_battlefield_bonuses(EngineState *g){
  for(int32_t k=0;k<g->received_count;k++){
    int64_t owner=g->received_owner;
    for(int r=0;r<RECEIVED_COUNT;r++){
      int64_t value=g->received[r];
      if(r==RECEIVED_HOLY_BONUS){
        if(value>SIDE_VALUE(g->holy_bonus,owner))
          PUT_STATED_AT(&g->holy_bonus,value,owner,value,CAUSE_ENCHANTMENT_HOLY_BONUS,
            CARD_SOURCE(owner,"Received holy bonus; ruling:off-card side maximum"));
      }else if(r==RECEIVED_RESISTANCE_TO_ALL){
        if(value>SIDE_VALUE(g->resistance_to_all,owner))
          PUT_STATED_AT(&g->resistance_to_all,value,owner,value,
            CAUSE_ENCHANTMENT_RESISTANCE_TO_ALL,CARD_SOURCE(owner,
            "Received res. to all; ruling:off-card side maximum"));
      }
#if BUILD == COM1
      // CoM 1's hero auras: each side's maximum of its group (F449.5b, *Hero auras*), the byte
      // com1_aura_max reads.
      else if(r==RECEIVED_GUIDING_BEACON||r==RECEIVED_SOUL_LINKER||r==RECEIVED_DIVINE_BARRIER){
        int64_t group=r==RECEIVED_GUIDING_BEACON?COM1_AURA_GUIDING_BEACON
          :r==RECEIVED_SOUL_LINKER?COM1_AURA_SOUL_LINKER:COM1_AURA_DIVINE_BARRIER;
        int32_t cause=r==RECEIVED_GUIDING_BEACON?CAUSE_GUIDING_BEACON_AURA
          :r==RECEIVED_SOUL_LINKER?CAUSE_SOUL_LINKER_AURA:CAUSE_DIVINE_BARRIER_AURA;
        if(owner<0||owner>=COM1_AURA_GROUP_BYTES)
          HALT("A received hero aura names no side of its group.");
        if(value>com1_aura_max(g,group,owner))
          PUT_STATED_AT(&g->DGROUP,hero_aura_maxima,group*COM1_AURA_GROUP_BYTES+owner,value,cause,
            CARD_SOURCE(owner,"Received hero aura; ruling:off-card side maximum"));
      }
#else
      else if(r==RECEIVED_GUIDING_BEACON||r==RECEIVED_SOUL_LINKER||r==RECEIVED_DIVINE_BARRIER){
        if(value!=0)HALT("A received hero aura is stated outside CoM 1.");
      }
#endif
      else HALT("A received battlefield bonus names no record.");
    }
  }
}

#if BUILD == COM1
// Whether the preparation has loaded no battle unit. A combat that reaches the click had an active
// unit on each side at its first-input end test (FUN_7B750 at 131:0x6B3EE, com1:=; a result other
// than -1 skips the combat loop), so from the combat start on its count is at least 2 and a
// do-while over the battle units reads loaded units only. A preparation loads none only for a unit
// summoned during the combat, whose slot FUN_75BE4 appends at the count (com1:0x75BF3..0x75C09),
// past every slot the combat start reaches; the slots below it are other units', which the card's
// preparation does not state. Such a do-while's first pass, which the game makes on one of those
// units, is then not made (F841.com1-summon-vacant-slot.evidence.md).
static int com1_no_battle_unit_loaded(const EngineState *g){
  return g->DGROUP._combat_total_unit_count==0;
}

// com1_relocated_battle_unit_tail() -- combat.c, section R6.5d: the tail CoM 1's
// Calc_Battlefield_Bonuses jumps to (com1:0x9ACFE -> 0x99874), in its frame. It rebuilds every
// battle unit below the count, whatever its status, the first even with none, and saves no
// movement around the rebuild.
static void com1_relocated_battle_unit_tail(EngineState *g){
  ROUTINE();
  if(com1_no_battle_unit_loaded(g))return;
  int64_t index=0;                                                             // com1:0x99874
  do{
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,index);                           // com1:0x99876..0x9987F
    BU_Construct(g,bu);                                                        // com1:0x9988B
    BU_Apply_Battlefield_Effects(g,bu);                                        // com1:0x99892
    index++;                                                                   // com1:0x99899
  }while(index<g->DGROUP._combat_total_unit_count);                            // com1:0x9989A..0x9989E
}
#endif

// Calc_Battlefield_Bonuses(combat_structure) -- combat.c:3678 [R6.5d]. CoM 1 imports no Heavenly
// Light, also clears its five hero-aura maxima (F449.5b, *Hero auras*), and ends in a rebuild of
// every battle unit (com1_relocated_battle_unit_tail).
static void Calc_Battlefield_Bonuses(EngineState *g,int64_t combat_structure){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  Rec_combat_enchantments *ce=&g->combat_enchantments;
  if(g->battlefield.city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW]>0)         // 131:0x9A8B3  com1:=
    PUT_AT(ce,CE,CE_DARKNESS_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,CAUSE_CLOUD_OF_SHADOW,0x9A8BF);
#if BUILD == MOM131 || BUILD == CP160
  if(g->battlefield.city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT]>0)          // 131:0x9A8C8
    PUT_AT(ce,CE,CE_TRUE_LIGHT_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,CAUSE_HEAVENLY_LIGHT,0x9A8D4);
#endif
  // CoM 1 jumps over the Heavenly Light import (com1:0x9A8C8).
  for(int64_t side=0;side<D->num_players;++side){                              // 131:0x9A8DD,0x9A930,0x9A931
    if(engine_player(g,side)->Globals[OE_ETERNAL_NIGHT]>0                      // 131:0x9A8E1
        &&ce->CE[CE_TRUE_LIGHT_DEFENDER]!=COMBAT_ENCHANTMENT_FROM_CITY){       // 131:0x9A8F1
      if(side==D->_combat_attacker_player){                                    // 131:0x9A8FC
        PUT_AT(ce,CE,CE_DARKNESS_ATTACKER,COMBAT_ENCHANTMENT_FROM_GLOBAL,
          CAUSE_ETERNAL_NIGHT_HELD,0x9A902);
      }else if(side==D->_combat_defender_player){                              // 131:0x9A90D
        PUT_AT(ce,CE,CE_DARKNESS_DEFENDER,COMBAT_ENCHANTMENT_FROM_GLOBAL,
          CAUSE_ETERNAL_NIGHT_HELD,0x9A913);
      }else{
        PUT_AT(ce,CE,CE_DARKNESS_DEFENDER,COMBAT_ENCHANTMENT_FROM_GLOBAL,
          CAUSE_ETERNAL_NIGHT_HELD,0x9A91E);
        PUT_AT(ce,CE,CE_DARKNESS_ATTACKER,COMBAT_ENCHANTMENT_FROM_GLOBAL,
          CAUSE_ETERNAL_NIGHT_HELD,0x9A927);
      }
    }
  }
  for(int side=0;side<BATTLEFIELD_BONUS_SLOTS;++side){                         // 131:0x9A937,0x9A968,0x9A969
#if BUILD == COM1
    // `rep stosb` over the five hero-aura groups, on every iteration (com1:0x9A93B..0x9A945).
    for(int k=0;k<COM1_AURA_GROUPS*COM1_AURA_GROUP_BYTES;k++)
      PUT_AT(D,hero_aura_maxima,k,0,CAUSE_INITIAL,0x9A945);
#endif
    PUT_AT(&g->holy_bonus,value,side,0,CAUSE_INITIAL,AT(0x9A93B,0x9A93B,0x9A947));
    PUT_AT(&g->resistance_to_all,value,side,0,CAUSE_INITIAL,AT(0x9A94A,0x9A94A,0x9A956));
    PUT_AT(&g->leadership_bonus,value,side,0,CAUSE_INITIAL,AT(0x9A959,0x9A959,0x9A95F));
  }
  apply_received_battlefield_bonuses(g);
#if BUILD == CP160 || BUILD == COM1
  // 160:0x9A96E (com1:=): the two prayer-source flag bytes at DS:0xC7B4 are cleared, and a unit
  // that raises its side's resistance maximum sets one (160:0x9AA73, 0x9AB50; com1:0x9AA77). No
  // reconstructed routine reads them, and they are not made; a received contribution sets
  // neither.
#endif
  for(int64_t unit_i=0;unit_i<D->_combat_total_unit_count;++unit_i){           // 131:0x9A96E,0x9ACCF  160:0x9A975
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,unit_i);
    if(bu->status!=bus_Active)continue;                                        // 131:0x9A978..0x9A98C
#if BUILD == MOM131
    if(combat_structure==COMBAT_STRUCTURE_CITY                                 // 131:0x9A98F
        &&bu->controller_idx==D->_combat_defender_player){                     // 131:0x9A995
      PUT(bu,defense,(int64_t)bu->defense+3,CAUSE_CITY_STRUCTURE,0x9A9CF);
    }
#elif BUILD == CP160 || BUILD == COM1
    if(combat_structure==COMBAT_STRUCTURE_CITY                                 // 160:0x9A98F
        &&(g->battlefield.walled!=0||g->battlefield.wall_of_fire!=0)           // 160:0x9A995, 0x9A9AC
        &&bu->controller_idx==D->_combat_defender_player){                     // 160:0x9A9AE, 0x9A9C4
      PUT(bu,defense,(int64_t)bu->defense+2,CAUSE_CITY_STRUCTURE,0x9A9C6);
    }
#endif
    int64_t controller=bu->controller_idx;                                     // 131:0x9A9D3
    if((bu->Attribs_2&BU_ATTRIBS2_HOLY_BONUS)!=0                               // 131:0x9A9E7
        &&bu->Spec_Att_Attrib>SIDE_VALUE(g->holy_bonus,controller)){
      PUT_AT(&g->holy_bonus,value,controller,bu->Spec_Att_Attrib,CAUSE_HOLY_BONUS,
        AT(0x9AA1C,0x9AA1C,0x9AA20));
    }
    if((bu->Attribs_2&BU_ATTRIBS2_RESIST_ALL)!=0                               // 131:0x9AA3B
        &&bu->Spec_Att_Attrib>SIDE_VALUE(g->resistance_to_all,controller)){
      PUT_AT(&g->resistance_to_all,value,controller,bu->Spec_Att_Attrib,
        CAUSE_RESISTANCE_TO_ALL,AT(0x9AA70,0x9AA70,0x9AA74));
    }
    if(engine_unit(g,bu->unit_idx)->Hero_Slot<0)continue;                      // 131:0x9AA8F..0x9AAB1
    Rec__UNITS *unit=engine_unit(g,bu->unit_idx);
#if BUILD == COM1
    (void)unit;
    NOT_PORTED("Calc_Battlefield_Bonuses's CoM 1 hero maxima (com1:0x9AAB9..0x9ACBF)");
#elif BUILD == CP160
    // CP 1.60 looks the hero up by its persistent owner (160:0x9AAB4..0x9AAEE) and reads its
    // Prayermaster and Leadership pairs as two-bit fields, unsigned (160:0x9AADA..0x9AB4A).
    Rec_s_HERO *hero=engine_hero_record(g,unit->owner_idx,unit->type);
    uint64_t level_plus_one=(uint64_t)(uint8_t)unit->Level+1;                  // 160:0x9AADA
    uint32_t prayer_bits=hero->abilities&(HA_PRAYERMASTER|HA_SUPER_PRAYERMASTER);  // 160:0x9AAF0
    if(prayer_bits){
      int64_t v=(int64_t)(uint16_t)level_plus_one;                             // 160:0x9AAFB
      int32_t prayer_cause=CAUSE_HERO_PRAYERMASTER;
      if(prayer_bits!=HA_PRAYERMASTER){                                        // 160:0x9AAFD
        v=(int16_t)(uint16_t)(v+((uint16_t)v>>1));                             // 160:0x9AB02
        prayer_cause=CAUSE_HERO_SUPER_PRAYERMASTER;
      }
      if(v>SIDE_VALUE(g->resistance_to_all,controller))                        // 160:0x9AB06
        PUT_AT(&g->resistance_to_all,value,controller,v,prayer_cause,0x9AB4D);
    }
    uint32_t leadership_bits=hero->abilities&(HA_LEADERSHIP|HA_SUPER_LEADERSHIP);  // 160:0x9AB1C
    if(!leadership_bits)continue;                                              // 160:0x9AB25
    int64_t leadership_candidate;
    int32_t leadership_cause;
    if(leadership_bits==HA_LEADERSHIP){                                        // 160:0x9AB29
      leadership_candidate=(int16_t)(uint16_t)level_plus_one/3;                // 160:0x9AB29..0x9AB34
      leadership_cause=CAUSE_HERO_LEADERSHIP;
    }else{
      leadership_candidate=(uint16_t)level_plus_one>>1;                        // `shr` 160:0x9AB36
      leadership_cause=CAUSE_HERO_SUPER_LEADERSHIP;
    }
    if(leadership_candidate>SIDE_VALUE(g->leadership_bonus,controller))        // 160:0x9AB38
      PUT_AT(&g->leadership_bonus,value,controller,leadership_candidate,leadership_cause,0x9AB47);
#elif BUILD == MOM131
    // This build indexes the hero table by battle controller; the constructor uses owner.
    // ENGINE-CLAIM[heroBattlefieldTemplateAbilities]
    // PROVENANCE[heroBattlefieldTemplateAbilities]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:39:0441b7aa1c947fa8f579103f | Reference docs/DOS reconstructed/combat.c@span:10:02d283b80305b6ea93d014a3 | Reference docs/DOS reconstructed/combat.c@span:12:301fb2a357f43bdd14a845ea
    Rec_s_HERO *hero=engine_hero_record(g,controller,unit->type);              // 131:0x9AAB4..0x9AAF6
    int64_t level_plus_one=(int64_t)unit->Level+1;
    if((hero->abilities&HA_PRAYERMASTER)                                       // 131:0x9AAF6
        &&level_plus_one>SIDE_VALUE(g->resistance_to_all,controller)){         // 131:0x9AB1C
      PUT_AT(&g->resistance_to_all,value,controller,level_plus_one,CAUSE_HERO_PRAYERMASTER,0x9AB2E);
    }
    if(hero->abilities&HA_SUPER_PRAYERMASTER){                                 // 131:0x9AB70..0x9AB80
      int64_t v=level_plus_one*3/2;                                            // 131:0x9AB82..0x9ABAD
      if(v>SIDE_VALUE(g->resistance_to_all,controller))                        // 131:0x9ABB0
        PUT_AT(&g->resistance_to_all,value,controller,v,CAUSE_HERO_SUPER_PRAYERMASTER,0x9ABC2);
    }
    int64_t leadership_candidate=0;                                            // 131:0x9A973
    int32_t leadership_cause=0;
    if(hero->abilities&HA_LEADERSHIP){                                         // 131:0x9AC04..0x9AC14
      leadership_candidate=level_plus_one/3;                                   // 131:0x9AC16..0x9AC3D
      leadership_cause=CAUSE_HERO_LEADERSHIP;
    }
    if(hero->abilities&HA_SUPER_LEADERSHIP){                                   // 131:0x9AC72..0x9AC82
      leadership_candidate=level_plus_one/2;                                   // 131:0x9AC84..0x9ACAA
      leadership_cause=CAUSE_HERO_SUPER_LEADERSHIP;
    }
    if(leadership_candidate>SIDE_VALUE(g->leadership_bonus,controller))        // 131:0x9ACAD
      PUT_AT(&g->leadership_bonus,value,controller,leadership_candidate,leadership_cause,0x9ACBF);
#endif
  }
#if BUILD == MOM131
  int64_t sides=D->num_players;                                                // 131:0x9ACF8
#elif BUILD == CP160 || BUILD == COM1
  int64_t sides=BATTLEFIELD_BONUS_SLOTS;                                       // 160:0x9ACF8  com1:=
#endif
  for(int64_t side=0;side<sides;++side){                                       // 131:0x9ACD9,0x9ACF7,0x9ACF8
    PUT_AT(&g->resistance_to_all,value,side,
      SIDE_VALUE(g->resistance_to_all,side)+SIDE_VALUE(g->holy_bonus,side),
        CAUSE_HOLY_BONUS_SIDE,0x9ACDD);
  }
#if BUILD == COM1
  com1_relocated_battle_unit_tail(g);                                          // jmp com1:0x9ACFE
#endif
}

// FUN_ED6A5(a, b, c) -- combat.c, section F424: classifies a square's grid word. The grid word is
// the one the translation states for the combat square; the routine is only ever asked about
// that square on the ported path.
static int64_t FUN_ED6A5(EngineState *g,int64_t a,int64_t b,int64_t c){
  ROUTINE();
  int64_t t=combat_square_word(g,a,b,c)%0x2FA;                                 // 131:0xED6A8..0xED6D1
  if(t>=0x25A)return 0;                                                        // 131:0xED6D3..0xED6DB
  if(t>0x1D8)return 1;                                                         // 131:0xED6DD..0xED6E3
  if(t>0x1D3)return 0;                                                         // 131:0xED6E5..0xED6EB
  if(t>0x1C3)return 1;                                                         // 131:0xED6ED..0xED6F3
  if(t>0xE8)return 0;                                                          // 131:0xED6F5..0xED6FB
  if(t>0xC4)return 1;                                                          // 131:0xED6FD..0xED703
  if(t>0xA1)return 0;                                                          // 131:0xED705..0xED70B
  if(t==1)return 0;                                                            // 131:0xED70D..0xED712
  return 1;                                                                    // 131:0xED714
}

#if BUILD == COM1
// com1_apply_guardian_node_heavenly_light() -- combat.c, section R6.2e: the near helper CoM 1's
// FUN_9E8C0 calls (com1:0x9E96F). A Guardian node (flag 0x02) of the defender on the combat square
// gives the battlefield its owner plus one as the Heavenly Light byte. The node table holds the rows
// the translation states; a later row is not stated (FUN_7A46B reads it the same way).
static void com1_apply_guardian_node_heavenly_light(EngineState *g){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  for(int64_t node_idx=0;node_idx<COM1_NODE_ROWS;node_idx++){                  // com1:0x9EDD2, 0x9EE1A..0x9EE1F
    if(node_idx>=g->node_count)continue;
    const Rec_nodes *node=&g->nodes[node_idx];                                 // com1:0x9EDD4..0x9EDE0
    // Each compare is of bytes, the DGROUP words' low bytes (com1:0x9EDEC..0x9EE09).
    if((node->flags&NF_GUARDIAN)                                               // com1:0x9EDE1..0x9EDE6
        &&(uint8_t)node->owner_idx==(uint8_t)D->_combat_defender_player        // com1:0x9EDE8..0x9EDF0
        &&(uint8_t)node->unknown_00==(uint8_t)D->g_C480                        // com1:0x9EDF2..0x9EDF9
        &&(uint8_t)node->unknown_01==(uint8_t)D->g_C47E                        // com1:0x9EDFB..0x9EE03
        &&(uint8_t)node->wp==(uint8_t)D->g_C47C)                               // com1:0x9EE05..0x9EE0D
      PUT_AT(&g->battlefield,city_enchantments,CITY_ENCHANT_HEAVENLY_LIGHT,
        (int8_t)(node->owner_idx+1),CAUSE_GUARDIAN_NODE,0x9EE15);              // `inc cl` com1:0x9EE13
  }
}
#endif

// FUN_9E8C0(a, b, c, d) -- combat.c, section F424: the combat-start classifier. CoM 1's city block
// states Cloud of Shadow's and Uranus' Blessing's combat enchantments in their place (F449.5h,
// finding 5), and every call ends with the Guardian node's Heavenly Light (finding 6).
static int64_t FUN_9E8C0(EngineState *g,int64_t a,int64_t b,int64_t c,int64_t d){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  int64_t r=0;                                                                 // 131:0x9E8C5  com1:=
  if(FUN_ED6A5(g,a,b,c)!=0)r=6;                                                // 131:0x9E8C7..0x9E8DC
  if(D->g_9284==1){                                                            // 131:0x9E8DF..0x9E8E4
    Rec__CITIES *city=engine_city(g,D->g_9286);
#if BUILD == COM1
    if(city->city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW]>0){               // com1:0x9E8E6..0x9E8FB
      PUT_AT(&g->combat_enchantments,CE,CE_COM1_MANA_LEAK_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,
        CAUSE_CLOUD_OF_SHADOW,0x9E901);
      PUT_AT(&g->combat_enchantments,CE,CE_BLACK_PRAYER_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,
        CAUSE_CLOUD_OF_SHADOW,0x9E906);
      PUT_AT(&g->combat_enchantments,CE,CE_COM1_TERROR_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,
        CAUSE_CLOUD_OF_SHADOW,0x9E90B);
    }
    if(city->city_enchantments[CITY_ENCHANT_URANUS_BLESSING]>0)                // com1:0x9E910..0x9E917
      PUT_AT(&g->combat_enchantments,CE,CE_COM1_COUNTER_MAGIC_DEFENDER,
        CE_COM1_COUNTER_MAGIC_CITY,CAUSE_URANUS_BLESSING,0x9E91D);
#else
    if(city->city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT]>0)                 // 131:0x9E8E6..0x9E8F9
      PUT_AT(&g->combat_enchantments,CE,CE_TRUE_LIGHT_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,
        CAUSE_HEAVENLY_LIGHT,
        0x9E8FF);
    if(city->city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW]>0)                // 131:0x9E904..0x9E917
      PUT_AT(&g->combat_enchantments,CE,CE_DARKNESS_DEFENDER,COMBAT_ENCHANTMENT_FROM_CITY,
        CAUSE_CLOUD_OF_SHADOW,
        0x9E91D);
#endif
    if(d==1)r=1;                                                               // 131:0x9E922..0x9E928
  }
  int64_t t=combat_square_word(g,a,b,c)%0x2FA;                                 // 131:0x9E92B..0x9E954
  if(t==0xA8)r=2;                                                              // 131:0x9E956..0x9E95C
  if(t==0xA9)r=3;                                                              // 131:0x9E95F..0x9E965
  if(t==0xAA)r=4;                                                              // 131:0x9E968..0x9E96E
#if BUILD == COM1
  com1_apply_guardian_node_heavenly_light(g);                                  // com1:0x9E96F
#endif
  return r;                                                                    // 131:0x9E971
}

// FUN_7A46B() -- combat.c, section F424: the node lookup that sets _combat_node_type, overlay 103's
// slot 5, whose CP 1.60 body is at 0x7A4C0. The node table holds the rows the translation states;
// a later row is not stated.
static void FUN_7A46B(EngineState *g){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
#if BUILD == CP160 || BUILD == COM1
  // CP 1.60 compares the coordinates as low bytes, reads the count unsigned, scans each row's
  // squares from the last, and ends the search at the first matching square.
  int64_t found=-1;                                                            // 160:0x7A4C5
  for(int cx=0;cx<0x1E&&found==-1;cx++){                                       // 160:0x7A4D4..0x7A504
    if(cx>=g->node_count)break;
    const Rec_nodes *row=&g->nodes[cx];
    if((uint8_t)row->wp!=(uint8_t)D->g_C47C)continue;                          // 160:0x7A4DD, 0x7A4E1
    int64_t count=(uint8_t)row->count;                                         // 160:0x7A4E3
    if(count>(int64_t)(sizeof row->wx/sizeof row->wx[0]))
      HALT("FUN_7A46B: a node row's count exceeds the squares its record holds.");
    for(int64_t si=count-1;si>=0;si--){                                        // 160:0x7A4E7..0x7A4EA
      if((uint8_t)row->wx[si]==(uint8_t)D->g_C480                              // 160:0x7A4EC, 0x7A4F0
          &&(uint8_t)row->wy[si]==(uint8_t)D->g_C47E){                         // 160:0x7A4F2, 0x7A4F6
        found=(int8_t)row->node_type;                                          // 160:0x7A4F8, 0x7A4FC
        break;
      }
    }
  }
  PUT(D,_combat_node_type,found,found==-1?CAUSE_COMBAT_SETUP:CAUSE_NODE_AURA,0x7A507);
#elif BUILD == MOM131
  int64_t found=-1;                                                            // 131:0x7A470
  for(int cx=0;cx<0x1E&&found==-1;cx++){                                       // 131:0x7A473..0x7A503
    if(cx>=g->node_count)break;
    const Rec_nodes *row=&g->nodes[cx];
    if(row->wp!=D->g_C47C)continue;                                            // 131:0x7A485..0x7A48E
    for(int64_t si=0;si<row->count&&found==-1;si++){                           // 131:0x7A490..0x7A4F6
      if(si>=(int64_t)(sizeof row->wx/sizeof row->wx[0]))
        HALT("FUN_7A46B: a node row's count exceeds the squares its record holds.");
      if(row->wx[si]==D->g_C480&&row->wy[si]==D->g_C47E){                      // 131:0x7A494..0x7A4C6
        found=row->node_type;                                                  // 131:0x7A4C8..0x7A4DA
      }
    }
  }
  PUT(D,_combat_node_type,found,found==-1?CAUSE_COMBAT_SETUP:CAUSE_NODE_AURA,0x7A506);
#endif
}

// FUN_7AB77() -- combat.c, section F424: battle memory setup. The allocations are the records the
// translation already built; the graphics loads (FUN_08283, 131:0x7ABEF..0x7AF30) and 0x7AF70
// write picture handles and nothing modelled.
static void FUN_7AB77(EngineState *g){
  ROUTINE();
  for(int si=0;si<CE_CLEARED_BYTES;si++)                                       // 131:0x7AC96..0x7ACA8
    PUT_AT(&g->combat_enchantments,CE,si,0,CAUSE_INITIAL,0x7ACA0);
}

// FUN_75D93(count, list) -- combat.c, section F399: the combat unit loader. Returns the count of
// the defender's units it loaded.
static int64_t FUN_75D93(EngineState *g,int64_t count,const int64_t *list){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  for(int si=0;si<DOS_BATTLE_UNIT_SLOTS;si++){                                 // 131:0x75D98..0x75DC5
    PUT(&g->BATTLE_UNIT[si],status,6,CAUSE_INITIAL,0x75DA9);
#if BUILD == CP160 || BUILD == COM1
    PUT(D,g_D380,0,CAUSE_INITIAL,0x75DAE);
    PUT(D,g_D382,0,CAUSE_INITIAL,0x75DB4);
#endif
    PUT(&g->BATTLE_UNIT[si],bufpi,-1,CAUSE_INITIAL,0x75DBB);
  }
  PUT(D,_combat_total_unit_count,0,CAUSE_COMBAT_SETUP,0x75DC7);
  for(int64_t si=0;si<count;si++){                                             // 131:0x75DCD..0x75EF0
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,D->_combat_total_unit_count);
    Load_Battle_Unit(g,list[si],bu);                                           // 131:0x75DD2..0x75DF0
    // 131:0x75DF8..0x75E39: the special type's exclusion is a matchup query (above).
    // 131:0x75E3E..0x75E72: `bufpi = Combat_Figure_Load(type, si)`, the figure picture; not
    // modelled.
    PUT(bu,controller_idx,D->_combat_attacker_player,CAUSE_COMBAT_SETUP,0x75E87);
#if BUILD == COM1
    // The compare with `g_BD8C` stands with its `je` nopped (com1:0x75EA2): every attacker-list
    // unit's record is cleared.
    PUT(engine_unit(g,bu->unit_idx),Status,0,CAUSE_COMBAT_SETUP,0x75EB4);
    PUT(engine_unit(g,bu->unit_idx),Rd_Constr_Left,-1,CAUSE_COMBAT_SETUP,0x75EB9);
#else
    if(bu->controller_idx!=D->g_BD8C){                                         // 131:0x75E8B..0x75EA2
      PUT(engine_unit(g,bu->unit_idx),Status,0,CAUSE_COMBAT_SETUP,0x75EC0);
      PUT(engine_unit(g,bu->unit_idx),Rd_Constr_Left,-1,CAUSE_COMBAT_SETUP,0x75EE1);
    }
#endif
    PUT(D,_combat_total_unit_count,(int64_t)D->_combat_total_unit_count+1,
      CAUSE_COMBAT_SETUP,0x75EE6);
  }
  if(D->_combat_attacker_player!=D->g_BD8C)                                    // 131:0x75EF3..0x75EFA
    PUT(D,g_C43E,D->_combat_attacker_player,CAUSE_COMBAT_SETUP,0x75EFF);
  int64_t di=0;                                                                // 131:0x75F02
  for(int64_t si=0;si<D->g_BD92;si++){                                         // 131:0x75F04..0x7604D
    Rec__UNITS *unit=engine_unit(g,si);
    if(unit->wx!=D->g_C480)continue;                                           // 131:0x75F09..0x75F1F
    if(unit->wy!=D->g_C47E)continue;                                           // 131:0x75F22..0x75F39
#if BUILD == MOM131
    if(unit->wp!=D->g_C47C)continue;                                           // 131:0x75F3C..0x75F53
#elif BUILD == CP160 || BUILD == COM1
    // A unit whose `in_tower` byte is 1 is loaded whatever its plane: CP 1.60's word's low byte,
    // CoM 1's byte +0x13 (F449.1).
    if((uint8_t)unit->in_tower!=1                                              // 160:0x75F3C..0x75F41
        &&unit->wp!=D->g_C47C)continue;                                        // 160:0x75F48..0x75F53
#endif
    if(unit->owner_idx!=D->_combat_defender_player)continue;                   // 131:0x75F56..0x75F6D
    if(unit->owner_idx!=D->g_BD8C)PUT(unit,Status,0,CAUSE_COMBAT_SETUP,0x75F93);
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,D->_combat_total_unit_count);
    Load_Battle_Unit(g,si,bu);                                                 // 131:0x75F98..0x75FAC
    // 131:0x75FB4..0x75FF5: the special type's exclusion is a matchup query (above).
    PUT(bu,controller_idx,D->_combat_defender_player,CAUSE_COMBAT_SETUP,0x7603D);
    di++;                                                                      // 131:0x76041
    PUT(D,_combat_total_unit_count,(int64_t)D->_combat_total_unit_count+1,
      CAUSE_COMBAT_SETUP,0x76042);
  }
  if(D->_combat_defender_player==-1)PUT(D,_combat_defender_player,6,CAUSE_COMBAT_SETUP,0x76057);
  if(D->_combat_attacker_player==-1)PUT(D,_combat_attacker_player,6,CAUSE_COMBAT_SETUP,0x76064);
  if(D->_combat_defender_player!=D->g_BD8C)                                    // 131:0x7606A..0x76071
    PUT(D,g_C43E,D->_combat_defender_player,CAUSE_COMBAT_SETUP,0x76076);
  if(D->g_C43E==-1)PUT(D,g_C43E,6,CAUSE_COMBAT_SETUP,0x76080);
  if(D->_combat_attacker_player==D->g_BD8C){                                   // 131:0x76086..0x7608D
    PUT(D,g_C436,D->_combat_attacker_player,CAUSE_COMBAT_SETUP,0x76092);
    PUT(D,g_C434,D->_combat_defender_player,CAUSE_COMBAT_SETUP,0x760A3);
  }else{
    PUT(D,g_C436,D->_combat_defender_player,CAUSE_COMBAT_SETUP,0x7609D);
    PUT(D,g_C434,D->_combat_attacker_player,CAUSE_COMBAT_SETUP,0x760A3);
  }
  for(int64_t si=0;si<D->_combat_total_unit_count;si++){                       // 131:0x760A6..0x7623F
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
    PUT(bu,cgx,0,CAUSE_INITIAL,0x760B8);
    // CP 1.60 jumps over the helper it placed at 0x760C0 (160:0x760BE) and makes the same clears.
    PUT(bu,cgy,0,CAUSE_INITIAL,AT(0x760CB,0x7616D,0x7616D));
    PUT(bu,target_cgx,0,CAUSE_INITIAL,AT(0x760DE,0x76173,0x76173));
    PUT(bu,target_cgy,0,CAUSE_INITIAL,AT(0x760F1,0x76179,0x76179));
    PUT(bu,move_anim_ctr,0,CAUSE_INITIAL,AT(0x76104,0x7617F,0x7617F));
    PUT(bu,outline_magic_realm,0,CAUSE_INITIAL,AT(0x76117,0x76185,0x76185));
    PUT(bu,Atk_FigLoss,0,CAUSE_INITIAL,AT(0x7612A,0x7618B,0x7618B));
    PUT(bu,Moving,0,CAUSE_INITIAL,AT(0x7613D,0x76191,0x76191));
    PUT(bu,action,0,CAUSE_INITIAL,AT(0x76150,0x76197,0x76197));
    PUT(bu,gibs,0,CAUSE_INITIAL,AT(0x76163,0x7619D,0x7619D));
    PUT(bu,Unknown_5A,0,CAUSE_INITIAL,AT(0x76176,0x761A3,0x761A3));
    PUT(bu,Always_Animate,0,CAUSE_INITIAL,AT(0x76189,0x761A9,0x761A9));
    PUT(bu,Melee_Anim,0,CAUSE_INITIAL,AT(0x7619C,0x761AF,0x761AF));
    PUT(bu,Image_Effect,0,CAUSE_INITIAL,AT(0x761AF,0x761B5,0x761B5));
    PUT(bu,Move_Bob,0,CAUSE_INITIAL,AT(0x761C2,0x761BB,0x761BB));
#if BUILD == CP160 || BUILD == COM1
    // The transport's exclusion: a unit that is not Non-Corporeal (the Abilities bit 0x0800, which
    // the reconstruction names F448_UA_UNKNOWN_0800), on a square whose class `g_C520` is not 6,
    // whose type row carries Transport, and that sails and does not fly, is set aside.
    {
      Rec_unit_types row;
      engine_unit_type(g,engine_unit(g,bu->unit_idx)->type,&row);
      if(!(bu->Abilities&UA_NONCORPOREAL)                                      // 160:0x761C1
          &&(int8_t)D->g_C520!=6                                               // 160:0x761C8
          &&row.Transport>0                                                    // 160:0x761F7
          &&(bu->Move_Flags&MV_SAILING)                                        // 160:0x7620B
          &&!(bu->Move_Flags&MV_FLYING))                                       // 160:0x7621F
        PUT(bu,status,3,CAUSE_COMBAT_SETUP,0x76233);
    }
#endif
    // Participation reads the loaded records here, before the combat-start passes and combat
    // requests: the snapshot keeps them for the standalone matchup query.
    g->entry_battle=*bu;
    g->entry_unit=*engine_unit(g,bu->unit_idx);
    g->entry_stated=1;
#if BUILD == MOM131
    // 131:0x761C8..0x76233: the sailing transport's exclusion in a city combat (above).
#endif
  }
  // 131:0x76242..0x76250: `0x87823` for each side, the per-side status pass (above). Its direct
  // writes are the positions +0x44..+0x4A (F399, schedule row 2), which the click states.
  // 131:0x76256..0x762ED: player words +0x4C / +0x52 / +0x56 copied or cleared (CoM 1: the near
  // helper 0x76266 for each side, com1:0x76256..0x76261); nothing modelled reads them.
  return di;                                                                   // 131:0x762F3
}

#if BUILD == COM1
// The Demon's draw in BU_UnitLoadToBattle, `Random(COM1_DEMON_GRANT_DICE) == 1`
// (com1:0x75D27..0x75D36), below battle slot COM1_DEMON_SLOT_FLOOR: the face the card states
// (CLAUDE.md, *Rulings*, as F818 proposes it: a drawn outcome is stated by its control). `lost`
// states the outcome that withholds the grant, any face but COM1_DEMON_GRANT_FACE; the loader
// writes the same for each of them (F837.com1-demon-draw.evidence.md), so it is stated as
// COM1_DEMON_LOST_FACE.
static int64_t demon_grant_draw(int lost){
  return lost?COM1_DEMON_LOST_FACE:COM1_DEMON_GRANT_FACE;
}
#endif

// BU_UnitLoadToBattle(battle_unit_idx, player_idx, unit_idx, cgx, cgy) -- combat.c, section
// R9-G1a-R1 (131:0x75C69..0x75D92, 160:=, com1:=): the loader of a unit created during the combat
// into battle slot `battle_unit_idx` under player `player_idx`. MoM 1.31's loads the unit, takes
// its figure picture, stores the controller and squares and clears five words, and calls no
// battlefield routine. CP 1.60's and CoM 1's store the controller, squares and five words first,
// find the picture slot inline and end in BU_Apply_Battlefield_Effects; CoM 1's adds its
// combat-summon conversions: every unit it loads is made Fantastic, Paladins Life and Centaurs and
// Catapults Nature, and a Demon gets its grant. CoM 1's returns 0, or -1 where the Demon's draw
// withholds the grant and the conversions, and CP 1.60's the unit's type; no caller's use of the
// return writes a record (F837.com1-demon-draw.evidence.md, *Callers*), and it is not returned
// here. The squares `cgx` and `cgy` are not taken: the click states the units' squares
// (CLAUDE.md, *Rulings*). The figure picture is not modelled, as in FUN_75D93. `demon_lost` states
// CoM 1's Demon draw (demon_grant_draw); the other builds draw none, and it is 0 there.
static void BU_UnitLoadToBattle(EngineState *g,int64_t battle_unit_idx,int64_t player_idx,
                                int64_t unit_idx,int demon_lost){
  ROUTINE();
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,battle_unit_idx);
  Load_Battle_Unit(g,unit_idx,bu);                                             // 131:0x75C8A  160:=  com1:=
#if BUILD == MOM131
  (void)demon_lost;
  // 131:0x75C92..0x75CC9: `Battle_Unit_Pict_Open()` (0x883E4), which writes only its own frame,
  // and `bufpi = Combat_Figure_Load(type, slot)`, the figure picture; not modelled.
  PUT(bu,controller_idx,player_idx,CAUSE_COMBAT_SETUP,0x75CCA);
  // 131:0x75CDE..0x75D2D: cgx, cgy, target_cgx and target_cgy from the squares; not made.
  PUT(bu,move_anim_ctr,0,CAUSE_INITIAL,0x75D2E);
  PUT(bu,outline_magic_realm,0,CAUSE_INITIAL,0x75D41);
  PUT(bu,Atk_FigLoss,0,CAUSE_INITIAL,0x75D54);
  PUT(bu,Moving,0,CAUSE_INITIAL,0x75D67);
  PUT(bu,action,0,CAUSE_INITIAL,0x75D7A);
  // No battlefield routine is called; epilogue 131:0x75D8D..0x75D92.
#else
  PUT(bu,controller_idx,player_idx,CAUSE_COMBAT_SETUP,0x75C9E);
  // 160:0x75CA2..0x75CB7 (com1:=): cgx, target_cgx, cgy and target_cgy from the squares; not
  // made. One `rep stosw` clears the five words from +0x4C (160:0x75CB8..0x75CBE, com1:=).
  PUT(bu,move_anim_ctr,0,CAUSE_INITIAL,0x75CB8);
  PUT(bu,Atk_FigLoss,0,CAUSE_INITIAL,0x75CB8);
  PUT(bu,outline_magic_realm,0,CAUSE_INITIAL,0x75CB8);
  PUT(bu,Moving,0,CAUSE_INITIAL,0x75CB8);
  PUT(bu,action,0,CAUSE_INITIAL,0x75CB8);
  // 160:0x75CBF..0x75D1A (com1:=): the free picture slot, whose do-while reads only `bufpi` and
  // `status`, and `bufpi = Combat_Figure_Load(type, slot)`, the figure picture; not modelled.
#if BUILD == CP160
  (void)demon_lost;
  // 160:0x75D1B: the return is the unit's type, which no caller reads.
#elif BUILD == COM1
  int64_t unit_type=(uint8_t)engine_unit(g,unit_idx)->type;                    // com1:0x75CF8..0x75D0A
  if(unit_type==UT_DEMON){                                                     // com1:0x75D1B..0x75D1F
    // From slot COM1_DEMON_SLOT_FLOOR the grant needs no draw and its word is the figure picture,
    // which is not modelled (com1:0x75D21..0x75D25).
    if(battle_unit_idx>=COM1_DEMON_SLOT_FLOOR)
      NOT_PORTED("BU_UnitLoadToBattle's Demon grant from battle slot 19 (com1:0x75D25)");
    if(demon_grant_draw(demon_lost)!=COM1_DEMON_GRANT_FACE)                    // com1:0x75D27..0x75D36
      goto battlefield_tail;                                                   // com1:0x75D38..0x75D3B
    PUT(bu,Spec_Att_Attrib,COM1_DEMON_SAVE_MODIFIER,CAUSE_COMBAT_SUMMONED,0x75D3D);
    PUT(bu,Attribs_1,(bu->Attribs_1&0x00FFu)|((uint32_t)COM1_DEMON_ATTRIBS_1_HIGH<<8),
      CAUSE_COMBAT_SUMMONED,0x75D42);                                          // high byte
    PUT(bu,attack_attributes,bu->attack_attributes|ATT_LIFE_STEAL|ATT_DEATH_TOUCH,
      CAUSE_COMBAT_SUMMONED,0x75D47);                                          // raw 0x0208
    // One word store over mana_max and mana: the draw's taken edge leaves 0 (com1:0x75D35).
    PUT(bu,mana_max,0,CAUSE_COMBAT_SUMMONED,0x75D4D);
    PUT(bu,mana,0,CAUSE_COMBAT_SUMMONED,0x75D4D);
  }
  if(unit_type==COM1_UT_PALADINS)                                              // com1:0x75D51..0x75D54
    PUT(bu,race,rt_Life,CAUSE_COMBAT_SUMMONED,0x75D56);
  if(unit_type==COM1_UT_CENTAURS||unit_type==COM1_UT_CATAPULT)                 // com1:0x75D5B..0x75D63
    PUT(bu,race,rt_Nature,CAUSE_COMBAT_SUMMONED,0x75D65);
  PUT(bu,Abilities,bu->Abilities|UA_FANTASTIC,CAUSE_COMBAT_SUMMONED,0x75D6C);  // after com1:0x75D6A
battlefield_tail:
#endif
  BU_Apply_Battlefield_Effects(g,bu);                                          // 160:0x75D84  com1:=
#endif
}

// FUN_75BE4(player_idx, unit_idx, cgx, cgy) -- combat.c, section F455.3 (131:0x75BE4..0x75C68,
// 160:=, com1:=; far 0310:0061): the battle-slot placement of a unit created during the combat,
// which the resolver's class-0 case (131:0x82F40, 160:=, com1:=) and the Demon Lord's summon
// (131:0x87D0A, 160:=, com1:=) call. Below BATTLE_UNIT_APPEND_LIMIT battle units it loads
// `unit_idx` into the next slot and counts it, in bytes the three builds share
// (131:0x75BE4..0x75C0E; F847.mom-combat-summon.evidence.md); at the limit it reuses the slot of a
// summoned unit that is no longer active, which each build does its own way and is not ported.
// The squares are not taken (BU_UnitLoadToBattle), and `demon_lost` is the loader's stated Demon
// draw. The loaded records are the summoned unit's participation records, which the snapshot
// keeps for the matchup query, as FUN_75D93's does for a unit the combat start loads.
static void FUN_75BE4(EngineState *g,int64_t player_idx,int64_t unit_idx,int demon_lost){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  if(D->_combat_total_unit_count>=BATTLE_UNIT_APPEND_LIMIT)                    // 131:0x75BEC..0x75BF1  160:=  com1:=
    NOT_PORTED("FUN_75BE4's reuse of a summoned unit's battle slot (131:0x75C0F..0x75C63)");
  int64_t slot=D->_combat_total_unit_count;
  BU_UnitLoadToBattle(g,slot,player_idx,unit_idx,demon_lost);                  // 131:0x75BF3..0x75C06  160:=  com1:=
  PUT(D,_combat_total_unit_count,(int64_t)D->_combat_total_unit_count+1,
    CAUSE_COMBAT_SETUP,0x75C09);
  g->entry_battle=*engine_battle_unit(g,slot);
  g->entry_unit=*engine_unit(g,unit_idx);
  g->entry_stated=1;
}

// FUN_6D18C(idx) -- combat.c, section F399: active-unit select.
static void FUN_6D18C(EngineState *g,int64_t idx){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  PUT(engine_battle_unit(g,D->g_C582),Moving,0,CAUSE_INITIAL,0x6D19D);
  PUT(D,g_C582,idx,CAUSE_COMBAT_SETUP,0x6D1A6);
}

// Battle_Unit_Moves2(bu_idx) -- unitcalc.c (F662); 03E0:003E, 131:0x9F12D. In MoM 1.31 and CP
// 1.60 it writes nothing and makes no calls. While the unit's signed `Web_HP` is positive it
// returns 0. Otherwise it returns the movement computation, whose Endurance term in 1.31 reads a
// frame word most paths never write (F662.web.evidence.md, *`Battle_Unit_Moves2` notes*); CP 1.60
// writes that word first (160:0x9F151). Movement is out of scope, so that return is taken to be
// some movement left, DOS_MOVEMENT_LEFT (CLAUDE.md, *Rulings*: the attacker has movement left).
// CoM 1 rewrote the body (unitcalc.c, R6.1g; F449.5h, finding 1): its result is the records' own,
// and it reconciles `movement_points` with a change of the maximum it caches at `+0x6D`.
static int64_t Battle_Unit_Moves2(EngineState *g,int64_t bu_idx){
  ROUTINE();
#if BUILD == COM1
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,bu_idx);                            // com1:0x9F138
  if(bu->Web_HP>0)return 0;                                                    // com1:0x9F13B, 0x9F142
  Rec__UNITS *u=engine_unit(g,bu->unit_idx);                                   // com1:0x9F15B
  uint32_t ench=bu->enchantments|bu->item_enchantments|u->enchantments;        // com1:0x9F145..0x9F169
  int64_t item_moves=0;                                                        // com1:0x9F16C
  int item_movement_bit=0;                                                     // com1:0x9F171
  if(ench&UE_MYSTIC_SURGE)item_moves+=6;                                       // com1:0x9F176..0x9F17C
  if(u->Hero_Slot>HERO_SLOT_NONE){                                             // com1:0x9F180, 0x9F185
    for(int k=0;k<HERO_ITEM_SLOTS;k++)                                         // com1:0x9F1A4..0x9F1D9
      if(engine_hero_slot(g,u->owner_idx,u->Hero_Slot)->Items[k]>ITEM_SLOT_EMPTY)
        NOT_PORTED("Battle_Unit_Moves2's CoM 1 item movement (com1:0x9F1B9..0x9F1D5)");
  }
  Rec_unit_types row;
  engine_unit_type(g,u->type,&row);
  int64_t moves2=(int16_t)((int8_t)row.Move_Halves+item_moves);                // com1:0x9F1E1..0x9F1F5
  // The Logistics maximum, unsigned, by the unsigned controller (com1:0x9F1FB..0x9F205).
  moves2=(int16_t)(moves2+(uint8_t)com1_aura_max(g,COM1_AURA_LOGISTICS,(uint8_t)bu->controller_idx));
  if(moves2<6&&(ench&UE_FLIGHT))moves2=6;                                      // com1:0x9F207..0x9F212
  if(moves2<4&&(u->mutations&UM_CHAOS_CHANNELS_WINGS))moves2=4;                // com1:0x9F215..0x9F227
  if(item_movement_bit||(ench&UE_ENDURANCE))moves2=(int16_t)(moves2+2);        // com1:0x9F22A..0x9F237
  if(bu->Combat_Effects&BUE_HASTE)moves2=(int16_t)(moves2<<1);                 // com1:0x9F23D..0x9F245
  int entangled=0;
  if(g->combat_enchantments.CE[CE_ENTANGLE_ATTACKER]!=0
      &&bu->controller_idx==g->DGROUP._combat_defender_player)entangled=1;     // com1:0x9F247..0x9F25E
  if(!entangled&&g->combat_enchantments.CE[CE_ENTANGLE_DEFENDER]!=0
      &&bu->controller_idx==g->DGROUP._combat_attacker_player)entangled=1;     // com1:0x9F260..0x9F277
  if(entangled&&!(bu->Abilities&UA_NONCORPOREAL)                               // com1:0x9F27C..0x9F281
      &&!(bu->enchantments&UE_WRAITH_FORM))                                    // com1:0x9F283..0x9F288
    moves2=(int16_t)(moves2-4);                                                // com1:0x9F28A
  if(moves2<0)moves2=0;                                                        // com1:0x9F28D..0x9F292
  if(bu->Grey_Hits==-1){                                                       // com1:0x9F299, 0x9F29E
    PUT(bu,movement_points,(int8_t)moves2,CAUSE_MOVEMENT,0x9F2A0);
    PUT(bu,Grey_Hits,(int8_t)moves2,CAUSE_MOVEMENT,0x9F2A4);
    return moves2;                                                             // com1:0x9F2A8
  }
  if(bu->Grey_Hits==(int8_t)moves2)return moves2;                              // com1:0x9F2AA, 0x9F2AE
  int8_t delta=(int8_t)((int8_t)moves2-bu->Grey_Hits);                         // 8-bit `sub` com1:0x9F2B1
  if(!(bu->Move_Flags&MV_UNKNOWN_1000)){                                       // com1:0x9F2B5, 0x9F2BA
    if(bu->Move_Flags&MV_UNKNOWN_0800)delta=(int8_t)(delta>>1);                // `sar` com1:0x9F2BC..0x9F2C3
    PUT(bu,movement_points,(int8_t)(bu->movement_points+delta),CAUSE_MOVEMENT,0x9F2C5);
  }
  PUT(bu,Grey_Hits,(int8_t)moves2,CAUSE_MOVEMENT,0x9F2A4);                     // com1:0x9F2CA -> 0x9F2A4
  return moves2;                                                               // com1:0x9F2CE
#else
  if(engine_battle_unit(g,bu_idx)->Web_HP>0)return 0;                          // 131:0x9F138..0x9F14E
  return DOS_MOVEMENT_LEFT;                                                    // 131:0x9F151..0x9F3DC
#endif
}

// FUN_87E1D() -- combat.c, section F457.3: the drain of combat-enchantment slots 0x1A/0x1B (lead:
// Mana Leak) on the opposing side's status-0 units, which the pass calls first: 5 mana, and for a
// magic ranged type one ammunition, the attack itself going with the last (in 1.31 and CP 1.60
// only below 3 mana). Its stores to the players' word +0x25C (131:0x87FA1..0x88038) are not made:
// no ported routine reads it.
static void FUN_87E1D(EngineState *g){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  const int8_t *CE=g->combat_enchantments.CE;
  int64_t target=-1;                                                           // 131:0x87E21  com1:=
  if(CE[0x1A]>0){                                                              // 131:0x87E24..0x87E2D  com1:=
    target=D->_combat_defender_player;                                         // 131:0x87E2F  com1:=
    if(CE[0x1B]>0)target=F4573_TARGET_BOTH_SIDES;                              // 131:0x87E33..0x87E3E  com1:=
  }else if(CE[0x1B]>0){                                                        // 131:0x87E43..0x87E4C  com1:=
    target=D->_combat_attacker_player;                                         // 131:0x87E4E  com1:=
  }
  if((int16_t)target<0)return;                                                 // 131:0x87E52..0x87E56  com1:=
  // The drain's cause is its slot's holder: CoM 1's Cloud of Shadow stores the defender's slot
  // (FUN_9E8C0, com1:0x9E901); no control casts the spell, whose cast halts here.
  int32_t cause=combat_enchantment_cause(CE[0x1A],CE[0x1B],0,CAUSE_CLOUD_OF_SHADOW,0);
  for(int64_t i=0;i<D->_combat_total_unit_count;i++){                          // 131:0x87E59, 0x87F88..0x87F8F
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,i);
    if(bu->status!=0)continue;                                                 // 131:0x87E5E..0x87E72
    if((int16_t)(int8_t)bu->controller_idx!=(int16_t)target
        &&target!=F4573_TARGET_BOTH_SIDES)continue;                            // 131:0x87E75..0x87E91
    if((uint8_t)bu->mana>=F4573_MANA_DRAIN)                                    // 131:0x87E94..0x87EA6
      PUT(bu,mana,(uint8_t)(bu->mana-F4573_MANA_DRAIN),cause,0x87ECA);
    else PUT(bu,mana,0,cause,0x87EDD);
    if((int16_t)(int8_t)bu->ranged_type/10!=F4573_RANGED_CLASS_MAGIC)continue; // 131:0x87EE2..0x87EFF
    if((int8_t)bu->ammo>0)                                                     // 131:0x87F02..0x87F14
      PUT(bu,ammo,(uint8_t)(bu->ammo-1),cause,0x87F38);
    if(bu->ammo!=0)continue;                                                   // 131:0x87F3C..0x87F4E
#if BUILD == MOM131 || BUILD == CP160
    if((uint8_t)bu->mana>=F4573_STRIP_MANA_FLOOR_131)continue;                 // 131:0x87F50..0x87F62
#endif
    // CoM 1 makes the compare and leaves its flags unread (com1:0x87F5D..0x87F63).
    PUT(bu,ranged_type,RAT_NONE,cause,0x87F71);
    PUT(bu,ranged,0,cause,0x87F83);
  }
  // 131:0x87F92..0x88038: the players' word +0x25C, not made (above).
}

// FUN_6C5C7() -- combat.c, section F399: the all-unit preparation pass. CoM 1 enters it at its
// own prologue, com1:0x6C580 (F399, *CoM 1*, *The pass*).
static void FUN_6C5C7(EngineState *g){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  const int8_t *CE=g->combat_enchantments.CE;
#if BUILD == COM1
  // com1:0x6C588, 0x6C58E: `g_C406` and `g_C58A`, which nothing modelled reads; not made. A
  // battlefield of the builder's kind 3 has the fortress's lightning strike first; the translation
  // states no `[0x9CC8]` record, so the builder makes no such battlefield (CLAUDE.md, *Rulings*:
  // city context, as F818 proposes it).
  if(g->battlefield.unknown_14F2==COM1_BF_LOCATION_FORTRESS)                   // com1:0x6C594..0x6C59E
    NOT_PORTED("the fortress's lightning (com1:0x6C5A4..0x6C5AA, FUN_AE3E9)");
  PUT(D,g_C8B0,(int64_t)D->g_C8B0+1,CAUSE_COMBAT_SETUP,0x6C5B0);
  PUT(D,g_C51C,(int64_t)D->g_C51C+1,CAUSE_COMBAT_SETUP,0x6C5B4);
  // com1:0x6C5B8: `g_C438`, which nothing modelled reads; not made.
#else
  PUT(D,g_C8B0,(int64_t)D->g_C8B0+1,CAUSE_COMBAT_SETUP,0x6C5D4);
  PUT(D,g_C51C,(int64_t)D->g_C51C+1,CAUSE_COMBAT_SETUP,0x6C5D8);
#endif
#if BUILD == MOM131
  PUT(D,g_C430,0,CAUSE_COMBAT_SETUP,0x6C5E8);
#endif
  // CP 1.60 fills the `g_C430` store with NOPs (160:0x6C5E8..0x6C5ED), and CoM 1 makes none.
  // 131:0x6C5EE: 0x87E1D acts only when CE[0x1A] or CE[0x1B] is positive (F399, *One pass*).
  FUN_87E1D(g);                                                                // 131:0x6C5EE  com1:=
  if(CE[0x12]!=0)NOT_PORTED("FUN_AE3E9 (131:0x6C602)");
  if(CE[0x13]!=0)NOT_PORTED("FUN_AE3E9 (131:0x6C617)");
  if(CE[0x08]!=0)NOT_PORTED("FUN_AE126 (131:0x6C62C)");
  if(CE[0x09]!=0)NOT_PORTED("FUN_AE126 (131:0x6C641)");
  // 131:0x6C647..0x6C655: 0xAFA31 with g_C582 saved and restored; no direct battle-unit write.
  // An opaque call (FUN_AFA31).
  Calc_Battlefield_Bonuses(g,D->g_C520);                                       // 131:0x6C658..0x6C65C
  // 131:0x6C664: 0x6D85B counts into g_C418 only.
  for(int64_t si=0;si<D->_combat_total_unit_count;si++){                       // 131:0x6C667..0x6CB5C
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
    PUT(bu,Suppression,0,CAUSE_INITIAL,0x6C679);
    if(bu->status!=0)continue;                                                 // 131:0x6C67E..0x6C692
    BU_Construct(g,bu);                                                        // 131:0x6C695..0x6C6A7
    BU_Apply_Battlefield_Effects(g,bu);                                        // 131:0x6C6AE..0x6C6C0
#if BUILD == COM1
    int64_t moves=Battle_Unit_Moves2(g,si);                                    // com1:0x6C6C7..0x6C6CE
    // `and byte [bx+0x17],0xE7`: Battle_Unit_Moves2's two flags are cleared after the call.
    PUT(bu,Move_Flags,bu->Move_Flags&~(uint32_t)(MV_UNKNOWN_0800|MV_UNKNOWN_1000),
      CAUSE_INITIAL,0x6C6DD);
    PUT(bu,movement_points,(int8_t)moves,CAUSE_MOVEMENT,0x6C6EA);
    PUT(bu,action,0,CAUSE_INITIAL,0x6C6EE);
#else
    PUT(bu,movement_points,Battle_Unit_Moves2(g,si),CAUSE_MOVEMENT,0x6C6DD);                  // 131:0x6C6C7..0x6C6DD
    PUT(bu,action,0,CAUSE_INITIAL,0x6C6EE);
#endif
    if((CE[0x10]!=0&&bu->controller_idx==D->_combat_defender_player)
        ||(CE[0x11]!=0&&bu->controller_idx==D->_combat_attacker_player)){      // 131:0x6C6F4..0x6C73B
#if BUILD == COM1
      // Terror marks the unit before its cower roll, whatever the roll's result (com1:0x6C73D).
      // The roll (`Combat_Resistance_Check(unit, -3, ...)`, com1:0x6C763..0x6C781) is taken as
      // resisted, so it stops no unit (CLAUDE.md, *Rulings*, as F818 proposes it).
      PUT(bu,Move_Flags,bu->Move_Flags|MV_COM1_TERROR,CAUSE_TERROR,0x6C73D);
#else
      NOT_PORTED("the pass's Combat_Resistance_Check block (131:0x6C73D..0x6C7B2; "
        "160:0x6C73D..0x6C7B2)");
#endif
    }
#if BUILD == COM1
    // Entangle's movement reduction is nopped (com1:0x6C7B7..0x6C82D). On the second pass a unit
    // with ammunition gains its side's Supply Commander maximum (com1:0x6C82E..0x6C855).
    if((int8_t)D->g_C51C==COM1_PASS_COUNT_SECOND){                             // com1:0x6C83B
      int64_t side=(uint8_t)bu->controller_idx;                                // com1:0x6C842..0x6C848
      if(bu->ammo>0)                                                           // com1:0x6C84A..0x6C853
        PUT(bu,ammo,(int64_t)bu->ammo+com1_aura_max(g,COM1_AURA_SUPPLY_COMMANDER,side),
          CAUSE_SUPPLY_COMMANDER_AURA,0x6C855);
    }
#else
    if((CE[0x18]!=0&&bu->controller_idx==D->_combat_defender_player)
        ||(CE[0x19]!=0&&bu->controller_idx==D->_combat_attacker_player)){      // 131:0x6C7B7..0x6C7FB
      NOT_PORTED("the pass's movement reduction (131:0x6C7FD..0x6C858)");
    }
#endif
    if(bu->Web_HP>0)NOT_PORTED("the pass's web reduction (131:0x6C874..0x6C9A2)");
#if BUILD == COM1
    // Black Sleep or Stasis, CoM 1's `0x0400` (com1:0x6C9B4). CoM 1 does not offer Stasis, and
    // no request stores its bit.
    if(bu->Combat_Effects&(BUE_BLACK_SLEEP|BUE_UNKNOWN_0400)){                  // com1:0x6C9A7..0x6C9BA
      if(!(bu->Combat_Effects&BUE_BLACK_SLEEP))
        HALT("prepare: Combat_Effects bit 0x0400, Stasis's, is set, and no CoM 1 request stores it.");
      PUT(bu,action,4,CAUSE_BLACK_SLEEP,0x6C9C9);
      PUT(bu,movement_points,0,CAUSE_BLACK_SLEEP,0x6C9CF);
    }
#else
    if(bu->Combat_Effects&BUE_BLACK_SLEEP){                                    // 131:0x6C9A7..0x6C9BA
      PUT(bu,action,4,CAUSE_BLACK_SLEEP,0x6C9C9);
      PUT(bu,movement_points,0,CAUSE_BLACK_SLEEP,0x6C9CF);
    }
#endif
#if BUILD == MOM131
    PUT(bu,Confusion_State,0,CAUSE_INITIAL,0x6C9EE);
#elif BUILD == CP160 || BUILD == COM1
    // A unit the previous pass's Confusion turned is turned back before the clear.
    if(bu->Confusion_State==2)                                                 // 160:0x6C9E1
      PUT(bu,controller_idx,(int8_t)(D->_combat_attacker_player+D->_combat_defender_player
        -bu->controller_idx),CAUSE_COMBAT_SETUP,0x6C9F7);
    PUT(bu,Confusion_State,0,CAUSE_INITIAL,0x6C9FB);
#endif
    if(bu->Combat_Effects&0x02)NOT_PORTED("the pass's Confusion roll (131:0x6CA0B..0x6CAAD)");
#if BUILD == COM1
    // Each unit's rebuild is followed by a Calc_Battlefield_Bonuses, which rebuilds every unit
    // (com1:0x6CA83..0x6CA8E); the healing tests read the records it leaves.
    Calc_Battlefield_Bonuses(g,D->g_C520);                                     // com1:0x6CA8E
    int64_t type=engine_unit(g,bu->unit_idx)->type;                            // com1:0x6CA94..0x6CA9F
    uint32_t persistent=engine_unit(g,bu->unit_idx)->enchantments;             // com1:0x6CAA3
    if(type!=COM1_UT_HYDRA&&type!=COM1_UT_BEHEMOTH){                           // com1:0x6CAA7..0x6CABC
      if(engine_player(g,bu->controller_idx)->Globals[OE_HERB_MASTERY]!=0      // com1:0x6CABE..0x6CAD1
          ||(bu->enchantments&UE_REGENERATION)                                 // com1:0x6CAD9..0x6CADE
          ||(persistent&UE_REGENERATION)){                                     // com1:0x6CAE0..0x6CAE4
        Battle_Unit_Heal_Record(g,si,2,TEMP_HITS_DISABLED,
          engine_player(g,bu->controller_idx)->Globals[OE_HERB_MASTERY]!=0
            ?CAUSE_HERB_MASTERY:CAUSE_REGENERATION);                           // com1:0x6CAD3..0x6CAD7
        continue;
      }
      if(bu->item_enchantments&UE_REGENERATION){                               // com1:0x6CAE6..0x6CAEB
        Battle_Unit_Heal_Record(g,si,1,TEMP_HITS_DISABLED,CAUSE_REGENERATION); // com1:0x6CAED..0x6CAF1
        continue;
      }
    }
    if(bu->Abilities&UA_REGENERATION)                                          // com1:0x6CAF3..0x6CAF9
      Battle_Unit_Heal_Record(g,si,bu->Spec_Att_Attrib,TEMP_HITS_DISABLED,
        CAUSE_REGENERATION);                                                   // com1:0x6CAFB..0x6CB02
#else
    if((bu->enchantments&UE_REGENERATION)||(bu->item_enchantments&UE_REGENERATION)
        ||(engine_unit(g,bu->unit_idx)->enchantments&UE_REGENERATION)
        ||(bu->Abilities&UA_REGENERATION)){                                    // 131:0x6CAB1..0x6CB2F
      if(bu->status==0)Battle_Unit_Heal_Record(g,si,1,TEMP_HITS_DISABLED,
        CAUSE_REGENERATION);                                                   // 131:0x6CB31..0x6CB4D
    }
#endif
  }
}

// FUN_7B750() -- combat.c, section F399: the end-of-combat test.
static int64_t FUN_7B750(EngineState *g){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  int64_t di=0;                                                                // 131:0x7B758
  int64_t l_2=0;                                                               // 131:0x7B75A
  for(int64_t si=0;si<D->_combat_total_unit_count;si++){                       // 131:0x7B75F..0x7B7E4
    const Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
    if(bu->status!=0)continue;                                                 // 131:0x7B763..0x7B775
    if(bu->controller_idx==D->_combat_attacker_player){                        // 131:0x7B777..0x7B78D
      if(bu->Confusion_State==2)l_2++;else di++;                               // 131:0x7B78F..0x7B7A8
    }else if(bu->controller_idx==D->_combat_defender_player){                  // 131:0x7B7AB..0x7B7C1
      if(bu->Confusion_State==2)di++;else l_2++;                               // 131:0x7B7C3..0x7B7DA
    }
  }
  if(di==0)return D->_combat_defender_player;                                  // 131:0x7B7E7..0x7B7EE
  if(l_2==0)return D->_combat_attacker_player;                                 // 131:0x7B7F1..0x7B7FA
#if BUILD == COM1
  if(D->g_C51C>COM1_PASS_LIMIT)return D->_combat_defender_player;              // com1:0x7B7FC..0x7B803
#else
  if(D->g_C51C>50)return D->_combat_defender_player;                           // 131:0x7B7FC..0x7B803
#endif
  if(D->g_C434==5)return -1;                                                   // 131:0x7B805..0x7B80C
  if(D->g_C408!=0)return -1;                                                   // 131:0x7B80F..0x7B814
  // CoM 1 keeps 1.31's gate (com1:=), not CP 1.60's.
#if BUILD == MOM131 || BUILD == COM1
  if(D->g_C51C<=1)return -1;                                                   // 131:0x7B816..0x7B81B
#elif BUILD == CP160
  if(D->g_C51C<=0)return -1;                                                   // 160:0x7B816..0x7B81B
#endif
  // 131:0x7B81D..0x7B82A: `0x9F7B8(g_C434)` decides whether that side retreats before the click.
  // The click is stated, so the combat reached it: the side did not retreat here, which is the
  // answer that returns -1 (CLAUDE.md, *Rulings*: a retreat test before the first action).
  return -1;                                                                   // 131:0x7B894
}

#if BUILD == COM1
// FUN_85546() -- combat.c, section F831 (com1:0x85546, overlay 112 slot 5;
// F831.com1-item-summons.evidence.md): the item-power summon pass. A do-while over the battle
// units, battle unit 0 read before the count is tested, the count re-read on each pass; a unit with
// `Move_Flags` 0x0200, a signed status at most 0 and a signed `+0x1B` at least 3 draws and casts a
// summon. Only the hero item power at com1:0x8E2E7 sets that flag, so the summons are not ported.
// With no battle unit loaded, its first pass is not made (com1_no_battle_unit_loaded). It then
// calls Calc_Battlefield_Bonuses (com1:0x85585..0x85589).
static void FUN_85546(EngineState *g){
  ROUTINE();
  int64_t di=0;                                                                // com1:0x8559D
  if(!com1_no_battle_unit_loaded(g))do{
    const Rec_BATTLE_UNIT *bu=engine_battle_unit(g,di);
    if((bu->Move_Flags&MV_UNKNOWN_0200)                                        // com1:0x855A2..0x855A7
        &&(int8_t)bu->status<=bus_Active                                       // com1:0x855A9..0x855AE
        &&(int8_t)bu->Unused_1Bh>=COM1_ITEM_SUMMON_BUDGET_MIN)                 // com1:0x855B0..0x855B9
      NOT_PORTED("FUN_85546's item-power summons (com1:0x855BB..0x85614)");
  }while(++di<(int16_t)g->DGROUP._combat_total_unit_count);                    // com1:0x85618..0x8561D
  Calc_Battlefield_Bonuses(g,g->DGROUP.g_C520);                                // com1:0x85585..0x85589
}
#endif

// FUN_7464F(side) -- combat.c, section F399: one side's non-input turn. The turn's actions are the
// first actions F399 leaves open (open question 1). None is modelled: the click is the first
// action of the combat (CLAUDE.md, *Purpose and scope*). CoM 1's entry, com1:0x74638, runs the
// end-of-combat test and FUN_85546 first, and leaves through FUN_85546 (com1:0x75C4E).
static void FUN_7464F(EngineState *g,int64_t side){
  ROUTINE();
#if BUILD == COM1
  if(FUN_7B750(g)==-1){                                                        // com1:0x74642..0x7464E
    FUN_85546(g);                                                              // com1:0x74650
    // com1:0x74659..0x74673: where `side` is not g_C436, an opaque call (FUN_831CB).
    (void)side;
    FUN_7B750(g);                                                              // com1:0x7467B
    // com1:0x74683..0x74693: where its return is -1, two opaque calls, FUN_744A0 and FUN_8972C.
  }
  FUN_85546(g);                                                                // com1:0x75C4E
#else
  // 131:0x74656..0x74673: where `side` is not g_C436, an opaque call (FUN_831CB).
  (void)side;
  FUN_7B750(g);                                                                // 131:0x7467B
  // 131:0x74683..0x74687: where its return is -1, two opaque calls, FUN_744A0 (131:0x7468A;
  // DGROUP lists only) and FUN_8972C (131:0x7468E; the side's turn).
#endif
}

// --- The battlefield builder: combat.c, sections F425 and F426 ---
//
// The port makes the builder's wall stores (`walls`, `walled`, `wall_of_fire`,
// `wall_of_darkness`), which the click and attack routines read. Its other stores are not made:
// they feed graphics, the slot list, unit placement, whose squares are stated at the click, or
// movement, which is out of scope. The movement stores are the source grids `+0x39C` and
// `+0x56A`, the location code `+0x14F2` (which CoM 1's preparation pass reads, and its port
// makes), and the cost grids `+0x738`, `+0x906`, `+0xAD4` and
// `+0xCA2` that `0xDB3C8` fills from the three (F571), which `Set_Movement_Cost_Map` reads (F571,
// *Remaining dependencies*); the port reads none of them. The terrain callees of the kinds other
// than 0 (`arg0E`) write only those grids and the lists `+0xE70..+0x1078` and
// `+0x10CA..+0x127A` (F426, *Callee battlefield writes*), which the port does not make either.
//
// The generator state (`g_7846:g_7848`) is not modelled; the port weighs each die it resolves
// exactly instead. `0xD89F0` saves the state, seeds it from the square and restores it
// (131:0xD8F2C..0xD8F5F, 0xD8FB6), and `0xD8FC8` saves and restores it around its switch
// (131:0xD9008, 0xD95DA). The draws inside those brackets are the slot list's `Random` calls in
// cases 2 and 3, the terrain callees' and any `0xF2710` makes (F425 open question 2). All of them
// feed only stores the port does not make, so no distribution is taken for them.

// A frame word the routine has not assigned when it is read (DOS_UNASSIGNED): `0xD89F0`'s `l_0E`,
// `l_10`, `l_16` and `l_1A` are assigned only by a matching city record (F425, *Unassigned
// locals*). A value the routine assigns but the port does not compute (DOS_VALUE_NOT_MODELLED),
// because only stores it does not make read it: `l_10` (the DS:0x1D9C word by race, read only by
// the slot list), `l_12` (the `[0x9CB4]` grid's bit 0x10, read only as `g_CFA0`). Each is a value no
// word holds; no ported statement reads a value not modelled.
#define DOS_UNASSIGNED INT64_MIN
#define DOS_VALUE_NOT_MODELLED (INT64_MIN+1)
// Halts where the word `value`, named by `what` (a string literal), is read while unassigned. The
// binary reads whatever the stack word holds there, so the value is unresolved.
#define ASSERT_ASSIGNED(value,what) do{if((value)==DOS_UNASSIGNED)HALT("Engine port: " what \
  " is read while unassigned. The binary reads whatever the stack word holds there (F425 open " \
  "question 1, F426 *Consequences for the combat start*), so the value is unresolved.");}while(0)

// A record of one of the builder's location tables at far [0x9CC0], [0x9CC4] or [0x9CC8]. The
// translation states no record in them (Calculator/dos_translate.js, conventions), so every lookup
// finds none. Their layouts are not collated
// (`Reference docs/DOS reconstructed/F425.battlefield-builder.evidence.md`, open question 6), and a
// stated record could not be read.
typedef struct {int64_t unknown_00,unknown_01,unknown_02,unknown_03,unknown_04;} LocationRecord;
static const LocationRecord *location_record(const EngineState *g,int table,int64_t i){
  (void)g;(void)table;(void)i;
  return 0;
}
enum {LOCATION_TABLE_9CC0,LOCATION_TABLE_9CC4,LOCATION_TABLE_9CC8};

// The records the builder's `[0x9CC4]` loop scans (131:0xD8C68; com1:0xD8C69).
#if BUILD == COM1
#define LOCATION_TABLE_9CC4_SCANNED 9
#else
#define LOCATION_TABLE_9CC4_SCANNED 6
#endif

// `walls[row][col]`, row stride 8 bytes and column stride 2 (F398, *Battlefield*).
static int64_t wall_index(int64_t row,int64_t col){return row*4+col;}

// --- ovl161 square predicates (x, y, layer) -- combat.c, section F425 ---
// Each reads the grid word of the square, which the translation states for the combat square.
static int64_t FUN_ECC94(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  if(x<0)x+=60;                                                                // 131:0xECC9F, 0xECCA3
  if(x>=60)x-=60;                                                              // 131:0xECCA6, 0xECCAB
  if(y<0)return 0;                                                             // 131:0xECCAE, 0xECCB2
  if(y>=40)return 0;                                                           // 131:0xECCB6
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xECCBD
  if(t>0x1D8)return 0;                                                         // 131:0xECCE6
  if(t>0x1D3)return 1;                                                         // 131:0xECCEE
  if(t>0x102)return 0;                                                         // 131:0xECCF6
  if(t>0xE8)return 1;                                                          // 131:0xECCFE
  if(t>0xC4)return 0;                                                          // 131:0xECD06
  if(t>0xB8)return 1;                                                          // 131:0xECD0E, 0xECD14
  return 0;                                                                    // 131:0xECD19
}

// ENGINE-CLAIM[portSquarePredicateReadOrder]
// PROVENANCE[portSquarePredicateReadOrder]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:13:04395d81d38b0eac9d5dd201
// `combat.c`, F425 square predicate `FUN_ED62B`: the routine tests the `[0x9CB0]` byte before
// the residue. Both tests only read, so testing the residue first returns the same answer; the
// port tests it first because the translation does not state the `[0x9CB0]` grid. For a residue
// outside the four, the byte is then never read.
static int64_t FUN_ED62B(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xED636
  if(t!=0xA3&&t!=0xB7&&t!=0xB8&&t!=0xA9){                                      // 131:0xED682..0xED694
    return 0;                                                                  // 131:0xED69F
  }
  NOT_PORTED("FUN_ED62B's [0x9CB0] grid byte (131:0xED65F..0xED67C), which the translation does "
    "not state");
}

static int64_t FUN_ED8B7(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xED8BA
  if(t==0xAB)return 1;                                                         // 131:0xED8E5, 0xED8EB
  if(t>0x112&&t<0x124)return 1;                                                // 131:0xED8F0, 0xED8F6, 0xED8FC
  return 0;                                                                    // 131:0xED8FE
}

static int64_t FUN_ED904(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xED907
  if(t==0xA4||t==0xAA||t==0xB3)return 1;                                       // 131:0xED932..0xED944
  if(t>0x102&&t<0x113)return 1;                                                // 131:0xED949, 0xED94F, 0xED955
  return 0;                                                                    // 131:0xED957
}

static int64_t FUN_ED95D(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xED960
  if(t>0x123&&t<0x1C4)return 1;                                                // 131:0xED98B, 0xED991, 0xED997
  if(t==0xA5||t==0xAE||t==0xAF||t==0xB0)return 1;                              // 131:0xED99C..0xED9B4
  return 0;                                                                    // 131:0xED9B6
}

static int64_t FUN_ED9BC(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xED9BF
  if(t==0xA7||t==0xB5||t==0xB6)return 1;                                       // 131:0xED9EA..0xED9FC
  if(t>0x25A)return 1;                                                         // 131:0xEDA01, 0xEDA07
  return 0;                                                                    // 131:0xEDA09
}

static int64_t FUN_EDA0F(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xEDA12
  if(t==0xA6||t==0xB1||t==0xB2)return 1;                                       // 131:0xEDA3D..0xEDA4F
  return 0;                                                                    // 131:0xEDA54
}

static int64_t FUN_EDA5A(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  int64_t t=combat_square_word(g,x,y,layer)%0x2FA;                             // 131:0xEDA5D
  if(t==0xA2||t==0xAC||t==0xAD                                                 // 131:0xEDA88..0xEDA94
      ||t==0xB4||t==0xA8)return 1;                                             // 131:0xEDA9A..0xEDAA6
  return 0;                                                                    // 131:0xEDAAB
}

static void FUN_D8FC8(EngineState *g,int64_t arg06,int64_t arg08,const int64_t *arg0A,
  int64_t arg0C,int64_t arg0E,const int64_t *arg10,int64_t arg12,int64_t arg14,int64_t arg16,
  int64_t arg18,int64_t arg1A,int64_t arg1C);

// FUN_D89F0(x, y, layer) -- combat.c, section F425: the battlefield builder.
static void FUN_D89F0(EngineState *g,int64_t x,int64_t y,int64_t layer){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  Rec_battlefield *bf=&g->battlefield;
  // 131:0xD89FB: `g_9272 = 0`; not made.
  int64_t l_1C=0;                                                              // 131:0xD8A01
  for(int si=0;si<0x1E;si++)                                                   // 131:0xD8A17, 0xD8A24, 0xD8A28
    PUT_AT(bf,city_enchantments,si,0,CAUSE_INITIAL,0xD8A1B);
  int64_t l_0C=0;                                                              // 131:0xD8A2A
  int64_t l_0E=DOS_UNASSIGNED;
  int64_t l_10=DOS_UNASSIGNED;
  int64_t l_16=DOS_UNASSIGNED;
  int64_t l_1A=DOS_UNASSIGNED;
  for(int64_t si=0;si<D->num_cities;si++){                                     // 131:0xD8A2F, 0xD8C1F, 0xD8C24
    const Rec__CITIES *rec=engine_city(g,si);
    if(rec->wx!=x)continue;                                                    // 131:0xD8A34, 0xD8A48
    if(rec->wy!=y)continue;                                                    // 131:0xD8A4D, 0xD8A62
    if(rec->wp!=layer)continue;                                                // 131:0xD8A67, 0xD8A7C
    // Read `cbw` (131:0xD8A92). `unknown_14`'s signedness is unresolved (F398), so the recorder
    // admits only 0..0x7F to it, where the signed and the unsigned readings agree.
    l_0E=rec->unknown_14;                                                      // 131:0xD8A81
    if(l_0E==0)l_0C=1;                                                         // 131:0xD8A96, 0xD8A9C
    else l_0C=2;                                                               // 131:0xD8AA4
    // 1.31 runs the record's other statements in the second arm only (`jmp 0xD8BCB`), CP 1.60 in
    // both (`jmp 0xD8AA9`, 160:0xD8AA1).
#if BUILD == MOM131
    int rest=l_0E!=0;
#elif BUILD == CP160 || BUILD == COM1
    int rest=1;
#endif
    if(rest){
      for(int64_t l_02=0;l_02<D->num_players;l_02++){                          // 131:0xD8AA9, 0xD8B11, 0xD8B14
        const LocationRecord *row=location_record(g,LOCATION_TABLE_9CC8,l_02);
        if(row&&row->unknown_03==1&&row->unknown_00==x                         // 131:0xD8AB0, 0xD8AC4
            &&row->unknown_01==y&&row->unknown_02==layer){                     // 131:0xD8AD9, 0xD8AF0
          l_0C=3;                                                              // 131:0xD8B07 (l_18, unread)
        }
      }
      // 131:0xD8B1D..0xD8B50: the DS:0x1D9C word for the record's race, with 1 and 2 exchanged.
      l_10=DOS_VALUE_NOT_MODELLED;
      l_16=rec->city_enchantments[0x4B-0x43]!=0?1:0;                           // 131:0xD8B55, 0xD8B69, 0xD8B70
      l_1C=0;                                                                  // 131:0xD8B75
      if(rec->city_enchantments[0x43-0x43]!=0)l_1C=1;                          // 131:0xD8B7A, 0xD8B8E
      if(rec->city_enchantments[0x5A-0x43]!=0)l_1C+=2;                         // 131:0xD8B93, 0xD8BA7
#if BUILD == MOM131
      l_1A=rec->city_walls>=0?1:0;                                             // 131:0xD8BAB, 0xD8BBF, 0xD8BC6
#elif BUILD == CP160 || BUILD == COM1
      l_1A=rec->city_walls==1?1:0;                                             // 160:0xD8BAB..0xD8BC6
#endif
    }
    // Both arms: record bytes +0x43..+0x5C to battlefield +0x157E... The loop compares 16-bit
    // offsets only (`combat.c`, section F425); the records here have no offsets, so its 26 bytes
    // are copied.
    for(int k=0;k<=0x5C-0x43;k++)                                              // 131:0xD8BCB, 0xD8C0A
      PUT_AT(bf,city_enchantments,k,rec->city_enchantments[k],CAUSE_CITY_ENCHANTMENTS,0xD8BF8);
  }
  // 131:0xD8C29: battlefield `+0x157C = layer`; not made.
  // CoM 1 scans nine records (`cmp si,9`, com1:0xD8C69; F425, *CoM 1*).
  for(int64_t si=0;si<LOCATION_TABLE_9CC4_SCANNED;si++){                       // 131:0xD8C35, 0xD8C68, 0xD8C6C
    const LocationRecord *row=location_record(g,LOCATION_TABLE_9CC4,si);
    if(row&&row->unknown_00==x&&row->unknown_01==y){                           // 131:0xD8C39, 0xD8C4D
      l_0C=4;                                                                  // 131:0xD8C63
    }
  }
  for(int si=0;si<0x1E;si++){                                                  // 131:0xD8C6E, 0xD8CCF, 0xD8CD3
    // The node table holds the rows the translation states; a later row is not stated (FUN_7A46B
    // reads the table the same way).
    if(si>=g->node_count)continue;
    const Rec_nodes *row=&g->nodes[si];
    if(row->unknown_00==x&&row->unknown_01==y                                  // 131:0xD8C72, 0xD8C87
        &&row->wp==layer){                                                     // 131:0xD8C9E
      l_0C=7-row->node_type;                                                   // 131:0xD8CB5
    }
  }
  for(int64_t si=0;si<0x66;si++){                                              // 131:0xD8CD5, 0xD8D48, 0xD8D4C
    const LocationRecord *row=location_record(g,LOCATION_TABLE_9CC0,si);
    if(row&&row->unknown_00==x&&row->unknown_01==y                             // 131:0xD8CD9, 0xD8CEE
        &&row->unknown_02==layer&&row->unknown_03==1){                         // 131:0xD8D05, 0xD8D1C
      l_0C=row->unknown_04+4;                                                  // 131:0xD8D30
    }
  }
  // 131:0xD8D4E..0xD8E26: `l_36` and `l_48` are zeroed, `l_36` then marks the 3x3 squares whose
  // `[0x9CB4]` byte has bit 0x08, and `l_12` is the square's bit 0x10. The translation does not
  // state that grid, and the three reach only `g_CFA0` and the terrain callees `0xDA0AE` and
  // `0xDA7F3`, so the marks are not computed.
  const int64_t l_36[9]={0};                                                   // 131:0xD8D52
  const int64_t l_48[9]={0};                                                   // 131:0xD8D69
  int64_t l_12=DOS_VALUE_NOT_MODELLED;
#if BUILD == CP160 || BUILD == COM1
  // CP 1.60's neighbourhood pass (160:0xD8D4E..0xD8F0D) classifies each of the nine squares around
  // the combat square by the predicates below and marks `l_36` and `l_48` from the `[0x9CB4]` grid
  // and their grid words, which the translation does not state; the marks reach only the terrain
  // callees, as in 1.31, and the neighbours' classes only a centre of class 8. `l_14` is the
  // centre's class, the predicates tested `> 0` in 1.31's order.
  int64_t l_14=0;                                                              // 160:0xD8DE9
  if(FUN_ED62B(g,x,y,layer)>0)l_14=6;                                          // 160:0xD8E2E, 0xD8E37
  else if(FUN_ED8B7(g,x,y,layer)>0)l_14=2;                                     // 160:0xD8E3C, 0xD8E45
  else if(FUN_ED904(g,x,y,layer)>0)l_14=4;                                     // 160:0xD8E4A, 0xD8E53
  else if(FUN_ED95D(g,x,y,layer)>0)l_14=3;                                     // 160:0xD8E58, 0xD8E61
  else if(FUN_EDA0F(g,x,y,layer)>0)l_14=7;                                     // 160:0xD8E66, 0xD8E6F
  else if(FUN_EDA5A(g,x,y,layer)>0)l_14=1;                                     // 160:0xD8E74, 0xD8E7D
  else if(FUN_ECC94(g,x,y,layer)>0)l_14=8;                                     // 160:0xD8E80, 0xD8E89
  else if(FUN_ED9BC(g,x,y,layer)>0)l_14=5;                                     // 160:0xD8E8E, 0xD8E97
  if(l_14>7)NOT_PORTED("FUN_D89F0's class-8 centre, which takes the neighbours' most frequent "
    "class (160:0xD8EBC..0xD8EDC)");
  // 160:0xD8EE3..0xD8F08: `g_706E`, `g_2914` and `g_2916` from the layer and `l_14`; not made.
  // 160:0xD8F10..0xD8F1F, 1.31's `l_0C == 6` override, is unreachable.
#elif BUILD == MOM131
  int64_t l_14=0;                                                              // 131:0xD8E2B
  if(FUN_ED62B(g,x,y,layer)==1){                                               // 131:0xD8E30, 0xD8E42
    l_14=6;                                                                    // 131:0xD8E44
  }else if(FUN_ED8B7(g,x,y,layer)==1){                                         // 131:0xD8E4C, 0xD8E5E
    l_14=2;                                                                    // 131:0xD8E60
  }else if(FUN_ED904(g,x,y,layer)==1){                                         // 131:0xD8E68, 0xD8E7A
    l_14=4;                                                                    // 131:0xD8E7C; g_706E = 0 not made
  }else if(FUN_ED95D(g,x,y,layer)==1){                                         // 131:0xD8E8A, 0xD8E9C
    l_14=3;                                                                    // 131:0xD8E9E; g_706E = 0 not made
  }else if(FUN_EDA0F(g,x,y,layer)==1                                           // 131:0xD8EAB, 0xD8EBD
           ||FUN_EDA5A(g,x,y,layer)==1){                                       // 131:0xD8EBF, 0xD8ED1
    l_14=1;                                                                    // 131:0xD8ED3
  }else if(FUN_ECC94(g,x,y,layer)==1){                                         // 131:0xD8EDA, 0xD8EEC
    l_14=1;                                                                    // 131:0xD8EEE
  }else if(FUN_ED9BC(g,x,y,layer)==1){                                         // 131:0xD8EF5, 0xD8F07
    l_14=5;                                                                    // 131:0xD8F09
  }else{
    l_14=0;                                                                    // 131:0xD8F10
  }
  if(l_0C==6)l_14=6;                                                           // 131:0xD8F15, 0xD8F1B
#endif
  // 131:0xD8F20..0xD8F26: `g_706E = 1` on layer 1; not made.
  // 131:0xD8F2C..0xD8F5F: the generator state is saved and seeded from the square; not modelled.
  // 131:0xD8F66, 0xD8F6C: an opaque call (FUN_F2710).
#if BUILD == MOM131
  int build_layout=D->g_709C==0;                                               // 131:0xD8F73, 0xD8F78
#elif BUILD == CP160 || BUILD == COM1
  int build_layout=1;                                                          // `jne` NOPped, 160:0xD8F78
#endif
  if(build_layout){
    FUN_D8FC8(g,l_0C,l_10,l_36,l_12,l_14,l_48,l_16,                            // 131:0xD8F7A, 0xD8FA4
      D->g_D382,D->g_D380,l_1A,l_0E,l_1C);
  }
  PUT(D,g_D152,0,CAUSE_INITIAL,0xD8FAA);
  // 131:0xD8FB0..0xD8FB6: the generator state is restored.
  // 131:0xD8FBD: an opaque call (FUN_F2840).
}

// FUN_D8FC8(arg06 .. arg1C) -- combat.c, section F426: the walls and the layout. Parameters are
// named by frame offset, as the reconstruction names them.
static void FUN_D8FC8(EngineState *g,int64_t arg06,int64_t arg08,const int64_t *arg0A,
  int64_t arg0C,int64_t arg0E,const int64_t *arg10,int64_t arg12,int64_t arg14,int64_t arg16,
  int64_t arg18,int64_t arg1A,int64_t arg1C){
  ROUTINE();
  (void)arg0A;(void)arg0C;(void)arg10;(void)arg12;(void)arg14;(void)arg16;
  Rec_battlefield *bf=&g->battlefield;
  // 131:0xD8FD0: the slot count `+0x14F4 = 0`; not made.
#if BUILD == CP160 || BUILD == COM1
  // The near helper 0xD96BB, called at 160:0xD8FD4, also clears `walled`.
  PUT(bf,walled,0,CAUSE_INITIAL,0xD96C2);
#endif
  for(int64_t row=0;row<=3;row++){                                             // 131:0xD8FDB, 0xD9003
    for(int64_t col=0;col<=3;col++){                                           // 131:0xD8FDF, 0xD8FFD
      PUT_AT(bf,walls,wall_index(row,col),0,CAUSE_INITIAL,0xD8FE3);
    }
  }
  // 131:0xD9008: the generator state is saved; not modelled.
  // The switch is unsigned (131:0xD9013, 0xD9016): a negative index or one above 14 takes no
  // case. Each case stores a code to `+0x14F2`, which is made only in CoM 1, whose preparation
  // pass reads it (com1:0x6C594).
  switch(arg06){
#if BUILD == CP160 || BUILD == COM1
    case 1:                                                                    // 160:0xD9033
#if BUILD == COM1
      PUT(bf,unknown_14F2,1,CAUSE_COMBAT_SETUP,0xD9033);
#endif
      // Case 1 stores its code and joins case 2's walls (`jmp 0xD9253`, 160:0xD903E).
      ASSERT_ASSIGNED(arg18,"FUN_D8FC8 case 1's arg18 (0xD89F0's l_1A)");
      goto walls;
#endif
    case 2:                                                                    // 131:0xD9041
#if BUILD == COM1
      PUT(bf,unknown_14F2,2,CAUSE_COMBAT_SETUP,0xD9041);
#endif
      // The slot list `+0x14F4..+0x1555` (131:0xD904C..0xD9242) is not made: its cells come from
      // generator draws, and `arg08` and `arg1A` are read only by it.
      ASSERT_ASSIGNED(arg1A,"FUN_D8FC8 case 2's arg1A (0xD89F0's l_0E)");
      ASSERT_ASSIGNED(arg08,"FUN_D8FC8 case 2's arg08 (0xD89F0's l_10)");
      ASSERT_ASSIGNED(arg18,"FUN_D8FC8 case 2's arg18 (0xD89F0's l_1A)");
#if BUILD == CP160 || BUILD == COM1
    walls:
#endif
      PUT(bf,walled,arg18,CAUSE_CITY_WALLS,0xD9253);
      if(arg18==1){                                                            // 131:0xD925F
        for(int64_t row=0;row<=3;row++){                                       // 131:0xD9265, 0xD928D
          for(int64_t col=0;col<=3;col++){                                     // 131:0xD9269, 0xD9287
            PUT_AT(bf,walls,wall_index(row,col),1,CAUSE_CITY_WALLS,0xD926D);
          }
        }
        PUT_AT(bf,walls,wall_index(1,1),0,CAUSE_CITY_WALLS,0xD9292);
        PUT_AT(bf,walls,wall_index(2,1),0,CAUSE_CITY_WALLS,0xD929D);
        PUT_AT(bf,walls,wall_index(1,2),0,CAUSE_CITY_WALLS,0xD92A8);
        PUT_AT(bf,walls,wall_index(2,2),0,CAUSE_CITY_WALLS,0xD92B3);
      }
      break;                                                                   // 131:0xD92BE
    case 3:                                                                    // 131:0xD92C1
#if BUILD == COM1
      PUT(bf,unknown_14F2,3,CAUSE_COMBAT_SETUP,0xD92C1);
#endif
      // The slot list (131:0xD92CC..0xD94DD) is not made, as in case 2.
      ASSERT_ASSIGNED(arg1A,"FUN_D8FC8 case 3's arg1A (0xD89F0's l_0E)");
      ASSERT_ASSIGNED(arg08,"FUN_D8FC8 case 3's arg08 (0xD89F0's l_10)");
      ASSERT_ASSIGNED(arg18,"FUN_D8FC8 case 3's arg18 (0xD89F0's l_1A)");
      PUT(bf,walled,arg18,CAUSE_CITY_WALLS,0xD94EE);
      if(arg18==1){                                                            // 131:0xD94FA
        for(int64_t row=0;row<=3;row++){                                       // 131:0xD9500, 0xD9528
          for(int64_t col=0;col<=3;col++){                                     // 131:0xD9504, 0xD9522
            PUT_AT(bf,walls,wall_index(row,col),1,CAUSE_CITY_WALLS,0xD9508);
          }
        }
        PUT_AT(bf,walls,wall_index(1,1),0,CAUSE_CITY_WALLS,0xD952D);
        PUT_AT(bf,walls,wall_index(2,1),0,CAUSE_CITY_WALLS,0xD9538);
        PUT_AT(bf,walls,wall_index(1,2),0,CAUSE_CITY_WALLS,0xD9543);
        PUT_AT(bf,walls,wall_index(2,2),0,CAUSE_CITY_WALLS,0xD954E);
      }
      break;                                                                   // 131:0xD9559
    default:
      // Case 0 (131:0xD9025) stores only its code, as does case 1 in 1.31 (131:0xD9033).
      if(arg06!=0)NOT_PORTED_VALUE("FUN_D8FC8 battlefield kind %d: its case is not ported",arg06);
#if BUILD == COM1
      PUT(bf,unknown_14F2,0,CAUSE_COMBAT_SETUP,0xD9025);
#endif
      break;
  }
  // 131:0xD95D4..0xD95DA: the generator state is restored.
  // 131:0xD95E1..0xD9608: the `+0x1324` grid is cleared; not made.
  if(arg1C&0x0001){                                                            // 131:0xD960A
    PUT(bf,wall_of_fire,1,CAUSE_WALL_OF_FIRE,0xD9611);
  }else{
    PUT(bf,wall_of_fire,0,CAUSE_INITIAL,0xD961E);
  }
  if(arg1C&0x0002){                                                            // 131:0xD9629
    PUT(bf,wall_of_darkness,1,CAUSE_WALL_OF_DARKNESS,0xD9630);
  }else{
    PUT(bf,wall_of_darkness,0,CAUSE_INITIAL,0xD963D);
  }
  // 131:0xD9648: `g_CFA0 = arg0C`; not made.
  // 131:0xD964E..0xD97F0: the `+0x56A` grid is cleared and, on terrain kind 0, the `+0x39C` grid
  // is filled with 4 and `+0x56A` marked from `arg14` and `arg16`; on the other kinds `+0x39C`
  // is cleared (131:0xD97F9). Not made (above).
  if(arg0E!=0){                                                                // 131:0xD9677
    // 131:0xD9822..0xD9863: the cluster counts, read only by the two `0xDB7D5` calls.
    // Opaque calls: FUN_DB7D5 twice (131:0xD987F, 0xD9895), FUN_DA7F3 where `arg0E` is 1
    // (131:0xD989B, 0xD98A6), FUN_DA0AE (131:0xD98B2), FUN_DAAB6 (131:0xD98BC) and FUN_DA9E1
    // (131:0xD98C2).
  }
  // 131:0xD98CA: an opaque call (FUN_DAC50).
  // 131:0xD98D6: `0xDB3C8` fills the cost grids; not made (above).
  // 131:0xD98DB..0xD9908: `+0xE70 = 0` and `+0x10CA = 0` on both arms; not made.
  // 131:0xD98DB: where `arg0E` is not 0, opaque calls of FUN_D994E (131:0xD9917) and FUN_D9D83
  // (131:0xD9924).
}

// FUN_6B110(p6, p8, pA, pC, pE, p10, p12) -- combat.c, section F399: the combat routine from its
// entry to the end of its combat-start passes (131:0x6B3E8). The loop body is read only in F399
// and is not ported: the click happens in its first iteration.
static void FUN_6B110(EngineState *g,int64_t p6,int64_t p8,const int64_t *pA,int64_t pC,
                      int64_t pE,int64_t p10,int64_t p12){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  PUT(D,g_C8B0,0,CAUSE_COMBAT_SETUP,0x6B118);
  PUT(D,g_C408,0,CAUSE_COMBAT_SETUP,0x6B11E);
  if(D->g_9284==1&&p8!=5)PUT(D,g_C408,1,CAUSE_COMBAT_SETUP,0x6B131);
  // 131:0x6B142..0x6B19B: screen, palette and sound setup (0x22515, 0x1E9D3, 0x6E38, 0x1278A,
  // 0xB9E0, 0x225C1; 0x8211 when g_9284 == 1), opaque calls; 131:0x6B1A3, the battlefield
  // allocation (FUN_F2B08), an opaque call.
  FUN_7AB77(g);                                                                // 131:0x6B1A8
  PUT(D,g_C480,pE,CAUSE_COMBAT_SETUP,0x6B1B0);
  PUT(D,g_C47E,p10,CAUSE_COMBAT_SETUP,0x6B1B6);
  PUT(D,g_C47C,p12,CAUSE_COMBAT_SETUP,0x6B1BC);
  PUT(D,_combat_attacker_player,p6,CAUSE_COMBAT_SETUP,0x6B1C2);
  PUT(D,_combat_defender_player,p8,CAUSE_COMBAT_SETUP,0x6B1C8);
  // 131:0x6B1CB: an opaque call (FUN_3A681).
  FUN_D89F0(g,pE,p10,p12);                                                     // 131:0x6B1D0..0x6B1D9
#if BUILD == MOM131
  int64_t l_32=FUN_75D93(g,pC,pA);                                             // 131:0x6B1E1..0x6B1EE
  PUT(D,g_C520,FUN_9E8C0(g,pE,p10,p12,0),CAUSE_COMBAT_SETUP,0x6B22F);
#elif BUILD == CP160 || BUILD == COM1
  // The classifier runs before the loader, which reads `g_C520` (160:0x761C8).
  PUT(D,g_C520,FUN_9E8C0(g,pE,p10,p12,0),CAUSE_COMBAT_SETUP,0x6B1F5);         // 160:0x6B1E1..0x6B1ED
  int64_t l_32=FUN_75D93(g,pC,pA);                                             // 160:0x6B1F8..0x6B205
#endif
  // 131:0x6B232: an opaque call (FUN_744A0).
  FUN_7A46B(g);                                                                // 131:0x6B237
  PUT(D,g_C51C,0,CAUSE_COMBAT_SETUP,0x6B242);
  Calc_Battlefield_Bonuses(g,D->g_C520);                                       // 131:0x6B256..0x6B25A
  // 131:0x6B260..0x6B337: music, screen and figure setup, opaque calls.
  FUN_6D18C(g,D->_combat_attacker_player==D->g_BD8C
    ?0:(int64_t)D->_combat_total_unit_count-l_32);                             // 131:0x6B33C..0x6B350
  PUT(D,g_C432,0,CAUSE_COMBAT_SETUP,0x6B383);
  FUN_6C5C7(g);                                                                // 131:0x6B389
  FUN_6D18C(g,D->_combat_attacker_player==D->g_BD8C
    ?0:(int64_t)D->_combat_total_unit_count-l_32);                             // 131:0x6B394..0x6B3A8
  PUT(D,g_C430,0,CAUSE_COMBAT_SETUP,0x6B3CA);
  if(D->_combat_defender_player==D->g_C434){                                   // 131:0x6B3D0..0x6B3D7
    FUN_7464F(g,D->_combat_defender_player);                                   // 131:0x6B3D9..0x6B3DD
#if BUILD == MOM131
    FUN_6C5C7(g);                                                              // 131:0x6B3E3
#endif
    // CP 1.60 runs no second pass (`nop; jmp 0x6B3E8`, 160:0x6B3E3..0x6B3E7).
    PUT(D,g_C430,1,CAUSE_COMBAT_SETUP,0x6B3E8);
  }
  // Preparation ends here, and retains its stat calls even when a later matchup cannot
  // participate (CLAUDE.md, *Architecture*). From 131:0x6B3EE the routine reads the pair: the
  // end-of-combat test (`0x7B750`), the active-unit select (`0x7A80A` or `0x6D18C`,
  // 131:0x6B407..0x6B422), and the redraw and grid fill (131:0x6B428..0x6B44B). The native
  // click's admission derives the end-of-combat test and the redraw's and the fill's
  // clicked-cell result on its stated squares (native/click_admission.c), and card A's unit
  // makes the click (CLAUDE.md, *Rulings*).
}
