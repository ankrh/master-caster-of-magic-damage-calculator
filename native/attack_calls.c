// Attack calls: the plan seed, the BU_ProcessAttack call descriptors, Fear, Wall of Fire and the click context.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
// Initial compact-plan state and record-only attack flags. The output has 13
// words per side: damage[3], front, current figures, extra hits, hits, cap,
// first strike, negate first strike, haste, black sleep, ranged haste repeat.
// The final flag is meaningful only on the attacking side of a ranged click.
enum { PS_DAMAGE_0, PS_DAMAGE_1, PS_DAMAGE_2, PS_FRONT, PS_CUR_FIGS,
  PS_EXTRA, PS_HITS, PS_MAX_FIGS, PS_ATTACK_ATTRIBUTES, PS_ABILITIES,
  PS_EFFECTS, PS_MANA, PS_AMMO, PS_ATTRIBS, PS_FIELD_COUNT };
static int32_t ps_result[26];
__attribute__((export_name("plan_seed_field_count")))
int32_t plan_seed_field_count(void){return PS_FIELD_COUNT;}
__attribute__((export_name("plan_seed_result_ptr")))
int32_t plan_seed_result_ptr(void){return (int32_t)(uintptr_t)ps_result;}
__attribute__((export_name("plan_seed_pair")))
int32_t plan_seed_pair(int32_t a,int32_t b,int32_t context,int32_t map_ptr,
                       int32_t ranged){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
  int32_t units[2]={a,b};
  for(int side=0;side<2;side++){
    int32_t unit=units[side],*out=&ps_result[side*13];
    for(int i=0;i<7;i++)out[i]=cq_value(unit,context,indexes,i);
    int max=cq_value(unit,context,indexes,PS_MAX_FIGS);
    int hits=out[6];
    int damage=(out[0]&255)+(out[1]&255)+(out[2]&255);
    out[7]=max*hits-damage;
    int attributes=cq_value(unit,context,indexes,PS_ATTACK_ATTRIBUTES);
    int abilities=cq_value(unit,context,indexes,PS_ABILITIES);
    int effects=cq_value(unit,context,indexes,PS_EFFECTS);
    int mana=cq_value(unit,context,indexes,PS_MANA);
    int ammo=cq_value(unit,context,indexes,PS_AMMO);
    int attribs=cq_value(unit,context,indexes,PS_ATTRIBS);
    out[8]=!!(attributes&0x0002);
    out[9]=!!(abilities&0x8000);
    out[10]=!!(effects&0x0800);
    out[11]=!!(effects&0x0040);
    out[12]=side==0&&ranged&&out[10]&&
      ((attribs&0x6000)?((mana&255)>6):(ammo>1));
  }
  return 0;
}

// One BU_ProcessAttack call before the special attack and rider continuations.
// Input mode 0 is melee; 1 is the shared thrown/breath/gaze channel; 2 is ranged.
// Result words: exit, mode, counterattack, figures, strength, to-hit, block,
// defense, attack flags, channel flags, ranged type, realm, immunity mask.
enum { BC_FIGURES, BC_TOHIT, BC_RANGED_TOHIT, BC_MELEE_TOHIT,
  BC_RANGED, BC_MELEE, BC_TOBLOCK, BC_SUPPRESSION, BC_ATTACK_FLAGS,
  BC_RANGED_FLAGS, BC_MELEE_FLAGS, BC_RANGED_TYPE, BC_WEAPON_PLUS,
  BC_ABILITIES, BC_ATTRIBS, BC_EFFECTS, BC_MOVE_FLAGS, BC_DEFENSE,
  BC_RACE, BC_UNIT_ENCHANTMENTS, BC_ENCHANTMENTS, BC_ITEM_ENCHANTMENTS,
  BC_WALLED, BC_CITY_WALLS, BC_WALL_0, BC_FIELD_COUNT=BC_WALL_0+16 };
