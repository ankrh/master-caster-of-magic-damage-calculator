// Click admission: the battle the click is made in, the matchup's entry tests, the squares the
// two units stand on, and card A's click on the defender's square through
// Combat_Click_Grid_Square and Battle_Unit_Attack up to its BU_AttackTarget call. The functions
// here carry the routines' names.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The click (CombatClick) and the matchup's admission (ClickAdmission) are declared in
// Calculator/dos_abi.js (DOS_NATIVE_CELL_STRUCTS), and decoded by the site table
// (dosNativeAdmissionResult, Calculator/dos_card.js; DOS_CLICK_SITES, Calculator/dos_sites.js):
// the click's status (CLICK_*), site (SITE_*) and query flags (QUERY_*), and its clicked grid cell: a battle unit's index in the click, the wall mark
// CMB_GRID_WALL_CELL, or the fill's background byte CMB_GRID_BACKGROUND.
enum { CELL_ATTACKER=0, CELL_DEFENDER=1 };

static int max_int(int a,int b){return a>b?a:b;}
static int min_int(int a,int b){return a<b?a:b;}

// Battle_Unit_Has_Ranged_Attack (combat.c:2788; 131:0x9BB1E..0x9BB34).
static int Battle_Unit_Has_Ranged_Attack(int ranged_type){
  ROUTINE();
  return ranged_type>RAT_RANGED_FLOOR&&ranged_type<RAT_THROWN;
}
// The boulder, missile or magic ranged class Combat_Click_Grid_Square tests before an attack it
// cannot otherwise make (131:0x6D2E1..0x6D2ED, 0x6D35E..0x6D36A, 0x6D39D..0x6D3A9).
static int ranged_class_fires(int ranged_type){
  int ranged_class=RAT_CLASS(ranged_type);
  return ranged_class>=RAT_CLASS_BOULDER&&ranged_class<=RAT_CLASS_MAGIC;
}
// --- The battle the click is made in ---
//
// Each preparation loads its own unit alone (prepare_unit, native/prepare.c), so each prepared unit
// carries the battle-wide records its own load, casts and the fixed settings left. The click's
// battle holds the two units (CELL_ATTACKER, CELL_DEFENDER), the fixed settings the records do
// not, and one battlefield, DGROUP and combat-enchantment set made from the units' records. Every
// unit of the input region was prepared under the region's one context, with the same fixed
// settings, translation and combat-start schedule, so:
// - the battlefield, which the builder (FUN_D8FC8) and the damaged-walls statement make from the
//   fixed settings, is the same in every unit, and is the battle's;
// - DGROUP holds the same words in every unit, except two each preparation leaves for its own
//   single-unit load and casts: the active unit FUN_6D18C selects (g_C582) and the last target
//   screen's target type (g_C8A6, Combat_Spell_Target_Screen), which are zero in the battle, and
//   in CP 1.60 the combat square's class (g_C520, FUN_9E8C0), 6 where the preparation's own card
//   sails with no stated city and 0 otherwise (translate_unit_state, native/translate.c), which is
//   6 in the battle where either unit's is: either unit's Sailing states water (CLAUDE.md,
//   *Rulings*). The loader's unit count (_combat_total_unit_count) is a one-unit load's in every
//   unit. The click reads none of the three;
// - the special type word is the same in every unit;
// - the combat enchantments: the combat start clears them (131:0x7ACA0) and stores the city's at
//   the defender's slots (131:0x9E8FF, 0x9E91D), and F402 stores a cast at its spell's slot, odd
//   where its caster is not _combat_attacker_player (131:0x827D2..0x827F9). Each preparation runs
//   its own card's requests and the marked globals' (dosOrderedRequests,
//   Calculator/dos_translate.js), so the battle's slot holds what either of its two units stored:
//   a city's or a global's store is in both alike, a card's request in its own preparation's alone,
//   and where a card's request overwrote a city's or a global's store, the request's value.
// native_input_battle checks the first three once per load, across the region's units, and
// click_battle takes the union of the fourth for each pair. Any other disagreement halts.
typedef struct {
  const NativeContext *ctx;
  const NativeUnit *unit[2];
  const Rec_battlefield *battlefield;
  Rec_DGROUP DGROUP;
  Rec_combat_enchantments combat_enchantments;
  int special_type_word;
  NativeUnit spent_attacker;
} ClickBattle;

