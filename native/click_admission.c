// Click admission: the matchup's entry tests, the squares the two units stand on, and card A's
// click on the defender's square through Combat_Click_Grid_Square and Battle_Unit_Attack up to
// its BU_AttackTarget call. The JavaScript port of the same steps is dosMatchPreparedUnits,
// dosFinishClick and dosDirectClick (Calculator/dos_run.js) over the routines of
// Calculator/dos_attack.js; the functions here carry the same names.
// Part of the matrix module; included by native/matrix.c, not compiled alone.

// Click-table fields, in the order of DOS_NATIVE_CLICK_FIELDS (dos_matrix_native_abi.js).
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
__attribute__((export_name("admit_click_field_count")))
int32_t admit_click_field_count(void){return CQ_FIELD_COUNT;}

// The fields a Combat_Grid_Cell_Has_City_Wall read takes from one index table.
typedef struct { int walled,city_walls,wall_0; } CityWallFields;
static const CityWallFields CLICK_CITY_WALL_FIELDS={CQ_WALLED,CQ_CITY_WALLS,CQ_WALL_0};

// The click's outcome. Its codes are the JavaScript reader's (dosNativeAdmissionResult):
// statuses index its refusal kinds, sites index DOS_NATIVE_CLICK_SITES.
enum { CLICK_ATTACK, CLICK_STOPPED, CLICK_WALL, CLICK_REFUSED, CLICK_POSITION, CLICK_ENTRY };
enum {
  SITE_NONE,
  SITE_6D3C1, SITE_6D1F3, SITE_6D209, SITE_6D299, SITE_6D2ED, SITE_6D30F, SITE_6D36A,
  SITE_6D3A9,                                   // Combat_Click_Grid_Square
  SITE_9ADD0, SITE_9AE23, SITE_9AE55, SITE_9AE5C, SITE_9AE8E, SITE_9AEC0, SITE_9AEE1,
  SITE_9AECF, SITE_9B20E, SITE_9B229, SITE_9B23B, SITE_9B28F, // Battle_Unit_Attack
  SITE_SAILING_CITY,                            // CLAUDE.md, deliberate deviations
  SITE_75E39, SITE_9EA99, SITE_7B750, SITE_75FF5, // FUN_75D93, FUN_9E979, FUN_7B750
  SITE_RANGED_GATE,                             // named by the JavaScript reader only
  SITE_CITY_POSITIONS, SITE_GRID_DISTANCE,      // CLAUDE.md, Rulings: positions
};
// The clicked grid cell (dosDirectClickedCell): a battle unit index, the wall mark
// CMB_GRID_WALL_CELL, or an empty byte.
enum { CELL_ATTACKER=0, CELL_DEFENDER=1, CELL_WALL=99, CELL_EMPTY=-2 };
// The redraw's Image_Effect values the click reads (F509).
enum { IMAGE_NONE=0, IMAGE_BLACK_SLEEP=1, IMAGE_WARPED=3, IMAGE_INVISIBLE_SEEN=4,
  IMAGE_INVISIBLE_HIDDEN=5 };
// The tests BU_AttackTarget makes on the admitted click (attack_calls.c).
enum { QUERY_RANGED_GATE=1, QUERY_WALL_OF_FIRE=2 };

// One click on the defender's square. Its fields are int32 words in the order the JavaScript
// reader decodes them (dosNativeAdmissionResult).
typedef struct {
  int32_t status,site;
  int32_t ranged;              // Battle_Unit_Attack's ranged flag to BU_AttackTarget
  int32_t ranged_check;        // Check_Attack_Ranged for the pair
  int32_t clicked_cell;
  int32_t image_effect[2];
  int32_t distance;            // Range_To_Battle_Unit
  Square target;               // Battle_Unit_Attack's cgx, cgy
  int32_t intact_wall;         // Combat_Grid_Cell_Has_City_Wall on the defender's square
  int32_t query_flags;
} CombatClick;
// The matchup's admission: the click on the squares the units stand on, and the number of
// candidate square pairs.
typedef struct {
  CombatClick click;
  Square square[2];
  int32_t candidate_count;
} ClickAdmission;

static int abs_int(int v){return v<0?-v:v;}
static int max_int(int a,int b){return a>b?a:b;}
static int min_int(int a,int b){return a<b?a:b;}

