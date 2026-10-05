// MoM 1.31 matrix admission, attack plan and exact frontier solver.
#include <stdint.h>
extern unsigned char __heap_base;
__attribute__((export_name("abi_heap_base")))
int32_t abi_heap_base(void){return (int32_t)(uintptr_t)&__heap_base;}

// ABI v1: count, bitmap-word count, presence, negative and null bitmaps, value words.
// High 32 return bits: 0 absent, 1 unsigned, 2 invalid, 3 signed, 4 null.
// Low 32 bits carry the value. A negative bitmap bit makes those bits signed.
static int64_t abi_read(int32_t pointer,int32_t index){
  uint32_t memory_bytes=(uint32_t)__builtin_wasm_memory_size(0)*65536u;
  if(pointer<0||(pointer&3)||index<0||(uint32_t)pointer>memory_bytes-8u)
    return (int64_t)2<<32;
  const uint32_t *row=(const uint32_t *)(uintptr_t)pointer;
  uint32_t count=row[0],bitmap_words=row[1];
  if(count>65536u||bitmap_words!=(count+31u)/32u||(uint32_t)index>=count)
    return (int64_t)2<<32;
  uint32_t bytes=(2u+bitmap_words*3u+count)*4u;
  if(bytes>memory_bytes-(uint32_t)pointer)return (int64_t)2<<32;
  uint32_t word=(uint32_t)index>>5,mask=1u<<((uint32_t)index&31u);
  if(!(row[2u+word]&mask))return 0;
  if(row[2u+bitmap_words*2u+word]&mask)return (int64_t)4<<32;
  uint32_t bits=row[2u+bitmap_words*3u+(uint32_t)index];
  uint32_t negative=(row[2u+bitmap_words+word]&mask)?1u:0u;
  return ((int64_t)(1u|negative<<1)<<32)|bits;
}
__attribute__((export_name("abi_unit_get")))
int64_t abi_unit_get(int32_t pointer,int32_t index){return abi_read(pointer,index);}
__attribute__((export_name("abi_context_get")))
int64_t abi_context_get(int32_t pointer,int32_t index){return abi_read(pointer,index);}

// MoM 1.31 click query. Field ordinals are supplied by
// dosNativeClickFields in dos_matrix_native_abi.js. Absent unit fields may be
// shared context words; the packed input holds prepared records.
enum { CQ_STATUS, CQ_CONTROLLER, CQ_MOVEMENT, CQ_RANGED_TYPE, CQ_RANGED,
  CQ_MELEE, CQ_MOVE_FLAGS, CQ_ABILITIES, CQ_ATTRIBS, CQ_EFFECTS,
  CQ_ENCHANTMENTS, CQ_ITEM_ENCHANTMENTS, CQ_UNIT_ENCHANTMENTS,
  CQ_ROW_MOVE_FLAGS, CQ_WALLED, CQ_DARKNESS, CQ_ATTACKER_PLAYER,
  CQ_DEFENDER_PLAYER, CQ_VISIBLE_PLAYER, CQ_WALL_0, CQ_RANGED_CHECK=35,
  CQ_RANGED_DIST, CQ_CITY_WALLS, CQ_WALL_OF_FIRE, CQ_WALL_OF_DARKNESS,
  CQ_HEAVENLY_LIGHT, CQ_CLOUD_OF_SHADOW, CQ_REALM_WARD, CQ_SPELL_WARD,
  CQ_POSITION_A, CQ_POSITION_B, CQ_UNIT_TYPE, CQ_SPECIAL_TYPE,
  CQ_ENTRY_UNKNOWN_12, CQ_ENTRY_MOVE_FLAGS, CQ_ENTRY_ABILITIES,
  CQ_ENTRY_ENCHANTMENTS, CQ_ENTRY_UNIT_TYPE, CQ_CONFUSION_STATE,
  CQ_COMBAT_TURNS, CQ_BATTLEFIELD_FIRE, CQ_FIELD_COUNT };
static int32_t cq_result[12];
__attribute__((export_name("admit_click_field_count")))
int32_t admit_click_field_count(void){return CQ_FIELD_COUNT;}
__attribute__((export_name("admit_click_result_ptr")))
int32_t admit_click_result_ptr(void){return (int32_t)(uintptr_t)cq_result;}
static int32_t cq_value(int32_t unit,int32_t context,const int32_t *indexes,int field){
  int32_t ui=indexes[2*field],ci=indexes[2*field+1];
  int64_t v=ui>=0?abi_read(unit,ui):0;
  if((v>>32)==0 && ci>=0)v=abi_read(context,ci);
  return (v>>32)==3?(int32_t)v:(v>>32)==1?(int32_t)(uint32_t)v:0;
}
#define Q(side,field) cq_value(side,context,indexes,field)
static int cq_abs(int v){return v<0?-v:v;}
static int cq_inside(int x,int y){return x>=5&&x<=8&&y>=10&&y<=13;}
static int cq_wall(int unit,int context,const int32_t *indexes,int x,int y){
  if(!Q(unit,CQ_WALLED)||!cq_inside(x,y))return 0;
  if(Q(unit,CQ_CITY_WALLS)==1)return 0; // damaged walls are written before square search
  if(x>=6&&x<=7&&y>=11&&y<=12)return 0;
  return Q(unit,CQ_WALL_0+(y-10)*4+x-5)==1;
}
static int cq_flying(int unit,int context,const int32_t *indexes){
  uint32_t ench=(uint32_t)Q(unit,CQ_ENCHANTMENTS)|(uint32_t)Q(unit,CQ_UNIT_ENCHANTMENTS);
  int flying=(ench&0x00030000u)||((uint32_t)Q(unit,CQ_ROW_MOVE_FLAGS)&8u)
    ||((uint32_t)Q(unit,CQ_MOVE_FLAGS)&8u);
  return flying&&!((uint32_t)Q(unit,CQ_EFFECTS)&0x0440u);
}
static int cq_ranged_class(int unit,int context,const int32_t *indexes){
  return Q(unit,CQ_RANGED_TYPE)/10;
}
static int cq_fires(int unit,int context,const int32_t *indexes){
  int kind=cq_ranged_class(unit,context,indexes);
  return kind>=1&&kind<=3;
}
static int cq_fire_burn(int unit,int context,const int32_t *indexes,
                        int ax,int ay,int bx,int by){
  return Q(unit,CQ_BATTLEFIELD_FIRE)>0
    &&!((uint32_t)Q(unit,CQ_MOVE_FLAGS)&0x98u)
    &&!cq_inside(ax,ay)&&cq_inside(bx,by);
}
// Result: [status (0 attack, 1 stopped, 2 wall, 3 refused), site code,
// ranged flag, ranged check, clicked cell, image A, image B, distance,
// attack target x/y, wall intact, query flags (ranged gate bit 0,
// Wall of Fire bit 1)]. Codes are
// native site discriminants.
__attribute__((export_name("admit_click_pair")))
int32_t admit_click_pair(int32_t a,int32_t b,int32_t context,int32_t map_ptr,
                         int32_t ax,int32_t ay,int32_t bx,int32_t by){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
  for(int i=0;i<12;i++)cq_result[i]=0;
  int distance=cq_abs(ax-bx)>cq_abs(ay-by)?cq_abs(ax-bx):cq_abs(ay-by);
  cq_result[7]=distance;
  int32_t sides[2]={a,b};
  int xs[2]={ax,bx},ys[2]={ay,by};
  for(int i=0;i<2;i++){
    int32_t u=sides[i],other=sides[1-i];
    int effect=Q(u,CQ_EFFECTS);
    int image=effect&0x0380?3:effect&0x40?1:0;
    uint32_t ench=(uint32_t)Q(u,CQ_ENCHANTMENTS)|(uint32_t)Q(u,CQ_UNIT_ENCHANTMENTS);
    if((ench&0x8000u)||((uint32_t)Q(u,CQ_ABILITIES)&0x40u)){
      int seen=Q(u,CQ_CONTROLLER)!=Q(other,CQ_CONTROLLER)
        &&Q(other,CQ_STATUS)==0
        &&(((uint32_t)Q(other,CQ_ATTRIBS)&8u)||distance<2);
      image=(seen||Q(u,CQ_CONTROLLER)==Q(u,CQ_VISIBLE_PLAYER))?4:5;
    }
    cq_result[5+i]=image;
  }
  int wall=cq_wall(a,context,indexes,bx,by);
  cq_result[10]=wall;
  int clicked=ax==bx&&ay==by?0:(Q(b,CQ_STATUS)==0&&cq_result[6]!=5?1:
    (Q(a,CQ_WALLED)&&Q(a,CQ_CONTROLLER)==Q(a,CQ_ATTACKER_PLAYER)
      &&((uint32_t)Q(a,CQ_ABILITIES)&8u)&&wall?99:-2));
  cq_result[4]=clicked;
  uint32_t ae=(uint32_t)Q(a,CQ_ENCHANTMENTS)|(uint32_t)Q(a,CQ_UNIT_ENCHANTMENTS)
    |(uint32_t)Q(a,CQ_ITEM_ENCHANTMENTS);
  uint32_t be=(uint32_t)Q(b,CQ_ENCHANTMENTS)|(uint32_t)Q(b,CQ_UNIT_ENCHANTMENTS)
    |(uint32_t)Q(b,CQ_ITEM_ENCHANTMENTS);
  int ranged_check=0;
  if(!((ae&0x00400000u)||((uint32_t)Q(a,CQ_ATTRIBS)&8u))
      &&((be&0x8000u)||((uint32_t)Q(b,CQ_ABILITIES)&0x40u)))ranged_check=1;
  if(Q(a,CQ_DARKNESS)&&!(ae&0x00400000u)
      &&cq_inside(bx,by)&&!cq_inside(ax,ay))ranged_check=2;
  cq_result[3]=ranged_check;
  if(clicked==-2){cq_result[0]=1;cq_result[1]=1;return 0;} // 6D3C1
  if(clicked==0){cq_result[0]=1;cq_result[1]=2;return 0;} // 6D1F3
  if(clicked!=99){
    if(Q(a,CQ_CONTROLLER)==Q(b,CQ_CONTROLLER)){
      cq_result[0]=1;cq_result[1]=2;return 0; // 6D1F3
    }
    if(Q(b,CQ_STATUS)!=0){cq_result[0]=1;cq_result[1]=3;return 0;} // 6D209
  }
  if(Q(a,CQ_MOVEMENT)<=0){cq_result[0]=1;cq_result[1]=4;return 0;} // 6D299
  int fires=cq_fires(a,context,indexes);
  if(clicked==99){
    if(distance>1&&!fires){cq_result[0]=1;cq_result[1]=5;return 0;} // 6D2ED
    cq_result[0]=2;
    cq_result[1]=((uint32_t)Q(a,CQ_ABILITIES)&8u)?
      (Q(a,CQ_CONTROLLER)==Q(a,CQ_DEFENDER_PLAYER)?18:(wall?20:19)):17;
    return 0;
  }
  if(!cq_flying(a,context,indexes)&&cq_flying(b,context,indexes)
      &&Q(a,CQ_RANGED_TYPE)<=0){cq_result[0]=1;cq_result[1]=6;return 0;} // 6D30F
  if(distance<=1&&Q(a,CQ_WALLED)&&cq_inside(bx,by)&&!cq_inside(ax,ay)
      &&!(bx==8&&by==12)&&wall
      &&!((uint32_t)Q(a,CQ_MOVE_FLAGS)&0x0098u)
      &&!((uint32_t)Q(a,CQ_ABILITIES)&0x0800u)&&!fires){
    cq_result[0]=1;cq_result[1]=7;return 0; // 6D36A
  }
  if(distance>1&&!fires){cq_result[0]=1;cq_result[1]=8;return 0;} // 6D3A9
  cq_result[8]=bx;cq_result[9]=by;
  int burn=cq_fire_burn(a,context,indexes,ax,ay,bx,by)?2:0;
  if(distance>1){
    if(ranged_check){cq_result[0]=3;cq_result[1]=9;return 0;} // 9ADD0
    cq_result[2]=1;cq_result[1]=10;
    cq_result[11]=Q(a,CQ_RANGED)<=0?1:0;
    return 0; // 9AE23
  }
  int strong=Q(a,CQ_RANGED)>Q(a,CQ_MELEE)/2;
  int conventional=Q(a,CQ_RANGED_TYPE)>0&&Q(a,CQ_RANGED_TYPE)<100;
  if(!strong){cq_result[1]=11;cq_result[11]=burn;return 0;} // 9AE55
  if(!conventional){cq_result[1]=12;cq_result[11]=burn;return 0;} // 9AE5C
  int kind=cq_ranged_class(a,context,indexes);
  if(kind==2&&((uint32_t)Q(b,CQ_ATTRIBS)&4u)){
    cq_result[1]=13;cq_result[11]=burn;return 0; // 9AE8E
  }
  if(kind==3&&((uint32_t)Q(b,CQ_ATTRIBS)&32u)){
    cq_result[1]=14;cq_result[11]=burn;return 0; // 9AEC0
  }
  if(ranged_check){cq_result[1]=15;cq_result[11]=burn;return 0;} // 9AEE1
  cq_result[2]=1;cq_result[1]=16;
  cq_result[11]=Q(a,CQ_RANGED)<=0?1:0;
  return 0; // 9AECF
}
#undef Q

