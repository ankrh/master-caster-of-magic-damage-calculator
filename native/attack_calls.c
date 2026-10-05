// Attack calls: BU_AttackTarget for the admitted click, its BU_ProcessAttack calls, its Fear and
// Wall of Fire continuations and the record tests it makes, each ported up to its rolls as
// Calculator/dos_attack.js ports them. The JavaScript BU_AttackTarget is dosAttackParameters
// (Calculator/dos_run.js); the functions here carry the routines' names.
// Part of the matrix module; included by native/matrix.c, not compiled alone.

// Seed-table fields, in the order of DOS_NATIVE_PLAN_FIELDS (dos_matrix_native_abi.js).
enum { PS_DAMAGE_0, PS_DAMAGE_1, PS_DAMAGE_2, PS_FRONT, PS_CUR_FIGS,
  PS_EXTRA, PS_HITS, PS_MAX_FIGS, PS_ATTACK_ATTRIBUTES, PS_ABILITIES,
  PS_EFFECTS, PS_MANA, PS_AMMO, PS_ATTRIBS, PS_FIELD_COUNT };
__attribute__((export_name("plan_seed_field_count")))
int32_t plan_seed_field_count(void){return PS_FIELD_COUNT;}

// Call-table fields, in the order of DOS_NATIVE_SPECIAL_CALL_FIELDS: the base attack-call
// fields, then the special-attack and healing-source ones.
enum { BC_FIGURES, BC_TOHIT, BC_RANGED_TOHIT, BC_MELEE_TOHIT,
  BC_RANGED, BC_MELEE, BC_TOBLOCK, BC_SUPPRESSION, BC_ATTACK_FLAGS,
  BC_RANGED_FLAGS, BC_MELEE_FLAGS, BC_RANGED_TYPE, BC_WEAPON_PLUS,
  BC_ABILITIES, BC_ATTRIBS, BC_EFFECTS, BC_MOVE_FLAGS, BC_DEFENSE,
  BC_RACE, BC_UNIT_ENCHANTMENTS, BC_ENCHANTMENTS, BC_ITEM_ENCHANTMENTS,
  BC_WALLED, BC_CITY_WALLS, BC_WALL_0, BC_FIELD_COUNT=BC_WALL_0+16 };
enum { SC_ATTRIBS2=BC_FIELD_COUNT, SC_SPEC, SC_POISON, SC_RESIST,
  SC_MUTATIONS, SC_CHARMED, SC_ATTACK_PLAYER, SC_DEFEND_PLAYER,
  SC_BLUR_ATTACKER, SC_BLUR_DEFENDER, SC_HEAL_DAMAGE_0,
  SC_HEAL_DAMAGE_1, SC_HEAL_DAMAGE_2, SC_HEAL_FRONT,
  SC_HEAL_FIGURES, SC_HEAL_EXTRA, SC_HEAL_HITS, SC_HEAL_MAX,
  SC_FIELD_COUNT };
__attribute__((export_name("special_call_field_count")))
int32_t special_call_field_count(void){return SC_FIELD_COUNT;}
static const CityWallFields CALL_CITY_WALL_FIELDS={BC_WALLED,BC_CITY_WALLS,BC_WALL_0};

enum { AM_MELEE, AM_THROWN_OR_BREATH, AM_RANGED };
// The spell-book realms (sbr_*) the resistance and defense routines take.
enum { SBR_NONE=-1, SBR_NATURE, SBR_SORCERY, SBR_CHAOS, SBR_LIFE, SBR_DEATH, SBR_ARCANE };
// BU_ProcessAttack's early returns.
enum { ATTACK_EXIT_NONE, ATTACK_EXIT_FIGURES, ATTACK_EXIT_FLYING_DEFENDER,
  ATTACK_EXIT_STRENGTH };
// Apply_Battle_Unit_Damage_From_Spell's early returns.
enum { SPELL_EXIT_NONE, SPELL_EXIT_RIGHTEOUSNESS, SPELL_EXIT_MAGIC_IMMUNITY };
// Fireball, the spell Immolation and Wall of Fire cast: its ranged-type key, immunities and
// attributes (Area), and the two callers' strength overrides.
enum { FIREBALL_RANGED_TYPE=0x26, FIREBALL_IMMUNITIES=0x21, FIREBALL_ATTRIBUTES=0x1000,
  IMMOLATION_STRENGTH=4, WALL_OF_FIRE_STRENGTH=5 };