// Range_To_Battle_Unit (combat.c:2776; 131:0x9B53F..0x9B585).
static int Range_To_Battle_Unit(Square first,Square second){
  int dx=abs_int(first.cgx-second.cgx),dy=abs_int(first.cgy-second.cgy);
  return dx>dy?dx:dy;
}
// Battle_Unit_Has_Ranged_Attack (combat.c:2788; 131:0x9BB1E..0x9BB34).
static int Battle_Unit_Has_Ranged_Attack(int ranged_type){
  return ranged_type>0&&ranged_type<100;
}
// The boulder, missile or magic ranged class Combat_Click_Grid_Square tests before an attack it
// cannot otherwise make (131:0x6D2E1..0x6D2ED, 0x6D35E..0x6D36A, 0x6D39D..0x6D3A9).
static int ranged_class_fires(int ranged_type){
  int ranged_class=ranged_type/10;
  return ranged_class>=1&&ranged_class<=3;
}
// Battle_Unit_In_City_Wall_Box (combat.c:3063; 131:0x9EFF6..0x9F045).
static int Battle_Unit_In_City_Wall_Box(Square s){
  return s.cgx>=5&&s.cgx<=8&&s.cgy>=10&&s.cgy<=13;
}
// Combat_Grid_Cell_Has_City_Wall (combat.c:4178; 131:0x9F05D..0x9F0AA), reading the battlefield
// words from `unit`'s row through `indexes`. A damaged City walls setting reads as no wall:
// dosFinishClick writes the damaged walls[] words 2 before the square search.
static int Combat_Grid_Cell_Has_City_Wall(const MatrixInput *in,const int32_t *indexes,
                                          CityWallFields f,int32_t unit,Square s){
  if(!abi_field(unit,in->context,indexes,f.walled)||!Battle_Unit_In_City_Wall_Box(s))return 0;
  if(abi_field(unit,in->context,indexes,f.city_walls)==1)return 0;
  if(s.cgx>=6&&s.cgx<=7&&s.cgy>=11&&s.cgy<=12)return 0;
  return abi_field(unit,in->context,indexes,f.wall_0+(s.cgy-10)*4+s.cgx-5)==1;
}
// Battle_Unit_Is_Flying (combat.c, section F442; 131:0x7635B..0x76455). Its enchantment set
// here is the battle and unit records', without item_enchantments.
static int Battle_Unit_Is_Flying(const MatrixInput *in,int32_t unit){
  uint32_t ench=(uint32_t)click_read(in,unit,CQ_ENCHANTMENTS)
    |(uint32_t)click_read(in,unit,CQ_UNIT_ENCHANTMENTS);
  int flying=(ench&0x00030000u)||((uint32_t)click_read(in,unit,CQ_ROW_MOVE_FLAGS)&8u)
    ||((uint32_t)click_read(in,unit,CQ_MOVE_FLAGS)&8u);
  return flying&&!((uint32_t)click_read(in,unit,CQ_EFFECTS)&0x0440u);
}
// BU_Can_Reach_Target (combat.c, section F442; 131:0x76472..0x764B8).
static int BU_Can_Reach_Target(const MatrixInput *in,int32_t attacker,int32_t defender){
  if(Battle_Unit_Is_Flying(in,attacker))return 1;
  if(Battle_Unit_Is_Flying(in,defender))return click_read(in,attacker,CQ_RANGED_TYPE)>0;
  return 1;
}
// BU_Can_Melee_Across_City_Wall (combat.c, section F442; 131:0x87D3C..0x87E0E).
static int BU_Can_Melee_Across_City_Wall(const MatrixInput *in,int32_t attacker,
                                         Square from,Square to){
  if(!click_read(in,attacker,CQ_WALLED))return 1;
  if((uint32_t)click_read(in,attacker,CQ_MOVE_FLAGS)&0x0098u)return 1;
  if((uint32_t)click_read(in,attacker,CQ_ABILITIES)&0x0800u)return 1;
  if(!Battle_Unit_In_City_Wall_Box(to))return 1;
  if(Battle_Unit_In_City_Wall_Box(from))return 1;
  if(to.cgx==8&&to.cgy==12)return 1;
  if(!Combat_Grid_Cell_Has_City_Wall(in,in->click,CLICK_CITY_WALL_FIELDS,attacker,to))return 1;
  return 0;
}
// Check_Attack_Ranged (combat.c:4090; 131:0x876CE..0x87809): 0 visible, 1 invisible,
// 2 Wall of Darkness.
static int Check_Attack_Ranged(const MatrixInput *in,int32_t attacker,int32_t defender,
                               Square from,Square to){
  uint32_t ae=(uint32_t)click_read(in,attacker,CQ_ENCHANTMENTS)
    |(uint32_t)click_read(in,attacker,CQ_UNIT_ENCHANTMENTS)
    |(uint32_t)click_read(in,attacker,CQ_ITEM_ENCHANTMENTS);
  uint32_t de=(uint32_t)click_read(in,defender,CQ_ENCHANTMENTS)
    |(uint32_t)click_read(in,defender,CQ_UNIT_ENCHANTMENTS)
    |(uint32_t)click_read(in,defender,CQ_ITEM_ENCHANTMENTS);
  int result=0;
  if(!((ae&0x00400000u)||((uint32_t)click_read(in,attacker,CQ_ATTRIBS)&8u))
      &&((de&0x8000u)||((uint32_t)click_read(in,defender,CQ_ABILITIES)&0x40u)))result=1;
  if(click_read(in,attacker,CQ_DARKNESS)&&!(ae&0x00400000u)
      &&Battle_Unit_In_City_Wall_Box(to)&&!Battle_Unit_In_City_Wall_Box(from))result=2;
  return result;
}