static int32_t bc_result[13];
__attribute__((export_name("base_call_field_count")))
int32_t base_call_field_count(void){return BC_FIELD_COUNT;}
static int bc_realm(int type,int race){
  if(type==0)return race<15?-1:race==15?5:race-16;
  switch(type){
    case 10:case 11:case 20:case 21:case 22:case 100:return -1;
    case 30:case 31:case 33:case 36:case 101:case 102:case 104:return 2;
    case 32:return 1;
    case 34:case 35:case 37:case 38:case 103:return 0;
    case 105:return 4;
    default:return -1;
  }
}
static int bc_defense(int32_t defender,int32_t context,const int32_t *indexes,
                      int type,int immunities,int flags,int realm){
#define B(field) cq_value(defender,context,indexes,field)
  int attribs=B(BC_ATTRIBS),ench=B(BC_ENCHANTMENTS)|B(BC_UNIT_ENCHANTMENTS)
    |B(BC_ITEM_ENCHANTMENTS);
  int defense=B(BC_DEFENSE),special=0;
  if(immunities&attribs&8)immunities^=8;
  if(immunities&8)return 0;
  if((B(BC_ABILITIES)&2)&&type!=0)defense+=2;
  if((attribs&immunities)&&type!=0)special=2;
  if(immunities&attribs&0x100)special=1;
  if((attribs&0x20)&&realm>-1&&type!=0)special=2;
  if(realm==2||realm==4){
    if(ench&0x02000000)defense+=3;
    if((B(BC_UNIT_ENCHANTMENTS)|B(BC_ENCHANTMENTS))&0x40000000){
      if(type!=0)special=2;
    }
  }
  if((realm==2||realm==0)&&type!=0){
    if(ench&0x400)defense+=10;
    else if(ench&0x200)defense+=3;
  }
  if(flags&1)defense/=2;
  if(special==1&&defense<10)defense=10;
  return special==2?50:defense;
#undef B
}
__attribute__((export_name("base_call_pair")))
int32_t base_call_pair(int32_t attacker,int32_t defender,int32_t context,
                       int32_t map_ptr,int32_t mode,int32_t counter,
                       int32_t ax,int32_t ay,int32_t dx,int32_t dy){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
#define A(field) cq_value(attacker,context,indexes,field)
#define D(field) cq_value(defender,context,indexes,field)
  for(int i=0;i<13;i++)bc_result[i]=0;
  bc_result[1]=mode;bc_result[2]=counter;bc_result[3]=A(BC_FIGURES);
  if(bc_result[3]<=0){bc_result[0]=1;return 0;}
  int type=A(BC_RANGED_TYPE),flags=A(BC_ATTACK_FLAGS),channel=0;
  int strength,tohit=A(BC_TOHIT),block=D(BC_TOBLOCK),immunities=0,realm;
  if(flags&0x40)immunities|=8;
  if(mode>0){
    channel=A(BC_RANGED_FLAGS);flags|=channel;strength=A(BC_RANGED);
    realm=bc_realm(type,A(BC_RACE));
    if(type==102)flags|=1;
    if(type==104)flags|=0x10;
    if(channel&0x40)immunities|=8;
    if(type/10==2)immunities|=4;
    if(type==101)immunities|=1;
    if(type/10==3)immunities|=0x20;
    if((type/10<3||type/10==100)&&A(BC_WEAPON_PLUS)==0)immunities|=0x100;
    if(mode==2){
      if(type<=0||type>=100)strength=0;
      else{
        tohit+=A(BC_RANGED_TOHIT);
        if(type/10!=3){
          int dist=cq_max(cq_abs(ax-dx),cq_abs(ay-dy));
          int penalty=dist/3;
          if((A(BC_ABILITIES)&0x100)&&penalty>0)penalty=1;
          tohit-=penalty;
        }
      }
    }
  }else{
    channel=A(BC_MELEE_FLAGS);flags|=channel;
    strength=A(BC_MELEE);tohit+=A(BC_MELEE_TOHIT)-block;
    realm=bc_realm(0,A(BC_RACE));type=0;
    if(A(BC_WEAPON_PLUS)==0)immunities|=0x100;
    if(channel&0x40)immunities|=8;
  }
  int defender_ench=D(BC_UNIT_ENCHANTMENTS)|D(BC_ENCHANTMENTS)|D(BC_ITEM_ENCHANTMENTS);
  if(((defender_ench&0x8000)||((uint32_t)D(BC_ABILITIES)&0x40))
      &&!(A(BC_ATTRIBS)&8))tohit--;
  if(counter)tohit-=A(BC_SUPPRESSION)/2;
  if((D(BC_MOVE_FLAGS)&8)&&mode==0&&!(A(BC_MOVE_FLAGS)&8)
      &&!counter&&A(BC_RANGED_TYPE)<100){bc_result[0]=2;return 0;}
  if(D(BC_EFFECTS)&0x40)flags|=0x10;
  bc_result[4]=strength;bc_result[5]=tohit;bc_result[6]=block;
  bc_result[8]=flags;bc_result[9]=channel;bc_result[10]=type;
  bc_result[11]=realm;bc_result[12]=immunities;
  if(strength<=0){bc_result[0]=3;return 0;}
  int defense=bc_defense(defender,context,indexes,type,immunities,flags,realm);
  if(flags&0x4000)bc_result[6]--;
  if(cq_inside(dx,dy)&&!cq_inside(ax,ay)&&D(BC_WALLED)){
    int wall=0;
    if(D(BC_CITY_WALLS)!=1&&!(dx>=6&&dx<=7&&dy>=11&&dy<=12))
      wall=D(BC_WALL_0+(dy-10)*4+dx-5)==1;
    defense+=wall?3:1;
  }
  bc_result[7]=defense;
  return 0;
#undef A
#undef D
}