// Whether the `bytes` bytes at `p` and `q`, 4-aligned, are the same. They are read as bytes,
// which may alias any record's members, so a member stored just before is read as stored.
static int words_equal(const void *p,const void *q,uint32_t bytes){
  const unsigned char *x=p,*y=q;
  for(uint32_t i=0;i<bytes;i++)if(x[i]!=y[i])return 0;
  return 1;
}
_Static_assert(sizeof(Rec_battlefield)%4==0&&sizeof(Rec_DGROUP)%4==0,"records of whole words");

// The region's unit at `pointer`, or 0 where `pointer` names none of its admitted units
// (native/common/boundary.c).
static const NativeUnit *native_input_unit(int32_t pointer){
  uint32_t at=(uint32_t)pointer;
  if(!input_unit_count||at<input_units||(at-input_units)%sizeof(NativeUnit)
      ||(at-input_units)/sizeof(NativeUnit)>=input_unit_count)return 0;
  return (const NativeUnit *)(uintptr_t)at;
}

// Admits the `count` NativeUnits from `first` as the input region's units (native_input_unit,
// native/common/boundary.c) once each holds the first's battlefield, DGROUP words beyond g_C582, g_C8A6,
// g_C520 and CoM 1's hero-aura maxima, a g_C520 of 0 or 6, and special type word. Returns 0, or 1 where the units do not
// lie in the region. dosNativeInputLoad calls it once per load.
__attribute__((export_name("native_input_battle")))
int32_t native_input_battle(int32_t first,uint32_t count){
  input_units=input_unit_count=0;
  if(count>(input_end-input_start)/sizeof(NativeUnit)
      ||(count&&!native_input_at(first,count*(uint32_t)sizeof(NativeUnit))))return 1;
  const NativeUnit *unit=(const NativeUnit *)(uintptr_t)(uint32_t)first;
  for(uint32_t i=0;i<count;i++)
    if(unit[i].DGROUP.g_C520!=0&&unit[i].DGROUP.g_C520!=6)
      HALT("native_input_battle: a preparation's combat square class is neither 0 nor 6.");
  for(uint32_t i=1;i<count;i++){
    if(!words_equal(&unit[0].battlefield,&unit[i].battlefield,sizeof unit[0].battlefield))
      HALT("native_input_battle: two preparations' battlefields differ.");
    // Copied whole, padding included, which the units' fill leaves as its zeroed record's
    // (native_unit_fill, native/prepare.c): a member-wise copy leaves a local's padding undefined.
    Rec_DGROUP x,y;
    __builtin_memcpy(&x,&unit[0].DGROUP,sizeof x);
    __builtin_memcpy(&y,&unit[i].DGROUP,sizeof y);
    x.g_C582=y.g_C582=0;
    x.g_C8A6=y.g_C8A6=0;
    x.g_C520=y.g_C520=0;
    if(!words_equal(&x,&y,sizeof x))
      HALT("native_input_battle: two preparations' DGROUP words differ beyond g_C582, g_C8A6 "
        "and g_C520.");
    if(unit[0].special_type_word!=unit[i].special_type_word)
      HALT("native_input_battle: two preparations' special type words differ.");
  }
  input_units=(uint32_t)first;
  input_unit_count=count;
  return 0;
}