static int32_t merged_enchantments(const MatrixInput *in,int32_t unit){
  return call_read(in,unit,BC_UNIT_ENCHANTMENTS)|call_read(in,unit,BC_ENCHANTMENTS)
    |call_read(in,unit,BC_ITEM_ENCHANTMENTS);
}

// Battle_Unit_Attack_Magic_Realm (combat.c:2714; 131:0x9A7A9..0x9A848). Key 0 is the melee
// channel, which takes the realm from the race.
static int Battle_Unit_Attack_Magic_Realm(int type,int race){
  if(type==0)return race<15?SBR_NONE:race==15?SBR_ARCANE:race-16;
  switch(type){
    case 10:case 11:case 20:case 21:case 22:case 100:return SBR_NONE;
    case 30:case 31:case 33:case 36:case 101:case 102:case 104:return SBR_CHAOS;
    case 32:return SBR_SORCERY;
    case 34:case 35:case 37:case 38:case 103:return SBR_NATURE;
    case 105:return SBR_DEATH;
    default:return SBR_NONE;
  }
}
// Battle_Unit_Attack_Immunities (combat.c:2661; 131:0x99157..0x9928B).
static int Battle_Unit_Attack_Immunities(const MatrixInput *in,int32_t attacker,int mode){
  int type=call_read(in,attacker,BC_RANGED_TYPE),immunities=0;
  if(call_read(in,attacker,BC_ATTACK_FLAGS)&0x40)immunities|=8;
  if(mode>AM_MELEE){
    if(call_read(in,attacker,BC_RANGED_FLAGS)&0x40)immunities|=8;
    if(type/10==2)immunities|=4;
    if(type==101)immunities|=1;
    if(type/10==3)immunities|=0x20;
    if((type/10<3||type/10==100)&&call_read(in,attacker,BC_WEAPON_PLUS)==0)immunities|=0x100;
  }else{
    if(call_read(in,attacker,BC_WEAPON_PLUS)==0)immunities|=0x100;
    if(call_read(in,attacker,BC_MELEE_FLAGS)&0x40)immunities|=8;
  }
  return immunities;
}
// Battle_Unit_Defense_Special (combat.c:2841; 131:0x9A592..0x9A79D).
static int Battle_Unit_Defense_Special(const MatrixInput *in,int32_t defender,int type,
                                       int immunities,int flags,int realm){
  int attribs=call_read(in,defender,BC_ATTRIBS),ench=merged_enchantments(in,defender);
  int defense=call_read(in,defender,BC_DEFENSE),special=0;
  if(immunities&attribs&8)immunities^=8;
  if(immunities&8)return 0;
  if((call_read(in,defender,BC_ABILITIES)&2)&&type!=0)defense+=2;
  if((attribs&immunities)&&type!=0)special=2;
  if(immunities&attribs&0x100)special=1;
  if((attribs&0x20)&&realm>SBR_NONE&&type!=0)special=2;
  if(realm==SBR_CHAOS||realm==SBR_DEATH){
    if(ench&0x02000000)defense+=3;
    if((call_read(in,defender,BC_UNIT_ENCHANTMENTS)|call_read(in,defender,BC_ENCHANTMENTS))
        &0x40000000){
      if(type!=0)special=2;
    }
  }
  if((realm==SBR_CHAOS||realm==SBR_NATURE)&&type!=0){
    if(ench&0x400)defense+=10;
    else if(ench&0x200)defense+=3;
  }
  if(flags&1)defense/=2;
  if(special==1&&defense<10)defense=10;
  return special==2?50:defense;
}
// Combat_Effective_Resistance (combat.c:2585; 131:0x9903C..0x99146).
static int Combat_Effective_Resistance(const MatrixInput *in,int32_t target,int realm){
  int ench=merged_enchantments(in,target);
  int attribs=call_read(in,target,BC_ATTRIBS);
  int resistance=call_read(in,target,SC_RESIST);
  if(call_read(in,target,SC_CHARMED))resistance+=30;
  if((attribs&0x20)&&realm>=SBR_NATURE)resistance+=30;
  if((ench&0x40000000)&&(realm==SBR_CHAOS||realm==SBR_DEATH))resistance+=30;
  if(realm==SBR_CHAOS||realm==SBR_NATURE){
    if(ench&0x400)resistance+=10;
    else if(ench&0x200)resistance+=3;
  }
  if((ench&0x02000000)&&(realm==SBR_CHAOS||realm==SBR_DEATH))resistance+=3;
  if((ench&0x40000)&&realm>=SBR_NATURE)resistance+=5;
  return resistance;
}

