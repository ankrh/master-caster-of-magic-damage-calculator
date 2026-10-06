// Click admission: the matchup's entry tests, the squares the two units stand on, and card A's
// click on the defender's square through Combat_Click_Grid_Square and Battle_Unit_Attack up to
// its BU_AttackTarget call. The JavaScript port of the same steps is dosMatchPreparedUnits,
// dosFinishClick and dosDirectClick (Calculator/dos_run.js) over the routines of
// Calculator/dos_attack.js; the functions here carry the same names.
// Part of the engine module; included by native/engine.c, not compiled alone.

// A combat grid square.
typedef struct { int32_t cgx,cgy; } Square;

// The click's outcome: its status (CLICK_*), site (SITE_*) and query flags (QUERY_*), whose codes
// native/dos_native.h declares from the tables the JavaScript reader decodes them by
// (dosNativeAdmissionResult).
// The clicked grid cell (dosDirectClickedCell): a battle unit's index in the click, the wall mark
// CMB_GRID_WALL_CELL, or the fill's background byte CMB_GRID_BACKGROUND.
enum { CELL_ATTACKER=0, CELL_DEFENDER=1 };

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
// A ranged type's class (RAT_CLASS, Calculator/dos_records.js): C's signed division truncates
// toward zero, as the engine's does.
#define RAT_CLASS(ranged_type) ((ranged_type)/RAT_CLASS_DIVISOR)
// Battle_Unit_Has_Ranged_Attack (combat.c:2788; 131:0x9BB1E..0x9BB34).
static int Battle_Unit_Has_Ranged_Attack(int ranged_type){
  return ranged_type>RAT_RANGED_FLOOR&&ranged_type<RAT_THROWN;
}
// The boulder, missile or magic ranged class Combat_Click_Grid_Square tests before an attack it
// cannot otherwise make (131:0x6D2E1..0x6D2ED, 0x6D35E..0x6D36A, 0x6D39D..0x6D3A9).
static int ranged_class_fires(int ranged_type){
  int ranged_class=RAT_CLASS(ranged_type);
  return ranged_class>=RAT_CLASS_BOULDER&&ranged_class<=RAT_CLASS_MAGIC;
}
// Battle_Unit_In_City_Wall_Box (combat.c:3063; 131:0x9EFF6..0x9F045).
static int Battle_Unit_In_City_Wall_Box(Square s){
  return s.cgx>=CITY_WALL_BOX_CGX_FIRST&&s.cgx<=CITY_WALL_BOX_CGX_LAST
    &&s.cgy>=CITY_WALL_BOX_CGY_FIRST&&s.cgy<=CITY_WALL_BOX_CGY_LAST;
}
// Combat_Grid_Cell_Has_City_Wall (combat.c:4178; 131:0x9F05D..0x9F0AA), reading `unit`'s
// battlefield words. A damaged City walls setting reads as no wall: dosFinishClick writes the
// damaged walls[] words 2 before the square search.
static int Combat_Grid_Cell_Has_City_Wall(const NativeContext *ctx,const NativeUnit *unit,
                                          Square s){
  if(!unit->battlefield.walled||!Battle_Unit_In_City_Wall_Box(s))return 0;
  if(ctx->city_walls==CITY_WALLS_DAMAGED)return 0;
  if(s.cgx>=WALL_PATCH_X_FIRST&&s.cgx<=WALL_PATCH_X_LAST
     &&s.cgy>=WALL_PATCH_Y_FIRST&&s.cgy<=WALL_PATCH_Y_LAST)return 0;
  return unit->battlefield.walls[(s.cgy-CITY_WALL_BOX_CGY_FIRST)*4+s.cgx-CITY_WALL_BOX_CGX_FIRST]
    ==WALLS_CELL_UNKNOWN_1;
}
// The merged enchantment set the engine's routines test (dosMergedEnchantments): the
// persistent unit record's, the battle unit's own and its item enchantments.
static uint32_t merged_enchantments(const NativeUnit *u){
  return u->unit.enchantments|u->battle.enchantments|u->battle.item_enchantments;
}
// Battle_Unit_Is_Flying (combat.c, section F442; 131:0x7635B..0x76455).
static int Battle_Unit_Is_Flying(const NativeUnit *unit){
  int flying=(merged_enchantments(unit)&(UE_WIND_WALKING|UE_FLIGHT))
    ||(unit->row.Move_Flags&MV_FLYING)||(unit->battle.Move_Flags&MV_FLYING);
  return flying&&!(unit->battle.Combat_Effects&(BUE_WEB|BUE_BLACK_SLEEP)); // 131:0x76434, 0x7644B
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
  if(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT|MV_MERGING))return 1;
  if(attacker->battle.Abilities&UA_NONCORPOREAL)return 1;
  if(!Battle_Unit_In_City_Wall_Box(to))return 1;
  if(Battle_Unit_In_City_Wall_Box(from))return 1;
  if(to.cgx==CITY_GATE_CGX&&to.cgy==CITY_GATE_CGY)return 1;
  if(!Combat_Grid_Cell_Has_City_Wall(ctx,attacker,to))return 1;
  return 0;
}
// Check_Attack_Ranged (combat.c:4090; 131:0x876CE..0x87809).
static int Check_Attack_Ranged(const NativeUnit *attacker,const NativeUnit *defender,
                               Square from,Square to){
  uint32_t ae=merged_enchantments(attacker),de=merged_enchantments(defender);
  int result=CHECK_RANGED_VISIBLE;
  if(!((ae&UE_TRUE_SIGHT)||(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION))
      &&((de&UE_INVISIBILITY)||(defender->battle.Abilities&UA_INVISIBILITY)))
    result=CHECK_RANGED_INVISIBLE;
  if(attacker->battlefield.wall_of_darkness&&!(ae&UE_TRUE_SIGHT)
      &&Battle_Unit_In_City_Wall_Box(to)&&!Battle_Unit_In_City_Wall_Box(from))
    result=CHECK_RANGED_DARKNESS;
  return result;
}