// Makes the battle's attacker a copy of the prepared attacker with its shots spent, as the
// last-shot stores leave the record (no ranged type, 131:0x9B38C, 0x9B3EC; ranged strength 0,
// 0x9B39E, 0x9B3FE), with no ammunition or mana (CLAUDE.md, *Rulings*: a melee click is made by an
// attacker whose shots are spent). CoM 1 spends ammunition, never mana, on a ranged click, and its
// last-shot stores are the continuation's (com1:0x9B135, 0x9B147; the wall arm's 0x9B3EC), so its
// attacker keeps its mana (CLAUDE.md, *Rulings*). The prepared unit,
// which the card shows, keeps its shots (CLAUDE.md, *Deliberate deviations*).
static void spend_shots(ClickBattle *bt){
  NativeUnit *spent=&bt->spent_attacker;
  *spent=*bt->unit[CELL_ATTACKER];
  #define SPENT_SHOTS "ruling:a melee click is made by an attacker whose shots are spent"
  PUT_STATED(&spent->battle,ranged_type,RAT_NONE,CAUSE_RULING,SPENT_SHOTS);
  PUT_STATED(&spent->battle,ranged,0,CAUSE_RULING,SPENT_SHOTS);
  PUT_STATED(&spent->battle,ammo,0,CAUSE_RULING,SPENT_SHOTS);
#if BUILD == MOM131 || BUILD == CP160
  PUT_STATED(&spent->battle,mana,0,CAUSE_RULING,SPENT_SHOTS);
#endif
  #undef SPENT_SHOTS
  bt->unit[CELL_ATTACKER]=spent;
}
// Whether the combat-enchantment byte `value` is one the fixed settings store, rather than a
// cast's: a city enchantment's or an overland global's origin (COMBAT_ENCHANTMENT_FROM_CITY,
// COMBAT_ENCHANTMENT_FROM_GLOBAL), or in CoM 1 Uranus' Blessing's Counter Magic
// (CE_COM1_COUNTER_MAGIC_CITY, com1:0x9E91D).
static int combat_enchantment_fixed_origin(int8_t value){
#if BUILD == COM1
  if(value==CE_COM1_COUNTER_MAGIC_CITY)return 1;
#endif
  return value==COMBAT_ENCHANTMENT_FROM_CITY||value==COMBAT_ENCHANTMENT_FROM_GLOBAL;
}
// The battle of card A's prepared unit `a` and card B's `b`, units of the input region, under
// `ctx`. On a melee click (the Ranged attack control unticked) by an attacker whose ranged attack
// is one the game spends (Battle_Unit_Has_Ranged_Attack, 131:0x9BB1E..0x9BB34: a missile,
// boulder or magic type), the click is made with the attacker's shots spent (spend_shots; CLAUDE.md, *Rulings*).
static void click_battle(ClickBattle *bt,const NativeContext *ctx,const NativeUnit *a,
                         const NativeUnit *b){
  bt->ctx=ctx;
  bt->unit[CELL_ATTACKER]=a;
  bt->unit[CELL_DEFENDER]=b;
  bt->battlefield=&a->battlefield;
  bt->DGROUP=a->DGROUP;
  bt->DGROUP.g_C582=0;
  bt->DGROUP.g_C8A6=0;
  if(b->DGROUP.g_C520==6)bt->DGROUP.g_C520=6;
  bt->special_type_word=a->special_type_word;
  bt->combat_enchantments=a->combat_enchantments;
  int8_t *CE=bt->combat_enchantments.CE;
  const int8_t *CE_b=b->combat_enchantments.CE;
  // Where the two differ in a slot both hold, one preparation's request overwrote the value the
  // fixed settings left there in both, a city's or a global's origin (FUN_9E8C0,
  // Calc_Battlefield_Bonuses, 131:0x9A8BF..0x9A927), as the resolver's store overwrites it in
  // the game (F402_Resolve_Combat_Enchantment, 131:0x827ED, 0x827F9): the battle holds the
  // request's value.
  for(int i=0;i<(int)(sizeof bt->combat_enchantments.CE);i++){
    if(CE[i]&&CE_b[i]&&CE[i]!=CE_b[i]){
      int fixed_a=combat_enchantment_fixed_origin(CE[i]),fixed_b=combat_enchantment_fixed_origin(CE_b[i]);
      if(fixed_a==fixed_b)
        HALT("click_battle: the two preparations store different combat enchantments in one slot.");
      if(fixed_a)CE[i]=CE_b[i];
      continue;
    }
    if(!CE[i])CE[i]=CE_b[i];
  }
  if(!ctx->ranged_check&&Battle_Unit_Has_Ranged_Attack(a->battle.ranged_type))spend_shots(bt);
}