typedef struct {int x0,y0,x1,y1;} cq_rect;
typedef struct {int ax,ay,bx,by;} cq_pair;
static int32_t cq_match[17];
__attribute__((export_name("admit_match_result_ptr")))
int32_t admit_match_result_ptr(void){return (int32_t)(uintptr_t)cq_match;}
static int cq_regions(int kind,cq_rect *r){
  if(kind==0){r[0]=(cq_rect){0,0,20,9};r[1]=(cq_rect){0,10,4,13};
    r[2]=(cq_rect){9,10,20,13};r[3]=(cq_rect){0,14,20,21};return 4;}
  if(kind==2){r[0]=(cq_rect){6,11,7,12};return 1;}
  int n=0;int walls[4][4]={{5,10,8,10},{5,13,8,13},{5,11,5,12},{8,11,8,12}};
  for(int i=0;i<4;i++){
    cq_rect q={walls[i][0],walls[i][1],walls[i][2],walls[i][3]};
    if(8<q.x0||8>q.x1||12<q.y0||12>q.y1){r[n++]=q;continue;}
    r[n++]=(cq_rect){8,12,8,12};
    cq_rect parts[4]={{q.x0,q.y0,q.x1,11},{q.x0,13,q.x1,q.y1},
      {q.x0,12,7,12},{9,12,q.x1,12}};
    for(int j=0;j<4;j++)if(parts[j].x0<=parts[j].x1&&parts[j].y0<=parts[j].y1)r[n++]=parts[j];
  }
  return n;
}
static int cq_max(int a,int b){return a>b?a:b;}
static int cq_min(int a,int b){return a<b?a:b;}
static int cq_axis(int amin,int amax,int bmin,int bmax,int distance,
                   int delta,int unconstrained,int *av,int *bv){
  if(!unconstrained){
    int b=cq_max(bmin,amin-delta);
    if(b>cq_min(bmax,amax-delta))return 0;
    *av=b+delta;*bv=b;return 1;
  }
  int b=cq_max(bmin,amin-distance);
  if(b>cq_min(bmax,amax+distance))return 0;
  *av=cq_max(amin,b-distance);*bv=b;return 1;
}
static int cq_pair_before(cq_pair p,cq_pair q){
  if(p.by!=q.by)return p.by<q.by;
  if(p.bx!=q.bx)return p.bx<q.bx;
  if(p.ay!=q.ay)return p.ay<q.ay;
  return p.ax<q.ax;
}
__attribute__((export_name("admit_match_pair")))
int32_t admit_match_pair(int32_t a,int32_t b,int32_t context,int32_t map_ptr){
  const int32_t *indexes=(const int32_t *)(uintptr_t)map_ptr;
  for(int i=0;i<17;i++)cq_match[i]=0;
  int distance=cq_value(a,context,indexes,CQ_RANGED_CHECK)
    ?cq_value(a,context,indexes,CQ_RANGED_DIST):1;
  int city=cq_value(a,context,indexes,CQ_CITY_WALLS)
    ||cq_value(a,context,indexes,CQ_WALL_OF_FIRE)
    ||cq_value(a,context,indexes,CQ_WALL_OF_DARKNESS)
    ||cq_value(a,context,indexes,CQ_HEAVENLY_LIGHT)
    ||cq_value(a,context,indexes,CQ_CLOUD_OF_SHADOW)
    ||cq_value(a,context,indexes,CQ_REALM_WARD)
    ||cq_value(a,context,indexes,CQ_SPELL_WARD);
  int water=((uint32_t)cq_value(a,context,indexes,CQ_ROW_MOVE_FLAGS)
    |(uint32_t)cq_value(b,context,indexes,CQ_ROW_MOVE_FLAGS))&2u;
  if(city&&water){cq_match[0]=5;cq_match[1]=21;return 0;}
  int special=cq_value(a,context,indexes,CQ_SPECIAL_TYPE);
  if(cq_value(a,context,indexes,CQ_UNIT_TYPE)==special
      ||cq_value(b,context,indexes,CQ_UNIT_TYPE)==special){
    int32_t u=cq_value(a,context,indexes,CQ_UNIT_TYPE)==special?a:b;
    cq_match[0]=5;
    cq_match[1]=cq_value(u,context,indexes,CQ_CONTROLLER)
      ==cq_value(a,context,indexes,CQ_ATTACKER_PLAYER)?22:25;
    return 0;
  }
  if(water){
    int32_t sides[2]={a,b};
    for(int i=0;i<2;i++){
      int32_t u=sides[i];
      int wind=((uint32_t)cq_value(u,context,indexes,CQ_ENTRY_ABILITIES)&0x1000u)
        ||((uint32_t)cq_value(u,context,indexes,CQ_ENTRY_ENCHANTMENTS)&0x10000u)
        ||cq_value(u,context,indexes,CQ_ENTRY_UNIT_TYPE)==special;
      if(!wind&&cq_value(u,context,indexes,CQ_ENTRY_UNKNOWN_12)==0
          &&!((uint32_t)cq_value(u,context,indexes,CQ_ENTRY_MOVE_FLAGS)&0x0cu)){
        cq_match[0]=5;cq_match[1]=23;return 0;
      }
    }
  }
  int active_a=cq_value(a,context,indexes,CQ_STATUS)==0;
  int active_b=cq_value(b,context,indexes,CQ_STATUS)==0;
  int confusion_a=cq_value(a,context,indexes,CQ_CONFUSION_STATE)==2;
  int confusion_b=cq_value(b,context,indexes,CQ_CONFUSION_STATE)==2;
  int attack_player=cq_value(a,context,indexes,CQ_ATTACKER_PLAYER);
  int effective_a=cq_value(a,context,indexes,CQ_CONTROLLER)==attack_player;
  int effective_b=cq_value(b,context,indexes,CQ_CONTROLLER)==attack_player;
  int attackers=(active_a&&(effective_a?!confusion_a:confusion_a))
    +(active_b&&(effective_b?!confusion_b:confusion_b));
  int defenders=(active_a&&(effective_a?confusion_a:!confusion_a))
    +(active_b&&(effective_b?confusion_b:!confusion_b));
  if(!attackers||!defenders||cq_value(a,context,indexes,CQ_COMBAT_TURNS)>50){
    cq_match[0]=5;cq_match[1]=24;return 0;
  }
  cq_pair pairs[512];int count=0;
  if(!city){
    if(distance>=1&&distance<21)pairs[count++]=(cq_pair){0,0,distance,0};
    else if(distance==21)pairs[count++]=(cq_pair){0,0,0,distance};
  }else{
    cq_rect ar[16],br[16];
    int an=cq_regions(cq_value(a,context,indexes,CQ_POSITION_A),ar);
    int bn=cq_regions(cq_value(a,context,indexes,CQ_POSITION_B),br);
    int directions[4][4]={{1,0,0,1},{-1,0,0,1},{0,1,1,0},{0,-1,1,0}};
    for(int ai=0;ai<an;ai++)for(int bi=0;bi<bn;bi++)for(int d=0;d<4;d++){
      cq_pair p;
      int dx=directions[d][0]*distance,dy=directions[d][1]*distance;
      if(!cq_axis(ar[ai].x0,ar[ai].x1,br[bi].x0,br[bi].x1,
                  distance,dx,directions[d][2],&p.ax,&p.bx))continue;
      if(!cq_axis(ar[ai].y0,ar[ai].y1,br[bi].y0,br[bi].y1,
                  distance,dy,directions[d][3],&p.ay,&p.by))continue;
      if(count>=512)return -1;
      int at=count++;
      while(at>0&&cq_pair_before(p,pairs[at-1])){pairs[at]=pairs[at-1];at--;}
      pairs[at]=p;
    }
  }
  cq_match[16]=count;
  if(!count){cq_match[0]=4;cq_match[1]=city?27:28;return 0;}
  int32_t first[12];
  for(int i=0;i<count;i++){
    cq_pair p=pairs[i];
    admit_click_pair(a,b,context,map_ptr,p.ax,p.ay,p.bx,p.by);
    if(i==0)for(int j=0;j<12;j++)first[j]=cq_result[j];
    if(cq_result[0]==0){
      for(int j=0;j<12;j++)cq_match[j]=cq_result[j];
      cq_match[12]=p.ax;cq_match[13]=p.ay;
      cq_match[14]=p.bx;cq_match[15]=p.by;
      return 0;
    }
  }
  for(int j=0;j<12;j++)cq_match[j]=first[j];
  cq_match[12]=pairs[0].ax;cq_match[13]=pairs[0].ay;
  cq_match[14]=pairs[0].bx;cq_match[15]=pairs[0].by;
  return 0;
}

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

__attribute__((import_module("env"),import_name("frontier_clock_now")))
extern double frontier_clock_now(void);
static double frontier_deadline=-1;
__attribute__((export_name("frontier_set_deadline")))
void frontier_set_deadline(double deadline){frontier_deadline=deadline;}
__attribute__((export_name("frontier_deadline_get")))
double frontier_deadline_get(void){return frontier_deadline;}
static int frontier_deadline_hit(void){
  return frontier_deadline>=0&&frontier_clock_now()>=frontier_deadline;
}
__attribute__((export_name("frontier_deadline_hit_get")))
int frontier_deadline_hit_get(void){return frontier_deadline_hit();}

// record damage[3], front damage, figures, extra hits, hits, pending[3].
static int64_t cell[10];
static int64_t applied[7];
static uint64_t prof_attack_builds,prof_cell_applies,prof_terminal_adds;

static int64_t word(int64_t value) {
  uint16_t bits = (uint16_t)value;
  return (int16_t)bits;
}

__attribute__((export_name("cell_set")))
void cell_set(int32_t index, int64_t value) {
  if (index >= 0 && index < 10) cell[index] = value;
}

__attribute__((export_name("cell_get")))
int64_t cell_get(int32_t index) {
  return index >= 0 && index < 10 ? cell[index] : 0;
}

__attribute__((export_name("applied_get")))
int64_t applied_get(int32_t index) {
  return index >= 0 && index < 7 ? applied[index] : 0;
}

// The three category additions narrow separately at the attack's word stores.
__attribute__((export_name("cell_book")))
void cell_book(int64_t normal, int64_t undead, int64_t irreversible) {
  cell[7] = word(cell[7] + normal);
  cell[8] = word(cell[8] + undead);
  cell[9] = word(cell[9] + irreversible);
}

// 0 succeeds; 1 reaches the native signed division by zero.
__attribute__((export_name("cell_apply")))
int32_t cell_apply(void) {
  prof_cell_applies++;
  for (int i = 0; i < 7; i++) applied[i] = cell[i];
  int64_t total = word(word(word(cell[7] + cell[8]) + cell[9]));
  if (total <= 0 || cell[4] <= 0) return 0;
  for (int i = 0; i < 3; i++) {
    int64_t sum_word = word(cell[i] + cell[7+i]);
    applied[i] = sum_word > 200 ? 200 : (uint8_t)(cell[i] + cell[7+i]);
  }
  total = word(total + cell[3]);
  if (total > 0) {
    if (cell[6] == 0) return 1;
    int64_t killed = total / cell[6];
    if (killed > cell[4]) killed = cell[4];
    applied[4] = (int8_t)(cell[4] - killed);
    applied[3] = total % cell[6];
  }
  if (applied[4] <= 0) applied[4] = 0;
  return 0;
}
// Status-only equivalent of cell_apply when its applied[] record is unused.
static int cell_apply_would_divide_by_zero(void){
  if(cell[4]<=0||cell[6]!=0)return 0;
  int64_t total=word(word(word(cell[7]+cell[8])+cell[9]));
  return total>0&&word(total+cell[3])>0;
}

// 0 succeeds; 1 reaches the native signed division by zero.
__attribute__((export_name("cell_first_figures")))
int32_t cell_first_figures(void) {
  if (cell[6] == 0) return 1;
  int64_t lost = 0;
  for (int i = 7; i < 10; i++) lost = word(lost + cell[i] / cell[6]);
  applied[4] = word(cell[4] - lost);
  return 0;
}

// Life Steal calls Battle_Unit_Heal with temp_hits=1. This ports its direct
// category, figure restoration and surplus-HP stores. The constructor and
// battlefield recalculation continuation remain outside this primitive.
// 0 succeeds; 1 has invalid Max_Figures; 2 cannot restore through zero hits.
__attribute__((export_name("cell_heal_direct")))
int32_t cell_heal_direct(int64_t amount, int64_t max_figures, int64_t base_hits) {
  if(amount<0||max_figures<=0)return 1;
  int64_t regular=(uint8_t)cell[0]-amount;
  int64_t undead=(uint8_t)cell[1];
  if(regular<0){undead+=regular;regular=0;if(undead<0)undead=0;}
  cell[0]=(uint8_t)regular;
  cell[1]=(uint8_t)undead;
  cell[2]=(uint8_t)cell[2];
  int64_t top=0;
  cell[3]-=amount;
  if(cell[3]<0){
    top=cell[3];cell[3]=0;
    while(top<0&&max_figures>cell[4]){
      if(cell[6]<=0)return 2;
      cell[4]=(int8_t)(cell[4]+1);
      top+=cell[6];
    }
    if(top>0)cell[3]=top;
  }
  if(top<0)top=-top;
  if(max_figures<=top){
    cell[5]+=top/max_figures;
  }
  cell[6]=base_hits+cell[5];
  return 0;
}

// Growing sparse two-sided frontier. The numeric attack descriptor below is an
// isolated study ABI. Resource exhaustion returns status 1; invalid descriptors
// return status 4 rather than silently losing modeled riders.
#define ROW_CAP 8192
#define HIST_CAP 65536
#define ROW_HASH_CAP 32768
#define OUTCOME_CAP 1024
#define DICE_CAP 64
#define HEAL_CAP 4096
#define TOUCH_CAP 8192
#define AREA_PATH_CAP 8192
typedef struct { int64_t kind[3]; double probability; } FrontierOutcome;
typedef struct {
  int32_t strength, defense, hp, invulnerability, haste, kind,automatic;
  double hit, block, blur;
} FrontierAttack;
static FrontierAttack frontier_attack;
static FrontierAttack frontier_terminal_attack[2];
static double frontier_terminal_mean[2];
static double frontier_fear_probability, fear_pmf_initial[DICE_CAP+1];
static double *fear_pmf=fear_pmf_initial;
static int32_t frontier_fear_active;
static double frontier_kill_fail;
static int32_t frontier_kill_hp,frontier_kill_kind;
static double frontier_death_fail,frontier_death_pmf_initial[DICE_CAP+1];
static double *frontier_death_pmf=frontier_death_pmf_initial;
static int32_t frontier_doom_strength;
static double attack_single_initial[DICE_CAP+1];
static double *attack_single=attack_single_initial;
static double attack_dist_initial[OUTCOME_CAP],attack_work_initial[OUTCOME_CAP],
  attack_next_initial[OUTCOME_CAP];