// One resistance roll a call reaches: its save modifier and the target's effective resistance.
typedef struct { int32_t reached,save_modifier,resistance; } ResistanceRoll;
static ResistanceRoll resistance_roll(const MatrixInput *in,int32_t target,int modifier,
                                      int realm){
  return (ResistanceRoll){1,modifier,Combat_Effective_Resistance(in,target,realm)};
}

// A Fireball call of Apply_Battle_Unit_Damage_From_Spell, up to its rolls: whether it is made,
// its early return, and otherwise its strength, the defense and To Block of the target's rolls,
// whether its damage is automatic, and Invulnerability's 2 after each defense roll.
typedef struct {
  int32_t called,exit,strength,defense,to_block,automatic,invulnerability;
} SpellCall;
// Apply_Battle_Unit_Damage_From_Spell (combat.c:3167) casting Fireball, a Chaos spell.
static SpellCall Apply_Battle_Unit_Damage_From_Spell(const MatrixInput *in,int32_t target,
                                                     int strength){
  SpellCall call={.called=1};
  int ench=merged_enchantments(in,target);
  if(ench&0x40000000){call.exit=SPELL_EXIT_RIGHTEOUSNESS;return call;}         // 131:0x870FE
  if(call_read(in,target,BC_ATTRIBS)&0x20){call.exit=SPELL_EXIT_MAGIC_IMMUNITY;return call;} // 131:0x87113
  int flags=FIREBALL_ATTRIBUTES;
  call.to_block=call_read(in,target,BC_TOBLOCK);                              // 131:0x87144..0x87156
  call.strength=strength;                                                      // 131:0x8717E
  call.defense=Battle_Unit_Defense_Special(in,target,FIREBALL_RANGED_TYPE,
    FIREBALL_IMMUNITIES,flags,SBR_CHAOS);                                      // 131:0x871BB
  flags|=0x2000;                                                               // 131:0x871E2
  if(call_read(in,target,BC_EFFECTS)&0x40)flags|=0x10;                         // 131:0x87214
  call.automatic=!!(flags&0x10);
  call.invulnerability=!!(ench&0x80000000u);
  return call;
}

