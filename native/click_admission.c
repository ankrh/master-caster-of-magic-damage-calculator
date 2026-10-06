// Click admission: the matchup's entry tests, the squares the two units stand on, and card A's
// click on the defender's square through Combat_Click_Grid_Square and Battle_Unit_Attack up to
// its BU_AttackTarget call. The JavaScript port of the same steps is dosMatchPreparedUnits,
// dosFinishClick and dosDirectClick (Calculator/dos_run.js) over the routines of
// Calculator/dos_attack.js; the functions here carry the same names.
// Part of the matrix module; included by native/matrix.c, not compiled alone.

// A combat grid square.
typedef struct { int32_t cgx,cgy; } Square;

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
// Combat_Grid_Cell_Has_City_Wall (combat.c:4178; 131:0x9F05D..0x9F0AA), reading `unit`'s
// battlefield words. A damaged City walls setting reads as no wall: dosFinishClick writes the
// damaged walls[] words 2 before the square search.
static int Combat_Grid_Cell_Has_City_Wall(const NativeContext *ctx,const NativeUnit *unit,
                                          Square s){
  if(!unit->battlefield.walled||!Battle_Unit_In_City_Wall_Box(s))return 0;
  if(ctx->city_walls==CITY_WALLS_DAMAGED)return 0;
  if(s.cgx>=6&&s.cgx<=7&&s.cgy>=11&&s.cgy<=12)return 0;
  return unit->battlefield.walls[(s.cgy-10)*4+s.cgx-5]==1;
}
// The merged enchantment set the engine's routines test (dosMergedEnchantments): the
// persistent unit record's, the battle unit's own and its item enchantments.
static uint32_t merged_enchantments(const NativeUnit *u){
  return u->unit.enchantments|u->battle.enchantments|u->battle.item_enchantments;
}
// Battle_Unit_Is_Flying (combat.c, section F442; 131:0x7635B..0x76455).
static int Battle_Unit_Is_Flying(const NativeUnit *unit){
  int flying=(merged_enchantments(unit)&0x00030000u)||(unit->row.Move_Flags&8u)
    ||(unit->battle.Move_Flags&8u);
  return flying&&!(unit->battle.Combat_Effects&0x0440u);
}
// BU_Can_Reach_Target (combat.c, section F442; 131:0x76472..0x764B8).
static int BU_Can_Reach_Target(const NativeUnit *attacker,const NativeUnit *defender){
  if(Battle_Unit_Is_Flying(attacker))return 1;
  if(Battle_Unit_Is_Flying(defender))return attacker->battle.ranged_type>0;
  return 1;
}
// BU_Can_Melee_Across_City_Wall (combat.c, section F442; 131:0x87D3C..0x87E0E).
static int BU_Can_Melee_Across_City_Wall(const NativeContext *ctx,const NativeUnit *attacker,
                                         Square from,Square to){
  if(!attacker->battlefield.walled)return 1;
  if(attacker->battle.Move_Flags&0x0098u)return 1;
  if(attacker->battle.Abilities&0x0800u)return 1;
  if(!Battle_Unit_In_City_Wall_Box(to))return 1;
  if(Battle_Unit_In_City_Wall_Box(from))return 1;
  if(to.cgx==8&&to.cgy==12)return 1;
  if(!Combat_Grid_Cell_Has_City_Wall(ctx,attacker,to))return 1;
  return 0;
}
// Check_Attack_Ranged (combat.c:4090; 131:0x876CE..0x87809): 0 visible, 1 invisible,
// 2 Wall of Darkness.
static int Check_Attack_Ranged(const NativeUnit *attacker,const NativeUnit *defender,
                               Square from,Square to){
  uint32_t ae=merged_enchantments(attacker),de=merged_enchantments(defender);
  int result=0;
  if(!((ae&0x00400000u)||(attacker->battle.Attribs_1&8u))
      &&((de&0x8000u)||(defender->battle.Abilities&0x40u)))result=1;
  if(attacker->battlefield.wall_of_darkness&&!(ae&0x00400000u)
      &&Battle_Unit_In_City_Wall_Box(to)&&!Battle_Unit_In_City_Wall_Box(from))result=2;
  return result;
}