// The merged enchantment set the engine's routines test (record_merged_enchantments) of `u`.
static uint32_t merged_enchantments(const NativeUnit *u){
  return record_merged_enchantments(&u->unit,&u->battle);
}
// The persistent and battle enchantment bits the click's routines test: Battle_Unit_Is_Flying's,
// Check_Attack_Ranged's, click_image_effect's and match_prepared_units' (this file),
// Battle_Unit_Defense_Special's, BU_ProcessAttack's and BU_CauseFear's (native/attack_calls.c), and
// Combat_Effective_Resistance's (native/shared_routines.c). Two preparations whose enchantments
// differ only in other bits are the same to the click (dosClickReadUnit, Calculator/dos_prepare.js).
// CoM 1's BU_ProcessAttack also tests Blood Lust and Spell Lock (com1:0x99C28..0x99C41,
// 0x99FC2).
#if BUILD == COM1
#define CLICK_ENCHANTMENTS (UE_FLIGHT|UE_WIND_WALKING|UE_TRUE_SIGHT|UE_INVISIBILITY|UE_BLESS\
  |UE_CLOAK_OF_FEAR|UE_ELEMENTAL_ARMOR|UE_RESIST_ELEMENTS|UE_INVULNERABILITY|UE_RIGHTEOUSNESS\
  |UE_RESIST_MAGIC|UE_BLOOD_LUST|UE_SPELL_LOCK)
#else
#define CLICK_ENCHANTMENTS (UE_FLIGHT|UE_WIND_WALKING|UE_TRUE_SIGHT|UE_INVISIBILITY|UE_BLESS\
  |UE_CLOAK_OF_FEAR|UE_ELEMENTAL_ARMOR|UE_RESIST_ELEMENTS|UE_INVULNERABILITY|UE_RIGHTEOUSNESS\
  |UE_RESIST_MAGIC)
#endif
__attribute__((export_name("native_click_enchantments")))
uint32_t native_click_enchantments(void){return CLICK_ENCHANTMENTS;}
// Battle_Unit_Is_Flying (combat.c, section F442; 131:0x7635B..0x76455). CP 1.60 and CoM 1 jump
// over Wind Walking's store (160:0x763C6  com1:=).
#if BUILD == MOM131
#define FLYING_ENCHANTMENTS (UE_WIND_WALKING|UE_FLIGHT)
#elif BUILD == CP160 || BUILD == COM1
#define FLYING_ENCHANTMENTS UE_FLIGHT
#endif
static int Battle_Unit_Is_Flying(const NativeUnit *unit){
  int flying=(merged_enchantments(unit)&FLYING_ENCHANTMENTS)
    ||(unit->row.Move_Flags&MV_FLYING)||(unit->battle.Move_Flags&MV_FLYING);
  return flying&&!(unit->battle.Combat_Effects&(BUE_WEB|BUE_BLACK_SLEEP)); // 131:0x76434, 0x7644B
}
// BU_Can_Reach_Target (combat.c, section F442; 131:0x76472..0x764B8).
static int BU_Can_Reach_Target(const NativeUnit *attacker,const NativeUnit *defender){
  if(Battle_Unit_Is_Flying(attacker))return 1;
  if(Battle_Unit_Is_Flying(defender))return attacker->battle.ranged_type>0;
  return 1;
}
// BU_Can_Melee_Across_City_Wall (combat.c, section F442; 131:0x87D3C..0x87E0E). CP 1.60 first
// refuses, under Flying Fortress, an attacker that neither flies nor teleports across the city's
// box, and lets Wall Crusher cross as Non-Corporeal does (160:0x87D3C..0x87D9F); CoM 1's bytes are
// CP 1.60's (F449.3.com1-click.evidence.md).
static int BU_Can_Melee_Across_City_Wall(const ClickBattle *bt,const NativeUnit *attacker,
                                         Square from,Square to){
#if BUILD == CP160 || BUILD == COM1
  if(bt->battlefield->city_enchantments[CITY_ENCHANT_FLYING_FORTRESS]!=0
      &&!(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT))
      &&Battle_Unit_In_City_Wall_Box(from)!=Battle_Unit_In_City_Wall_Box(to))return 0;
  if(bt->battlefield->walled!=1)return 1;
  if(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT|MV_MERGING))return 1;
  if(attacker->battle.Abilities&(UA_NONCORPOREAL|UA_WALL_CRUSHER))return 1;
#elif BUILD == MOM131
  if(!bt->battlefield->walled)return 1;
  if(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT|MV_MERGING))return 1;
  if(attacker->battle.Abilities&UA_NONCORPOREAL)return 1;