// Supplemental BU_ProcessAttack descriptor. The first 13 words are the base
// call; the remaining words encode spell, gaze and per-figure continuations.
// Masks keep placement distinct from a zero-probability resistance roll.
enum { SC_ATTRIBS2=BC_FIELD_COUNT, SC_SPEC, SC_POISON, SC_RESIST,
  SC_MUTATIONS, SC_CHARMED, SC_ATTACK_PLAYER, SC_DEFEND_PLAYER,
  SC_BLUR_ATTACKER, SC_BLUR_DEFENDER, SC_HEAL_DAMAGE_0,
  SC_HEAL_DAMAGE_1, SC_HEAL_DAMAGE_2, SC_HEAL_FRONT,
  SC_HEAL_FIGURES, SC_HEAL_EXTRA, SC_HEAL_HITS, SC_HEAL_MAX,
  SC_FIELD_COUNT };
enum { SC_WORDS=39 };
static int32_t sc_result[SC_WORDS];
// Phase projection uses numerators over Random(10)'s 512 equiprobable words.
// This boundary is deliberately separate from the traced JavaScript click.
enum { PH_WORDS=35 };
static int32_t ph_result[PH_WORDS];
static int ph_chance(int threshold,int greater){
  int count=0;
  for(int face=1;face<=10;face++)if(greater?face>threshold:face>=threshold)
    count+=(512-face)/10+1;
  return count;
}
static int ph_fail(int resistance,int modifier){
  return ph_chance(resistance+modifier,1);
}
__attribute__((export_name("phase_call_result_ptr")))
int32_t phase_call_result_ptr(void){return (int32_t)(uintptr_t)ph_result;}
__attribute__((export_name("phase_call_word_count")))
int32_t phase_call_word_count(void){return PH_WORDS;}
__attribute__((export_name("special_call_field_count")))
int32_t special_call_field_count(void){return SC_FIELD_COUNT;}
__attribute__((export_name("special_call_result_ptr")))
int32_t special_call_result_ptr(void){return (int32_t)(uintptr_t)sc_result;}
static int sc_resistance(int32_t defender,int32_t context,const int32_t *indexes,
                         int realm){
  int ench=cq_value(defender,context,indexes,BC_UNIT_ENCHANTMENTS)
    |cq_value(defender,context,indexes,BC_ENCHANTMENTS)
    |cq_value(defender,context,indexes,BC_ITEM_ENCHANTMENTS);
  int attribs=cq_value(defender,context,indexes,BC_ATTRIBS);
  int resistance=cq_value(defender,context,indexes,SC_RESIST);
  if(cq_value(defender,context,indexes,SC_CHARMED))resistance+=30;
  if((attribs&0x20)&&realm>=0)resistance+=30;
  if((ench&0x40000000)&&(realm==2||realm==4))resistance+=30;
  if(realm==2||realm==0){
    if(ench&0x400)resistance+=10;
    else if(ench&0x200)resistance+=3;
  }
  if((ench&0x02000000)&&(realm==2||realm==4))resistance+=3;
  if((ench&0x40000)&&realm>=0)resistance+=5;
  return resistance;
}
__attribute__((export_name("special_call_pair")))
int32_t special_call_pair(int32_t attacker,int32_t defender,int32_t context,
                          int32_t map_ptr,int32_t mode,int32_t counter,
                          int32_t ax,int32_t ay,int32_t dx,int32_t dy){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
#define SA(field) cq_value(attacker,context,indexes,field)
#define SD(field) cq_value(defender,context,indexes,field)
  for(int i=0;i<SC_WORDS;i++)sc_result[i]=0;
  base_call_pair(attacker,defender,context,map_ptr,mode,counter,ax,ay,dx,dy);
  for(int i=0;i<13;i++)sc_result[i]=bc_result[i];
  if(bc_result[0]==1||bc_result[0]==2)return 0;
  int da=SD(BC_ATTRIBS),flags=bc_result[8],channel=bc_result[9],type=bc_result[10];
  int dench=SD(BC_UNIT_ENCHANTMENTS)|SD(BC_ENCHANTMENTS)|SD(BC_ITEM_ENCHANTMENTS);
  int spec=SA(SC_SPEC);if(spec<0)spec=-spec;
  // Fireball is called before the gaze loops and before the strength abort.
  if(!(da&0x20)&&(SA(SC_ATTRIBS2)&8)){
    sc_result[13]=1;
    if(dench&0x40000000)sc_result[14]=1;
    else{
      sc_result[15]=bc_defense(defender,context,indexes,0x26,0x21,0x1000,2);
      sc_result[16]=SD(BC_TOBLOCK);
      sc_result[17]=!!(SD(BC_EFFECTS)&0x40);
      sc_result[18]=!!(dench&0x80000000u);
      sc_result[37]=0x3000|(sc_result[17]?0x10:0);
      sc_result[38]=4;
    }
  }
  if(!(da&0x20)){
    if((type==103||type==104)&&!(da&2))sc_result[19]|=1;
    if((type==104||type==105)&&!(da&0x40))sc_result[19]|=2;
  }
  sc_result[20]=-spec;
  sc_result[29]=sc_resistance(defender,context,indexes,0);
  sc_result[30]=sc_resistance(defender,context,indexes,4);
  sc_result[31]=sc_resistance(defender,context,indexes,3);
  sc_result[32]=sc_resistance(defender,context,indexes,2);
  sc_result[33]=sc_resistance(defender,context,indexes,-1);
  if(bc_result[0]==3)return 0;
  if(!(da&0x20)){
    if((flags&0x800)&&(SD(BC_RACE)==0x12||SD(BC_RACE)==0x14)){
      sc_result[21]|=1;sc_result[22]=-4-((SD(SC_MUTATIONS)&0x20)?5:0);
    }
    if((flags&0x80)&&!(da&2)){
      sc_result[21]|=2;sc_result[23]=-spec-((channel&0x80)?1:0);
    }
    if((flags&0x200)&&!(da&0x40)){
      sc_result[21]|=4;sc_result[24]=-spec-((channel&0x200)?3:0);
    }
    if((flags&8)&&!(da&0x40)){
      sc_result[21]|=8;sc_result[25]=-spec;sc_result[36]=1;
    }
    if(flags&0x20)sc_result[21]|=16;
  }
  if((SA(BC_ATTACK_FLAGS)&4)&&!(da&0x80))sc_result[21]|=32;
  sc_result[26]=(flags&0x10)?((channel&0x10)?bc_result[4]/2:bc_result[4]):-1;
  sc_result[27]=((SA(BC_ABILITIES)&0x80)&&!(da&0x20))?1:0;
  sc_result[28]=(sc_result[21]&32)?SA(SC_POISON):0;
  sc_result[34]=!!(dench&0x80000000u);
  int controller=SD(CQ_CONTROLLER);
  int blur=(controller==SD(SC_ATTACK_PLAYER)&&SD(SC_BLUR_ATTACKER)>0)
    ||(controller==SD(SC_DEFEND_PLAYER)&&SD(SC_BLUR_DEFENDER)>0);
  sc_result[35]=blur&&!(da&8);
#undef SA
#undef SD
  return 0;
}