// The redraw's click-visible Image_Effect of an active unit, with its one opposing witness at
// `distance` (dosClickImageEffect). Its enchantment set is the battle and unit records'.
static int click_image_effect(const NativeUnit *unit,const NativeUnit *other,int distance){
  int effect=unit->battle.Combat_Effects;
  int image=effect&0x0380?IMAGE_WARPED:effect&0x40?IMAGE_BLACK_SLEEP:IMAGE_NONE;
  uint32_t ench=unit->battle.enchantments|unit->unit.enchantments;
  if((ench&0x8000u)||(unit->battle.Abilities&0x40u)){
    int seen=unit->battle.controller_idx!=other->battle.controller_idx
      &&other->battle.status==0
      &&((other->battle.Attribs_1&8u)||distance<2);
    image=(seen||unit->battle.controller_idx==unit->dgroup.g_C436)
      ?IMAGE_INVISIBLE_SEEN:IMAGE_INVISIBLE_HIDDEN;
  }
  return image;
}
// FUN_6D3EE's final byte at the defender's square (dosDirectClickedCell).
static int direct_clicked_cell(const NativeUnit *attacker,const NativeUnit *defender,
                               const CombatClick *click,Square from,Square to){
  if(from.cgx==to.cgx&&from.cgy==to.cgy)return CELL_ATTACKER;
  if(defender->battle.status==0&&click->image_effect[1]!=IMAGE_INVISIBLE_HIDDEN)
    return CELL_DEFENDER;
  if(attacker->battlefield.walled
      &&attacker->battle.controller_idx==attacker->dgroup._combat_attacker_player
      &&(attacker->battle.Abilities&8u)&&click->intact_wall)
    return CELL_WALL;
  return CELL_EMPTY;
}