// The redraw's click-visible Image_Effect of an active unit, with its one opposing witness at
// `distance` (dosClickImageEffect). Its enchantment set is the battle and unit records'.
static int click_image_effect(const NativeUnit *unit,const NativeUnit *other,int distance){
  int effect=unit->battle.Combat_Effects;
  int image=effect&(BUE_WARPED_ATTACK|BUE_WARPED_DEFENSE|BUE_WARPED_RESIST)?F509_IE_WARPED
    :effect&BUE_BLACK_SLEEP?F509_IE_BLACK_SLEEP:F509_IE_NONE;
  uint32_t ench=unit->battle.enchantments|unit->unit.enchantments;
  if((ench&UE_INVISIBILITY)||(unit->battle.Abilities&UA_INVISIBILITY)){
    int seen=unit->battle.controller_idx!=other->battle.controller_idx
      &&other->battle.status==bus_Active
      &&((other->battle.Attribs_1&USA_IMMUNITY_ILLUSION)||distance<F509_SEEN_RANGE);
    image=(seen||unit->battle.controller_idx==unit->dgroup.g_C436)
      ?F509_IE_INVISIBLE_SEEN:F509_IE_INVISIBLE_HIDDEN;
  }
  return image;
}
// FUN_6D3EE's final byte at the defender's square (dosDirectClickedCell).
static int direct_clicked_cell(const NativeUnit *attacker,const NativeUnit *defender,
                               const CombatClick *click,Square from,Square to){
  if(from.cgx==to.cgx&&from.cgy==to.cgy)return CELL_ATTACKER;
  if(defender->battle.status==bus_Active&&click->image_effect[1]!=F509_IE_INVISIBLE_HIDDEN)
    return CELL_DEFENDER;
  if(attacker->battlefield.walled
      &&attacker->battle.controller_idx==attacker->dgroup._combat_attacker_player
      &&(attacker->battle.Abilities&UA_WALL_CRUSHER)&&click->intact_wall)
    return CMB_GRID_WALL_CELL;
  return CMB_GRID_BACKGROUND;
}