#endif
  if(!Battle_Unit_In_City_Wall_Box(to))return 1;
  if(Battle_Unit_In_City_Wall_Box(from))return 1;
  if(to.cgx==CITY_GATE_CGX&&to.cgy==CITY_GATE_CGY)return 1;
  if(!Combat_Grid_Cell_Has_City_Wall(bt->battlefield,to))return 1;
  return 0;
}
// Check_Attack_Ranged (combat.c:4090; 131:0x876CE..0x87809).
static int Check_Attack_Ranged(const ClickBattle *bt,const NativeUnit *attacker,
                               const NativeUnit *defender,Square from,Square to){
  ROUTINE();
  uint32_t ae=merged_enchantments(attacker),de=merged_enchantments(defender);
  int result=CHECK_RANGED_VISIBLE;
  if(!((ae&UE_TRUE_SIGHT)||(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION))
      &&((de&UE_INVISIBILITY)||(defender->battle.Abilities&UA_INVISIBILITY)))
    result=CHECK_RANGED_INVISIBLE;
#if BUILD == MOM131
  int sees_darkness=ae&UE_TRUE_SIGHT;                                          // 131:0x877EC..0x877FA
#elif BUILD == CP160 || BUILD == COM1
  int sees_darkness=attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION;          // 160:0x877EC..0x877FC  com1:=
#endif
  if(bt->battlefield->wall_of_darkness&&!sees_darkness
      &&Battle_Unit_In_City_Wall_Box(to)
      &&!Battle_Unit_In_City_Wall_Box(from))
    result=CHECK_RANGED_DARKNESS;
  return result;
}

// The redraw's click-visible Image_Effect of an active unit, with its one opposing witness at
// `distance`. Its enchantment set is the battle and unit records'.
static int click_image_effect(const ClickBattle *bt,const NativeUnit *unit,
                              const NativeUnit *other,int distance){
  int effect=unit->battle.Combat_Effects;
  int image=effect&(BUE_WARPED_ATTACK|BUE_WARPED_DEFENSE|BUE_WARPED_RESIST)?F509_IE_WARPED
    :effect&BUE_BLACK_SLEEP?F509_IE_BLACK_SLEEP:F509_IE_NONE;
  uint32_t ench=unit->battle.enchantments|unit->unit.enchantments;
  if((ench&UE_INVISIBILITY)||(unit->battle.Abilities&UA_INVISIBILITY)){
    int seen=unit->battle.controller_idx!=other->battle.controller_idx
      &&other->battle.status==bus_Active
      &&((other->battle.Attribs_1&USA_IMMUNITY_ILLUSION)||distance<F509_SEEN_RANGE);
    image=(seen||unit->battle.controller_idx==bt->DGROUP.g_C436)
      ?F509_IE_INVISIBLE_SEEN:F509_IE_INVISIBLE_HIDDEN;
  }
  return image;
}
// FUN_6D3EE's final byte at the defender's square.
static int direct_clicked_cell(const ClickBattle *bt,const NativeUnit *attacker,
                               const NativeUnit *defender,const CombatClick *click,Square from,
                               Square to){
  if(from.cgx==to.cgx&&from.cgy==to.cgy)return CELL_ATTACKER;
#if BUILD == COM1
  // CoM 1's grid fill skips the path grid for an active unit of move kind 6 or 7 (FUN_6D8B4:
  // Teleporting or Merging) with movement left, and makes every cell whose move cost is not
  // blocked a move target; a blocked cell keeps its own index, which makes cell 1, square (1,0),
  // a move target whatever stands on it (com1:0x6D68E..0x6D695, 0x6C5C0..0x6C5E5; F449.3, *The
  // grid fill*). Each unit's square is blocked, so the defender's is the move target on (1,0)
  // alone.
  if((attacker->battle.Move_Flags&(MV_TELEPORT|MV_MERGING))&&attacker->battle.movement_points>0
      &&to.cgy*COMBAT_GRID_WIDTH+to.cgx==F544_PATH_REACHABLE_CELL)return CMB_GRID_MOVE_TARGET;
#endif
  if(defender->battle.status==bus_Active&&click->image_effect[1]!=F509_IE_INVISIBLE_HIDDEN)
    return CELL_DEFENDER;
  if(bt->battlefield->walled
      &&attacker->battle.controller_idx==bt->DGROUP._combat_attacker_player
      &&(attacker->battle.Abilities&UA_WALL_CRUSHER)&&click->intact_wall)
    return CMB_GRID_WALL_CELL;
  return CMB_GRID_BACKGROUND;
}