// The redraw's click-visible Image_Effect of an active unit, with its one opposing witness at
// `distance` (dosClickImageEffect).
static int click_image_effect(const MatrixInput *in,int32_t unit,int32_t other,int distance){
  int effect=click_read(in,unit,CQ_EFFECTS);
  int image=effect&0x0380?IMAGE_WARPED:effect&0x40?IMAGE_BLACK_SLEEP:IMAGE_NONE;
  uint32_t ench=(uint32_t)click_read(in,unit,CQ_ENCHANTMENTS)
    |(uint32_t)click_read(in,unit,CQ_UNIT_ENCHANTMENTS);
  if((ench&0x8000u)||((uint32_t)click_read(in,unit,CQ_ABILITIES)&0x40u)){
    int seen=click_read(in,unit,CQ_CONTROLLER)!=click_read(in,other,CQ_CONTROLLER)
      &&click_read(in,other,CQ_STATUS)==0
      &&(((uint32_t)click_read(in,other,CQ_ATTRIBS)&8u)||distance<2);
    image=(seen||click_read(in,unit,CQ_CONTROLLER)==click_read(in,unit,CQ_VISIBLE_PLAYER))
      ?IMAGE_INVISIBLE_SEEN:IMAGE_INVISIBLE_HIDDEN;
  }
  return image;
}
// FUN_6D3EE's final byte at the defender's square (dosDirectClickedCell).
static int direct_clicked_cell(const MatrixInput *in,int32_t attacker,int32_t defender,
                               const CombatClick *click,Square from,Square to){
  if(from.cgx==to.cgx&&from.cgy==to.cgy)return CELL_ATTACKER;
  if(click_read(in,defender,CQ_STATUS)==0&&click->image_effect[1]!=IMAGE_INVISIBLE_HIDDEN)
    return CELL_DEFENDER;
  if(click_read(in,attacker,CQ_WALLED)
      &&click_read(in,attacker,CQ_CONTROLLER)==click_read(in,attacker,CQ_ATTACKER_PLAYER)
      &&((uint32_t)click_read(in,attacker,CQ_ABILITIES)&8u)&&click->intact_wall)
    return CELL_WALL;
  return CELL_EMPTY;
}