static void click_stopped(CombatClick *click,int site){
  click->status=CLICK_STOPPED;click->site=site;
}
// Battle_Unit_Attack (combat.c, section F442), to its BU_AttackTarget call (131:0x9AF40). The
// ranged block is the pair's Check_Attack_Ranged (131:0x9AD5E), which direct_click states.
static void Battle_Unit_Attack(const NativeUnit *attacker,const NativeUnit *defender,
                               Square to,CombatClick *click){
  if(click->clicked_cell==CELL_WALL){                                        // 131:0x9AD2C
    click->status=CLICK_WALL;
    if(!(attacker->battle.Abilities&8u)){click->site=SITE_9B20E;return;}
    if(attacker->battle.controller_idx==attacker->dgroup._combat_defender_player){
      click->site=SITE_9B229;return;
    }
    if(!click->intact_wall){click->site=SITE_9B23B;return;}
    click->site=SITE_9B28F;return;
  }
  click->target=to;                                                          // 131:0x9AD41, 0x9AD55
  int ranged_block=click->ranged_check;
  int ranged=attacker->battle.ranged,melee=attacker->battle.melee;
  int type=attacker->battle.ranged_type;
  if(click->distance>1){                                                     // 131:0x9AD74
    if(ranged_block){click->status=CLICK_REFUSED;click->site=SITE_9ADD0;return;}
    click->ranged=1;click->site=SITE_9AE23;
  }else if(ranged>melee/2&&Battle_Unit_Has_Ranged_Attack(type)){             // 131:0x9AE55, 0x9AE5C
    int ranged_class=type/10;
    uint32_t attribs=defender->battle.Attribs_1;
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
static void Combat_Click_Grid_Square(const NativeContext *ctx,const NativeUnit *attacker,
                                     const NativeUnit *defender,Square from,Square to,
                                     CombatClick *click){
  int target=click->clicked_cell;
  if(target!=CELL_WALL){                                                     // 131:0x6D1C7
    if(target<0){click_stopped(click,SITE_6D3C1);return;}
    const NativeUnit *clicked=target==CELL_ATTACKER?attacker:defender;
    if(clicked->battle.controller_idx==attacker->battle.controller_idx){
      click_stopped(click,SITE_6D1F3);return;
    }
    if(clicked->battle.status!=0){click_stopped(click,SITE_6D209);return;}
  }
  if(attacker->battle.movement_points<=0){click_stopped(click,SITE_6D299);return;}
  int adjacent=click->distance<=1;
  int fires=ranged_class_fires(attacker->battle.ranged_type);
  if(target==CELL_WALL){                                                     // 131:0x6D2A3
    if(!adjacent&&!fires){click_stopped(click,SITE_6D2ED);return;}
  }else if(!BU_Can_Reach_Target(attacker,defender)){                         // 131:0x6D308
    click_stopped(click,SITE_6D30F);return;
  }else if(adjacent){                                                        // 131:0x6D317
    if(!BU_Can_Melee_Across_City_Wall(ctx,attacker,from,to)&&!fires){
      click_stopped(click,SITE_6D36A);return;
    }
  }else if(!fires){click_stopped(click,SITE_6D3A9);return;}
  Battle_Unit_Attack(attacker,defender,to,click);
}
// The click with the units on `from` and `to` (dosDirectClick): the redraw's image effects,
// the clicked cell, and the click handler. Every candidate pair publishes its distance, image
// effects, wall and Check_Attack_Ranged, whether or not the click reaches Battle_Unit_Attack.
static CombatClick direct_click(const NativeContext *ctx,const NativeUnit *attacker,
                                const NativeUnit *defender,Square from,Square to){
  CombatClick click={0};
  click.distance=Range_To_Battle_Unit(from,to);
  click.image_effect[0]=click_image_effect(attacker,defender,click.distance);
  click.image_effect[1]=click_image_effect(defender,attacker,click.distance);
  click.intact_wall=Combat_Grid_Cell_Has_City_Wall(ctx,attacker,to);
  click.clicked_cell=direct_clicked_cell(attacker,defender,&click,from,to);
  click.ranged_check=Check_Attack_Ranged(attacker,defender,from,to);
  Combat_Click_Grid_Square(ctx,attacker,defender,from,to,&click);
  return click;
}

// The squares (CLAUDE.md, Rulings: positions). A city position names rectangles of squares
// (dosCityPositionRegions): outside, wall or inner, the wall ring split around the gate.
typedef struct {int x0,y0,x1,y1;} SquareRect;
typedef struct {Square a,b;} SquarePair;
enum { SQUARE_PAIR_CAP=512 };
static int city_position_regions(int kind,SquareRect *r){
  if(kind==CITY_POSITION_OUTSIDE){r[0]=(SquareRect){0,0,20,9};r[1]=(SquareRect){0,10,4,13};
    r[2]=(SquareRect){9,10,20,13};r[3]=(SquareRect){0,14,20,21};return 4;}
  if(kind==CITY_POSITION_INNER){r[0]=(SquareRect){6,11,7,12};return 1;}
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
static int match_prepared_units(const NativeContext *ctx,const NativeUnit *a,
                                const NativeUnit *b,ClickAdmission *admission){
  *admission=(ClickAdmission){0};
  int distance=ctx->ranged_check?ctx->ranged_dist:1;
  int water=(a->row.Move_Flags|b->row.Move_Flags)&2u;
  if(ctx->city&&water)return admission_refused(admission,CLICK_ENTRY,SITE_SAILING_CITY);
  // dosLoaderSpecialUnit: FUN_75D93 excludes the special transport unit.
  int special=a->special_type_word;
  if(a->unit.type==special||b->unit.type==special){
    const NativeUnit *u=a->unit.type==special?a:b;
    return admission_refused(admission,CLICK_ENTRY,u->battle.controller_idx
      ==a->dgroup._combat_attacker_player?SITE_75E39:SITE_75FF5);
  }
  // FUN_9E979's water participation test of the loaded units.
  if(water){
    const NativeUnit *units[2]={a,b};
    for(int i=0;i<2;i++){
      const NativeUnit *u=units[i];
      int wind=(u->entry_battle.Abilities&0x1000u)||(u->entry_unit.enchantments&0x10000u)
        ||u->entry_unit.type==special;
      if(!wind&&u->entry_battle.UNKNOWN_12==0&&!(u->entry_battle.Move_Flags&0x0cu))
        return admission_refused(admission,CLICK_ENTRY,SITE_9EA99);
    }
  }
  // FUN_7B750's end-of-combat test, and its turn limit on g_C51C.
  int active_a=a->battle.status==0;
  int active_b=b->battle.status==0;
  int confusion_a=a->battle.Confusion_State==2;
  int confusion_b=b->battle.Confusion_State==2;
  int attack_player=a->dgroup._combat_attacker_player;
  int effective_a=a->battle.controller_idx==attack_player;
  int effective_b=b->battle.controller_idx==attack_player;
  int attackers=(active_a&&(effective_a?!confusion_a:confusion_a))
    +(active_b&&(effective_b?!confusion_b:confusion_b));
  int defenders=(active_a&&(effective_a?confusion_a:!confusion_a))
    +(active_b&&(effective_b?confusion_b:!confusion_b));
  if(!attackers||!defenders||a->dgroup.g_C51C>50)
    return admission_refused(admission,CLICK_ENTRY,SITE_7B750);
  SquarePair pairs[SQUARE_PAIR_CAP];
  int count=ctx->city?city_square_pairs(ctx->city_position[0],ctx->city_position[1],distance,
    pairs):open_square_pair(distance,pairs);
  if(count<0)return -1;
  admission->candidate_count=count;
  if(!count)return admission_refused(admission,CLICK_POSITION,
    ctx->city?SITE_CITY_POSITIONS:SITE_GRID_DISTANCE);
  CombatClick first={0};
  for(int i=0;i<count;i++){
    CombatClick click=direct_click(ctx,a,b,pairs[i].a,pairs[i].b);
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