// One BU_ProcessAttack call up to its rolls. On an early return only what the routine made
// before it is stated.
typedef struct {
  int32_t exit;
  int32_t attack_strength,to_hit,defender_to_block,defense_special,attack_ranged_type;
  SpellCall immolation;
  ResistanceRoll stoning_gaze,death_gaze;
  ResistanceRoll dispel_evil,stoning_touch,death_touch,life_steal,destruction,poison;
  int32_t poison_strength;
  int32_t automatic_damage;      // -1 when the damage is not automatic
  int32_t conventional_kind,invulnerability,blur;
} AttackCall;
// BU_ProcessAttack (combat.c:4870) of `attacker` on `defender` from `at` to `to`.
static AttackCall BU_ProcessAttack(const MatrixInput *in,int32_t attacker,int32_t defender,
                                   int mode,int counter,Square at,Square to){
  AttackCall call={0};
  if(call_read(in,attacker,BC_FIGURES)<=0){call.exit=ATTACK_EXIT_FIGURES;return call;} // 131:0x99A89
  int type=call_read(in,attacker,BC_RANGED_TYPE),flags=call_read(in,attacker,BC_ATTACK_FLAGS);
  int channel,strength,realm;
  int tohit=call_read(in,attacker,BC_TOHIT),block=call_read(in,defender,BC_TOBLOCK);
  int immunities=Battle_Unit_Attack_Immunities(in,attacker,mode);
  if(mode>AM_MELEE){                                                           // 131:0x99ACA
    channel=call_read(in,attacker,BC_RANGED_FLAGS);flags|=channel;
    strength=call_read(in,attacker,BC_RANGED);
    realm=Battle_Unit_Attack_Magic_Realm(type,call_read(in,attacker,BC_RACE));
    if(type==102)flags|=1;
    if(type==104)flags|=0x10;
    if(mode==AM_RANGED){
      if(!Battle_Unit_Has_Ranged_Attack(type))strength=0;                      // 131:0x99BE1
      else{
        tohit+=call_read(in,attacker,BC_RANGED_TOHIT);
        if(type/10!=3){
          int penalty=Range_To_Battle_Unit(at,to)/3;
          if((call_read(in,attacker,BC_ABILITIES)&0x100)&&penalty>0)penalty=1;
          tohit-=penalty;
        }
      }
    }
  }else{
    channel=call_read(in,attacker,BC_MELEE_FLAGS);flags|=channel;
    strength=call_read(in,attacker,BC_MELEE);
    tohit+=call_read(in,attacker,BC_MELEE_TOHIT)-block;
    realm=Battle_Unit_Attack_Magic_Realm(0,call_read(in,attacker,BC_RACE));type=0; // 131:0x99C66
  }
  int dench=merged_enchantments(in,defender);
  if(((dench&0x8000)||((uint32_t)call_read(in,defender,BC_ABILITIES)&0x40))
      &&!(call_read(in,attacker,BC_ATTRIBS)&8))tohit--;                        // 131:0x99CC4
  if(counter)tohit-=call_read(in,attacker,BC_SUPPRESSION)/2;
  if((call_read(in,defender,BC_MOVE_FLAGS)&8)&&mode==AM_MELEE
      &&!(call_read(in,attacker,BC_MOVE_FLAGS)&8)&&!counter
      &&call_read(in,attacker,BC_RANGED_TYPE)<100){
    call.exit=ATTACK_EXIT_FLYING_DEFENDER;return call;                         // 131:0x99D2F
  }
  call.attack_ranged_type=type;call.attack_strength=strength;call.to_hit=tohit;
  call.defender_to_block=block;
  int da=call_read(in,defender,BC_ATTRIBS);
  int spec=call_read(in,attacker,SC_SPEC);if(spec<0)spec=-spec;
  if(!(da&0x20)){                                                              // 131:0x99D3F..0x99D47
    if(call_read(in,attacker,SC_ATTRIBS2)&8)
      call.immolation=Apply_Battle_Unit_Damage_From_Spell(in,defender,
        IMMOLATION_STRENGTH);                                                  // 131:0x99D5E..0x99D70
    if((type==103||type==104)&&!(da&2))
      call.stoning_gaze=resistance_roll(in,defender,-spec,SBR_NATURE);
    if((type==104||type==105)&&!(da&0x40))
      call.death_gaze=resistance_roll(in,defender,-spec,SBR_DEATH);
  }
  if(call_read(in,defender,BC_EFFECTS)&0x40)flags|=0x10;                       // 131:0x99EBD..0x99ECB
  if(strength<=0){call.exit=ATTACK_EXIT_STRENGTH;return call;}                 // 131:0x99ED4
  int defense=Battle_Unit_Defense_Special(in,defender,type,immunities,flags,realm); // 131:0x99EEC
  if(flags&0x4000)call.defender_to_block--;                                    // 131:0x99EF6
  if(Battle_Unit_In_City_Wall_Box(to)&&!Battle_Unit_In_City_Wall_Box(at)
      &&call_read(in,defender,BC_WALLED))                                      // 131:0x99EFA..0x99F1A
    defense+=Combat_Grid_Cell_Has_City_Wall(in,in->call,CALL_CITY_WALL_FIELDS,
      defender,to)?3:1;                                                        // 131:0x99F49, 0x99F4F
  call.defense_special=defense;
  if(!(da&0x20)){                                                              // 131:0x99F67..0x99F6D
    if((flags&0x800)&&(call_read(in,defender,BC_RACE)==0x12
        ||call_read(in,defender,BC_RACE)==0x14))
      call.dispel_evil=resistance_roll(in,defender,
        -4-((call_read(in,defender,SC_MUTATIONS)&0x20)?5:0),SBR_LIFE);
    if((flags&0x80)&&!(da&2))
      call.stoning_touch=resistance_roll(in,defender,-spec-((channel&0x80)?1:0),SBR_NATURE);
    if((flags&0x200)&&!(da&0x40))
      call.death_touch=resistance_roll(in,defender,-spec-((channel&0x200)?3:0),SBR_DEATH);
    if((flags&8)&&!(da&0x40))
      call.life_steal=resistance_roll(in,defender,-spec,SBR_DEATH);
    if(flags&0x20)call.destruction=resistance_roll(in,defender,0,SBR_CHAOS);
  }
  call.conventional_kind=((call_read(in,attacker,BC_ABILITIES)&0x80)&&!(da&0x20))?1:0;
  call.automatic_damage=(flags&0x10)?((channel&0x10)?strength/2:strength):-1; // 131:0x9A1E6..0x9A1FE
  call.invulnerability=!!(dench&0x80000000u);
  // Blur (131:0x9A223..0x9A284). The side test reads call-table field 1, the defender's
  // tohit, where the JavaScript port reads its controller_idx.
  int32_t controller=call_read(in,defender,BC_TOHIT);
  int blur=(controller==call_read(in,defender,SC_ATTACK_PLAYER)
      &&call_read(in,defender,SC_BLUR_ATTACKER)>0)
    ||(controller==call_read(in,defender,SC_DEFEND_PLAYER)
      &&call_read(in,defender,SC_BLUR_DEFENDER)>0);
  call.blur=blur&&!(da&8);
  if((call_read(in,attacker,BC_ATTACK_FLAGS)&4)&&!(da&0x80)){                  // 131:0x9A2D8..0x9A303
    call.poison=resistance_roll(in,defender,0,SBR_NONE);
    call.poison_strength=call_read(in,attacker,SC_POISON);
  }
  return call;
}