static double *attack_dist=attack_dist_initial,*attack_work=attack_work_initial,
  *attack_next=attack_next_initial;
static double chain_initial[DICE_CAP+1][DICE_CAP+1];
static double *chain=(double *)chain_initial;
static int32_t dice_stride=DICE_CAP+1,dice_capacity=DICE_CAP;
static double hit_pmf_initial[DICE_CAP+1],block_pmf_initial[DICE_CAP+1];
static double *hit_pmf=hit_pmf_initial,*block_pmf=block_pmf_initial;
static double blur_prev2_initial[DICE_CAP+1],blur_prev1_initial[DICE_CAP+1],
  blur_next_initial[DICE_CAP+1];
static double *blur_prev2=blur_prev2_initial,*blur_prev1=blur_prev1_initial,
  *blur_next=blur_next_initial;
typedef struct {
  int32_t strength, defense, invulnerability, automatic, exit;
  double hit, block;
} FrontierArea;
static FrontierArea frontier_area;
static int32_t frontier_immolation_active;
static FrontierArea frontier_terminal_area[2];
static int32_t frontier_terminal_area_active[2];
static double area_single_initial[DICE_CAP+1],area_top_initial[DICE_CAP+1];
static double *area_single=area_single_initial,*area_top=area_top_initial;
typedef struct { int64_t figure_damage,total; double mass; } AreaPath;
static AreaPath area_paths_initial[2][AREA_PATH_CAP];
static AreaPath *area_paths[2]={area_paths_initial[0],area_paths_initial[1]};
static int32_t area_path_capacity=AREA_PATH_CAP;
typedef struct {
  int32_t poison_strength,poison_kind;
  double poison_fail,stoning_fail,death_fail,dispel_fail,destruction_fail;
} FrontierTouch;
static FrontierTouch frontier_touch;
static FrontierOutcome touch_outcomes_initial[2][TOUCH_CAP];
static FrontierOutcome *touch_outcomes[2]={
  touch_outcomes_initial[0],touch_outcomes_initial[1]};
static FrontierTouch frontier_terminal_touch[2];
static FrontierOutcome terminal_touch_mix_initial[TOUCH_CAP];
static FrontierOutcome *terminal_touch_mix=terminal_touch_mix_initial;
typedef struct { int64_t state[10],raw; double probability; } HealPath;
static HealPath heal_paths_initial[2][HEAL_CAP];
static HealPath *heal_paths[2]={heal_paths_initial[0],heal_paths_initial[1]};
static int32_t heal_max_figures[2],heal_base_hits[2],heal_eff_res[2];
static int32_t heal_active[2];
static HealPath terminal_counter_paths_initial[HEAL_CAP],
  terminal_first_paths_initial[HEAL_CAP];
static HealPath *terminal_counter_paths=terminal_counter_paths_initial,
  *terminal_first_paths=terminal_first_paths_initial;
typedef struct {int32_t figures;int64_t raw;double probability;} TerminalRawGroup;
static TerminalRawGroup terminal_raw_initial[HEAL_CAP];
static TerminalRawGroup *terminal_raw=terminal_raw_initial;
static int32_t terminal_raw_capacity=HEAL_CAP;
static uint32_t terminal_raw_deadline_work;
static FrontierOutcome terminal_counter_outcomes_initial[TOUCH_CAP],
  terminal_first_outcomes_initial[TOUCH_CAP];
static FrontierOutcome *terminal_counter_outcomes=terminal_counter_outcomes_initial,
  *terminal_first_outcomes=terminal_first_outcomes_initial;
static int32_t touch_capacity=TOUCH_CAP,heal_capacity=HEAL_CAP;
static double terminal_fear_pmf_initial[DICE_CAP+1],
  terminal_counter_fear_initial[DICE_CAP+1];
static double *terminal_fear_pmf=terminal_fear_pmf_initial,
  *terminal_counter_fear=terminal_counter_fear_initial;