static void click_stopped(CombatClick *click,int site){
  click->status=CLICK_STOPPED;click->site=site;
}
// Battle_Unit_Attack (combat.c, section F442), to its BU_AttackTarget call (131:0x9AF40). The
// ranged block is the pair's Check_Attack_Ranged (131:0x9AD5E), which direct_click states.
static void Battle_Unit_Attack(const MatrixInput *in,int32_t attacker,int32_t defender,
                               Square to,CombatClick *click){
  if(click->clicked_cell==CELL_WALL){                                        // 131:0x9AD2C
    click->status=CLICK_WALL;
    if(!((uint32_t)click_read(in,attacker,CQ_ABILITIES)&8u)){click->site=SITE_9B20E;return;}
    if(click_read(in,attacker,CQ_CONTROLLER)==click_read(in,attacker,CQ_DEFENDER_PLAYER)){
      click->site=SITE_9B229;return;
    }
    if(!click->intact_wall){click->site=SITE_9B23B;return;}
    click->site=SITE_9B28F;return;
  }
  click->target=to;                                                          // 131:0x9AD41, 0x9AD55
  int ranged_block=click->ranged_check;
  int ranged=click_read(in,attacker,CQ_RANGED),melee=click_read(in,attacker,CQ_MELEE);
  int type=click_read(in,attacker,CQ_RANGED_TYPE);
  if(click->distance>1){                                                     // 131:0x9AD74
    if(ranged_block){click->status=CLICK_REFUSED;click->site=SITE_9ADD0;return;}
    click->ranged=1;click->site=SITE_9AE23;
  }else if(ranged>melee/2&&Battle_Unit_Has_Ranged_Attack(type)){             // 131:0x9AE55, 0x9AE5C
    int ranged_class=type/10;
    uint32_t attribs=(uint32_t)click_read(in,defender,CQ_ATTRIBS);
    if(ranged_class==2&&(attribs&4u))click->site=SITE_9AE8E;
    else if(ranged_class==3&&(attribs&32u))click->site=SITE_9AEC0;
    else{click->ranged=1;click->site=SITE_9AECF;}
  }else click->site=ranged>melee/2?SITE_9AE5C:SITE_9AE55;
  if(ranged_block){                                                          // 131:0x9AEDB
    if(click->ranged)click->site=SITE_9AEE1;
    click->ranged=0;
  }
}
// Combat_Click_Grid_Square (combat.c, section F442) on the defender's square.
static void Combat_Click_Grid_Square(const MatrixInput *in,int32_t attacker,int32_t defender,
                                     Square from,Square to,CombatClick *click){
  int target=click->clicked_cell;
  if(target!=CELL_WALL){                                                     // 131:0x6D1C7
    if(target<0){click_stopped(click,SITE_6D3C1);return;}
    int32_t clicked=target==CELL_ATTACKER?attacker:defender;
    if(click_read(in,clicked,CQ_CONTROLLER)==click_read(in,attacker,CQ_CONTROLLER)){
      click_stopped(click,SITE_6D1F3);return;
    }
    if(click_read(in,clicked,CQ_STATUS)!=0){click_stopped(click,SITE_6D209);return;}
  }
  if(click_read(in,attacker,CQ_MOVEMENT)<=0){click_stopped(click,SITE_6D299);return;}
  int adjacent=click->distance<=1;
  int fires=ranged_class_fires(click_read(in,attacker,CQ_RANGED_TYPE));
  if(target==CELL_WALL){                                                     // 131:0x6D2A3
    if(!adjacent&&!fires){click_stopped(click,SITE_6D2ED);return;}
  }else if(!BU_Can_Reach_Target(in,attacker,defender)){                     // 131:0x6D308
    click_stopped(click,SITE_6D30F);return;
  }else if(adjacent){                                                        // 131:0x6D317
    if(!BU_Can_Melee_Across_City_Wall(in,attacker,from,to)&&!fires){
      click_stopped(click,SITE_6D36A);return;
    }
  }else if(!fires){click_stopped(click,SITE_6D3A9);return;}
  Battle_Unit_Attack(in,attacker,defender,to,click);
}
// The click with the units on `from` and `to` (dosDirectClick): the redraw's image effects,
// the clicked cell, and the click handler. Every candidate pair publishes its distance, image
// effects, wall and Check_Attack_Ranged, whether or not the click reaches Battle_Unit_Attack.
static CombatClick direct_click(const MatrixInput *in,int32_t attacker,int32_t defender,
                                Square from,Square to){
  CombatClick click={0};
  click.distance=Range_To_Battle_Unit(from,to);
  click.image_effect[0]=click_image_effect(in,attacker,defender,click.distance);
  click.image_effect[1]=click_image_effect(in,defender,attacker,click.distance);
  click.intact_wall=Combat_Grid_Cell_Has_City_Wall(in,in->click,CLICK_CITY_WALL_FIELDS,
    attacker,to);
  click.clicked_cell=direct_clicked_cell(in,attacker,defender,&click,from,to);
  click.ranged_check=Check_Attack_Ranged(in,attacker,defender,from,to);
  Combat_Click_Grid_Square(in,attacker,defender,from,to,&click);
  return click;
}