// Projection of the published BU_ProcessAttack descriptor into the probabilities
// and gates consumed by the compact phase builder. Null life-steal values use -1.
__attribute__((export_name("phase_call_pair")))
int32_t phase_call_pair(int32_t attacker,int32_t defender,int32_t context,
                        int32_t map_ptr,int32_t mode,int32_t counter,
                        int32_t ax,int32_t ay,int32_t dx,int32_t dy){
  special_call_pair(attacker,defender,context,map_ptr,mode,counter,ax,ay,dx,dy);
  for(int i=0;i<PH_WORDS;i++)ph_result[i]=0;
  ph_result[14]=ph_result[15]=-1;
  const int32_t *s=sc_result;
  int delivers=s[0]==0;
  ph_result[0]=delivers;
  ph_result[1]=delivers?(s[26]>=0?s[26]:s[4]):0;
  ph_result[2]=delivers?(ph_chance(8-s[5],0)
    +(8-s[5]>10?51:0)):0;
  ph_result[3]=delivers?ph_chance(8-s[6],0):0;
  ph_result[4]=delivers?(s[7]>0?s[7]:0):0;
  ph_result[5]=delivers&&s[26]>=0;
  ph_result[6]=delivers?s[27]:0;
  ph_result[7]=(delivers&&(s[21]&32))?s[27]:0;
  ph_result[8]=delivers?s[28]:0;
  if(delivers){
    int mask=s[21];
    ph_result[9]=(mask&32)?ph_fail(s[33],0):0;
    ph_result[10]=(mask&2)?ph_fail(s[29],s[23]):0;
    ph_result[11]=(mask&4)?ph_fail(s[30],s[24]):0;
    ph_result[12]=(mask&1)?ph_fail(s[31],s[22]):0;
    ph_result[13]=(mask&16)?ph_fail(s[32],0):0;
    if(mask&8){
      ph_result[15]=s[30];
      if(s[30]+s[25]<10)ph_result[14]=s[25];
    }
    ph_result[16]=mask;
    ph_result[17]=s[34];
    ph_result[18]=s[35]?ph_chance(10,0):0;
  }
  int type=s[10];
  ph_result[19]=(type==103||type==104?1:0)|(type==104||type==105?2:0);
  ph_result[20]=s[19];
  ph_result[21]=(delivers&&(s[19]&1))?ph_fail(s[29],s[20]):0;
  ph_result[22]=(delivers&&(s[19]&2))?ph_fail(s[30],s[20]):0;
  ph_result[23]=s[13];
  ph_result[24]=s[14];
  if(s[13]&&!s[14]){
    ph_result[25]=s[38];ph_result[26]=s[37];
    ph_result[27]=s[15];ph_result[28]=s[16];
    ph_result[29]=s[17];ph_result[30]=s[18];
  }
  ph_result[31]=delivers&&s[36];
  // Area damage uses Fireball's fixed hit chance and the spell's own block
  // roll. The enclosing attack's strength exit suppresses Immolation booking.
  ph_result[32]=s[13]&&!s[14]&&delivers&&!s[17]?ph_chance(8,0):0;
  ph_result[33]=s[13]&&!s[14]&&delivers&&!s[17]?ph_chance(8-s[16],0):0;
  ph_result[34]=s[13]&&!s[14]&&delivers;
  return 0;
}