// BU_CauseFear (combat.c:2800; 131:0x9BB63..0x9BC0E) up to its per-figure roll.
typedef struct { int32_t fears; ResistanceRoll roll; } CauseFear;
static CauseFear BU_CauseFear(const MatrixInput *in,int32_t source,int32_t target){
  CauseFear fear={0};
  fear.fears=!!((call_read(in,source,SC_ATTRIBS2)&0x20)||(merged_enchantments(in,source)&8));
  if(fear.fears&&!(call_read(in,target,BC_ATTRIBS)&0x40))
    fear.roll=resistance_roll(in,target,0,SBR_DEATH);
  return fear;
}

// Check_Wall_Of_Fire_Attack (combat.c:3198; 131:0x9EDB1..0x9EE6C) of the attacker on `from`
// targeting `target`: its Fireball call, or none where the routine returns first.
static SpellCall Check_Wall_Of_Fire_Attack(const MatrixInput *in,int32_t attacker,Square from,
                                           Square target){
  if(click_read(in,attacker,CQ_BATTLEFIELD_FIRE)<=0)return (SpellCall){0};
  if((uint32_t)click_read(in,attacker,CQ_MOVE_FLAGS)&0x98u)return (SpellCall){0};
  if(Battle_Unit_In_City_Wall_Box(from))return (SpellCall){0};
  if(!Battle_Unit_In_City_Wall_Box(target))return (SpellCall){0};
  return Apply_Battle_Unit_Damage_From_Spell(in,attacker,WALL_OF_FIRE_STRENGTH);
}

// One side's record at the click and the tests BU_AttackTarget makes on it (dosAttackParameters'
// sideParameters, dosHealRecordOf).
typedef struct {
  int32_t record[7];             // damage[3], front_figure_damage, Cur_Figures, Extra_Hits, hits
  int32_t max_figures;
  int32_t first_strike;          // 131:0x9969A
  int32_t negate_first_strike;   // 131:0x996B3
  int32_t haste;                 // 131:0x9935C, 0x9996C
  int32_t black_sleep;           // 131:0x9975E
  int32_t haste_ranged_repeat;
} AttackSide;
// BU_AttackTarget's MoM 1.31 Haste repeat gate on a ranged exchange (dosHasteRangedRepeat;
// 131:0x9935C..0x993F3), with battle unit 3's ranged type taken as not magic (CLAUDE.md,
// Rulings).
static int haste_ranged_repeat(const MatrixInput *in,int32_t unit){
  int attribs=seed_read(in,unit,PS_ATTRIBS);
  return (attribs&0x6000)?((seed_read(in,unit,PS_MANA)&255)>6):(seed_read(in,unit,PS_AMMO)>1);
}
static AttackSide attack_side(const MatrixInput *in,int32_t unit,int ranged_attacker){
  AttackSide side={0};
  for(int i=0;i<7;i++)side.record[i]=seed_read(in,unit,PS_DAMAGE_0+i);
  side.max_figures=seed_read(in,unit,PS_MAX_FIGS);
  side.first_strike=!!(seed_read(in,unit,PS_ATTACK_ATTRIBUTES)&0x0002);
  side.negate_first_strike=!!(seed_read(in,unit,PS_ABILITIES)&0x8000);
  int effects=seed_read(in,unit,PS_EFFECTS);
  side.haste=!!(effects&0x0800);
  side.black_sleep=!!(effects&0x0040);
  side.haste_ranged_repeat=ranged_attacker&&side.haste&&haste_ranged_repeat(in,unit);
  return side;
}