static void click_stopped(CombatClick *click,int site){
  click->status=CLICK_STOPPED;click->site=site;
}
// Battle_Unit_Attack (combat.c, section F442), to its BU_AttackTarget call (131:0x9AF40). The
// ranged block is the pair's Check_Attack_Ranged (131:0x9AD5E), which direct_click states.
static void Battle_Unit_Attack(const NativeUnit *attacker,const NativeUnit *defender,
                               Square to,CombatClick *click){
  if(click->clicked_cell==CMB_GRID_WALL_CELL){                               // 131:0x9AD2C
    click->status=CLICK_WALL;
    if(!(attacker->battle.Abilities&UA_WALL_CRUSHER)){click->site=SITE_9B20E;return;}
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
    int ranged_class=RAT_CLASS(type);
    uint32_t attribs=defender->battle.Attribs_1;
    if(ranged_class==RAT_CLASS_MISSILE&&(attribs&USA_IMMUNITY_MISSILES))click->site=SITE_9AE8E;
    else if(ranged_class==RAT_CLASS_MAGIC&&(attribs&USA_IMMUNITY_MAGIC))click->site=SITE_9AEC0;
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
  if(target!=CMB_GRID_WALL_CELL){                                            // 131:0x6D1C7
    if(target<0){click_stopped(click,SITE_6D3C1);return;}
    const NativeUnit *clicked=target==CELL_ATTACKER?attacker:defender;
    if(clicked->battle.controller_idx==attacker->battle.controller_idx){
      click_stopped(click,SITE_6D1F3);return;
    }
    if(clicked->battle.status!=bus_Active){click_stopped(click,SITE_6D209);return;}
  }
  if(attacker->battle.movement_points<=0){click_stopped(click,SITE_6D299);return;}
  int adjacent=click->distance<=1;
  int fires=ranged_class_fires(attacker->battle.ranged_type);
  if(target==CMB_GRID_WALL_CELL){                                            // 131:0x6D2A3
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
  // The city's 4x4 and its gate.
  enum { X0=CITY_WALL_BOX_CGX_FIRST, X1=CITY_WALL_BOX_CGX_LAST, Y0=CITY_WALL_BOX_CGY_FIRST,
    Y1=CITY_WALL_BOX_CGY_LAST, GX=CITY_GATE_CGX, GY=CITY_GATE_CGY };
  if(kind==CITY_POSITION_OUTSIDE){r[0]=(SquareRect){0,0,COMBAT_GRID_WIDTH-1,Y0-1};
    r[1]=(SquareRect){0,Y0,X0-1,Y1};r[2]=(SquareRect){X1+1,Y0,COMBAT_GRID_WIDTH-1,Y1};
    r[3]=(SquareRect){0,Y1+1,COMBAT_GRID_WIDTH-1,COMBAT_GRID_ROWS-1};return 4;}
  if(kind==CITY_POSITION_INNER){r[0]=(SquareRect){X0+1,Y0+1,X1-1,Y1-1};return 1;}
  int n=0;int walls[4][4]={{X0,Y0,X1,Y0},{X0,Y1,X1,Y1},{X0,Y0+1,X0,Y1-1},{X1,Y0+1,X1,Y1-1}};
  for(int i=0;i<4;i++){
    SquareRect q={walls[i][0],walls[i][1],walls[i][2],walls[i][3]};
    if(GX<q.x0||GX>q.x1||GY<q.y0||GY>q.y1){r[n++]=q;continue;}
    r[n++]=(SquareRect){GX,GY,GX,GY};
    SquareRect parts[4]={{q.x0,q.y0,q.x1,GY-1},{q.x0,GY+1,q.x1,q.y1},
      {q.x0,GY,GX-1,GY},{GX+1,GY,q.x1,GY}};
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
  if(distance>=1&&distance<COMBAT_GRID_WIDTH){pairs[0]=(SquarePair){{0,0},{distance,0}};return 1;}
  if(distance==COMBAT_GRID_ROWS-1){pairs[0]=(SquarePair){{0,0},{0,distance}};return 1;}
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
  int water=(a->row.Move_Flags|b->row.Move_Flags)&MV_SAILING;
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
      int wind=(u->entry_battle.Abilities&UA_WIND_WALKING)
        ||(u->entry_unit.enchantments&UE_WIND_WALKING)||u->entry_unit.type==special;
      if(!wind&&u->entry_battle.UNKNOWN_12==0
         &&!(u->entry_battle.Move_Flags&(MV_SWIMMING|MV_FLYING)))
        return admission_refused(admission,CLICK_ENTRY,SITE_9EA99);
    }
  }
  // FUN_7B750's end-of-combat test, and its turn limit on g_C51C.
  int active_a=a->battle.status==bus_Active;
  int active_b=b->battle.status==bus_Active;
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
