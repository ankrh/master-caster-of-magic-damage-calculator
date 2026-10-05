// Click admission: the click query and the matching of the two units' squares.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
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