// BU_AttackTarget's distinct BU_ProcessAttack calls, in its order: the calling side, the attack
// mode and the counterattack flag. A Haste repeat or First Strike call repeats its slot's call.
enum { SLOT_A_RANGED, SLOT_A_SHARED, SLOT_B_SHARED, SLOT_A_MELEE, SLOT_B_MELEE,
  ATTACK_SLOT_COUNT };
static const struct { int source,mode,counterattack; } ATTACK_SLOTS[ATTACK_SLOT_COUNT]={
  {0,AM_RANGED,0},              // 131:0x99329, Haste 0x9944B
  {0,AM_THROWN_OR_BREATH,0},    // 131:0x994CA, Haste 0x99540
  {1,AM_THROWN_OR_BREATH,1},    // 131:0x99635
  {0,AM_MELEE,0},               // First Strike 131:0x9972A, 0x99939, Haste 0x9999D
  {1,AM_MELEE,1},               // 131:0x99823, Haste 0x99876
};
typedef struct {
  AttackSide side[2];
  int32_t made[ATTACK_SLOT_COUNT];
  AttackCall call[ATTACK_SLOT_COUNT];
  SpellCall wall_of_fire;
  // 1.31 calls BU_CauseFear(attacker, defender) at each of its sites (131:0x996CA, 0x997FB,
  // 0x998D6).
  CauseFear fear;
} AttackTarget;
static void attack_target_call(const MatrixInput *in,const int32_t unit[2],
                               const Square square[2],AttackTarget *t,int slot){
  int s=ATTACK_SLOTS[slot].source;
  t->made[slot]=1;
  t->call[slot]=BU_ProcessAttack(in,unit[s],unit[1-s],ATTACK_SLOTS[slot].mode,
    ATTACK_SLOTS[slot].counterattack,square[s],square[1-s]);
}
// BU_AttackTarget (combat.c:4454) for the admitted click of `a` on `b`. Its tests on the click
// are published in the admission's query flags. Returns 1 where its ranged gate refuses the
// attack, else 0 with the calls stated.
static int BU_AttackTarget(const MatrixInput *in,int32_t a,int32_t b,
                           ClickAdmission *admission,AttackTarget *t){
  *t=(AttackTarget){0};
  const int32_t unit[2]={a,b};
  CombatClick *click=&admission->click;
  if(click->ranged){                                                           // 131:0x992D9
    if(click_read(in,a,CQ_RANGED)<=0||click->ranged_check!=0){                 // 131:0x992EF, 0x992F9
      click->query_flags|=QUERY_RANGED_GATE;return 1;
    }
    attack_target_call(in,unit,admission->square,t,SLOT_A_RANGED);
  }else{
    if(call_read(in,a,BC_RANGED_TYPE)>=100)                                    // 131:0x99499
      attack_target_call(in,unit,admission->square,t,SLOT_A_SHARED);
    if(!(call_read(in,b,BC_EFFECTS)&0x40)&&call_read(in,b,BC_RANGED_TYPE)>=103) // 131:0x99574..0x99592
      attack_target_call(in,unit,admission->square,t,SLOT_B_SHARED);
    t->wall_of_fire=Check_Wall_Of_Fire_Attack(in,a,admission->square[0],
      click->target);                                                          // 131:0x99670
    if(t->wall_of_fire.called)click->query_flags|=QUERY_WALL_OF_FIRE;
    attack_target_call(in,unit,admission->square,t,SLOT_A_MELEE);
    attack_target_call(in,unit,admission->square,t,SLOT_B_MELEE);
    t->fear=BU_CauseFear(in,a,b);
  }
  for(int side=0;side<2;side++)
    t->side[side]=attack_side(in,unit[side],side==0&&click->ranged);
  return 0;
}