// The squares (CLAUDE.md, Rulings: positions). A city position names rectangles of squares
// (dosCityPositionRegions): outside, wall or inner, the wall ring split around the gate.
typedef struct {int x0,y0,x1,y1;} SquareRect;
typedef struct {Square a,b;} SquarePair;
enum { SQUARE_PAIR_CAP=512 };
static int city_position_regions(int kind,SquareRect *r){
  if(kind==0){r[0]=(SquareRect){0,0,20,9};r[1]=(SquareRect){0,10,4,13};
    r[2]=(SquareRect){9,10,20,13};r[3]=(SquareRect){0,14,20,21};return 4;}
  if(kind==2){r[0]=(SquareRect){6,11,7,12};return 1;}
  int n=0;int walls[4][4]={{5,10,8,10},{5,13,8,13},{5,11,5,12},{8,11,8,12}};
  for(int i=0;i<4;i++){
    SquareRect q={walls[i][0],walls[i][1],walls[i][2],walls[i][3]};
    if(8<q.x0||8>q.x1||12<q.y0||12>q.y1){r[n++]=q;continue;}
    r[n++]=(SquareRect){8,12,8,12};
    SquareRect parts[4]={{q.x0,q.y0,q.x1,11},{q.x0,13,q.x1,q.y1},
      {q.x0,12,7,12},{9,12,q.x1,12}};
    for(int j=0;j<4;j++)if(parts[j].x0<=parts[j].x1&&parts[j].y0<=parts[j].y1)r[n++]=parts[j];
  }
  return n;
}
// The first coordinate pair on one axis at `delta`, or within `distance` when the axis is
// unconstrained (dosRectangleDistancePair).
static int rectangle_axis(int amin,int amax,int bmin,int bmax,int distance,
                          int delta,int unconstrained,int *av,int *bv){
  if(!unconstrained){
    int b=max_int(bmin,amin-delta);
    if(b>min_int(bmax,amax-delta))return 0;
    *av=b+delta;*bv=b;return 1;
  }
  int b=max_int(bmin,amin-distance);
  if(b>min_int(bmax,amax+distance))return 0;
  *av=max_int(amin,b-distance);*bv=b;return 1;
}
// The defender's square first, then the attacker's (dosPositionPairOrder).
static int square_pair_before(SquarePair p,SquarePair q){
  if(p.b.cgy!=q.b.cgy)return p.b.cgy<q.b.cgy;
  if(p.b.cgx!=q.b.cgx)return p.b.cgx<q.b.cgx;
  if(p.a.cgy!=q.a.cgy)return p.a.cgy<q.a.cgy;
  return p.a.cgx<q.a.cgx;
}
// The ordered candidate pairs for the two city positions (dosCitySquarePairs); -1 past the
// capacity.
static int city_square_pairs(int position_a,int position_b,int distance,SquarePair *pairs){
  SquareRect ar[16],br[16];
  int an=city_position_regions(position_a,ar);
  int bn=city_position_regions(position_b,br);
  int directions[4][4]={{1,0,0,1},{-1,0,0,1},{0,1,1,0},{0,-1,1,0}};
  int count=0;
  for(int ai=0;ai<an;ai++)for(int bi=0;bi<bn;bi++)for(int d=0;d<4;d++){
    SquarePair p;
    int dx=directions[d][0]*distance,dy=directions[d][1]*distance;
    if(!rectangle_axis(ar[ai].x0,ar[ai].x1,br[bi].x0,br[bi].x1,
                       distance,dx,directions[d][2],&p.a.cgx,&p.b.cgx))continue;
    if(!rectangle_axis(ar[ai].y0,ar[ai].y1,br[bi].y0,br[bi].y1,
                       distance,dy,directions[d][3],&p.a.cgy,&p.b.cgy))continue;
    if(count>=SQUARE_PAIR_CAP)return -1;
    int at=count++;
    while(at>0&&square_pair_before(p,pairs[at-1])){pairs[at]=pairs[at-1];at--;}
    pairs[at]=p;
  }
  return count;
}
// The no-city pair at the native distance (dosOpenSquarePair).
static int open_square_pair(int distance,SquarePair *pairs){
  if(distance>=1&&distance<21){pairs[0]=(SquarePair){{0,0},{distance,0}};return 1;}
  if(distance==21){pairs[0]=(SquarePair){{0,0},{0,distance}};return 1;}
  return 0;
}