// BU_AttackTarget calls BU_CauseFear in both directions on melee exchanges.
// Per side: source has Fear, roll reaches target, effective Death resistance.
static int32_t sc_fear[6];
__attribute__((export_name("special_fear_result_ptr")))
int32_t special_fear_result_ptr(void){return (int32_t)(uintptr_t)sc_fear;}
__attribute__((export_name("special_fear_pair")))
int32_t special_fear_pair(int32_t a,int32_t b,int32_t context,int32_t map_ptr,
                          int32_t ranged){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
  int32_t units[2]={a,b};
  for(int side=0;side<2;side++){
    int32_t source=units[side],target=units[1-side],*out=&sc_fear[side*3];
    for(int i=0;i<3;i++)out[i]=0;
    if(ranged)continue;
    int ench=cq_value(source,context,indexes,BC_UNIT_ENCHANTMENTS)
      |cq_value(source,context,indexes,BC_ENCHANTMENTS)
      |cq_value(source,context,indexes,BC_ITEM_ENCHANTMENTS);
    out[0]=!!((cq_value(source,context,indexes,SC_ATTRIBS2)&0x20)||(ench&8));
    out[1]=out[0]&&!(cq_value(target,context,indexes,BC_ATTRIBS)&0x40);
    if(out[1])out[2]=sc_resistance(target,context,indexes,4);
  }
  return 0;
}
static int32_t ph_fear[4];
__attribute__((export_name("phase_fear_result_ptr")))
int32_t phase_fear_result_ptr(void){return (int32_t)(uintptr_t)ph_fear;}
__attribute__((export_name("phase_fear_pair")))
int32_t phase_fear_pair(int32_t a,int32_t b,int32_t context,int32_t map_ptr,
                        int32_t ranged){
  special_fear_pair(a,b,context,map_ptr,ranged);
  ph_fear[0]=sc_fear[0];ph_fear[1]=sc_fear[3];
  ph_fear[2]=sc_fear[1]?ph_fail(sc_fear[2],0):0;
  ph_fear[3]=sc_fear[4]?ph_fail(sc_fear[5],0):0;
  return 0;
}