static void click_stopped(CombatClick *click,int site){
  click->status=CLICK_STOPPED;click->site=site;
}
// Battle_Unit_Attack (combat.c, section F442), to its BU_AttackTarget call (131:0x9AF40). The
// ranged block is the pair's Check_Attack_Ranged (131:0x9AD5E), which direct_click states. Every
// address here is each build's (160:=  com1:=): the three builds' bytes are identical over
// [0x9AD04,0x9AF46) and the wall arm's tests [0x9B1F4,0x9B2BF) (F449.3.com1-click.evidence.md).
// The SITE_* codes are named by 1.31's addresses; each build's label is DOS_CLICK_SITES'
// (Calculator/dos_sites.js).
static void Battle_Unit_Attack(const ClickBattle *bt,const NativeUnit *attacker,
                               const NativeUnit *defender,Square to,CombatClick *click){
  // A wall-cell byte sends the click to the wall arm (combat.c, section F549), which makes no
  // BU_AttackTarget call; match_prepared_units seeks a pair whose click is a unit attack.
  // PROVENANCE[runWallCellArm]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:78d073b4667e953473fca306
  // ENGINE-CLAIM[runWallCellArm]
  if(click->clicked_cell==CMB_GRID_WALL_CELL){                               // 131:0x9AD2C
    click->status=CLICK_WALL;
    if(!(attacker->battle.Abilities&UA_WALL_CRUSHER)){click->site=SITE_9B20E;return;}
    if(attacker->battle.controller_idx==bt->DGROUP._combat_defender_player){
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
// Combat_Click_Grid_Square (combat.c, section F442) on the defender's square. Every address here
// is each build's (160:=  com1:=): the three builds' bytes are identical over [0x6D1AB,0x6D3EE)
// (F449.3.com1-click.evidence.md).
static void Combat_Click_Grid_Square(const ClickBattle *bt,const NativeUnit *attacker,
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
    if(!BU_Can_Melee_Across_City_Wall(bt,attacker,from,to)&&!fires){
      click_stopped(click,SITE_6D36A);return;
    }
  }else if(!fires){click_stopped(click,SITE_6D3A9);return;}
  Battle_Unit_Attack(bt,attacker,defender,to,click);
}
// The click with the units on `from` and `to`: the redraw's image effects,
// the clicked cell, and the click handler. Every candidate pair publishes its distance, image
// effects, wall and Check_Attack_Ranged, whether or not the click reaches Battle_Unit_Attack.
static CombatClick direct_click(const ClickBattle *bt,Square from,Square to){
  const NativeUnit *attacker=bt->unit[CELL_ATTACKER],*defender=bt->unit[CELL_DEFENDER];
  CombatClick click={0};
  click.distance=Range_To_Battle_Unit(from,to);
  click.image_effect[0]=click_image_effect(bt,attacker,defender,click.distance);
  click.image_effect[1]=click_image_effect(bt,defender,attacker,click.distance);
  click.intact_wall=Combat_Grid_Cell_Has_City_Wall(bt->battlefield,to);
  click.clicked_cell=direct_clicked_cell(bt,attacker,defender,&click,from,to);
  click.ranged_check=Check_Attack_Ranged(bt,attacker,defender,from,to);
  Combat_Click_Grid_Square(bt,attacker,defender,from,to,&click);
  return click;
}

// The squares (CLAUDE.md, Rulings: positions). A city position names rectangles of squares
// outside, wall or inner, the wall ring split around the gate.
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
// unconstrained.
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
// The defender's square first, then the attacker's.
static int square_pair_before(SquarePair p,SquarePair q){
  if(p.b.cgy!=q.b.cgy)return p.b.cgy<q.b.cgy;
  if(p.b.cgx!=q.b.cgx)return p.b.cgx<q.b.cgx;
  if(p.a.cgy!=q.a.cgy)return p.a.cgy<q.a.cgy;
  return p.a.cgx<q.a.cgx;
}
// The ordered candidate pairs for the two city positions; -1 past the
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
// The no-city pairs at the native distance. In CoM 1 the defender also stands below the attacker
// where the grid has the rows, so that a Teleporting or Merging attacker, for which the defender
// on (1,0) is a move target (direct_clicked_cell; com1:0x6D68E..0x6D695), has a pair on which the engine allows the
// attack (CLAUDE.md, *Rulings*, City positions).
static int open_square_pair(int distance,SquarePair *pairs){
  int count=0;
  if(distance>=1&&distance<COMBAT_GRID_WIDTH)pairs[count++]=(SquarePair){{0,0},{distance,0}};
#if BUILD == COM1
  if(distance>=1&&distance<COMBAT_GRID_ROWS)pairs[count++]=(SquarePair){{0,0},{0,distance}};
#else
  if(!count&&distance==COMBAT_GRID_ROWS-1)pairs[count++]=(SquarePair){{0,0},{0,distance}};
#endif
  return count;
}

static int admission_refused(ClickAdmission *admission,int status,int site){
  admission->click.status=status;admission->click.site=site;return 0;
}
// The matchup in the battle `bt` of card A's unit with card B's: its entry tests, then the click
// on the first candidate pair where it reaches BU_AttackTarget as the kind of attack the Ranged
// attack control states; else, converted (CLICK_CONVERTED), on the first pair where
// Battle_Unit_Attack makes it the other kind, which the Ranged attack control ruling refuses;
// else on the first pair whose clicked cell is not CoM 1's move target for a Teleporting or
// Merging attacker, which only the defender's square (1,0) is (direct_clicked_cell), so that the
// refusal named is a test of the units and not of that square; else on the first pair. A city is on the combat square where the battle is a city combat
// (g_9284 1, CLAUDE.md, *Rulings*). Returns -1 past the square-pair capacity, else 0 with the
// admission stated.
static int match_prepared_units(const ClickBattle *bt,ClickAdmission *admission){
  *admission=(ClickAdmission){0};
  const NativeContext *ctx=bt->ctx;
  const NativeUnit *a=bt->unit[CELL_ATTACKER],*b=bt->unit[CELL_DEFENDER];
  int city=bt->DGROUP.g_9284==1;
  int distance=ctx->ranged_check?ctx->ranged_dist:1;
  int water=(a->row.Move_Flags|b->row.Move_Flags)&MV_SAILING;
  if(city&&water)return admission_refused(admission,CLICK_ENTRY,SITE_SAILING_CITY);
  // FUN_75D93 excludes the special type (131:0x75DF8..0x75E39, 0x75FB4..0x75FF5  160:=  com1:=).
  // A unit summoned during the combat is loaded by FUN_75BE4, which makes no such test
  // (F455.3.com1-summon.evidence.md, *For later rows*).
  int special=bt->special_type_word;
  int special_a=a->unit.type==special&&!a->combat_summoned;
  int special_b=b->unit.type==special&&!b->combat_summoned;
  if(special_a||special_b){
    const NativeUnit *u=special_a?a:b;
    return admission_refused(admission,CLICK_ENTRY,u->battle.controller_idx
      ==bt->DGROUP._combat_attacker_player?SITE_75E39:SITE_75FF5);
  }
  // FUN_9E979's water participation test of each side's loaded units (combat.c; 131:0x9E979): a
  // side any of whose units has Wind Walking, as its ability or its persistent enchantment, or
  // is of the special type, takes part whole (0x9E9A1..0x9EA28); otherwise each of its units with
  // no transport, flying or swimming is excluded (0x9EA39..0x9EA99). A card's side is its unit
  // and, where the card states one, another unit holding Wind Walking (the ally row,
  // `control_tables.js`), of which the test reads nothing else. The test runs only at the combat
  // start, from the loader's per-side pass (131:0x76246, 0x76250 -> 0x87823 -> 0x9E979; 160:=,
  // com1:=; its other calls, 0x7EBC2 and 0x7EBCF, are in 0x7EA24, which F399's combat schedule
  // does not reach), so a unit summoned during the combat, which FUN_75BE4 loads later, is not
  // tested (F847.mom-combat-summon.evidence.md).
  if(water){
    const NativeUnit *units[2]={a,b};
    for(int i=0;i<2;i++){
      const NativeUnit *u=units[i];
      if(u->combat_summoned)continue;
      int wind=u->ally_wind_walking||(u->entry_battle.Abilities&UA_WIND_WALKING)
        ||(u->entry_unit.enchantments&UE_WIND_WALKING)||u->entry_unit.type==special;
      if(!wind&&u->entry_battle.UNKNOWN_12==0
         &&!(u->entry_battle.Move_Flags&(MV_SWIMMING|MV_FLYING)))
        return admission_refused(admission,CLICK_ENTRY,SITE_9EA99);
    }
    // A unit summoned during the combat is cast from the combat spellbook, after the combat
    // start. Its click loop refuses a class-0 summon in a water battle (`g_C520 == 6`,
    // 131:0x8441D  160:=  com1:=) whose unit type neither flies (`unit_types +0x18 & 8`,
    // 0x84443) nor is Non-Corporeal (`+0x1E & 0x800`, 0x84469), storing no selection
    // (0x84471); a card stating such a unit summoned is an invalid matchup in a water battle
    // (CLAUDE.md, *Rulings*; `Reference docs/DOS reconstructed/SEA.water-combat-summon.evidence.md`).
    // The water battle is the matchup's, the Sailing of either unit (above), not either
    // preparation's `g_C520`.
    for(int i=0;i<2;i++){
      const NativeUnit *u=units[i];
      if(u->combat_summoned&&!(u->row.Move_Flags&MV_FLYING)&&!(u->row.Abilities&UA_NONCORPOREAL))
        return admission_refused(admission,CLICK_ENTRY,
          i==CELL_ATTACKER?SITE_SUMMON_WATER_A:SITE_SUMMON_WATER_B);
    }
  }
  // FUN_7B750's end-of-combat test, and its turn limit on g_C51C.
  int active_a=a->battle.status==bus_Active;
  int active_b=b->battle.status==bus_Active;
  int confusion_a=a->battle.Confusion_State==2;
  int confusion_b=b->battle.Confusion_State==2;
  int attack_player=bt->DGROUP._combat_attacker_player;
  int effective_a=a->battle.controller_idx==attack_player;
  int effective_b=b->battle.controller_idx==attack_player;
  int attackers=(active_a&&(effective_a?!confusion_a:confusion_a))
    +(active_b&&(effective_b?!confusion_b:confusion_b));
  int defenders=(active_a&&(effective_a?confusion_a:!confusion_a))
    +(active_b&&(effective_b?confusion_b:!confusion_b));
  if(!attackers||!defenders||bt->DGROUP.g_C51C>50)
    return admission_refused(admission,CLICK_ENTRY,SITE_7B750);
  SquarePair pairs[SQUARE_PAIR_CAP];
  int count=city?city_square_pairs(ctx->city_position[0],ctx->city_position[1],distance,
    pairs):open_square_pair(distance,pairs);
  if(count<0)return -1;
  admission->candidate_count=count;
  if(!count)return admission_refused(admission,CLICK_POSITION,
    city?SITE_CITY_POSITIONS:SITE_GRID_DISTANCE);
  CombatClick first={0},converted={0};
  int first_at=-1,converted_at=-1;
  for(int i=0;i<count;i++){
    CombatClick click=direct_click(bt,pairs[i].a,pairs[i].b);
    if(first_at<0&&click.clicked_cell!=CMB_GRID_MOVE_TARGET){first=click;first_at=i;}
    if(click.status!=CLICK_ATTACK)continue;
    if(click.ranged!=!!ctx->ranged_check){
      if(converted_at<0){converted=click;converted_at=i;}
      continue;
    }
    admission->click=click;
    admission->square[0]=pairs[i].a;admission->square[1]=pairs[i].b;
    return 0;
  }
  if(converted_at>=0){
    converted.status=CLICK_CONVERTED;
    admission->click=converted;
    admission->square[0]=pairs[converted_at].a;admission->square[1]=pairs[converted_at].b;
    return 0;
  }
  if(first_at<0){first=direct_click(bt,pairs[0].a,pairs[0].b);first_at=0;}
  admission->click=first;
  admission->square[0]=pairs[first_at].a;admission->square[1]=pairs[first_at].b;
  return 0;
}