typedef struct {
  int64_t side[2][10];
  int32_t fear_k, origin_figs;
  int32_t hist_head[2];
} FrontierRow;
typedef struct { int32_t next; int64_t damage; double mass; } FrontierHist;
static FrontierRow frontier_rows_initial[2][ROW_CAP];
static FrontierHist frontier_hist_initial[2][HIST_CAP+1];
static FrontierRow *frontier_rows[2]={frontier_rows_initial[0],frontier_rows_initial[1]};
static FrontierHist *frontier_hist[2]={frontier_hist_initial[0],frontier_hist_initial[1]};
static int32_t frontier_row_capacity[2]={ROW_CAP,ROW_CAP};
static int32_t frontier_hist_capacity[2]={HIST_CAP,HIST_CAP};
static int32_t frontier_row_count[2], frontier_hist_count[2];
static int32_t frontier_hash_initial[ROW_HASH_CAP];
static int32_t *frontier_hash=frontier_hash_initial;
static int32_t frontier_hash_capacity=ROW_HASH_CAP;
static FrontierOutcome frontier_outcome_initial[OUTCOME_CAP];
static FrontierOutcome *frontier_outcome=frontier_outcome_initial;
static int32_t frontier_outcome_capacity=OUTCOME_CAP;
static int64_t frontier_seed_cell[2][10];
static int32_t frontier_current;
// Capacity is an execution resource failure, never a semantic refusal. The
// caller may fall back to JS exact work when a diagnostic bound is reached.
static int32_t frontier_capacity_error;
static int capacity_build_failure(void){frontier_capacity_error=1;return -4;}
static int capacity_or_descriptor_status(void){return frontier_capacity_error?1:4;}
extern unsigned char __heap_base;
static uint32_t frontier_heap_cursor;
static uint32_t frontier_allocations;
static uint32_t frontier_memory_grows;
__attribute__((export_name("frontier_profile_reset")))
void frontier_profile_reset(void){
  prof_attack_builds=prof_cell_applies=prof_terminal_adds=0;
  terminal_raw_deadline_work=0;
}
__attribute__((export_name("frontier_profile_get")))
int64_t frontier_profile_get(int32_t field){
  return field==0?(int64_t)prof_attack_builds:
    field==1?(int64_t)prof_cell_applies:
    field==2?(int64_t)prof_terminal_adds:0;
}
static void *frontier_allocate(uint64_t bytes){
  if(frontier_heap_cursor==0)
    frontier_heap_cursor=(uint32_t)(uintptr_t)&__heap_base;
  uint64_t start=((uint64_t)frontier_heap_cursor+7)&~7ull;
  uint64_t end=start+bytes;
  if(end<start||end>UINT32_MAX){frontier_capacity_error=1;return 0;}
  uint64_t available=(uint64_t)__builtin_wasm_memory_size(0)*65536;
  if(end>available){
    uint64_t pages=(end-available+65535)/65536;
    if(pages>UINT32_MAX||__builtin_wasm_memory_grow(0,(uint32_t)pages)==-1){
      frontier_capacity_error=1;return 0;
    }
    frontier_memory_grows++;
  }
  frontier_heap_cursor=(uint32_t)end;
  frontier_allocations++;
  return (void *)(uintptr_t)start;
}
__attribute__((export_name("frontier_allocated_bytes_get")))
uint32_t frontier_allocated_bytes_get(void){
  return frontier_heap_cursor-(uint32_t)(uintptr_t)&__heap_base;
}
__attribute__((export_name("frontier_allocation_count_get")))
uint32_t frontier_allocation_count_get(void){return frontier_allocations;}
__attribute__((export_name("frontier_memory_grow_count_get")))
uint32_t frontier_memory_grow_count_get(void){return frontier_memory_grows;}
static int frontier_grow_outcomes(int64_t needed){
  if(needed<=frontier_outcome_capacity)return 0;
  int64_t cap=frontier_outcome_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  double *dist=frontier_allocate((uint64_t)cap*sizeof(double));
  double *work=frontier_allocate((uint64_t)cap*sizeof(double));
  double *next=frontier_allocate((uint64_t)cap*sizeof(double));
  FrontierOutcome *out=frontier_allocate((uint64_t)cap*sizeof(FrontierOutcome));
  if(!dist||!work||!next||!out)return 1;
  for(int i=0;i<frontier_outcome_capacity;i++){
    dist[i]=attack_dist[i];work[i]=attack_work[i];next[i]=attack_next[i];
    out[i]=frontier_outcome[i];
  }
  for(int i=frontier_outcome_capacity;i<cap;i++){
    dist[i]=work[i]=next[i]=0;
    out[i]=(FrontierOutcome){{0,0,0},0};
  }
  attack_dist=dist;attack_work=work;attack_next=next;frontier_outcome=out;
  frontier_outcome_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_dice(int64_t needed){
  if(needed<=dice_capacity)return 0;
  int64_t cap=dice_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX-1){frontier_capacity_error=1;return 1;}
  uint64_t stride=(uint64_t)cap+1;
  double *chunk=frontier_allocate((12*stride+stride*stride)*sizeof(double));
  if(!chunk)return 1;
  double *old[12]={fear_pmf,frontier_death_pmf,attack_single,hit_pmf,
    block_pmf,area_single,area_top,terminal_fear_pmf,terminal_counter_fear,
    blur_prev2,blur_prev1,blur_next};
  double *vec[12];
  for(int j=0;j<12;j++){
    vec[j]=chunk+j*stride;
    for(int i=0;i<=dice_capacity;i++)vec[j][i]=old[j][i];
    for(int64_t i=(int64_t)dice_capacity+1;i<=cap;i++)vec[j][i]=0;
  }
  fear_pmf=vec[0];frontier_death_pmf=vec[1];attack_single=vec[2];
  hit_pmf=vec[3];block_pmf=vec[4];area_single=vec[5];area_top=vec[6];
  terminal_fear_pmf=vec[7];terminal_counter_fear=vec[8];
  blur_prev2=vec[9];blur_prev1=vec[10];blur_next=vec[11];
  chain=chunk+12*stride;dice_capacity=(int32_t)cap;
  dice_stride=(int32_t)stride;
  return 0;
}
static int frontier_grow_touch(int64_t needed){
  if(needed<=touch_capacity)return 0;
  int64_t cap=touch_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierOutcome *chunk=frontier_allocate(5*(uint64_t)cap*sizeof(FrontierOutcome));
  if(!chunk)return 1;
  FrontierOutcome *old[5]={touch_outcomes[0],touch_outcomes[1],
    terminal_touch_mix,terminal_counter_outcomes,terminal_first_outcomes};
  FrontierOutcome *next[5];
  for(int j=0;j<5;j++){
    next[j]=chunk+j*cap;
    for(int i=0;i<touch_capacity;i++)next[j][i]=old[j][i];
  }
  touch_outcomes[0]=next[0];touch_outcomes[1]=next[1];
  terminal_touch_mix=next[2];terminal_counter_outcomes=next[3];
  terminal_first_outcomes=next[4];touch_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_heal(int64_t needed){
  if(needed<=heal_capacity)return 0;
  int64_t cap=heal_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  HealPath *chunk=frontier_allocate(4*(uint64_t)cap*sizeof(HealPath));
  if(!chunk)return 1;
  HealPath *old[4]={heal_paths[0],heal_paths[1],
    terminal_counter_paths,terminal_first_paths};
  HealPath *next[4];
  for(int j=0;j<4;j++){
    next[j]=chunk+j*cap;
    for(int i=0;i<heal_capacity;i++)next[j][i]=old[j][i];
  }
  heal_paths[0]=next[0];heal_paths[1]=next[1];
  terminal_counter_paths=next[2];terminal_first_paths=next[3];
  heal_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_terminal_raw(int64_t needed){
  if(needed<=terminal_raw_capacity)return 0;
  int64_t cap=terminal_raw_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  TerminalRawGroup *next=frontier_allocate((uint64_t)cap*sizeof(TerminalRawGroup));
  if(!next)return 1;
  for(int i=0;i<terminal_raw_capacity;i++)next[i]=terminal_raw[i];
  terminal_raw=next;terminal_raw_capacity=(int32_t)cap;
  return 0;
}
static int frontier_grow_area_paths(int64_t needed){
  if(needed<=area_path_capacity)return 0;
  int64_t cap=area_path_capacity;
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  AreaPath *chunk=frontier_allocate(2*(uint64_t)cap*sizeof(AreaPath));
  if(!chunk)return 1;
  for(int bank=0;bank<2;bank++){
    AreaPath *next=chunk+bank*cap;
    for(int i=0;i<area_path_capacity;i++)next[i]=area_paths[bank][i];
    area_paths[bank]=next;
  }
  area_path_capacity=(int32_t)cap;
  return 0;
}
// Instrument-only reserve probe exercises the same growth paths as native
// touch, per-figure healing, and signed-debt Area branch aggregation.
__attribute__((export_name("frontier_scratch_reserve")))
int32_t frontier_scratch_reserve(int32_t kind,int32_t needed){
  if(needed<0)return 4;
  if(kind==0)return frontier_grow_touch(needed)?1:0;
  if(kind==1)return frontier_grow_heal(needed)?1:0;
  if(kind==2)return frontier_grow_area_paths(needed)?1:0;
  return 4;
}
__attribute__((export_name("frontier_scratch_capacity_get")))
int32_t frontier_scratch_capacity_get(int32_t kind){
  if(kind==0)return touch_capacity;
  if(kind==1)return heal_capacity;
  if(kind==2)return area_path_capacity;
  return 0;
}
static int frontier_grow_rows(int bank,int needed){
  if(needed<=frontier_row_capacity[bank])return 0;
  int64_t cap=frontier_row_capacity[bank];
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierRow *next=frontier_allocate((uint64_t)cap*sizeof(FrontierRow));
  if(!next)return 1;
  for(int i=0;i<frontier_row_count[bank];i++)next[i]=frontier_rows[bank][i];
  frontier_rows[bank]=next;frontier_row_capacity[bank]=(int32_t)cap;
  return 0;
}
static int frontier_grow_hist(int bank,int needed){
  if(needed<=frontier_hist_capacity[bank])return 0;
  int64_t cap=frontier_hist_capacity[bank];
  while(cap<needed)cap*=2;
  if(cap>INT32_MAX){frontier_capacity_error=1;return 1;}
  FrontierHist *next=frontier_allocate(((uint64_t)cap+1)*sizeof(FrontierHist));
  if(!next)return 1;
  for(int i=0;i<=frontier_hist_count[bank];i++)next[i]=frontier_hist[bank][i];
  frontier_hist[bank]=next;frontier_hist_capacity[bank]=(int32_t)cap;
  return 0;
}
__attribute__((export_name("frontier_capacity_error_get")))
int32_t frontier_capacity_error_get(void){return frontier_capacity_error;}

static uint32_t frontier_key_hash(const FrontierRow *row) {
  uint32_t h=2166136261u;
  for(int side=0;side<2;side++)for(int i=0;i<10;i++){
    uint64_t value=(uint64_t)row->side[side][i];
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  h=(h^(uint32_t)row->fear_k)*16777619u;
  h=(h^(uint32_t)row->origin_figs)*16777619u;
  return h;
}
static int frontier_same(const FrontierRow *a,const FrontierRow *b){
  if(a->fear_k!=b->fear_k||a->origin_figs!=b->origin_figs)return 0;
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)
    if(a->side[side][i]!=b->side[side][i])return 0;
  return 1;
}
static int frontier_grow_hash(int bank,int needed){
  if((int64_t)needed*2<frontier_hash_capacity)return 0;
  if(frontier_hash_capacity>INT32_MAX/2){frontier_capacity_error=1;return 1;}
  int32_t cap=frontier_hash_capacity*2;
  int32_t *next=frontier_allocate((uint64_t)cap*sizeof(int32_t));
  if(!next)return 1;
  for(int i=0;i<cap;i++)next[i]=0;
  for(int i=0;i<frontier_row_count[bank];i++){
    uint32_t slot=frontier_key_hash(&frontier_rows[bank][i])&(cap-1);
    while(next[slot])slot=(slot+1)&(cap-1);
    next[slot]=i+1;
  }
  frontier_hash=next;frontier_hash_capacity=cap;
  return 0;
}
static int32_t frontier_add_hist(int bank,int row,int side,int64_t damage,double mass){
  FrontierRow *dest=&frontier_rows[bank][row];
  for(int32_t n=dest->hist_head[side];n;n=frontier_hist[bank][n].next){
    FrontierHist *hist=&frontier_hist[bank][n];
    if(hist->damage==damage){hist->mass+=mass;return 0;}
  }
  if(frontier_grow_hist(bank,frontier_hist_count[bank]+1))return 1;
  int32_t n=++frontier_hist_count[bank];
  frontier_hist[bank][n]=(FrontierHist){dest->hist_head[side],damage,mass};
  dest->hist_head[side]=n;
  return 0;
}
__attribute__((export_name("frontier_seed_set")))
void frontier_seed_set(int32_t side,int32_t index,int64_t value){
  if(side>=0&&side<2&&index>=0&&index<10)frontier_seed_cell[side][index]=value;
}
__attribute__((export_name("frontier_reset")))
void frontier_reset(void){
  frontier_capacity_error=0;
  frontier_heap_cursor=(uint32_t)(uintptr_t)&__heap_base;
  frontier_allocations=0;
  frontier_memory_grows=0;
  frontier_rows[0]=frontier_rows_initial[0];
  frontier_rows[1]=frontier_rows_initial[1];
  frontier_hist[0]=frontier_hist_initial[0];
  frontier_hist[1]=frontier_hist_initial[1];
  frontier_row_capacity[0]=frontier_row_capacity[1]=ROW_CAP;
  frontier_hist_capacity[0]=frontier_hist_capacity[1]=HIST_CAP;
  frontier_hash=frontier_hash_initial;
  frontier_hash_capacity=ROW_HASH_CAP;
  attack_dist=attack_dist_initial;attack_work=attack_work_initial;
  attack_next=attack_next_initial;frontier_outcome=frontier_outcome_initial;
  frontier_outcome_capacity=OUTCOME_CAP;
  fear_pmf=fear_pmf_initial;frontier_death_pmf=frontier_death_pmf_initial;
  attack_single=attack_single_initial;hit_pmf=hit_pmf_initial;
  block_pmf=block_pmf_initial;area_single=area_single_initial;
  area_top=area_top_initial;terminal_fear_pmf=terminal_fear_pmf_initial;
  terminal_counter_fear=terminal_counter_fear_initial;
  blur_prev2=blur_prev2_initial;blur_prev1=blur_prev1_initial;
  blur_next=blur_next_initial;chain=(double *)chain_initial;
  dice_capacity=DICE_CAP;dice_stride=DICE_CAP+1;
  touch_outcomes[0]=touch_outcomes_initial[0];
  touch_outcomes[1]=touch_outcomes_initial[1];
  terminal_touch_mix=terminal_touch_mix_initial;
  terminal_counter_outcomes=terminal_counter_outcomes_initial;
  terminal_first_outcomes=terminal_first_outcomes_initial;
  touch_capacity=TOUCH_CAP;
  heal_paths[0]=heal_paths_initial[0];heal_paths[1]=heal_paths_initial[1];
  terminal_counter_paths=terminal_counter_paths_initial;
  terminal_first_paths=terminal_first_paths_initial;
  terminal_raw=terminal_raw_initial;terminal_raw_capacity=HEAL_CAP;
  heal_capacity=HEAL_CAP;
  area_paths[0]=area_paths_initial[0];area_paths[1]=area_paths_initial[1];
  area_path_capacity=AREA_PATH_CAP;
  frontier_current=0;frontier_row_count[0]=1;frontier_row_count[1]=0;
  frontier_hist_count[0]=0;frontier_hist_count[1]=0;
  FrontierRow *row=&frontier_rows[0][0];
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)row->side[side][i]=frontier_seed_cell[side][i];
  row->fear_k=-1;row->origin_figs=-1;
  row->hist_head[0]=row->hist_head[1]=0;
  frontier_add_hist(0,0,0,0,1);frontier_add_hist(0,0,1,0,1);
}
__attribute__((export_name("frontier_outcome_set")))
void frontier_outcome_set(int32_t index,int64_t normal,int64_t undead,
  int64_t irreversible,double probability){
  if(index<0||frontier_grow_outcomes((int64_t)index+1))return;
  frontier_outcome[index]=(FrontierOutcome){{normal,undead,irreversible},probability};
}
// Fixed numeric attack descriptor: conventional per-figure attack, target
// defense, native damage category (0 regular, 1 undead), and Haste repeat.
// Non-healing touch riders use the separate FrontierTouch descriptor; Blur,
// Doom, and source healing remain outside this attack descriptor.
__attribute__((export_name("frontier_attack_set")))
void frontier_attack_set(int32_t field,double value){
  switch(field){
  case 0:frontier_attack.strength=(int32_t)value;break;
  case 1:frontier_attack.hit=value;break;
  case 2:frontier_attack.defense=(int32_t)value;break;
  case 3:frontier_attack.block=value;break;
  case 4:frontier_attack.hp=(int32_t)value;break;
  case 5:frontier_attack.invulnerability=(int32_t)value;break;
  case 6:frontier_attack.haste=(int32_t)value;break;
  case 7:frontier_attack.kind=(int32_t)value;break;
  case 8:frontier_attack.blur=value;break;
  case 9:frontier_attack.automatic=(int32_t)value;break;
  }
}
static void binomial(int n,double p,double *out){
  for(int k=0;k<=n;k++)out[k]=0;
  out[0]=1;
  for(int die=0;die<n;die++)for(int k=die+1;k>=0;k--)
    out[k]=out[k]*(1-p)+(k?out[k-1]*p:0);
}
__attribute__((export_name("frontier_touch_clear")))
void frontier_touch_clear(void){frontier_touch=(FrontierTouch){0};}
__attribute__((export_name("frontier_touch_set")))
void frontier_touch_set(int32_t field,double value){
  switch(field){
  case 0:frontier_touch.poison_strength=(int32_t)value;break;
  case 1:frontier_touch.poison_fail=value;break;
  case 2:frontier_touch.poison_kind=(int32_t)value;break;
  case 3:frontier_touch.stoning_fail=value;break;
  case 4:frontier_touch.death_fail=value;break;
  case 5:frontier_touch.dispel_fail=value;break;
  case 6:frontier_touch.destruction_fail=value;break;
  }
}
static int touch_add(int bank,int *count,const FrontierOutcome *out){
  for(int n=0;n<*count;n++){
    FrontierOutcome *prior=&touch_outcomes[bank][n];
    if(prior->kind[0]==out->kind[0]&&prior->kind[1]==out->kind[1]&&
      prior->kind[2]==out->kind[2]){
      prior->probability+=out->probability;return 0;
    }
  }
  if(frontier_grow_touch((int64_t)*count+1))return 1;
  touch_outcomes[bank][(*count)++]=*out;
  return 0;
}
static int terminal_touch_add(int *count,const FrontierOutcome *out){
  for(int n=0;n<*count;n++){
    FrontierOutcome *prior=&terminal_touch_mix[n];
    if(prior->kind[0]==out->kind[0]&&prior->kind[1]==out->kind[1]&&
      prior->kind[2]==out->kind[2]){
      prior->probability+=out->probability;return 0;
    }
  }
  if(frontier_grow_touch((int64_t)*count+1))return 1;
  terminal_touch_mix[(*count)++]=*out;
  return 0;
}
static int touch_component(int count,int *bank,int kind,int stride,int rolls,double fail){
  if(rolls==0||fail==0)return count;
  if(rolls<0||kind<0||kind>2||stride<0||
    !__builtin_isfinite(fail)||fail<0||fail>1)return -4;
  if(frontier_grow_dice(rolls))return capacity_build_failure();
  binomial(rolls,fail,hit_pmf);
  int next=1-*bank,next_count=0;
  for(int n=0;n<count;n++)for(int k=0;k<=rolls;k++)if(hit_pmf[k]>0){
    FrontierOutcome out=touch_outcomes[*bank][n];
    out.kind[kind]+=(int64_t)k*stride;
    out.probability*=hit_pmf[k];
    if(touch_add(next,&next_count,&out))return capacity_build_failure();
  }
  *bank=next;
  return next_count;
}
static int attack_build(int figures){
  prof_attack_builds++;
  FrontierAttack *a=&frontier_attack;
  if(a->strength<0||a->defense<0||
    a->hp<=0||a->invulnerability<0||a->hit<0||a->hit>1||a->block<0||a->block>1||
    !__builtin_isfinite(a->hit)||!__builtin_isfinite(a->block)||
    !__builtin_isfinite(a->blur)||a->blur<0||a->blur>1||
    a->haste<0||a->haste>1||
    a->automatic<0||a->automatic>1||
    a->kind<0||a->kind>1||figures<0)
    return -4;
  if(figures==0){attack_dist[0]=1;return 1;}
  if(frontier_grow_dice(a->strength>a->defense?a->strength:a->defense))
    return capacity_build_failure();
  if(frontier_grow_outcomes((int64_t)figures*a->strength*(a->haste+1)+1))
    return capacity_build_failure();
  if(a->automatic){
    int damage=figures*a->strength*(a->haste+1);
    for(int d=0;d<=damage;d++)attack_dist[d]=0;
    attack_dist[damage]=1;
    return damage+1;
  }
  binomial(a->strength,a->hit,hit_pmf);
  binomial(a->defense,a->block,block_pmf);
  for(int e=0;e<=a->strength;e++)for(int d=0;d<=a->strength;d++)chain[(e)*dice_stride+(d)]=0;
  chain[(0)*dice_stride+(0)]=1;
  for(int e=1;e<=a->strength;e++)for(int b=0;b<=a->defense;b++){
    int net=e-b-a->invulnerability;if(net<0)net=0;
    if(net<a->hp)chain[(e)*dice_stride+(net)]+=block_pmf[b];
    else for(int d=0;d<=net-a->hp;d++)
      chain[(e)*dice_stride+(a->hp+d)]+=block_pmf[b]*chain[(net-a->hp)*dice_stride+(d)];
  }
  for(int d=0;d<=a->strength;d++)attack_single[d]=0;
  if(a->blur==0){
    for(int d=0;d<=a->strength;d++)
      for(int h=0;h<=a->strength;h++)
        attack_single[d]+=hit_pmf[h]*chain[(h)*dice_stride+(d)];
  }else{
    for(int n=0;n<=dice_capacity;n++)
      blur_prev2[n]=blur_prev1[n]=0;
    blur_prev2[0]=1;
    blur_prev1[0]=1-a->blur;blur_prev1[1]=a->blur;
    for(int h=0;h<=a->strength;h++){
      double *neg=h==0?blur_prev2:blur_prev1;
      if(h>=2){
        for(int n=0;n<=dice_capacity;n++)blur_next[n]=0;
        for(int n=0;n<=h-2;n++)blur_next[n+1]+=a->blur*blur_prev2[n];
        for(int n=0;n<=h-1;n++)blur_next[n]+=(1-a->blur)*blur_prev1[n];
        for(int n=0;n<=dice_capacity;n++){
          blur_prev2[n]=blur_prev1[n];blur_prev1[n]=blur_next[n];
        }
        neg=blur_prev1;
      }
      for(int n=0;n<=h;n++)if(neg[n]>0){
        int survived=h-n;
        for(int d=0;d<=survived;d++)
          attack_single[d]+=hit_pmf[h]*neg[n]*chain[(survived)*dice_stride+(d)];
      }
    }
  }
  int width=0;
  attack_work[0]=1;
  for(int f=0;f<figures*(a->haste+1);f++){
    int next_width=width+a->strength;
    for(int i=0;i<=next_width;i++)attack_next[i]=0;
    for(int i=0;i<=width;i++)if(attack_work[i]>0)
      for(int d=0;d<=a->strength;d++)if(attack_single[d]>0)
        attack_next[i+d]+=attack_work[i]*attack_single[d];
    for(int i=0;i<=next_width;i++)attack_work[i]=attack_next[i];
    width=next_width;
  }
  for(int i=0;i<=width;i++)attack_dist[i]=attack_work[i];
  return width+1;
}
static int touch_build(int figures,int touch_figures,int target_hp,int *bank){
  int conventional=attack_build(figures);
  if(conventional<0)return conventional;
  int count=0;*bank=0;
  for(int d=0;d<conventional;d++)if(attack_dist[d]>0){
    FrontierOutcome out={{0,0,0},attack_dist[d]};
    out.kind[frontier_attack.kind]=d;
    if(frontier_grow_touch((int64_t)count+1))return capacity_build_failure();
    touch_outcomes[0][count++]=out;
  }
  if(touch_figures<=0)return count;
  FrontierTouch *t=&frontier_touch;
  if(t->poison_strength<0||t->poison_kind<0||t->poison_kind>1||
    target_hp<=0)return -4;
  int next=touch_component(count,bank,t->poison_kind,1,
    touch_figures*t->poison_strength,t->poison_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->stoning_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->dispel_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,0,target_hp,touch_figures,t->death_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->destruction_fail);
  if(next<0)return next;count=next;
  return count;
}
static void frontier_begin(int dst){
  frontier_capacity_error=0;
  frontier_row_count[dst]=frontier_hist_count[dst]=0;
  for(int i=0;i<frontier_hash_capacity;i++)frontier_hash[i]=0;
}
static int32_t frontier_expand_meta(int src,int dst,FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out,int32_t fear_k,int32_t origin_figs,
  int32_t heal_source,const int64_t *healed){
  if(out->probability==0)return 0;
  FrontierRow next=*before;
  next.hist_head[0]=next.hist_head[1]=0;
  if(fear_k>=0){next.fear_k=fear_k;next.origin_figs=origin_figs;}
  if(heal_source>=0&&heal_source<2&&healed)
    for(int i=0;i<10;i++)next.side[heal_source][i]=healed[i];
  for(int i=0;i<10;i++)cell[i]=before->side[target][i];
  int64_t old_pending=cell[7]+cell[8]+cell[9];
  int64_t shift;
  if(immediate){
    for(int i=0;i<3;i++)cell[7+i]=out->kind[i];
    if(cell_apply())return 2;
    for(int i=0;i<7;i++)next.side[target][i]=applied[i];
    shift=out->kind[0]+out->kind[1]+out->kind[2];
  }else{
    cell_book(out->kind[0],out->kind[1],out->kind[2]);
    if(cell_apply_would_divide_by_zero())return 2;
    for(int i=7;i<10;i++)next.side[target][i]=cell[i];
    shift=cell[7]+cell[8]+cell[9]-old_pending;
  }
  uint32_t slot=frontier_key_hash(&next)&(frontier_hash_capacity-1);
  int32_t index;
  while(frontier_hash[slot]){
    index=frontier_hash[slot]-1;
    if(frontier_same(&frontier_rows[dst][index],&next))break;
    slot=(slot+1)&(frontier_hash_capacity-1);
  }
  if(!frontier_hash[slot]){
    if(frontier_grow_rows(dst,frontier_row_count[dst]+1)||
      frontier_grow_hash(dst,frontier_row_count[dst]+1))return 1;
    slot=frontier_key_hash(&next)&(frontier_hash_capacity-1);
    while(frontier_hash[slot])slot=(slot+1)&(frontier_hash_capacity-1);
    index=frontier_row_count[dst]++;
    frontier_rows[dst][index]=next;
    frontier_hash[slot]=index+1;
  }
  for(int side=0;side<2;side++){
    int64_t side_shift=side==target?shift:0;
    for(int h=before->hist_head[side];h;h=frontier_hist[src][h].next){
      FrontierHist *prior=&frontier_hist[src][h];
      if(frontier_add_hist(dst,index,side,prior->damage+side_shift,
        prior->mass*out->probability))return 1;
    }
  }
  return 0;
}
static int32_t frontier_expand(int src,int dst,FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out){
  return frontier_expand_meta(src,dst,before,target,immediate,out,-1,-1,-1,0);
}
static int32_t frontier_finish(int dst){
  double mass[2]={0,0};
  for(int n=0;n<frontier_row_count[dst];n++)for(int side=0;side<2;side++)
    for(int h=frontier_rows[dst][n].hist_head[side];h;h=frontier_hist[dst][h].next)
      mass[side]+=frontier_hist[dst][h].mass;
  for(int side=0;side<2;side++)
    if(!__builtin_isfinite(mass[side])||mass[side]<1-1e-9||mass[side]>1+1e-9)return 3;
  frontier_current=dst;
  return 0;
}
// Returns 0 on success, 1 on capacity, 2 on native applied-state gap,
// 3 on invalid outcome. No partial result is published after a nonzero status.
__attribute__((export_name("frontier_step")))
int32_t frontier_step(int32_t target,int32_t immediate,int32_t outcome_count){
  if(frontier_capacity_error)return 1;
  if(frontier_grow_outcomes(outcome_count))return 1;
  if(target<0||target>1||outcome_count<0)return 3;
  double outcome_mass=0;
  for(int o=0;o<outcome_count;o++){
    double p=frontier_outcome[o].probability;
    if(!__builtin_isfinite(p)||p<0||p>1)return 3;
    outcome_mass+=p;
  }
  if(outcome_mass<1-1e-9||outcome_mass>1+1e-9)return 3;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int o=0;o<outcome_count;o++){
      FrontierOutcome *out=&frontier_outcome[o];
      int32_t status=frontier_expand(src,dst,before,target,immediate,out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
// Fully native conventional thrown/breath expansion from each evolving source
// row. A source with no surviving figures gives an identity outcome; thrown
// still rolls against a dead target in the reference phase. No JS outcome
// distribution crosses this boundary.
__attribute__((export_name("frontier_step_attack")))
int32_t frontier_step_attack(int32_t source,int32_t target,int32_t immediate){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4];
    frontier_attack.hp=(int32_t)before->side[target][6];
    int count=attack_build(figures);
    if(count<0)return capacity_or_descriptor_status();
    for(int o=0;o<count;o++){
      FrontierOutcome out={{0,0,0},attack_dist[o]};
      out.kind[frontier_attack.kind]=o;
      int32_t status=frontier_expand(src,dst,before,target,immediate,&out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
// The ordinary roll and independent non-healing touch riders share one native
// category joint before the signed-word pending stores. Source record is fixed.
static int touch_add_area(const FrontierRow *row,int target,int count,int *bank,
  int repeats);
__attribute__((export_name("frontier_step_touch")))
int32_t frontier_step_touch(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4],bank=0;
    frontier_attack.hp=(int32_t)before->side[target][6];
    int count=touch_build(figures,figures*(frontier_attack.haste+1),
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(figures>0){
      count=touch_add_area(before,target,count,&bank,
        frontier_attack.haste+1);
      if(count<0)return capacity_or_descriptor_status();
    }
    for(int o=0;o<count;o++){
      int32_t status=frontier_expand(src,dst,before,target,0,
        &touch_outcomes[bank][o]);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_area_set")))
void frontier_area_set(int32_t field,double value){
  switch(field){
  case 0:frontier_area.strength=(int32_t)value;break;
  case 1:frontier_area.hit=value;break;
  case 2:frontier_area.defense=(int32_t)value;break;
  case 3:frontier_area.block=value;break;
  case 4:frontier_area.invulnerability=(int32_t)value;break;
  case 5:frontier_area.automatic=(int32_t)value;break;
  case 6:frontier_area.exit=(int32_t)value;break;
  }
}
__attribute__((export_name("frontier_immolation_enable")))
void frontier_immolation_enable(int32_t active){
  frontier_immolation_active=active?1:0;
}
__attribute__((export_name("frontier_terminal_area_set")))
void frontier_terminal_area_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierArea save=frontier_area;
  frontier_area=frontier_terminal_area[source];
  frontier_area_set(field,value);
  frontier_terminal_area[source]=frontier_area;
  frontier_area=save;
}
__attribute__((export_name("frontier_terminal_area_enable")))
void frontier_terminal_area_enable(int32_t source,int32_t active){
  if(source>=0&&source<2)frontier_terminal_area_active[source]=active?1:0;
}
// Area reads record figures/front damage, not the click's pending kinds. The
// signed-debt arm carries the native word-valued figure debt and total across
// iterations, merging equal carry states before the final floor.
static int area_build(const FrontierRow *row,int target){
  FrontierArea *a=&frontier_area;
  int64_t figures=row->side[target][4],front=row->side[target][3],
    hits=row->side[target][6];
  if(a->exit||figures<=0){attack_dist[0]=1;return 1;}
  if(a->strength<0||a->defense<0||
    a->invulnerability<0||a->invulnerability>1||a->automatic<0||a->automatic>1||
    !__builtin_isfinite(a->hit)||!__builtin_isfinite(a->block)||
    a->hit<0||a->hit>1||a->block<0||a->block>1)return -4;
  if(frontier_grow_dice(a->strength>a->defense?a->strength:a->defense))
    return capacity_build_failure();
  if(front<0||hits<=0){
    for(int d=0;d<=a->strength;d++)area_single[d]=0;
    if(a->automatic)area_single[a->strength]=1;
    else{
      binomial(a->strength,a->hit,hit_pmf);
      binomial(a->defense,a->block,block_pmf);
      for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
        int net=h-b-(a->invulnerability?2:0);if(net<0)net=0;
        area_single[net]+=hit_pmf[h]*block_pmf[b];
      }
    }
    area_paths[0][0]=(AreaPath){front,0,1};
    int bank=0,count=1;
    for(int f=0;f<figures;f++){
      int next=1-bank,next_count=0;
      for(int p=0;p<count;p++)for(int d=0;d<=a->strength;d++)
        if(area_single[d]>0){
          AreaPath path=area_paths[bank][p];
          int64_t carry=d,figure_damage=path.figure_damage;
          if(f==0&&figure_damage>=0){
            carry=word(carry+figure_damage);figure_damage=0;
          }
          if(figure_damage<0){
            figure_damage=word(figure_damage+carry);
            carry=figure_damage>0?figure_damage:0;
            if(figure_damage>0)figure_damage=0;
          }
          int64_t total=word(path.total+(hits<carry?hits:carry));
          double mass=path.mass*area_single[d];
          int slot=0;
          for(;slot<next_count;slot++)
            if(area_paths[next][slot].figure_damage==figure_damage&&
              area_paths[next][slot].total==total)break;
          if(slot==next_count){
            if(frontier_grow_area_paths((int64_t)next_count+1))
              return capacity_build_failure();
            area_paths[next][next_count++]=(AreaPath){figure_damage,total,0};
          }
          area_paths[next][slot].mass+=mass;
        }
      bank=next;count=next_count;
    }
    if(frontier_grow_outcomes((int64_t)figures*a->strength+1+
      (front<0?-front:front)))return capacity_build_failure();
    for(int d=0;d<frontier_outcome_capacity;d++)attack_dist[d]=0;
    int width=0;
    for(int p=0;p<count;p++){
      int64_t value=word(area_paths[bank][p].total-front);
      if(value<0)value=0;
      if(frontier_grow_outcomes(value+1))return capacity_build_failure();
      attack_dist[value]+=area_paths[bank][p].mass;
      if(value>width)width=(int)value;
    }
    return width+1;
  }
  if(front>=hits)return -4;
  if(a->automatic){
    int64_t top=a->strength<hits-front?a->strength:hits-front;
    int64_t full=a->strength<hits?a->strength:hits;
    int64_t total=top+(figures-1)*full;
    if(frontier_grow_outcomes(total+1))return capacity_build_failure();
    for(int i=0;i<=total;i++)attack_dist[i]=0;
    attack_dist[total]=1;
    return (int)total+1;
  }
  binomial(a->strength,a->hit,hit_pmf);
  binomial(a->defense,a->block,block_pmf);
  if(frontier_grow_outcomes((int64_t)figures*a->strength+1))
    return capacity_build_failure();
  for(int d=0;d<=a->strength;d++)area_single[d]=area_top[d]=0;
  for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
    int net=h-b-(a->invulnerability?2:0);if(net<0)net=0;
    int full=net<hits?net:(int)hits;
    int top=net<hits-front?net:(int)(hits-front);
    double p=hit_pmf[h]*block_pmf[b];
    area_single[full]+=p;area_top[top]+=p;
  }
  int width=0;
  attack_work[0]=1;
  for(int f=0;f<figures;f++){
    int next_width=width+a->strength;
    for(int i=0;i<=next_width;i++)attack_next[i]=0;
    double *part=f==0?area_top:area_single;
    for(int i=0;i<=width;i++)if(attack_work[i]>0)
      for(int d=0;d<=a->strength;d++)if(part[d]>0)
        attack_next[i+d]+=attack_work[i]*part[d];
    for(int i=0;i<=next_width;i++)attack_work[i]=attack_next[i];
    width=next_width;
  }
  for(int i=0;i<=width;i++)attack_dist[i]=attack_work[i];
  return width+1;
}
static int touch_add_area(const FrontierRow *row,int target,int count,int *bank,
  int repeats){
  if(!frontier_immolation_active||repeats<=0||row->side[target][4]<=0)
    return count;
  int area_count=area_build(row,target);
  if(area_count<0)return area_count;
  for(int repeat=0;repeat<repeats;repeat++){
    int next=1-*bank,next_count=0;
    for(int n=0;n<count;n++)for(int d=0;d<area_count;d++)
      if(attack_dist[d]>0){
        FrontierOutcome out=touch_outcomes[*bank][n];
        out.kind[0]+=d;
        out.probability*=attack_dist[d];
        if(touch_add(next,&next_count,&out))return capacity_build_failure();
      }
    *bank=next;count=next_count;
  }
  return count;
}
// Diagnostic access to the native Area PMF before applying it to a cell.
__attribute__((export_name("frontier_area_probe")))
int32_t frontier_area_probe(int32_t target){
  frontier_capacity_error=0;
  if(target<0||target>1||frontier_row_count[frontier_current]<1)return -4;
  return area_build(&frontier_rows[frontier_current][0],target);
}
__attribute__((export_name("frontier_area_dist_get")))
double frontier_area_dist_get(int32_t index){
  return index>=0&&index<frontier_outcome_capacity?attack_dist[index]:0;
}
int32_t frontier_step_area_target(int32_t target,int32_t immediate);
__attribute__((export_name("frontier_step_area")))
int32_t frontier_step_area(void){
  return frontier_step_area_target(0,1);
}
__attribute__((export_name("frontier_step_area_target")))
int32_t frontier_step_area_target(int32_t target,int32_t immediate){
  if(target<0||target>1||immediate<0||immediate>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    int count=area_build(before,target);
    if(count<0)return capacity_or_descriptor_status();
    for(int d=0;d<count;d++)if(attack_dist[d]>0){
      FrontierOutcome out={{d,0,0},attack_dist[d]};
      int32_t status=frontier_expand(src,dst,before,target,immediate,&out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_fear_set")))
void frontier_fear_set(int32_t active,double probability){
  frontier_fear_active=active;
  frontier_fear_probability=probability;
}
// First Strike's figure read is distinct from BU_ApplyDamage's living count.
// Fear is sampled once here; the chosen k is retained on each frontier row for
// Haste's second First Strike block attack after the counterattack.
__attribute__((export_name("frontier_step_first")))
int32_t frontier_step_first(void){
  if(frontier_attack.haste||frontier_fear_active<0||frontier_fear_active>1||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[0][i];
    if(cell_first_figures())return 2;
    int figures=applied[4];if(figures<0)figures=0;
    frontier_attack.hp=(int32_t)before->side[1][6];
    int rolled=frontier_fear_active?(int)before->side[1][4]:0;
    if(rolled<0)return 4;
    if(frontier_grow_dice(figures>rolled?figures:rolled))return 1;
    binomial(rolled,frontier_fear_probability,fear_pmf);
    for(int k=0;k<=figures;k++){
      double draw=0;
      if(!frontier_fear_active)draw=k==figures?1:0;
      else for(int failed=0;failed<=rolled;failed++)
        if((figures-failed>0?figures-failed:0)==k)draw+=fear_pmf[failed];
      if(draw==0)continue;
      int bank=0;
      int count=touch_build(k,k,(int)before->side[1][6],&bank);
      if(count<0)return capacity_or_descriptor_status();
      if(k>0){
        count=touch_add_area(before,1,count,&bank,1);
        if(count<0)return capacity_or_descriptor_status();
      }
      for(int d=0;d<count;d++)
        if(touch_outcomes[bank][d].probability>0){
        FrontierOutcome out=touch_outcomes[bank][d];
        out.probability*=draw;
        int32_t status=frontier_expand_meta(src,dst,before,1,0,&out,k,
          (int32_t)before->side[0][4],-1,0);
        if(status)return status;
      }
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_heal_set")))
void frontier_heal_set(int32_t source,int32_t field,int32_t value){
  if(source<0||source>1)return;
  if(field==0)heal_max_figures[source]=value;
  else if(field==1)heal_base_hits[source]=value;
  else if(field==2)heal_eff_res[source]=value;
  else if(field==3)heal_active[source]=value;
}
static int heal_path_add(int bank,int *count,const int64_t *state,int64_t raw,double p){
  for(int n=0;n<*count;n++){
    HealPath *old=&heal_paths[bank][n];
    if(old->raw!=raw)continue;
    int same=1;
    for(int i=0;i<10;i++)if(old->state[i]!=state[i]){same=0;break;}
    if(same){old->probability+=p;return 0;}
  }
  if(frontier_grow_heal((int64_t)*count+1))return 1;
  HealPath *path=&heal_paths[bank][(*count)++];
  for(int i=0;i<10;i++)path->state[i]=state[i];
  path->raw=raw;path->probability=p;
  return 0;
}
static int heal_build(const int64_t *initial,int source,int figures){
  if(source<0||source>1||figures<0||
    heal_max_figures[source]<=0||heal_base_hits[source]<0)return -4;
  int count=1,bank=0;
  for(int i=0;i<10;i++)heal_paths[0][0].state[i]=initial[i];
  heal_paths[0][0].raw=0;heal_paths[0][0].probability=1;
  for(int figure=0;figure<figures;figure++){
    int next_count=0,next_bank=1-bank;
    for(int n=0;n<count;n++)for(int face=1;face<=10;face++){
      HealPath *prior=&heal_paths[bank][n];
      int64_t raw=face-heal_eff_res[source];if(raw<0)raw=0;
      for(int i=0;i<10;i++)cell[i]=prior->state[i];
      int status=cell_heal_direct(raw,heal_max_figures[source],
        heal_base_hits[source]);
      if(status)return -status;
      double p=prior->probability*(face<=2?52.0:51.0)/512.0;
      if(heal_path_add(next_bank,&next_count,cell,prior->raw+raw,p))
        return capacity_build_failure();
    }
    bank=next_bank;count=next_count;
  }
  if(bank==1)for(int n=0;n<count;n++)heal_paths[0][n]=heal_paths[1][n];
  return count;
}
// Coupled Life Steal attack with an optional same-figure-count Haste repeat,
// as the thrown phase uses. Per-figure ten-face healing branches, record
// restoration and conventional damage are generated entirely natively.
// Melee's figure reread and terminal counter healing use later operators.
__attribute__((export_name("frontier_step_life")))
int32_t frontier_step_life(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4];
    frontier_attack.hp=(int32_t)before->side[target][6];
    int bank=0;
    int count=touch_build(figures,figures*(frontier_attack.haste+1),
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(figures>0){
      count=touch_add_area(before,target,count,&bank,
        frontier_attack.haste+1);
      if(count<0)return capacity_or_descriptor_status();
    }
    int heal_count=heal_build(before->side[source],source,
      figures*(frontier_attack.haste+1));
    if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
    for(int h=0;h<heal_count;h++){
      HealPath *healed=&heal_paths[0][h];
      for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0){
        FrontierOutcome out=touch_outcomes[bank][d];
        out.kind[1]+=healed->raw;
        out.probability*=healed->probability;
        int32_t status=frontier_expand_meta(src,dst,before,target,0,&out,
          -1,-1,source,healed->state);
        if(status)return status;
      }
    }
  }
  return frontier_finish(dst);
}
// First Strike with Life Steal writes A's healed source record into each
// branch, while retaining the one Fear sample for the Haste continuation.
__attribute__((export_name("frontier_step_first_life")))
int32_t frontier_step_first_life(void){
  if(frontier_attack.haste||!heal_active[0]||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[0][i];
    if(cell_first_figures())return 2;
    int figures=applied[4];if(figures<0)figures=0;
    frontier_attack.hp=(int32_t)before->side[1][6];
    int rolled=frontier_fear_active?(int)before->side[1][4]:0;
    if(rolled<0)return 4;
    if(frontier_grow_dice(figures>rolled?figures:rolled))return 1;
    binomial(rolled,frontier_fear_probability,fear_pmf);
    for(int k=0;k<=figures;k++){
      double draw=0;
      if(!frontier_fear_active)draw=k==figures?1:0;
      else for(int failed=0;failed<=rolled;failed++)
        if((figures-failed>0?figures-failed:0)==k)draw+=fear_pmf[failed];
      if(draw==0)continue;
      int bank=0;
      int count=touch_build(k,k,(int)before->side[1][6],&bank);
      if(count<0)return capacity_or_descriptor_status();
      if(k>0){
        count=touch_add_area(before,1,count,&bank,1);
        if(count<0)return capacity_or_descriptor_status();
      }
      int heal_count=heal_build(before->side[0],0,k);
      if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
      for(int h=0;h<heal_count;h++){
        HealPath *healed=&heal_paths[0][h];
        for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.kind[1]+=healed->raw;
          out.probability*=draw*healed->probability;
          int32_t status=frontier_expand_meta(src,dst,before,1,0,&out,k,
            (int32_t)before->side[0][4],0,healed->state);
          if(status)return status;
        }
      }
    }
  }
  return frontier_finish(dst);
}
// One independent Stoning kill loop charges full target HP per failed roll.
__attribute__((export_name("frontier_kill_set")))
void frontier_kill_set(int32_t field,double value){
  if(field==0)frontier_kill_fail=value;
  else if(field==1)frontier_kill_hp=(int32_t)value;
  else if(field==2)frontier_kill_kind=(int32_t)value;
  else if(field==3)frontier_death_fail=value;
  else if(field==4)frontier_doom_strength=(int32_t)value;
}
// Conventional or automatic gaze with independent Stoning and Death kill
// loops. All three components read the same pre-gaze records.
__attribute__((export_name("frontier_step_gaze")))
int32_t frontier_step_gaze(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target||
    !__builtin_isfinite(frontier_kill_fail)||frontier_kill_fail<0||
    frontier_kill_fail>1||!__builtin_isfinite(frontier_death_fail)||
    frontier_death_fail<0||frontier_death_fail>1||
    frontier_doom_strength<0||frontier_kill_hp<=0||frontier_kill_kind<0||
    frontier_kill_kind>2||frontier_attack.haste)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int source_figures=applied[4];
    for(int i=0;i<10;i++)cell[i]=before->side[target][i];
    if(cell_apply())return 2;
    int64_t target_cap=applied[4]*applied[6]-applied[3];
    int target_figures=(int)before->side[target][4];
    // Kill loops read record figures; the call itself stops at exhausted HP.
    if(source_figures<=0||target_cap<=0)source_figures=target_figures=0;
    frontier_attack.hp=(int32_t)before->side[target][6];
    if(frontier_grow_dice(target_figures))return 1;
    int bank=0;
    int count=touch_build(source_figures,source_figures,
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(source_figures>0){
      count=touch_add_area(before,target,count,&bank,1);
      if(count<0)return capacity_or_descriptor_status();
    }
    binomial(target_figures,frontier_kill_fail,hit_pmf);
    binomial(target_figures,frontier_death_fail,frontier_death_pmf);
    int heal_count=heal_active[source]
      ?heal_build(before->side[source],source,source_figures):1;
    if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
    for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0)
      for(int k=0;k<=target_figures;k++)if(hit_pmf[k]>0)
        for(int j=0;j<=target_figures;j++)if(frontier_death_pmf[j]>0)
        for(int h=0;h<heal_count;h++){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.probability*=hit_pmf[k]*frontier_death_pmf[j];
          out.kind[frontier_kill_kind]+=(int64_t)k*before->side[target][6];
          out.kind[0]+=(int64_t)j*before->side[target][6]+
            (int64_t)source_figures*frontier_doom_strength;
          if(heal_active[source]){
            out.kind[1]+=heal_paths[0][h].raw;
            out.probability*=heal_paths[0][h].probability;
          }
          int32_t status=frontier_expand_meta(src,dst,before,target,0,
            &out,-1,-1,heal_active[source]?source:-1,
            heal_active[source]?heal_paths[0][h].state:0);
          if(status)return status;
        }
  }
  return frontier_finish(dst);
}
// Factorized terminal exchange when neither attack changes its source record.
// Both sides read the same pre-exchange row; each pending-damage history stays
// conditional on that row. A First Strike row retains its sampled Fear count
// through Haste; ordinary bilateral Fear makes one native sample per call.
__attribute__((export_name("frontier_terminal_attack_set")))
void frontier_terminal_attack_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierAttack save=frontier_attack;
  frontier_attack=frontier_terminal_attack[source];
  frontier_attack_set(field,value);
  frontier_terminal_attack[source]=frontier_attack;
  frontier_attack=save;
}
__attribute__((export_name("frontier_terminal_touch_set")))
void frontier_terminal_touch_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierTouch save=frontier_touch;
  frontier_touch=frontier_terminal_touch[source];
  frontier_touch_set(field,value);
  frontier_terminal_touch[source]=frontier_touch;
  frontier_touch=save;
}
__attribute__((export_name("frontier_terminal_touch_clear")))
void frontier_terminal_touch_clear(int32_t source){
  if(source>=0&&source<2)frontier_terminal_touch[source]=(FrontierTouch){0};
}
__attribute__((export_name("frontier_terminal_mean_get")))
double frontier_terminal_mean_get(int32_t target){
  return target>=0&&target<2?frontier_terminal_mean[target]:0;
}
// Ranged and already-resolved phase frontiers have no terminal exchange.
__attribute__((export_name("frontier_direct_means")))
int32_t frontier_direct_means(int32_t cap_a,int32_t cap_b){
  if(cap_a<0||cap_b<0)return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  double mass[2]={0,0};
  int src=frontier_current;
  for(int n=0;n<frontier_row_count[src];n++)for(int side=0;side<2;side++){
    int32_t cap=side?cap_b:cap_a;
    for(int h=frontier_rows[src][n].hist_head[side];h;
      h=frontier_hist[src][h].next){
      FrontierHist *hist=&frontier_hist[src][h];
      int64_t shown=hist->damage;
      if(shown<0)shown=0;if(shown>cap)shown=cap;
      frontier_terminal_mean[side]+=hist->mass*(double)shown;
      mass[side]+=hist->mass;
    }
  }
  for(int side=0;side<2;side++)if(mass[side]<1-1e-9||mass[side]>1+1e-9)
    return 3;
  return 0;
}
__attribute__((export_name("frontier_terminal_means")))
int32_t frontier_terminal_means(int32_t cap_a,int32_t cap_b,int32_t mode){
  frontier_capacity_error=0;
  if(cap_a<0||cap_b<0||mode<0||mode>2||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  int src=frontier_current;
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *row=&frontier_rows[src][n];
    for(int source=0;source<2;source++){
      int target=1-source,cap=target?cap_b:cap_a;
      frontier_attack=frontier_terminal_attack[source];
      for(int i=0;i<10;i++)cell[i]=row->side[source][i];
      if(cell_apply())return 2;
      int figures=applied[4];
      if(source==0&&mode==1)figures=0;
      if(source==0&&mode==2){
        if(row->fear_k<0||row->origin_figs<0)return 4;
        figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
        if(figures<0)figures=0;
      }
      int rolled=(frontier_fear_active&&!(source==0&&mode!=0))
        ?(int)row->side[1][4]:0;
      if(rolled<0)return 4;
      if(frontier_grow_dice(rolled))return 1;
      binomial(rolled,frontier_fear_probability,fear_pmf);
      frontier_touch=frontier_terminal_touch[source];
      int count=0;
      for(int failed=0;failed<=rolled;failed++)if(fear_pmf[failed]>0){
        int k=figures-failed;if(k<0)k=0;
        int bank=0;
        int current=touch_build(k,k*(frontier_attack.haste+1),
          (int)row->side[target][6],&bank);
        if(current<0)return capacity_or_descriptor_status();
        if(k>0&&frontier_terminal_area_active[source]){
          FrontierArea save_area=frontier_area;
          int save_active=frontier_immolation_active;
          frontier_area=frontier_terminal_area[source];
          frontier_immolation_active=1;
          current=touch_add_area(row,target,current,&bank,
            frontier_attack.haste+1);
          frontier_area=save_area;
          frontier_immolation_active=save_active;
          if(current<0)return capacity_or_descriptor_status();
        }
        for(int d=0;d<current;d++){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.probability*=fear_pmf[failed];
          if(terminal_touch_add(&count,&out)){
            frontier_capacity_error=1;return 1;
          }
        }
      }
      for(int d=0;d<count;d++)if(terminal_touch_mix[d].probability>0){
        for(int i=0;i<10;i++)cell[i]=row->side[target][i];
        int64_t old_pending=cell[7]+cell[8]+cell[9];
        FrontierOutcome *out=&terminal_touch_mix[d];
        cell_book(out->kind[0],out->kind[1],out->kind[2]);
        if(cell_apply_would_divide_by_zero())return 2;
        int64_t shift=cell[7]+cell[8]+cell[9]-old_pending;
        for(int h=row->hist_head[target];h;h=frontier_hist[src][h].next){
          FrontierHist *hist=&frontier_hist[src][h];
          int64_t shown=hist->damage+shift;
          if(shown<0)shown=0;
          if(shown>cap)shown=cap;
          frontier_terminal_mean[target]+=hist->mass*out->probability*(double)shown;
        }
      }
    }
  }
  return 0;
}
static int terminal_heal_build(const int64_t *initial,int side,int figures){
  if(!heal_active[side]){
    for(int i=0;i<10;i++)heal_paths[0][0].state[i]=initial[i];
    heal_paths[0][0].raw=0;heal_paths[0][0].probability=1;
    return 1;
  }
  return heal_build(initial,side,figures);
}
static int terminal_build_touch(const FrontierRow *row,int source,int target,
  const int64_t *target_state,int figures,int repeats,int *bank){
  FrontierAttack save_attack=frontier_attack;
  FrontierTouch save_touch=frontier_touch;
  frontier_attack=frontier_terminal_attack[source];
  frontier_attack.hp=(int32_t)target_state[6];
  frontier_attack.haste=repeats-1;
  frontier_touch=frontier_terminal_touch[source];
  int count=touch_build(figures,figures*repeats,
    (int)target_state[6],bank);
  if(count>=0&&figures>0&&frontier_terminal_area_active[source]){
    FrontierRow area_row=*row;
    for(int i=0;i<10;i++)area_row.side[target][i]=target_state[i];
    FrontierArea save_area=frontier_area;
    int save_active=frontier_immolation_active;
    frontier_area=frontier_terminal_area[source];
    frontier_immolation_active=1;
    count=touch_add_area(&area_row,target,count,bank,repeats);
    frontier_area=save_area;
    frontier_immolation_active=save_active;
  }
  frontier_attack=save_attack;
  frontier_touch=save_touch;
  return count;
}
static double terminal_fear_weight(int figures,int rolled,int k){
  if(!frontier_fear_active)return k==figures?1:0;
  double weight=0;
  for(int failed=0;failed<=rolled;failed++)
    if((figures-failed>0?figures-failed:0)==k)
      weight+=terminal_fear_pmf[failed];
  return weight;
}
static int terminal_raw_add(int *count,int figures,int64_t raw,double p){
  if((++terminal_raw_deadline_work&4095)==0&&frontier_deadline_hit())return 5;
  for(int i=0;i<*count;i++)if(terminal_raw[i].figures==figures&&
    terminal_raw[i].raw==raw){terminal_raw[i].probability+=p;return 0;}
  if(frontier_grow_terminal_raw((int64_t)*count+1))return 1;
  terminal_raw[(*count)++]=(TerminalRawGroup){figures,raw,p};
  return 0;
}
static int terminal_add_mean(FrontierRow *row,int target,const int64_t *state,
  int64_t normal,int64_t undead,int64_t irreversible,double p,int cap){
  prof_terminal_adds++;
  if((prof_terminal_adds&4095)==0&&frontier_deadline_hit())return 5;
  if(p==0)return 0;
  int64_t n0=word(state[7]+normal);
  int64_t n1=word(state[8]+undead);
  int64_t n2=word(state[9]+irreversible);
  if(state[4]>0&&state[6]==0){
    int64_t total=word(word(word(n0+n1)+n2));
    if(total>0&&word(total+state[3])>0)return 2;
  }
  int64_t shift=(n0-state[7])+(n1-state[8])+(n2-state[9]);
  for(int h=row->hist_head[target];h;h=frontier_hist[frontier_current][h].next){
    FrontierHist *hist=&frontier_hist[frontier_current][h];
    int64_t shown=hist->damage+shift;
    if(shown<0)shown=0;if(shown>cap)shown=cap;
    frontier_terminal_mean[target]+=hist->mass*p*(double)shown;
  }
  return 0;
}
// Exact means for the coupled terminal counter→melee exchange with Life Steal
// on either side. Counter healing changes B before A reads target figures/hits;
// counter damage is booked against A's pre-strike state. A's Haste repeat
// rereads figures restored by its first heal. First Strike mode 2 uses its
// retained Fear draw for one post-counter strike.
__attribute__((export_name("frontier_terminal_heal_means")))
int32_t frontier_terminal_heal_means(int32_t cap_a,int32_t cap_b,int32_t mode){
  frontier_capacity_error=0;
  if(cap_a<0||cap_b<0||mode<0||mode>2||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1||
    heal_active[0]<0||heal_active[0]>1||heal_active[1]<0||heal_active[1]>1)
    return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  for(int n=0;n<frontier_row_count[frontier_current];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *row=&frontier_rows[frontier_current][n];
    if(mode==1)for(int h=row->hist_head[1];h;
      h=frontier_hist[frontier_current][h].next){
      FrontierHist *hist=&frontier_hist[frontier_current][h];
      int64_t shown=hist->damage;
      if(shown<0)shown=0;if(shown>cap_b)shown=cap_b;
      frontier_terminal_mean[1]+=hist->mass*(double)shown;
    }
    for(int i=0;i<10;i++)cell[i]=row->side[1][i];
    if(cell_apply())return 2;
    int b_figures=applied[4];
    int b_rolled=frontier_fear_active?(int)row->side[1][4]:0;
    if(b_rolled<0)return 4;
    if(frontier_grow_dice(b_figures>b_rolled?b_figures:b_rolled))return 1;
    binomial(b_rolled,frontier_fear_probability,terminal_fear_pmf);
    for(int kb=0;kb<=b_figures;kb++)
      terminal_counter_fear[kb]=terminal_fear_weight(b_figures,b_rolled,kb);
    for(int kb=0;kb<=b_figures;kb++){
      double fear_b=terminal_counter_fear[kb];
      if(fear_b==0)continue;
      int b_bank=0;
      int b_repeats=frontier_terminal_attack[1].haste+1;
      int b_count=terminal_build_touch(row,1,0,row->side[0],kb,b_repeats,
        &b_bank);
      if(b_count<0)return capacity_or_descriptor_status();
      for(int d=0;d<b_count;d++)
        terminal_counter_outcomes[d]=touch_outcomes[b_bank][d];
      int b_heals=terminal_heal_build(row->side[1],1,
        kb*b_repeats);
      if(b_heals<0)return b_heals==-4?capacity_or_descriptor_status():2;
      for(int i=0;i<b_heals;i++)terminal_counter_paths[i]=heal_paths[0][i];
      for(int bh=0;bh<b_heals;bh++){
        HealPath bpath=terminal_counter_paths[bh];
        double b_probability=fear_b*bpath.probability;
        for(int db=0;db<b_count;db++)
          if(terminal_counter_outcomes[db].probability>0){
          FrontierOutcome *bout=&terminal_counter_outcomes[db];
          int status=terminal_add_mean(row,0,row->side[0],bout->kind[0],
            bout->kind[1]+bpath.raw,bout->kind[2],
            b_probability*bout->probability,cap_a);
          if(status)return status;
        }
        if(mode==1)continue;
        for(int i=0;i<10;i++)cell[i]=row->side[0][i];
        if(cell_apply())return 2;
        int a_figures=applied[4];
        if(mode==2){
          if(row->fear_k<0||row->origin_figs<0)return 4;
          a_figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
          if(a_figures<0)a_figures=0;
        }
        int a_rolled=mode==0&&frontier_fear_active?(int)bpath.state[4]:0;
        if(a_rolled<0)return 4;
        if(frontier_grow_dice(a_figures>a_rolled?a_figures:a_rolled))return 1;
        binomial(a_rolled,frontier_fear_probability,terminal_fear_pmf);
        for(int ka=0;ka<=a_figures;ka++){
          double fear_a=mode==2?(ka==a_figures?1:0)
            :terminal_fear_weight(a_figures,a_rolled,ka);
          if(fear_a==0)continue;
          int first_bank=0;
          int first_count=terminal_build_touch(row,0,1,bpath.state,ka,1,
            &first_bank);
          if(first_count<0)return capacity_or_descriptor_status();
          for(int d=0;d<first_count;d++)
            terminal_first_outcomes[d]=touch_outcomes[first_bank][d];
          int first_heals=terminal_heal_build(row->side[0],0,ka);
          if(first_heals<0)return first_heals==-4?capacity_or_descriptor_status():2;
          for(int i=0;i<first_heals;i++)terminal_first_paths[i]=heal_paths[0][i];
          // Healing state controls the repeat's figure count, but attack
          // damage reads only that count and the sum of raw drains. Aggregate
          // the healing branches on those two values before rolling damage.
          int raw_count=0;
          for(int ah=0;ah<first_heals;ah++){
            HealPath first=terminal_first_paths[ah];
            int second_figures=mode==0&&frontier_terminal_attack[0].haste
              ?ka+(int)first.state[4]-(int)row->side[0][4]:0;
            if(second_figures<0)second_figures=0;
            int second_heals;
            if(second_figures==0){
              heal_paths[0][0]=first;
              heal_paths[0][0].raw=0;
              heal_paths[0][0].probability=1;
              second_heals=1;
            }else{
              second_heals=terminal_heal_build(first.state,0,second_figures);
              if(second_heals<0)return second_heals==-4?capacity_or_descriptor_status():2;
            }
            for(int sh=0;sh<second_heals;sh++){
              HealPath *second=&heal_paths[0][sh];
              // The counter was pending while A healed. Validate its native
              // application against the healed A record before finalizing it.
              for(int db=0;db<b_count;db++)
                if(terminal_counter_outcomes[db].probability>0){
                for(int i=0;i<10;i++)cell[i]=second->state[i];
                FrontierOutcome *bout=&terminal_counter_outcomes[db];
                cell_book(bout->kind[0],bout->kind[1]+bpath.raw,
                  bout->kind[2]);
                if(cell_apply_would_divide_by_zero())return 2;
              }
              int64_t raw=first.raw+second->raw;
              int status=terminal_raw_add(&raw_count,second_figures,raw,
                first.probability*second->probability);
              if(status)return status;
            }
          }
          for(int g=0;g<raw_count;g++){
            TerminalRawGroup group=terminal_raw[g];
            int second_bank=0,second_count;
            if(group.figures==0){
              touch_outcomes[0][0]=(FrontierOutcome){{0,0,0},1};
              second_count=1;
            }else{
              second_count=terminal_build_touch(row,0,1,bpath.state,
                group.figures,1,&second_bank);
              if(second_count<0)return capacity_or_descriptor_status();
            }
            double p=b_probability*fear_a*group.probability;
            for(int d1=0;d1<first_count;d1++)
              if(terminal_first_outcomes[d1].probability>0)
              for(int d2=0;d2<second_count;d2++)
                if(touch_outcomes[second_bank][d2].probability>0){
                FrontierOutcome *first_out=&terminal_first_outcomes[d1];
                FrontierOutcome *second_out=&touch_outcomes[second_bank][d2];
                int status=terminal_add_mean(row,1,bpath.state,
                  first_out->kind[0]+second_out->kind[0],
                  group.raw+first_out->kind[1]+second_out->kind[1],
                  first_out->kind[2]+second_out->kind[2],
                  p*first_out->probability*second_out->probability,cap_b);
                if(status)return status;
              }
          }
        }
      }
    }
  }
  return 0;
}
__attribute__((export_name("frontier_count")))
int32_t frontier_count(void){return frontier_row_count[frontier_current];}
__attribute__((export_name("frontier_hist_count")))
int32_t frontier_hist_count_get(void){return frontier_hist_count[frontier_current];}
__attribute__((export_name("frontier_state_get")))
int64_t frontier_state_get(int32_t row,int32_t side,int32_t index){
  if(row<0||row>=frontier_row_count[frontier_current]||side<0||side>1||index<0||index>=10)return 0;
  return frontier_rows[frontier_current][row].side[side][index];
}
__attribute__((export_name("frontier_hist_head")))
int32_t frontier_hist_head(int32_t row,int32_t side){
  if(row<0||row>=frontier_row_count[frontier_current]||side<0||side>1)return 0;
  return frontier_rows[frontier_current][row].hist_head[side];
}
__attribute__((export_name("frontier_hist_next")))
int32_t frontier_hist_next(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].next:0;}
__attribute__((export_name("frontier_hist_damage")))
int64_t frontier_hist_damage(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].damage:0;}
__attribute__((export_name("frontier_hist_mass")))
double frontier_hist_mass(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].mass:0;}

// The matrix plan is a numeric projection of the native click snapshot. It is
// kept in WASM so a cell needs one admission/plan call and one solve call.
// The five slots follow BU_AttackTarget's ranged, shared A/B, melee A/B order.
typedef struct {
  double attack[10],touch[7],area[7],heal[4],kill[5];
  int active,area_active;
} NativePlanPhase;
static NativePlanPhase native_plan_phase[5];
static int32_t native_plan_seed[2][10],native_plan_cap[2];
static int32_t native_plan_flags[8]; // ranged, first, haste A/B, ranged repeat, sleep A/B, wall
static double native_plan_fear;
static FrontierArea native_plan_wall;
static uint32_t native_plan_input_end;

static NativePlanPhase *native_phase(int slot){return &native_plan_phase[slot];}
static int32_t *native_words(int slot){return &ctx_result[65+slot*PH_WORDS];}
static void native_phase_build(int slot,int target_inv,int target_blur,int haste,
                               int gaze){
  NativePlanPhase *p=native_phase(slot);
  int32_t *ph=native_words(slot),*sc=&ctx_result[240+slot*SC_WORDS];
  int source=slot==2||slot==4, target=1-source;
  // The slot mask determines whether a descriptor exists. The special thrown
  // and gaze gates are selected by native_plan_solve below.
  p->active=1;
  p->attack[0]=gaze&&sc[10]==104?0:ph[1];
  p->attack[1]=(double)ph[2]/512;
  p->attack[2]=ph[4];p->attack[3]=(double)ph[3]/512;
  p->attack[4]=native_plan_seed[target][6];
  p->attack[5]=target_inv;p->attack[6]=haste;
  p->attack[7]=ph[6];p->attack[8]=(double)target_blur/512;
  p->attack[9]=gaze?ctx_result[33+27+target]:ph[5];
  p->touch[0]=ph[8];p->touch[1]=(double)ph[9]/512;
  p->touch[2]=ph[7];p->touch[3]=(double)ph[10]/512;
  p->touch[4]=(double)ph[11]/512;p->touch[5]=(double)ph[12]/512;
  p->touch[6]=(double)ph[13]/512;
  p->area_active=!!ph[23];
  int area_exit=ph[23]&&(ph[24]||sc[0]);
  p->area[0]=area_exit?0:ph[25];
  p->area[1]=!ph[23]||area_exit?0:(double)ph_chance(8,0)/512;
  p->area[2]=area_exit?0:(ph[27]>0?ph[27]:0);
  p->area[3]=!ph[23]||area_exit?0:(double)ph_chance(8-sc[16],0)/512;
  p->area[4]=ph[30];p->area[5]=ph[29];p->area[6]=!!area_exit;
  int drains=ph[31]&&sc[30]+sc[25]<10;
  p->heal[0]=ctx_result[33+16+source]?ctx_result[33+source*8+7]:0;
  p->heal[1]=ctx_result[33+16+source]
    ?ctx_result[33+source*8+6]-ctx_result[33+source*8+5]:0;
  p->heal[2]=drains?sc[30]+sc[25]:0;
  p->heal[3]=drains;
  p->kill[0]=(double)ph[21]/512;p->kill[1]=native_plan_seed[target][6];
  p->kill[2]=2;p->kill[3]=(double)ph[22]/512;
  p->kill[4]=gaze&&sc[10]==104?ph[1]:0;
}

// Returns 0 for an admitted plan, 1 for a semantic refusal, -1 for invalid
// packed input. A separate status means the solver never invents a zero plan.
__attribute__((export_name("native_plan_pair")))
int32_t native_plan_pair(int32_t a,int32_t b,int32_t context,
                         int32_t click_map_ptr,int32_t special_map_ptr,
                         int32_t seed_map_ptr,int32_t input_end){
  int mask=click_context_pair(a,b,context,click_map_ptr,special_map_ptr,
    seed_map_ptr);
  if(mask<0)return -1;
  if(ctx_result[0]!=0||(ctx_result[11]&1))return 1;
  native_plan_input_end=(uint32_t)input_end;
  int ranged=ctx_result[2];
  for(int side=0;side<2;side++){
    int *seed=&ctx_result[435+side*13];
    for(int i=0;i<7;i++)native_plan_seed[side][i]=seed[i];
    for(int i=7;i<10;i++)native_plan_seed[side][i]=0;
    native_plan_cap[side]=seed[7]>0?seed[7]:0;
  }
  native_plan_flags[0]=ranged;
  native_plan_flags[1]=ctx_result[33+23];
  native_plan_flags[2]=ctx_result[33+24];
  native_plan_flags[3]=ctx_result[33+25];
  native_plan_flags[4]=ctx_result[33+26];
  native_plan_flags[5]=ctx_result[33+27];
  native_plan_flags[6]=ctx_result[33+28];
  native_plan_flags[7]=ctx_result[21];
  native_plan_fear=(double)ctx_result[19]/512;
  int *wall=&ctx_result[21];
  native_plan_wall=(FrontierArea){.strength=wall[1]?0:wall[2],
    .hit=!wall[0]||wall[1]?0:(double)ph_chance(8,0)/512,
    .defense=wall[1]?0:(wall[4]>0?wall[4]:0),
    .block=!wall[0]||wall[1]?0:(double)ph_chance(8-wall[5],0)/512,
    .invulnerability=wall[6],.automatic=wall[7],.exit=!!wall[1]};
  for(int slot=0;slot<5;slot++){
    native_plan_phase[slot]=(NativePlanPhase){0};
    if(!(mask&(1<<slot)))continue;
    int target=slot==2||slot==4?0:1;
    int on=target==0?(mask&16?4:mask&4?2:-1)
      :(mask&8?3:mask&2?1:mask&1?0:-1);
    int inv=on>=0?!!native_words(on)[17]*2:0;
    int blur=on>=0?native_words(on)[18]:0;
    int haste=slot==0?native_plan_flags[4]:slot==1?native_plan_flags[2]:
      slot==3?native_plan_flags[2]&&!native_plan_flags[1]:
      slot==4?native_plan_flags[3]:0;
    int gaze=(slot==1||slot==2)&&ctx_result[240+slot*SC_WORDS+10]>=103;
    if(gaze)haste=0;
    native_phase_build(slot,inv,blur,haste,gaze);
  }
  return 0;
}

__attribute__((export_name("native_plan_cap_get")))
int32_t native_plan_cap_get(int32_t side){return side>=0&&side<2?native_plan_cap[side]:0;}
__attribute__((export_name("native_plan_flag_get")))
int32_t native_plan_flag_get(int32_t index){return index>=0&&index<8?native_plan_flags[index]:0;}
__attribute__((export_name("native_plan_seed_get")))
int32_t native_plan_seed_get(int32_t side,int32_t index){
  return side>=0&&side<2&&index>=0&&index<10?native_plan_seed[side][index]:0;
}
__attribute__((export_name("native_plan_phase_get")))
double native_plan_phase_get(int32_t slot,int32_t group,int32_t index){
  if(slot<0||slot>=5||index<0)return 0;
  NativePlanPhase *p=native_phase(slot);
  if(group==0&&index<10)return p->attack[index];
  if(group==1&&index<7)return p->touch[index];
  if(group==2&&index<7)return p->area[index];
  if(group==3&&index<4)return p->heal[index];
  if(group==4&&index<5)return p->kill[index];
  if(group==5&&index<2)return index?p->area_active:p->active;
  return 0;
}
__attribute__((export_name("native_plan_fear_get")))
double native_plan_fear_get(void){return native_plan_fear;}
__attribute__((export_name("native_plan_wall_get")))
double native_plan_wall_get(int32_t index){
  switch(index){
    case 0:return native_plan_wall.strength;
    case 1:return native_plan_wall.hit;
    case 2:return native_plan_wall.defense;
    case 3:return native_plan_wall.block;
    case 4:return native_plan_wall.invulnerability;
    case 5:return native_plan_wall.automatic;
    case 6:return native_plan_wall.exit;
    default:return 0;
  }
}

static void native_load(int slot){
  NativePlanPhase *p=native_phase(slot);
  frontier_attack=(FrontierAttack){(int)p->attack[0],(int)p->attack[2],
    (int)p->attack[4],(int)p->attack[5],(int)p->attack[6],(int)p->attack[7],
    (int)p->attack[9],p->attack[1],p->attack[3],p->attack[8]};
  frontier_touch=(FrontierTouch){(int)p->touch[0],(int)p->touch[2],
    p->touch[1],p->touch[3],p->touch[4],p->touch[5],p->touch[6]};
  frontier_area=(FrontierArea){(int)p->area[0],(int)p->area[2],
    (int)p->area[4],(int)p->area[5],(int)p->area[6],
    p->area[1],p->area[3]};
  frontier_immolation_active=p->area_active;
  int side=slot==2||slot==4;
  heal_max_figures[side]=(int)p->heal[0];
  heal_base_hits[side]=(int)p->heal[1];
  heal_eff_res[side]=(int)p->heal[2];
  heal_active[side]=(int)p->heal[3];
}

// The plan's numeric fields are the only combat input here. The existing
// frontier transitions retain the exact state and correlation semantics.
__attribute__((export_name("native_plan_solve")))
int32_t native_plan_solve(double deadline){
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)
    frontier_seed_cell[side][i]=native_plan_seed[side][i];
  frontier_reset();
  if(native_plan_input_end>frontier_heap_cursor)
    frontier_heap_cursor=(native_plan_input_end+7u)&~7u;
  frontier_profile_reset();frontier_set_deadline(deadline);
  if(frontier_deadline_hit())return 5;
  int cap_a=native_plan_cap[0],cap_b=native_plan_cap[1];
  if(native_plan_flags[5]){
    frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
    return 0;
  }
  frontier_fear_active=ctx_result[17]&&native_plan_fear>0;
  frontier_fear_probability=native_plan_fear;
  if(native_plan_flags[0]){
    native_load(0);
    int status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    return status?status:frontier_direct_means(cap_a,cap_b);
  }
  int status=0;
  if(ctx_result[33+29]){
    native_load(1);
    status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    if(status)return status;
  }
  for(int side=0;side<2;side++)if(ctx_result[33+30+side]){
    int slot=side?2:1;
    native_load(slot);
    NativePlanPhase *p=native_phase(slot);
    frontier_kill_fail=p->kill[0];frontier_kill_hp=(int)p->kill[1];
    frontier_kill_kind=(int)p->kill[2];
    frontier_death_fail=p->kill[3];frontier_doom_strength=(int)p->kill[4];
    status=frontier_step_gaze(side,1-side);
    if(status)return status;
  }
  if(native_plan_flags[7]){
    frontier_area=native_plan_wall;
    status=frontier_step_area();
    if(status)return status;
  }
  if(native_plan_flags[1]){
    native_load(3);frontier_attack.haste=0;
    status=heal_active[0]?frontier_step_first_life():frontier_step_first();
    if(status)return status;
  }
  for(int side=0;side<2;side++){
    int slot=side?4:3;
    native_load(slot);
    frontier_terminal_attack[side]=frontier_attack;
    frontier_terminal_touch[side]=frontier_touch;
    frontier_terminal_area[side]=frontier_area;
    frontier_terminal_area_active[side]=frontier_immolation_active;
  }
  if(native_plan_flags[6])frontier_terminal_attack[1].strength=0;
  int mode=native_plan_flags[1]?(native_plan_flags[2]?2:1):0;
  return heal_active[0]||heal_active[1]
    ?frontier_terminal_heal_means(cap_a,cap_b,mode)
    :frontier_terminal_means(cap_a,cap_b,mode);
}