// Check_Wall_Of_Fire_Attack's Fireball continuation. Presence is the native
// click's wall-crossing gate; the spell then applies its own immunity gates.
static int32_t sc_wall[8];
static int32_t ph_wall[12];
__attribute__((export_name("phase_wall_result_ptr")))
int32_t phase_wall_result_ptr(void){return (int32_t)(uintptr_t)ph_wall;}
__attribute__((export_name("phase_wall_word_count")))
int32_t phase_wall_word_count(void){return 12;}
__attribute__((export_name("special_wall_result_ptr")))
int32_t special_wall_result_ptr(void){return (int32_t)(uintptr_t)sc_wall;}
__attribute__((export_name("special_wall_pair")))
int32_t special_wall_pair(int32_t attacker,int32_t context,int32_t click_map_ptr,
                          int32_t special_map_ptr){
  for(int i=0;i<8;i++)sc_wall[i]=0;
  if(cq_match[0]!=0||cq_match[2]||!(cq_match[11]&2))return 0;
  sc_wall[0]=1;
  const int32_t *indexes=(const int32_t *)(uintptr_t)special_map_ptr;
  int ench=cq_value(attacker,context,indexes,BC_UNIT_ENCHANTMENTS)
    |cq_value(attacker,context,indexes,BC_ENCHANTMENTS)
    |cq_value(attacker,context,indexes,BC_ITEM_ENCHANTMENTS);
  if(ench&0x40000000){sc_wall[1]=1;return 0;}
  if(cq_value(attacker,context,indexes,BC_ATTRIBS)&0x20){sc_wall[1]=2;return 0;}
  sc_wall[2]=5;
  sc_wall[3]=0x3000|((cq_value(attacker,context,indexes,BC_EFFECTS)&0x40)?0x10:0);
  sc_wall[4]=bc_defense(attacker,context,indexes,0x26,0x21,0x1000,2);
  sc_wall[5]=cq_value(attacker,context,indexes,BC_TOBLOCK);
  sc_wall[6]=!!(ench&0x80000000u);
  sc_wall[7]=!!(sc_wall[3]&0x10);
  (void)click_map_ptr;
  return 0;
}