static int admission_refused(ClickAdmission *admission,int status,int site){
  admission->click.status=status;admission->click.site=site;return 0;
}
// The matchup of card A's unit `a` with card B's `b` (dosMatchPreparedUnits): its entry tests,
// then the click on the first candidate pair where it reaches BU_AttackTarget, or on the first
// pair when none does. Returns -1 past the square-pair capacity, else 0 with the admission
// stated.
static int match_prepared_units(const MatrixInput *in,int32_t a,int32_t b,
                                ClickAdmission *admission){
  *admission=(ClickAdmission){0};
  int distance=click_read(in,a,CQ_RANGED_CHECK)?click_read(in,a,CQ_RANGED_DIST):1;
  int city=click_read(in,a,CQ_CITY_WALLS)
    ||click_read(in,a,CQ_WALL_OF_FIRE)
    ||click_read(in,a,CQ_WALL_OF_DARKNESS)
    ||click_read(in,a,CQ_HEAVENLY_LIGHT)
    ||click_read(in,a,CQ_CLOUD_OF_SHADOW)
    ||click_read(in,a,CQ_REALM_WARD)
    ||click_read(in,a,CQ_SPELL_WARD);
  int water=((uint32_t)click_read(in,a,CQ_ROW_MOVE_FLAGS)
    |(uint32_t)click_read(in,b,CQ_ROW_MOVE_FLAGS))&2u;
  if(city&&water)return admission_refused(admission,CLICK_ENTRY,SITE_SAILING_CITY);
  // dosLoaderSpecialUnit: FUN_75D93 excludes the special transport unit.
  int special=click_read(in,a,CQ_SPECIAL_TYPE);
  if(click_read(in,a,CQ_UNIT_TYPE)==special||click_read(in,b,CQ_UNIT_TYPE)==special){
    int32_t u=click_read(in,a,CQ_UNIT_TYPE)==special?a:b;
    return admission_refused(admission,CLICK_ENTRY,click_read(in,u,CQ_CONTROLLER)
      ==click_read(in,a,CQ_ATTACKER_PLAYER)?SITE_75E39:SITE_75FF5);
  }
  // FUN_9E979's water participation test of the loaded units.
  if(water){
    int32_t units[2]={a,b};
    for(int i=0;i<2;i++){
      int32_t u=units[i];
      int wind=((uint32_t)click_read(in,u,CQ_ENTRY_ABILITIES)&0x1000u)
        ||((uint32_t)click_read(in,u,CQ_ENTRY_ENCHANTMENTS)&0x10000u)
        ||click_read(in,u,CQ_ENTRY_UNIT_TYPE)==special;
      if(!wind&&click_read(in,u,CQ_ENTRY_UNKNOWN_12)==0
          &&!((uint32_t)click_read(in,u,CQ_ENTRY_MOVE_FLAGS)&0x0cu))
        return admission_refused(admission,CLICK_ENTRY,SITE_9EA99);
    }
  }
  // FUN_7B750's end-of-combat test.
  int active_a=click_read(in,a,CQ_STATUS)==0;
  int active_b=click_read(in,b,CQ_STATUS)==0;
  int confusion_a=click_read(in,a,CQ_CONFUSION_STATE)==2;
  int confusion_b=click_read(in,b,CQ_CONFUSION_STATE)==2;
  int attack_player=click_read(in,a,CQ_ATTACKER_PLAYER);
  int effective_a=click_read(in,a,CQ_CONTROLLER)==attack_player;
  int effective_b=click_read(in,b,CQ_CONTROLLER)==attack_player;
  int attackers=(active_a&&(effective_a?!confusion_a:confusion_a))
    +(active_b&&(effective_b?!confusion_b:confusion_b));
  int defenders=(active_a&&(effective_a?confusion_a:!confusion_a))
    +(active_b&&(effective_b?confusion_b:!confusion_b));
  if(!attackers||!defenders||click_read(in,a,CQ_COMBAT_TURNS)>50)
    return admission_refused(admission,CLICK_ENTRY,SITE_7B750);
  SquarePair pairs[SQUARE_PAIR_CAP];
  int count=city?city_square_pairs(click_read(in,a,CQ_POSITION_A),
    click_read(in,a,CQ_POSITION_B),distance,pairs):open_square_pair(distance,pairs);
  if(count<0)return -1;
  admission->candidate_count=count;
  if(!count)return admission_refused(admission,CLICK_POSITION,
    city?SITE_CITY_POSITIONS:SITE_GRID_DISTANCE);
  CombatClick first={0};
  for(int i=0;i<count;i++){
    CombatClick click=direct_click(in,a,b,pairs[i].a,pairs[i].b);
    if(i==0)first=click;
    if(click.status==CLICK_ATTACK){
      admission->click=click;
      admission->square[0]=pairs[i].a;admission->square[1]=pairs[i].b;
      return 0;
    }
  }
  admission->click=first;
  admission->square[0]=pairs[0].a;admission->square[1]=pairs[0].b;
  return 0;
}