__attribute__((export_name("phase_wall_pair")))
int32_t phase_wall_pair(int32_t attacker,int32_t context,int32_t click_map_ptr,
                        int32_t special_map_ptr){
  special_wall_pair(attacker,context,click_map_ptr,special_map_ptr);
  for(int i=0;i<8;i++)ph_wall[i]=sc_wall[i];
  ph_wall[8]=sc_wall[0]&&!sc_wall[1];
  ph_wall[9]=ph_wall[8]&&!sc_wall[7]?ph_chance(8,0):0;
  ph_wall[10]=ph_wall[8]&&!sc_wall[7]?ph_chance(8-sc_wall[5],0):0;
  ph_wall[11]=sc_wall[0]; // Wall of Fire applies damage to the attacker's record.
  return 0;
}

// Five fixed slots: A ranged, A shared, B shared, A melee, B melee.
// The low five bits mark calls reached by BU_AttackTarget for the admitted click.
static int32_t bc_match[1+5*13];
__attribute__((export_name("base_match_result_ptr")))
int32_t base_match_result_ptr(void){return (int32_t)(uintptr_t)bc_match;}
__attribute__((export_name("base_match_calls")))
int32_t base_match_calls(int32_t a,int32_t b,int32_t context,
                         int32_t click_map_ptr,int32_t base_map_ptr){
  for(int i=0;i<1+5*13;i++)bc_match[i]=0;
  if(admit_match_pair(a,b,context,click_map_ptr))return -1;
  if(cq_match[0]!=0||(cq_match[11]&1))return 0;
  int ax=cq_match[12],ay=cq_match[13],bx=cq_match[14],by=cq_match[15];
  const int32_t *indexes=(const int32_t *)(uintptr_t)base_map_ptr;
  int slots[5][6]={{a,b,2,0,ax,ay},{a,b,1,0,ax,ay},
    {b,a,1,1,bx,by},{a,b,0,0,ax,ay},{b,a,0,1,bx,by}};
  if(cq_match[2])bc_match[0]=1;
  else{
    if(cq_value(a,context,indexes,BC_RANGED_TYPE)>=100)bc_match[0]|=2;
    if(!(cq_value(b,context,indexes,BC_EFFECTS)&0x40)
       &&cq_value(b,context,indexes,BC_RANGED_TYPE)>=103)bc_match[0]|=4;
    bc_match[0]|=24;
  }
  for(int slot=0;slot<5;slot++)if(bc_match[0]&(1<<slot)){
    int32_t *s=slots[slot];
    int dx=slot==2||slot==4?ax:bx,dy=slot==2||slot==4?ay:by;
    base_call_pair(s[0],s[1],context,base_map_ptr,s[2],s[3],s[4],s[5],dx,dy);
    for(int i=0;i<13;i++)bc_match[1+slot*13+i]=bc_result[i];
  }
  return 0;
}

// The healing source is the independently prepared unit snapshot, not the
// opponent-mutated click record. Its complete packed row remains addressable
// through the ABI; these eight words are the record inputs read by the native
// healing transition. The following words project click-local phase gates.
static int32_t ph_state[32];
__attribute__((export_name("phase_state_result_ptr")))
int32_t phase_state_result_ptr(void){return (int32_t)(uintptr_t)ph_state;}
__attribute__((export_name("phase_state_word_count")))
int32_t phase_state_word_count(void){return 32;}
__attribute__((export_name("phase_state_pair")))
int32_t phase_state_pair(int32_t a,int32_t b,int32_t context,
                         int32_t click_map_ptr,int32_t special_map_ptr,
                         int32_t seed_map_ptr){
  for(int i=0;i<32;i++)ph_state[i]=0;
  for(int i=18;i<=22;i++)ph_state[i]=-1;
  const int32_t *indexes=(const int32_t *)(uintptr_t)special_map_ptr;
  int32_t units[2]={a,b};
  for(int side=0;side<2;side++)for(int field=0;field<8;field++)
    ph_state[side*8+field]=cq_value(units[side],context,indexes,
      SC_HEAL_DAMAGE_0+field);
  if(base_match_calls(a,b,context,click_map_ptr,special_map_ptr))return -1;
  int ranged=cq_match[2];
  plan_seed_pair(a,b,context,seed_map_ptr,ranged);
  ph_state[23]=!ranged&&ps_result[8]&&!ps_result[13+9];
  ph_state[24]=ps_result[10];ph_state[25]=ps_result[13+10];
  ph_state[26]=ps_result[12];
  ph_state[27]=ps_result[11];ph_state[28]=ps_result[13+11];
  int mask=bc_match[0];
  int ax=cq_match[12],ay=cq_match[13],bx=cq_match[14],by=cq_match[15];
  int slots[5][8]={{a,b,2,0,ax,ay,bx,by},{a,b,1,0,ax,ay,bx,by},
    {b,a,1,1,bx,by,ax,ay},{a,b,0,0,ax,ay,bx,by},
    {b,a,0,1,bx,by,ax,ay}};
  for(int slot=0;slot<5;slot++)if(mask&(1<<slot)){
    int *s=slots[slot];
    phase_call_pair(s[0],s[1],context,special_map_ptr,s[2],s[3],
      s[4],s[5],s[6],s[7]);
    int side=slot==2||slot==4;
    if(ph_result[31]){
      ph_state[16+side]=1;
      if(sc_result[30]+sc_result[25]<10)
        ph_state[18+slot]=sc_result[30]+sc_result[25];
    }
    if(slot==1||slot==2){
      int type=sc_result[10],sleep=ph_state[27+side];
      if(slot==1)ph_state[29]=!ranged&&type>=100&&type<=102
        &&ph_result[1]>0&&!sleep;
      if(type>=103){
        int strength=ph_result[0]
          ?(type==104?sc_result[26]:sc_result[4]):0;
        ph_state[30+side]=!sleep&&(ph_result[19]||strength>0);
      }
    }
  }
  return 0;
}

// One untraced snapshot owns the complete native click admission and the
// phase inputs. Offsets are checked by the JavaScript ABI before decoding.
enum { CTX_WORDS=17+4+12+32+5*PH_WORDS+5*SC_WORDS+26+6 };
static int32_t ctx_result[CTX_WORDS];
__attribute__((export_name("click_context_word_count")))
int32_t click_context_word_count(void){return CTX_WORDS;}
__attribute__((export_name("click_context_result_ptr")))
int32_t click_context_result_ptr(void){return (int32_t)(uintptr_t)ctx_result;}
__attribute__((export_name("click_context_pair")))
int32_t click_context_pair(int32_t a,int32_t b,int32_t context,
                           int32_t click_map_ptr,int32_t special_map_ptr,
                           int32_t seed_map_ptr){
  for(int i=0;i<CTX_WORDS;i++)ctx_result[i]=0;
  if(phase_state_pair(a,b,context,click_map_ptr,special_map_ptr,seed_map_ptr))
    return -1;
  for(int i=0;i<17;i++)ctx_result[i]=cq_match[i];
  for(int i=0;i<32;i++)ctx_result[33+i]=ph_state[i];
  for(int i=0;i<26;i++)ctx_result[435+i]=ps_result[i];
  int mask=bc_match[0];
  if(mask){
    phase_fear_pair(a,b,context,special_map_ptr,cq_match[2]);
    for(int i=0;i<4;i++)ctx_result[17+i]=ph_fear[i];
    for(int i=0;i<6;i++)ctx_result[461+i]=sc_fear[i];
  }
  phase_wall_pair(a,context,click_map_ptr,special_map_ptr);
  for(int i=0;i<12;i++)ctx_result[21+i]=ph_wall[i];
  int ax=cq_match[12],ay=cq_match[13],bx=cq_match[14],by=cq_match[15];
  int slots[5][8]={{a,b,2,0,ax,ay,bx,by},{a,b,1,0,ax,ay,bx,by},
    {b,a,1,1,bx,by,ax,ay},{a,b,0,0,ax,ay,bx,by},
    {b,a,0,1,bx,by,ax,ay}};
  for(int slot=0;slot<5;slot++)if(mask&(1<<slot)){
    int *s=slots[slot];
    phase_call_pair(s[0],s[1],context,special_map_ptr,s[2],s[3],
      s[4],s[5],s[6],s[7]);
    for(int i=0;i<PH_WORDS;i++)ctx_result[65+slot*PH_WORDS+i]=ph_result[i];
    for(int i=0;i<SC_WORDS;i++)
      ctx_result[65+5*PH_WORDS+slot*SC_WORDS+i]=sc_result[i];
  }
  return mask;
}
