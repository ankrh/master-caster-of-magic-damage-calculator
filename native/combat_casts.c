// Combat casts: a player's combat cast on one battle unit, the routines of
// `Reference docs/DOS reconstructed/combat.c` from its target types to the resolver, and
// Combat_Resistance_Check. Conventions are native/unitcalc.c's: each function is the routine of its
// name, with its arguments, control flow, call order and the reconstruction's address for each
// store, made through the recorder.
//
// A request (run_requests, native/prepare.c) is one cast by a side's wizard on one battle unit.
// The player's target screen (overlay 113, body 131:0x858B0) decides whether the target is valid,
// and the resolver (`Spell_Resolve`, 131:0x81DBE) stores the effect and runs the continuation its
// class's island runs. The screen is read with the caster's side as its player (CLAUDE.md,
// *Rulings*: the target screen): its test of the target's `controller_idx` against player 0
// (131:0x85F0F) is the test against the caster's player. The classes ported are the ones the
// support table admits: class 1 for Haste (F313.D), class 14 for Mind Storm and Web (F250.3,
// F325, F662), classes 13 and 16 for Weakness, Black Sleep, Vertigo and Shatter (A32, F322, F323,
// F324), class 5 for Warp Creature (F250.3 warp, F471), and class 0x0A for the combat
// enchantments (F402); in CoM 1, classes 1, 13, 14, 16 and 5
// (F449.5e.com1-spell-resolution.evidence.md, F449.5f.com1-target-screen.evidence.md), each of
// whose cases leaves through the exit's all-unit rebuild (Spell_Resolve_Exit). The caster's routine (131:0x831CB, not reconstructed) sends a class-0x0A or
// 0x15 spell to the resolver without the target screen, with the target argument 0x63
// (131:0x83C01..0x83C08, 0x83CBF; F402, *Callers and arguments*).
//
// The calls these paths make that write nothing the port reads are named where they are called
// and do nothing. A writes census (F322.evidence.md, *Census of the cast paths' calls*) finds that
// the three calls every continuation makes (00E0:001A 0x1278A, 0318:0020 0x767A0, 0008:0503
// 0x6DC3), the cast exit's two (131:0x82F61, 0x82F66), the resolver prefix's callees and the
// screen's calls write no field a ported routine reads except the redraw's: `Image_Effect`, and
// the two reveal words its `Update_Sees_Illusions` writes. The native click's admission derives
// the same visibility from the prepared pair (native/click_admission.c). A defender that is not
// active is not clicked, so an earlier redraw's writes reach nothing (F399, *Census of the path's
// callees*; F509, *The pass `0x774FB`*). The census also finds that `Spell_Resistance_Modifier`
// (0380:0020, 131:0x84DF8) and `Battle_Unit_Moves2` (03E0:003E, 131:0x9F12D) write nothing. The
// helper `0000:0787` (0x3187) the resistance calls go through copies the battle record onto the
// stack (F471, *The resolver's class-5 case*): `Combat_Resistance_Check` reads a copy, and the
// port hands it the record, which it does not write.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The die the curse Ruling states for a cast's resistance roll (CLAUDE.md, *Rulings*: a unit curse
// is assumed to have succeeded its resistance roll and landed, except where an immunity guarantees
// the unit cannot have been affected; and a curse whose resistance roll no die can pass fails as it
// does against an immunity). The callers read only whether the margin is above 0
// (131:0x822A9..0x822AD, 0x82D9C..0x82DA0), so the die is the top face: where some face exceeds the
// effective resistance plus the spell's modifier, it does and the curse landed; where none does,
// whether Magic Immunity's +30 (`Combat_Effective_Resistance`, 131:0x990AE..0x990B6) or anything
// else put the resistance there, no face does and the curse is refused.
static int64_t curse_roll(int64_t resistance){
  (void)resistance;
  return D10_SIDES;
}

// Combat_Resistance_Check(target, resistance_modifier, magic_realm) -- combat.c:2576. The engine's
// d10 (`Random(D10_SIDES)`, 00B0:00D8 at 131:0x98FF1) is the caller's: `roll` is a function of
// the resistance the check reaches, returning the die the caller states; a cast's is the curse
// Ruling's (curse_roll). Returns the roll's margin over the resistance, 0 when it does not exceed
// it.
// CoM 1's bytes are 1.31's (combat.c:2805, com1:=).
static int64_t Combat_Resistance_Check(EngineState *g,const Rec_BATTLE_UNIT *target,
    int64_t resistance_modifier,int64_t magic_realm,int64_t (*roll)(int64_t)){
  ROUTINE();
  const Rec__UNITS *unit=engine_unit(g,target->unit_idx);
  int64_t resistance=Combat_Effective_Resistance_Record(target,unit,record_hero(g,unit),
    magic_realm);                                                              // 131:0x98FDB, 0x98FE2
  resistance+=resistance_modifier;                                             // 131:0x98FE8
  int64_t die=roll(resistance);                                                // 131:0x98FF1
  if(die<1||die>D10_SIDES)
    halt_value(HALT_ERROR,"Combat_Resistance_Check: the stated die %d is not a d10 face.",die);
  if(die>resistance)return die-resistance;                                     // 131:0x98FFB..0x99001
  return 0;                                                                    // 131:0x99005
}

// --- The class table's target-type bodies -- combat.c, sections F272.3, F325, F322, A32, F471 ---
// The screen dispatches on the spell's class through the word table at 131:0x86959
// (131:0x85C29..0x85C47); each body stores the target type in `g_C8A6`. In CP 1.60 and CoM 1 the
// bodies of classes 1, 13, 14 and 16 set AL and share the store 0x85C66 (F250.4.dos.evidence.md,
// *CP 1.60 diff pass*; F449.5f.com1-target-screen.evidence.md); each site names the body's own
// address.
static void F272_3_supplied_class1_producer(EngineState *g){
  ROUTINE();
#if BUILD == MOM131
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_OWN_UNIT,CAUSE_TARGET_SCREEN,0x85C67);
#else
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_OWN_UNIT,CAUSE_TARGET_SCREEN,0x85C60);    // AL; store 0x85C66
#endif
}
// Class 15's table word enters a body that stores type 0x15: in MoM 1.31 its own word store
// (131:0x85C70, table word 0x03C0), in CP 1.60 and CoM 1 the producer's second AL store
// (160:0x85C64, com1:=, table word 0x03B4; `combat.c`, section F313.D).
static void F313_player_selector_fragments(EngineState *g){
  ROUTINE();
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_OWN_NORMAL,CAUSE_TARGET_SCREEN,
    AT(0x85C70,0x85C64,0x85C64));                                              // CP/CoM: AL; store 0x85C66
}
static void F325_class14_target_type(EngineState *g){
  ROUTINE();
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_ENEMY_UNIT,CAUSE_TARGET_SCREEN,AT(0x85C4C,0x85C66,0x85C66));
}
// Class 13's table word enters the same body as class 14's (F322, *Player target dispatch*).
static void F322_F323_class13_target_type(EngineState *g){
  ROUTINE();
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_ENEMY_UNIT,CAUSE_TARGET_SCREEN,AT(0x85C4C,0x85C66,0x85C66));
}
// CP 1.60's class-16 body stores 0x0C for Possession and 0x0B for every other record
// (160:0x85C52..0x85C58; combat.c, section A32); CoM 1's stores 0x0B for every record, Possession
// included (com1:0x85C58, and the common store com1:0x85C66).
static void A32_class16_target_type(EngineState *g,int64_t spell_idx){
  ROUTINE();
#if BUILD == MOM131
  (void)spell_idx;
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_ENEMY_NORMAL,CAUSE_TARGET_SCREEN,0x85C55);
#elif BUILD == CP160
  PUT(&g->DGROUP,g_C8A6,spell_idx==SPELL_POSSESSION?TARGET_TYPE_UNKNOWN_0C
    :TARGET_TYPE_ENEMY_NORMAL,CAUSE_TARGET_SCREEN,0x85C55);
#elif BUILD == COM1
  (void)spell_idx;
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_ENEMY_NORMAL,CAUSE_TARGET_SCREEN,0x85C66);
#endif
}
// The class-5 body (131:0x85C8E): independent tests on the record, each storing a type; a record
// none of them tests leaves `g_C8A6` as it was (F471, *The class-5 body*), which the port does not
// state, so only the tested records are ported. CoM 1's body (F449.5f, *Class bodies and target
// types*) sets AL in each test and stores it once at its end; AL enters holding the class index,
// so a record no test names stores type 5, which admits no unit.
static void F471_screen_class_bodies(EngineState *g,int64_t spell_idx,int64_t screen_player){
  ROUTINE();
#if BUILD == COM1
  int64_t al=SPELL_CLASS_UNKNOWN_05;                                           // com1:0x85C36..0x85C3A
  if(spell_idx==SPELL_HEALING||spell_idx==SPELL_EXALTATION_COM1)               // com1:0x85C94, 0x85C99
    al=TARGET_TYPE_OWN_UNIT;                                                   // com1:0x85C9F
  // The test of whether player 0, the screen's, attacks is the test of whether the caster's side
  // does (CLAUDE.md, *Rulings*: the target screen).
  if(spell_idx==SPELL_RAISE_DEAD||spell_idx==SPELL_ANIMATE_DEAD){              // com1:0x85CA1, 0x85CA7
    al=g->DGROUP._combat_attacker_player==screen_player?TARGET_TYPE_UNKNOWN_04 // com1:0x85CAD, 0x85CB4
      :TARGET_TYPE_UNKNOWN_05;                                                 // com1:0x85CB8
  }
  if(spell_idx==SPELL_WARP_CREATURE||spell_idx==SPELL_CREATURE_BINDING
      ||spell_idx==SPELL_WARP_WOOD)                                            // com1:0x85CBA..0x85CC4
    al=TARGET_TYPE_ENEMY_UNIT;                                                 // com1:0x85CC9
  if(spell_idx==SPELL_STASIS_COM1)al=TARGET_TYPE_ENEMY_UNIT;                   // com1:0x85CCB, 0x85CD0
  if(spell_idx==SPELL_EARTH_TO_MUD||spell_idx==SPELL_CRACKS_CALL)              // com1:0x85CE0, 0x85CE5
    al=TARGET_TYPE_UNKNOWN_02;                                                 // com1:0x85CEA
  if(spell_idx==SPELL_MAGIC_VORTEX)al=TARGET_TYPE_UNKNOWN_01;                  // com1:0x85CEC, 0x85CF1
  if(spell_idx==SPELL_DISRUPT)al=TARGET_TYPE_UNKNOWN_03;                       // com1:0x85CF3, 0x85CF8
  if(spell_idx==SPELL_HEROIC_HEART_COM1)al=TARGET_TYPE_OWN_HERO;               // com1:0x85CFA, 0x85D00
  if(spell_idx==SPELL_FOCUS_MAGIC_COM1)al=TARGET_TYPE_OWN_UNIT;                // com1:0x85D02, 0x85D07
  PUT(&g->DGROUP,g_C8A6,al,CAUSE_TARGET_SCREEN,0x85D09);                      // com1:0x85D09..0x85D0B
#else
  (void)screen_player;
  if(spell_idx!=SPELL_WARP_CREATURE)                                           // 131:0x85CBA
    NOT_PORTED_VALUE("the target screen's class-5 body for record %d (131:0x85C8E..0x85D0C)",
      spell_idx);
  // Records 125, 137 and 195 fail their tests (131:0x85C8E, 0x85C99, 0x85C9F).
  PUT(&g->DGROUP,g_C8A6,TARGET_TYPE_ENEMY_UNIT,CAUSE_TARGET_SCREEN,0x85CC9);
  // Records 1, 11, 105, 82, 205 and 47 fail theirs (131:0x85CCF..0x85D01).
#endif
}

// What the target screen returns: the target where it returns one, or the address of the site that
// left its validity clear (JavaScript's `<build>:<address>`), 0 where it returns the target.
typedef struct{int64_t target;int64_t refused;}TargetScreen;

// What the resolver and its islands return: whether the effect was stored, and where it was not,
// the address of the test that left it unstored (JavaScript's `<build>:<address>`), 0 where it was.
typedef struct{int stored;int64_t site;}Resolution;
#define RESOLUTION_STORED ((Resolution){.stored=1,.site=0})

#if BUILD == COM1
// --- F457_4_target_screen_no_unit_arm -- combat.c, sections P1.3 and F457.4 ---
// The screen's arm for a clicked square that holds no unit (the cell's negative byte, 0x85EA0 ->
// 0x8675F), CoM 1's bytes [0x8675F,0x86898), which are CP 1.60's (F457.4.com1-returns.evidence.md,
// Method B): target types 1 and 2 admit the square (0x8675F..0x86770, P1.3); type 5 then admits a
// clicked column below 11, and type 4 one of 11 or more (signed, 0x86775..0x86799), where an active
// unit on the square refuses it (0x867A7..0x867DB, the "invisible unit" message), and so does a
// square outside the signed 16-bit bounds -9 <= column - row <= 9 and 11 <= column + row <= 29
// (0x86808..0x8682C), the square (6, 11) where the battlefield's `unknown_14F2` is nonzero
// (0x8682E..0x86842), or a corner of a walled city's 4x4 whose wall segment is 1
// (0x86844..0x86892), each at 0x86896. The screen's validity enters the arm clear (0x85D63; the
// input loop's handle-equality store 0x85DCB is taken as not made, as the input loop is not
// ported), so a square the arm does not enter is refused, at the dispatch's jump. Returns the
// result 0x63, no unit, where the square is admitted.
static TargetScreen F457_4_target_screen_no_unit_arm(EngineState *g,Square clicked){
  ROUTINE();
  const Rec_DGROUP *D=&g->DGROUP;
  int64_t T=D->g_C8A6;
  int64_t DI=ST_FALSE,refused=0;
  if(T==TARGET_TYPE_UNKNOWN_01||T==TARGET_TYPE_UNKNOWN_02)DI=ST_TRUE;          // 131:0x8675F..0x8676D
  int8_t t=(int8_t)(uint8_t)T;                                                 // the byte compares
  int16_t col=(int16_t)clicked.cgx,row=(int16_t)clicked.cgy;
  int enters=0;
  if(t==TARGET_TYPE_UNKNOWN_05){                                               // 160:0x86775  com1:=
    if(col<F457_4_SPLIT_COLUMN)enters=1;else refused=0x8678E;                  // 160:0x86786..0x8678E  com1:=
  }else if(t==TARGET_TYPE_UNKNOWN_04){                                         // 160:0x8677C  com1:=
    if(col>=F457_4_SPLIT_COLUMN)enters=1;else refused=0x86799;                 // 160:0x86791..0x86799  com1:=
  }else refused=0x86783;                                                       // 160:0x86783  com1:=
  if(enters){
    DI=ST_TRUE;                                                                // 160:0x8679C  com1:=
    for(int64_t i=0;i<D->_combat_total_unit_count&&DI!=ST_FALSE;i++){          // 160:0x867A4..0x867AF  com1:=
      const Rec_BATTLE_UNIT *bu=engine_battle_unit(g,i);
      if(bu->status==bus_Active&&bu->cgx==col&&bu->cgy==row){                  // 160:0x867B1..0x867D9  com1:=
        DI=ST_FALSE;refused=0x867DB;                                           // 160:0x867DB  com1:=
      }
    }
    int16_t diff=(int16_t)(uint16_t)((uint16_t)col-(uint16_t)row);            // 160:0x86808..0x86814  com1:=
    int16_t sum=(int16_t)(uint16_t)((uint16_t)diff+(uint16_t)row+(uint16_t)row); // 160:0x86820..0x86822  com1:=
    const Rec_battlefield *bf=&g->battlefield;
    int refuse=diff>F457_4_DIFF_MAX||diff<F457_4_DIFF_MIN                      // 160:0x86816..0x8681E  com1:=
      ||sum<F457_4_SUM_MIN||sum>F457_4_SUM_MAX;                                // 160:0x86824..0x8682C  com1:=
    if(!refuse&&bf->unknown_14F2!=0&&col==F457_4_14F2_COL&&row==F457_4_14F2_ROW) // 160:0x8682E..0x86842  com1:=
      refuse=1;
    // The four corners of the city's 4x4, each with its own `walls[]` word (the 4x4's row-major
    // index), tested in the order (5,10), (8,10), (5,13), (8,13).
    if(!refuse&&bf->walled==ST_TRUE                                            // 160:0x86844..0x8684A  com1:=
        &&(col==CITY_WALL_BOX_CGX_FIRST||col==CITY_WALL_BOX_CGX_LAST)
        &&(row==CITY_WALL_BOX_CGY_FIRST||row==CITY_WALL_BOX_CGY_LAST)
        &&bf->walls[(row-CITY_WALL_BOX_CGY_FIRST)*4+col-CITY_WALL_BOX_CGX_FIRST]
          ==WALLS_CELL_UNKNOWN_1)                                              // 160:0x8684C..0x86892  com1:=
      refuse=1;
    if(refuse){                                                                // 160:0x86896  com1:=
      if(DI!=ST_FALSE)refused=0x86896;
      DI=ST_FALSE;
    }
  }
  if(DI==ST_FALSE)return (TargetScreen){.target=-1,.refused=refused};
  return (TargetScreen){.target=DOS_NO_TARGET,.refused=0};                     // 131:0x86770, 0x8679F; 0x8694E
}
#endif

// Combat_Spell_Target_Screen(spell_idx, selected, screen_player) -- the player's target screen from
// its class dispatch to its return, `combat.c` sections F250.4, P1.3 and F313.D
// (`F250_4_supplied_player_target_slices`, `F313_player_selector_fragments`), for the classes
// ported. The screen's input loop (131:0x85D0E..0x85E82) is not ported: the square the player
// clicks holds the request's target, `selected`, or, for a request on no unit, is `clicked`
// (F457_4_target_screen_no_unit_arm). The screen writes no record but the target type;
// its validity is the live register DI, clear on entry (P1.3, *Result*). CoM 1's screen is 1.31's
// but for the differences F449.5f.com1-target-screen.evidence.md tables (*Every CoM 1 difference
// in the screen*), which the COM1 arms below carry.
static TargetScreen Combat_Spell_Target_Screen(EngineState *g,int64_t spell_idx,int64_t selected,
                                               int64_t screen_player,Square clicked){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  int64_t type=spell_field(spell_idx,SPELL_FIELD_TYPE);                        // 131:0x85C29..0x85C3A
  if(type==SPELL_CLASS_UNIT_ENCHANTMENT){                                      // table slot 1 -> 0x85C67
    F272_3_supplied_class1_producer(g);
  }else if(type==SPELL_CLASS_UNKNOWN_0F){                                      // table slot 15 -> 131:0x85C70, 160:0x85C64
    F313_player_selector_fragments(g);
  }else if(type==SPELL_CLASS_MENTAL_CURSE){                                    // table slot 14 -> 0x85C4C
    F325_class14_target_type(g);
  }else if(type==SPELL_CLASS_SPECIAL_CURSE){                                   // table slot 13 -> 0x85C4C
    F322_F323_class13_target_type(g);
  }else if(type==SPELL_CLASS_MUNDANE_CURSE){                                   // table slot 16 -> 0x85C55
    A32_class16_target_type(g,spell_idx);
  }else if(type==SPELL_CLASS_UNKNOWN_05){                                      // table slot 5 -> 0x85C8E
    F471_screen_class_bodies(g,spell_idx,screen_player);
  }else{
    NOT_PORTED_VALUE("the target screen's class %d body (131:0x85C47)",type);
  }
  int64_t DI=ST_FALSE;
  int64_t refused=0x8692E;
  #define CLEAR(site) do{DI=ST_FALSE;refused=(site);}while(0)
  // The clicked cell is read from the grid FUN_6D3EE fills (DS 0xC524, 131:0x85E82..0x85E97),
  // whose unit pass writes a battle unit's index only where its status is 0 (131:0x6D606; CP
  // 1.60's FUN_6D3EE is 1.31's bytes, F544, and CoM 1's but for its fill's 0x6D695, F449.3). A
  // unit the loader set aside, CP 1.60's sailing transport (status 3, 160:0x76233), is in no cell
  // the pass writes, so no click selects it. The fill's one other index write, the active unit's
  // at its own square (131:0x6D744), is taken as not the set-aside unit's.
  if(selected>=0&&engine_battle_unit(g,selected)->status!=bus_Active)
    return (TargetScreen){.target=-1,.refused=0x6D606};
  if(!(selected>=0)){                                                          // 131:0x85E9A..0x85E9E
#if BUILD == COM1
    return F457_4_target_screen_no_unit_arm(g,clicked);                        // 131:0x85EA0 -> 0x8675F
#else
    (void)clicked;
    NOT_PORTED("the target screen's empty-square branch (131:0x8675F)");
#endif
  }
  const Rec_BATTLE_UNIT *bu=engine_battle_unit(g,selected);
  // 131:0x85EA3..0x85EFE: the merged enchantment words into [bp-0x10]/[bp-0x12], the unit's
  // persistent, item and battle enchantments, read by the class-1/15 presence test (0x86468).
  // CoM 1 builds the same union (com1:0x85EA3..0x85F0C).
  uint32_t merged=engine_unit(g,bu->unit_idx)->enchantments|bu->item_enchantments|bu->enchantments;
  int64_t T=D->g_C8A6;
  if(bu->controller_idx!=screen_player){                                       // 131:0x85F0F..0x85F14
#if BUILD == MOM131 || BUILD == COM1
    // CoM 1 keeps 1.31's word compares (com1:0x85F19..0x85F36).
    if(T==TARGET_TYPE_ENEMY_UNIT||T==TARGET_TYPE_UNKNOWN_02
        ||T==TARGET_TYPE_UNKNOWN_1E)DI=ST_TRUE;                                // 131:0x85F2E
    if(T==TARGET_TYPE_ENEMY_NORMAL&&bu->race<RACE_FIRST_FANTASTIC){            // 131:0x85F46
      DI=ST_TRUE;                                                              // 131:0x85F4D
    }
#elif BUILD == CP160
    // The type's low byte AL (160:0x85F19): 0x1E and 2 set DI, a type from 0x14 leaves for the
    // refusal tail 0x868C9 with DI clear, and 0x0A sets DI (160:0x85F1C..0x85F2E); then the race
    // test runs for every type from 0x0B (signed `jl`, 160:0x85F36).
    int8_t al=(int8_t)T;
    if(al==TARGET_TYPE_UNKNOWN_1E||al==TARGET_TYPE_UNKNOWN_02){                // 160:0x85F1C..0x85F22
      DI=ST_TRUE;                                                              // 160:0x85F2E
    }else if(al>=TARGET_TYPE_OWN_UNIT){                                        // 160:0x85F24..0x85F26
      return (TargetScreen){.target=-1,.refused=0x85F26};
    }else if(al==TARGET_TYPE_ENEMY_UNIT){                                      // 160:0x85F2A
      DI=ST_TRUE;                                                              // 160:0x85F2E
    }
    if(T>=TARGET_TYPE_ENEMY_NORMAL&&bu->race<RACE_FIRST_FANTASTIC){            // 160:0x85F31..0x85F46
      DI=ST_TRUE;                                                              // 160:0x85F4D
    }
#endif
    if(spell_idx==SPELL_CREATURE_BINDING||spell_idx==SPELL_BANISH
        ||spell_idx==SPELL_UNKNOWN_7A||spell_idx==SPELL_WARP_WOOD){            // 131:0x85F50..0x8603D, 0x860DA
      NOT_PORTED_VALUE("the target screen's spell %d probe body (131:0x85F55..0x86127)",spell_idx);
    }
#if BUILD == CP160
    if(spell_idx==SPELL_DISPEL_EVIL)                                           // 160:0x8603F
      NOT_PORTED("the target screen's Dispel Evil probe body (160:0x86045)");
    if(spell_idx==SPELL_LIFE_DRAIN)                                            // 160:0x8613C
      NOT_PORTED("the target screen's Life Drain arm (160:0x86142 -> 0x862D4)");
#elif BUILD == COM1
    // CoM 1 jumps to its Possession hero refusal before the Star Fires test (com1:0x8603A ->
    // 0x8689A), and tests Exorcise beside Star Fires (com1:0x86042).
    if(spell_idx==SPELL_POSSESSION)                                            // com1:0x8689A
      NOT_PORTED("the target screen's Possession hero refusal (com1:0x868A5..0x868B5)");
    if(spell_idx==SPELL_DISPEL_EVIL)                                           // com1:0x86042
      NOT_PORTED("the target screen's Exorcise probe body (com1:0x86048)");
#endif
    // Web's two bodies (`combat.c`, section F662); their refusal message calls are opaque.
    if(spell_idx==SPELL_WEB&&(bu->Abilities&UA_NONCORPOREAL)){                 // 131:0x86094..0x860AD
      CLEAR(0x860AF);
    }
#if BUILD == COM1
    // CoM 1's class filter sends Life Drain and Syphon Life, of no class it tests before them, to
    // the Death Immunity test (com1:0x8613C..0x86154 -> 0x86142 -> 0x862D4).
    if((type!=SPELL_CLASS_SPECIAL_CURSE&&spell_idx==SPELL_LIFE_DRAIN)          // com1:0x8613C
        ||(type!=SPELL_CLASS_SPECIAL_CURSE&&type!=SPELL_CLASS_MUNDANE_CURSE
          &&spell_idx==SPELL_SYPHON_LIFE_COM1)){                               // com1:0x86150
      if(bu->Attribs_1&USA_IMMUNITY_DEATH)CLEAR(0x862EA);                      // com1:0x862D4..0x862EA
    }else
#endif
    if(type==SPELL_CLASS_SPECIAL_CURSE||type==SPELL_CLASS_MUNDANE_CURSE
        ||type==SPELL_CLASS_MENTAL_CURSE){                                     // 131:0x86128..0x86162
      if(spell_idx==SPELL_WEB){                                                // 131:0x86167..0x8616A
        // Both outcomes jump past the existing-effect and realm tests (131:0x861DB -> 0x862F6).
        if(bu->Web_HP>0)CLEAR(0x86181);                                        // 131:0x8616C..0x8617F
      }else{
        // 131:0x861DE..0x8620C: the word is sign-extended (CWD) against the record's two words.
        int64_t effects=bu->Combat_Effects;
        int64_t high=effects&0x8000?0xFFFF:0;
        int64_t lo=spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
        int64_t hi=spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
        if((effects&lo)|(high&hi)){
          CLEAR(0x8620E);
        }else{
          int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);
#if BUILD == COM1
          // Creature Binding skips the Sorcery test, and Weakness both realm tests
          // (com1:0x8626D..0x86276).
          int sorcery_test=spell_idx!=SPELL_CREATURE_BINDING&&spell_idx!=SPELL_WEAKNESS;
          int death_test=spell_idx!=SPELL_WEAKNESS;
#else
          int sorcery_test=1,death_test=1;
#endif
          if(sorcery_test&&realm==sbr_Sorcery
              &&(bu->Attribs_1&USA_IMMUNITY_ILLUSION)){                        // 131:0x86278, 0x8628D
            CLEAR(0x86295);
          }
          if(death_test&&realm==sbr_Death
              &&(bu->Attribs_1&USA_IMMUNITY_DEATH)){                           // 131:0x862CD, 0x862E2
            CLEAR(0x862EA);
          }
        }
      }
    }
  }else{
    if(T==TARGET_TYPE_OWN_UNIT||T==TARGET_TYPE_UNKNOWN_02
        ||T==TARGET_TYPE_UNKNOWN_1E)DI=ST_TRUE;                                // 131:0x8630E
#if BUILD == COM1
    // CoM 1 tests type 0x15 by the unit's type, unsigned, against the normal/fantastic cut
    // (com1:0x8632D..0x8633B).
    if(T==TARGET_TYPE_OWN_NORMAL
        &&(uint8_t)engine_unit(g,bu->unit_idx)->type<COM1_UNITTYPE_NORMAL_CEILING)
      DI=ST_TRUE;                                                              // com1:0x8633B
    if(T==TARGET_TYPE_OWN_HERO&&engine_unit(g,bu->unit_idx)->Hero_Slot>HERO_SLOT_NONE)
      DI=ST_TRUE;                                                              // com1:0x86345..0x86353
    if(spell_idx==SPELL_HEROIC_HEART_COM1||spell_idx==SPELL_HEALING
        ||spell_idx==SPELL_EXALTATION_COM1){                                   // com1:0x86357..0x86362
      // The heal refusal: a battle race of Fantastic of no realm, a Zombies or Skeletons type, or
      // the Undead mutation (com1:0x86368..0x8639E); its message calls are opaque.
      const Rec__UNITS *unit=engine_unit(g,bu->unit_idx);
      if(bu->race==rt_Fantastic_No_Realm||unit->type==COM1_UT_ZOMBIES
          ||unit->type==COM1_UT_SKELETONS||(unit->mutations&UM_UNDEAD))        // com1:0x86376..0x86399
        CLEAR(0x863A0);
    }
#else
    if(T==TARGET_TYPE_OWN_NORMAL&&bu->race<RACE_FIRST_FANTASTIC)DI=ST_TRUE;    // 131:0x8632D
    if(T==TARGET_TYPE_OWN_HERO&&engine_unit(g,bu->unit_idx)->Hero_Slot>HERO_SLOT_NONE)
      DI=ST_TRUE;                                                              // 131:0x8635A
    if(spell_idx==SPELL_HEALING){                                              // 131:0x8635D
      NOT_PORTED("the target screen's spell 0x7D body (131:0x86362..0x863C5)");
    }
#endif
    if(type==SPELL_CLASS_UNIT_ENCHANTMENT||type==SPELL_CLASS_UNKNOWN_0F){      // 131:0x863C5..0x863ED
#if BUILD == COM1
      int haste=spell_idx==SPELL_HASTE_COM1;                                   // com1:0x863F0
#else
      int haste=spell_idx==SPELL_HASTE_131;                                    // 131:0x863F0
#endif
      if(haste){
        if(bu->Combat_Effects&BUE_HASTE)CLEAR(0x8640B);                        // 131:0x86403
      }else{
        int64_t lo=spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
        int64_t hi=spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
#if BUILD == COM1
        int64_t wraith_form=SPELL_WRAITH_FORM_COM1;                            // com1:0x86689
#else
        int64_t wraith_form=SPELL_WRAITH_FORM;                                 // 131:0x86689
#endif
        if((merged&lo)|((merged>>16)&hi)){                                     // 131:0x86475..0x86485
          CLEAR(0x86487);
        }else{
#if BUILD == COM1
          // CoM 1's probe bodies (combat.c, section F457.4; F457.4.com1-returns.evidence.md,
          // Method B): each record's test of the target's battle record, whose bit refuses the
          // unit, "That unit already has that special ability" (MESSAGE.LBX record 0x57). Every
          // test runs.
          if(spell_idx==SPELL_IMMOLATION&&(bu->Attribs_2&USA2_IMMOLATION))
            CLEAR(0x864FE);                                                    // com1:0x864E4..0x864FC
          if(spell_idx==SPELL_CLOAK_OF_FEAR&&(bu->Attribs_2&USA2_CAUSE_FEAR))
            CLEAR(0x86544);                                                    // com1:0x86529..0x86542
          if(spell_idx==SPELL_TRUE_SIGHT&&(bu->Attribs_1&USA_IMMUNITY_ILLUSION))
            CLEAR(0x8658B);                                                    // com1:0x8656F..0x86589
          if(spell_idx==SPELL_MAGIC_IMMUNITY&&(bu->Attribs_1&USA_IMMUNITY_MAGIC))
            CLEAR(0x865D1);                                                    // com1:0x865B6..0x865CF
          if(spell_idx==SPELL_PLANAR_TRAVEL&&(bu->Abilities&UA_PLANE_SHIFT))
            CLEAR(0x86618);                                                    // com1:0x865FC..0x86616
          if(spell_idx==SPELL_INVISIBILITY&&(bu->Abilities&UA_INVISIBILITY))
            CLEAR(0x8665E);                                                    // com1:0x86643..0x8665C
          if(spell_idx==SPELL_WRAITH_FORM_COM1&&(bu->Abilities&UA_NONCORPOREAL))
            CLEAR(0x866A5);                                                    // com1:0x86689..0x866A3
          if(spell_idx==SPELL_WIND_WALKING&&(bu->Abilities&UA_WIND_WALKING))
            CLEAR(0x866EB);                                                    // com1:0x866D0..0x866E9
          if(spell_idx==SPELL_REGENERATION&&(bu->Abilities&UA_REGENERATION))
            CLEAR(0x86731);                                                    // com1:0x86716..0x8672F
          (void)wraith_form;
#else
          // The same probe bodies in MoM 1.31 and CP 1.60 (combat.c, section F457.4;
          // SUM.mom-combat-summons.evidence.md, *The probe bodies*), at CoM 1's addresses: only
          // their message record differs, and Wraith Form is record 0xB5. CP 1.60's Cloak of Fear
          // body stores its refusal (160:0x86544) and then runs a byte its patch wrote one place
          // early (160:0x8654E, `push di` for 1.31's `mov ax,0x5A`), which is not ported.
          if(spell_idx==SPELL_IMMOLATION&&(bu->Attribs_2&USA2_IMMOLATION))
            CLEAR(0x864FE);                                                    // 131:0x864E4..0x864FC
#if BUILD == MOM131
          if(spell_idx==SPELL_CLOAK_OF_FEAR&&(bu->Attribs_2&USA2_CAUSE_FEAR))
            CLEAR(0x86544);                                                    // 131:0x86529..0x86542
#else
          if(spell_idx==SPELL_CLOAK_OF_FEAR&&(bu->Attribs_2&USA2_CAUSE_FEAR))
            NOT_PORTED("CP 1.60's Cloak of Fear refusal past its patched byte (160:0x8654E)");
#endif
          if(spell_idx==SPELL_TRUE_SIGHT&&(bu->Attribs_1&USA_IMMUNITY_ILLUSION))
            CLEAR(0x8658B);                                                    // 131:0x8656F..0x86589
          if(spell_idx==SPELL_MAGIC_IMMUNITY&&(bu->Attribs_1&USA_IMMUNITY_MAGIC))
            CLEAR(0x865D1);                                                    // 131:0x865B6..0x865CF
          if(spell_idx==SPELL_PLANAR_TRAVEL&&(bu->Abilities&UA_PLANE_SHIFT))
            CLEAR(0x86618);                                                    // 131:0x865FC..0x86616
          if(spell_idx==SPELL_INVISIBILITY&&(bu->Abilities&UA_INVISIBILITY))
            CLEAR(0x8665E);                                                    // 131:0x86643..0x8665C
          if(spell_idx==wraith_form&&(bu->Abilities&UA_NONCORPOREAL))
            CLEAR(0x866A5);                                                    // 131:0x86689..0x866A3
          if(spell_idx==SPELL_WIND_WALKING&&(bu->Abilities&UA_WIND_WALKING))
            CLEAR(0x866EB);                                                    // 131:0x866D0..0x866E9
          if(spell_idx==SPELL_REGENERATION&&(bu->Abilities&UA_REGENERATION))
            CLEAR(0x86731);                                                    // 131:0x86716..0x8672F
#endif
        }
      }
    }
  }
  #undef CLEAR
  // 131:0x8675C -> 0x868C9: the refusal calls when DI is clear; 131:0x8692E retests DI and
  // returns to the input loop (131:0x85D68), where the player picks again or cancels.
  if(DI==ST_FALSE)return (TargetScreen){.target=-1,.refused=refused};
  return (TargetScreen){.target=selected,.refused=0};                          // 131:0x86935..0x8694E
}

#if BUILD == COM1
// --- F328_mystic_random_grants(battle_record) -- combat.c, section F328 ---
// Mystic Surge's grant loop, the resolver's near call 0x80DEF (com1:0x8267D) before its class-1
// store. Each pass draws `Random(31) - 1` through the wrapper 0x80DE3 and ORs the bit it selects
// into the battle record's enchantments (low word, below 15), Combat_Effects (15) or the
// enchantments' high word (above 15), then repeats while `Random(100)` is at most 70. Each grant
// draw is taken to select Mystic Surge's own bit, the high word's 0x0020 (CLAUDE.md, *Rulings*, as
// F818 proposes it): the draw 22, less 1 and less 16, is bit 5 (com1:0x80DF5, 0x80E0A..0x80E17).
// Every pass then makes the same store, so the number of passes the continuation draw allows
// changes nothing, and one pass is made.
static void F328_mystic_random_grants(EngineState *g,Rec_BATTLE_UNIT *bu,int32_t cause){
  ROUTINE();
  (void)g;
  PUT(bu,enchantments,(int64_t)(bu->enchantments|UE_MYSTIC_SURGE),cause,0x80E19);   // com1:0x80E17..0x80E1B
}
#endif

// --- F402_Prefix_Tail(arg_06, arg_08, spell_idx, caster_player, arg_0E, caster_idx) ---
// `combat.c`, section F402: the prefix's tail for classes 0x0A and 0x15 (131:0xAAF27..0xAB03A).
// Five records go to 0xAA6DD, which is not reconstructed. For the others the tail's realm switch
// chooses the colour arguments of its display calls, and neither the tail nor its callees write
// a combat record: a `writes` census of 0xAAF27's closure, with 0x767A0 and 0xAA6DD as stops,
// finds no write (F402, *The prefix tail*; its one unresolved call is `lcall [0xE8A8]` at
// 131:0x22535), and 0x767A0 writes display fields only (the census above). Its result is
// ignored (131:0x82790).
static void F402_Prefix_Tail(EngineState *g,int64_t spell_idx,int64_t arg_0E){
  ROUTINE();
  (void)g;
#if BUILD == COM1
  // CoM 1 sends records 0x6D, 0x96, 0x73, 0x95 and every record from 0xBB on to 0xAA6DD
  // (com1:0xAAF27..0xAAF41), and has no zero-argument test (jne 0xAAF60, com1:0xAAF41).
  (void)arg_0E;
  if(spell_idx==0x6D||spell_idx==0x96||spell_idx>=F402_COM1_NO_STORE_FIRST||spell_idx==0x73
      ||spell_idx==0x95){                                                      // com1:0xAAF27..0xAAF41
    NOT_PORTED_VALUE("0xAA6DD for record %d (com1:0xAAF43)",spell_idx);
  }
#else
  if(spell_idx==0x6D||spell_idx==0x96||spell_idx==0xC2||spell_idx==0x73
      ||spell_idx==0x95){                                                      // 131:0xAAF27..0xAAF3D
    NOT_PORTED_VALUE("0xAA6DD for record %d (131:0xAAF43)",spell_idx);
  }
#if BUILD == MOM131
  if(arg_0E==0)return;                                                         // 131:0xAAF57 -> 0xAAE79
#elif BUILD == CP160
  (void)arg_0E;                                                                // NOPs, 160:0xAAF57..0xAAF5F
#endif
#endif
  // 131:0xAAF60..0xAB038: the realm switch, 0x1278A, 0x767A0, 0x88174, 0x06DC3 and the
  // 0x0F3BB/0x0F95C loops, opaque calls.
}

// --- Spell_Resolve_Prefix(a0, a1, spell_idx, a3, a4, a5) -- combat.c, section F313.D ---
// The resolver prefix 0418:0043 (131:0xAAE11). Its body writes nothing; its callees write only
// display fields (the census above). It sends classes 0x0A and 0x15 to the tail F402
// reconstructs (F402_Prefix_Tail); where it sends the class-0x13 spells and records 0x89 and
// 0xC3 is not ported. 1.31 returns early when `a4` is 0 (131:0xAAE73), which DOS_RESOLVER_ARG_12
// (both callers of the resolver push 1: 131:0x83CD8 before the call at 0x83CEA; F402, *Callers
// and arguments*) is not, and CP 1.60 and CoM 1 jump over that test (0xAAE73); either way the
// prefix returns having written nothing the port reads. CoM 1's prefix is 1.31's but for its
// island that passes the animation callee record 0x45 for Stasis (com1:0xAAE35..0xAAEDA), an
// opaque call.
static void Spell_Resolve_Prefix(EngineState *g,int64_t spell_idx){
  ROUTINE();
  int64_t type=spell_field(spell_idx,SPELL_FIELD_TYPE);
  if(type==SPELL_CLASS_UNKNOWN_0A||type==SPELL_CLASS_UNKNOWN_15){              // 131:0xAAE29, 0xAAE40
    F402_Prefix_Tail(g,spell_idx,DOS_RESOLVER_ARG_12);
    return;
  }
  if(type==0x13||spell_idx==0x89||spell_idx==0xC3){                            // 131:0xAAE57, 0xAAE61, 0xAAE6A
    NOT_PORTED("the resolver prefix's class-0x13, 0x89 and 0xC3 arms (131:0xAAE57..0xAAE6A)");
  }
  // 131:0xAAE7E..0xAAF1A: the prefix's animation callees, opaque calls.
}

// --- F402_Resolve_Combat_Enchantment: the resolver's class-0x0A/0x15 case ---
// `combat.c`, section F402 (131:0x8277B..0x828E3). The store: `combat_enchantments[]` at the
// record's slot, the odd byte when the caster's player is not `_combat_attacker_player`, and
// the rebuild of every status-0 battle unit of both sides with its movement points kept; in
// CP 1.60, Entangle's less 2 for the caster's enemies (F402.combat-enchantment-store.evidence.md,
// *CP 1.60*).
// `caster_player` is the resolver's (131:0x81DCC..0x81DED), and `cause` the cast's (Spell_Resolve).
// The five records the case sends to the resolver's exit unstored (131:0x82793..0x827BB) are the
// five the prefix's tail sends to 0xAA6DD, which is not ported (F402_Prefix_Tail), so the port
// halts before it reaches the exit's test. Returns the stored resolution.
static Resolution F402_Resolve_Combat_Enchantment(EngineState *g,int64_t spell_idx,
                                                  int64_t caster_player,int32_t cause){
  ROUTINE();
#if BUILD == COM1
  // CoM 1 (F449.5e.com1-spell-resolution.evidence.md, *The resolver*, class 10/21): the prefix
  // with the save modifier, no store for the records the prefix's tail halts for, the slot store
  // (Counter Magic's value 0x46), and a jump to the resolver's exit, whose all-unit rebuild
  // replaces 1.31's loop (Spell_Resolve_Exit).
  Rec_DGROUP *D=&g->DGROUP;
  Spell_Resolve_Prefix(g,spell_idx);                                           // com1:0x8277B..0x8278B
  if(spell_idx==0x6D||spell_idx==0x96||spell_idx>=F402_COM1_NO_STORE_FIRST||spell_idx==0x73
      ||spell_idx==0x95){                                                      // com1:0x82793..0x827BB
    HALT("F402_Resolve_Combat_Enchantment: a record the prefix's tail halts for reached the "
      "case's exit test.");
  }
  int64_t slot=spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);                   // com1:0x827BE..0x827CF
  if(caster_player!=D->_combat_attacker_player)slot+=1;                        // com1:0x827D2..0x827DB
  if(spell_idx==SPELL_COUNTER_MAGIC_COM1)                                      // com1:0x827DE
    PUT_AT(&g->combat_enchantments,CE,slot,F402_COM1_COUNTER_MAGIC_VALUE,cause,0x827ED);
  else PUT_AT(&g->combat_enchantments,CE,slot,1,cause,0x827F9);                // com1:0x827F2..0x827F9
  return RESOLUTION_STORED;                                                    // com1:0x827FD, 0x82802 -> 0x828E0
#else
  Rec_DGROUP *D=&g->DGROUP;
  Spell_Resolve_Prefix(g,spell_idx);                                           // 131:0x8277B..0x82790
  if(spell_idx==0x6D||spell_idx==0x96||spell_idx==0xC2||spell_idx==0x73
      ||spell_idx==0x95){                                                      // 131:0x82793..0x827BB
    HALT("F402_Resolve_Combat_Enchantment: a record the prefix's tail halts for reached the "
      "case's exit test.");
  }
  int64_t slot=spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);                   // 131:0x827BE..0x827CF
  if(caster_player!=D->_combat_attacker_player)slot+=1;                        // 131:0x827D2..0x827DB
  if(spell_idx==0x30){                                                         // 131:0x827DE
    NOT_PORTED("Counter Magic's store of the caller's DI (131:0x827E3..0x827ED)");
  }
  PUT_AT(&g->combat_enchantments,CE,slot,1,cause,0x827F9);                           // 131:0x827F2..0x827F9
  for(int64_t i=0;i<D->_combat_total_unit_count;i++){                          // 131:0x827FD, 0x828D1..0x828DB
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,i);
    if(bu->status!=bus_Active)continue;                                        // 131:0x82805..0x8281A
    int64_t moves_matched=0;                                                   // 131:0x8281D
    int64_t saved_moves=Battle_Unit_Moves2(g,i);                               // 131:0x82822..0x8282B
    if(bu->movement_points==saved_moves){                                      // 131:0x8282E..0x82844
      moves_matched=1;                                                         // 131:0x82846
    }else{
      saved_moves=bu->movement_points;                                         // 131:0x8284D..0x82860
    }
    BU_Construct(g,bu);                                                        // 131:0x82876
    BU_Apply_Battlefield_Effects(g,bu);                                        // 131:0x82890
#if BUILD == MOM131
    if(moves_matched==1){                                                      // 131:0x82897..0x8289B
      PUT(bu,movement_points,Battle_Unit_Moves2(g,i),CAUSE_MOVEMENT,0x828B6);
    }else{
      PUT(bu,movement_points,saved_moves,CAUSE_MOVEMENT,0x828CD);
    }
#elif BUILD == CP160
    // The flag is not read (160:0x82897..0x828A3): CL is the saved byte, which is the movement
    // points before the rebuild on both arms above, less 2, floored at 0, for a unit of the
    // caster's enemies when the spell is Entangle (160:0x828A5..0x828CA).
    (void)moves_matched;
    int8_t moves=(int8_t)saved_moves;                                          // 160:0x828B1
    if((int8_t)bu->controller_idx!=(int8_t)caster_player                       // 160:0x828B4..0x828BB
        &&spell_idx==SPELL_ENTANGLE){                                          // 160:0x828BD
      moves=(int8_t)(moves-2);                                                 // 160:0x828C2
      if(moves<0)moves=0;                                                      // 160:0x828C5..0x828CA
    }
    PUT(bu,movement_points,moves,CAUSE_MOVEMENT,0x828CC);
#endif
  }
  return RESOLUTION_STORED;                                                    // 131:0x828E0 -> 0x82F61
#endif
}

// --- F250_MT_fragment_notation: the class-14 island -- combat.c, section F250.3 ---
// The resolver's class-14 body (131:0x82451..0x8262D) and its old-build tail, entered from the
// resolver's class table with DI the spell and SI the target. `F250_MT_fragment_notation` is the
// reconstruction's wrapper around this island and the class-1/15 one; the port enters it only at
// the class-14 entry, since the island's store and tail sites are annotated there. Web's stores
// are `Web_HP` DOS_WEB_HP (`F250_MT_UNKNOWN_33_VALUE`) and `action` DOS_WEB_ACTION
// (`F250_MT_UNKNOWN_54_VALUE`). `cause` is the cast's (Spell_Resolve). Returns the resolution: a
// Magic Immune target of any spell but Web is rejected at 131:0x8246B. The Sorcery test's
// rejection (131:0x824D2) is not reached: the target screen refuses a Sorcery curse on an
// Illusions Immune unit (131:0x86295) for every class-14 record but Web, which skips that test
// and is not Sorcery, so the port halts there. CoM 1's island is 1.31's bytes to its store's three
// calls, after which it jumps to the resolver's exit (com1:0x8256F); its Chaos/Death guard reads
// the resolver's union `merged` of the target's enchantment words, which CoM 1 builds over the
// target's records (Spell_Resolve).
static Resolution F250_MT_fragment_notation(EngineState *g,int64_t spell_idx,int64_t target_idx,
                                            uint32_t merged,int32_t cause){
  ROUTINE();
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  if((bu->Attribs_1&USA_IMMUNITY_MAGIC)&&spell_idx!=SPELL_WEB){                // 131:0x8245E..0x82469
    // 131:0x8246B -> 0x8261B..0x82625: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
    return (Resolution){.stored=0,.site=0x8246B};                              // 131:0x8262A -> 0x82F61
  }
  int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);
  if(realm==sbr_Chaos||realm==sbr_Death){                                      // 131:0x8247B..0x82494
#if BUILD == COM1
    // The high word [bp-0xC] masked with 0x4000, CoM 1's Shadow Attack bit (com1:0x82496..0x824A6).
    if(merged&UE_SHADOW_ATTACK)                                                // com1:0x8249F..0x824A4
      return (Resolution){.stored=0,.site=0x824A6};
#else
    // 131:0x82496..0x824A6 reads the resolver's merged word [bp-0xC], which 1.31 builds over
    // the battle record indexed by [bp-4] before [bp-4] is written (F313.D, *Additional
    // findings*).
    (void)merged;
    NOT_PORTED("the class-14 Chaos/Death guard (131:0x82496..0x824A6)");
#endif
  }
  if(realm==sbr_Sorcery&&(bu->Attribs_1&USA_IMMUNITY_ILLUSION)){               // 0x824B6..0x824D0
    HALT("F250_MT_fragment_notation: a Sorcery curse on an Illusions Immune unit passed the "
      "target screen's test (131:0x86295) and reached the island's (131:0x824D2).");
  }
  Spell_Resolve_Prefix(g,spell_idx);                                           // 131:0x824D5..0x824EA
  PUT(bu,Combat_Effects,(int64_t)bu->Combat_Effects
    |spell_field(spell_idx,SPELL_FIELD_EFFECT_LO),cause,0x82520);                    // 131:0x824FA..0x8251F
  if(spell_idx==SPELL_WEB){                                                    // 131:0x82524..0x82527
    PUT(bu,Web_HP,DOS_WEB_HP,CAUSE_WEBBED,0x82536);
    PUT(bu,action,DOS_WEB_ACTION,CAUSE_WEBBED,0x82548);
    PUT(bu,movement_points,0,CAUSE_WEBBED,0x8255B);
  }
  // 131:0x82560..0x8256A: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
#if BUILD == COM1
  return RESOLUTION_STORED;                                                    // com1:0x8256F -> 0x8262A
#else
  // The old-build tail (131:0x8256F..0x82619): byte +0x07 kept around the rebuild.
  int64_t local_16=Battle_Unit_Moves2(g,target_idx);                           // 131:0x82570, 0x82576
  int64_t local_18=0;                                                          // 131:0x82579
  if(bu->movement_points==local_16){                                           // 131:0x8258B..0x82593
    local_18=1;                                                                // 131:0x82595
  }else{
    local_16=bu->movement_points;                                              // 131:0x825A9..0x825AE
  }
  BU_Construct(g,bu);                                                          // 131:0x825C3
  BU_Apply_Battlefield_Effects(g,bu);                                          // 131:0x825DC
  if(local_18==1){                                                             // 131:0x825E3..0x825E7
    PUT(bu,movement_points,Battle_Unit_Moves2(g,target_idx),CAUSE_MOVEMENT,0x825FF);          // 131:0x825EA
  }else{
    PUT(bu,movement_points,local_16,CAUSE_MOVEMENT,0x82615);
  }
  return RESOLUTION_STORED;                                                    // 131:0x82619 -> 0x8262A
#endif
}

// --- The Webbed control's destroyed web ---
// The control states that Web landed on the unit and that its web was destroyed in an earlier
// round, so only its remnants remain (user, 2026-10-06). A web a preparation pass breaks is left
// with `Web_HP` 0 (`FUN_6C5C7`, 131:0x6C956, 0x6C97B), and nothing clears `BUE_WEB`
// (F662.web.evidence.md, *What survives the web's destruction*). The rounds before the click are
// not simulated (CLAUDE.md, *Rulings*), so this states what the pass of a round after the break
// leaves: `Web_HP` 0, `action` 0 (131:0x6C6EE), and `movement_points` its `Battle_Unit_Moves2`
// store (131:0x6C6C7..0x6C6DD), which with `Web_HP` 0 takes its ordinary path.
#define DOS_DESTROYED_WEB "control:Webbed (the web was destroyed in an earlier round)"
static void state_destroyed_web(EngineState *g,int64_t target_idx){
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  PUT_STATED(bu,Web_HP,0,CAUSE_WEBBED,DOS_DESTROYED_WEB);
  PUT_STATED(bu,action,0,CAUSE_WEBBED,DOS_DESTROYED_WEB);
  PUT_STATED(bu,movement_points,Battle_Unit_Moves2(g,target_idx),CAUSE_WEBBED,DOS_DESTROYED_WEB);
}

// --- Spell_Resistance_Modifier(spell_idx) -- combat.c, section F470 ---
// The per-record resistance modifier at 131:0x84DF8. Twenty independent tests, each storing
// its record's value; any other record returns 0. The MoM 1.31 values are record and value pairs
// (DOS_SPELL_ADJUSTMENTS_131, native/engine_constants.h, which cites each test); CoM 1's are its
// own (DOS_SPELL_ADJUSTMENTS_COM1).
static int64_t Spell_Resistance_Modifier(EngineState *g,int64_t spell_idx){
  ROUTINE();
  (void)g;
#if BUILD == COM1
#define ADJUSTMENTS DOS_SPELL_ADJUSTMENTS_COM1
#else
#define ADJUSTMENTS DOS_SPELL_ADJUSTMENTS_131
#endif
  int64_t adjustment=0;                                                        // 131:0x84DFE
  for(int i=0;i<(int)(sizeof ADJUSTMENTS/sizeof ADJUSTMENTS[0]);i++){
    if(spell_idx==ADJUSTMENTS[i][0])adjustment=ADJUSTMENTS[i][1];
  }
#undef ADJUSTMENTS
  return adjustment;                                                           // 131:0x84EA7
}

// --- The class-13/16 island -- combat.c, sections A32, F322, F323, F324 and F449.5e ---
// The resolver's shared island for classes 13 and 16 (both table words 0x1F26 -> 131:0x82256;
// F322, *Resolver join*). `A32_apply_class_16_effect` is its prefix, resistance check and store;
// on a failed check it runs the three calls at 131:0x8243F..0x82449 and exits (0x822AF), storing
// nothing. `cause` is the cast's (Spell_Resolve). Returns the resolution, unstored at the check's
// test (131:0x822AD) where no face of the curse Ruling's die passes it (curse_roll). CoM 1's
// island is 1.31's bytes from its prefix call (com1:0x82256..0x82274) to its store, and CoM 1's
// class-5 case also enters it for Stasis (com1:0x82BB2), an arm not ported.
static Resolution A32_apply_class_16_effect(EngineState *g,int64_t spell_idx,int64_t target_idx,
                                            int64_t resistance_modifier,int32_t cause){
  ROUTINE();
  Rec_BATTLE_UNIT *target=engine_battle_unit(g,target_idx);
  Spell_Resolve_Prefix(g,spell_idx);                                           // 131:0x82256..0x8226E
  int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);                // 131:0x8226E..0x8227F
  int64_t margin=Combat_Resistance_Check(g,target,resistance_modifier,realm,
    curse_roll);                                                               // 131:0x82280..0x822A6
  if(!(margin>0)){                                                             // 131:0x822A9..0x822AD
    // 131:0x8243F..0x82449: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
    return (Resolution){.stored=0,.site=0x822AD};
  }
  PUT(target,Combat_Effects,(int64_t)target->Combat_Effects
    |spell_field(spell_idx,SPELL_FIELD_EFFECT_LO),cause,0x822E5);                    // 131:0x822B2..0x822E5
  return RESOLUTION_STORED;
}

// The common tail after a class-13/16 store (131:0x82384..0x8244E): the three calls, then the
// rebuild with byte +0x07 kept around it. CoM 1 makes the three calls and jumps to the resolver's
// exit (com1:0x82384..0x82393 -> 0x8244E): it has no rebuild here.
static void F322_F323_after_successful_class13_common_tail(EngineState *g,int64_t target_idx){
  ROUTINE();
#if BUILD == COM1
  (void)g;
  (void)target_idx;
  // com1:0x82384..0x8238E: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
#else
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  // 131:0x82384..0x8238E: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
  int64_t saved_movement=Battle_Unit_Moves2(g,target_idx);                     // 131:0x82393..0x8239A
  int was_at_full_movement=bu->movement_points==saved_movement;                // 131:0x8239D..0x823BE
  if(!was_at_full_movement)saved_movement=bu->movement_points;                 // 131:0x823C0..0x823D2
  BU_Construct(g,bu);                                                          // 131:0x823E7
  BU_Apply_Battlefield_Effects(g,bu);                                          // 131:0x82400
  if(was_at_full_movement){                                                    // 131:0x82407..0x8240B
    PUT(bu,movement_points,Battle_Unit_Moves2(g,target_idx),CAUSE_MOVEMENT,0x82423);
  }else{
    PUT(bu,movement_points,saved_movement,CAUSE_MOVEMENT,0x82439);
  }
#endif
}

// Black Sleep's stores before the common tail, which CoM 1 also makes for Stasis, for the cast's
// `cause`. The reconstruction names word +0x54 `status`; the record layout (F398) names it
// `action`, and `status` is byte +0x34 (`Reference docs/DOS reconstructed/F323.evidence.md`,
// *Result*, gives the raw offsets).
static void F323_after_successful_black_sleep_store(EngineState *g,int64_t target_idx,
                                                    int32_t cause){
  ROUTINE();
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
#if BUILD == COM1
  PUT(bu,action,4,cause,0x82379);                                              // com1:0x8236C..0x82379
#else
  PUT(bu,action,4,cause,0x8236C);                                              // 131:0x8235F..0x8236C
#endif
  PUT(bu,movement_points,0,cause,0x8237F);                                     // 131:0x82372..0x8237F
  F322_F323_after_successful_class13_common_tail(g,target_idx);                // 131:0x82384..0x8244E
}

// F449_5e_class13_16_post_store(spell_idx, target_idx) -- combat.c, section F449.5e: the island
// between the class-13/16 store and the common tail, for the cast's `cause`. Possession's and
// Creature Binding's controller block, and CoM 1's Confusion outcomes, are not ported.
static void F449_5e_class13_16_post_store(EngineState *g,int64_t spell_idx,int64_t target_idx,
                                          int32_t cause){
  ROUTINE();
  if(spell_idx==SPELL_POSSESSION||spell_idx==SPELL_CREATURE_BINDING){         // 131:0x822E9, 0x822EF
    NOT_PORTED("the class-13/16 controller block (131:0x822F4..0x82353; com1:0x82325..0x82348)");
  }
#if BUILD == COM1
  if(spell_idx==SPELL_CONFUSION)                                               // com1:0x822F4
    NOT_PORTED("Confusion's outcomes at the cast (com1:0x822F9..0x82320)");
  int stops=spell_idx==SPELL_STASIS_COM1||spell_idx==SPELL_BLACK_SLEEP;        // com1:0x82360, 0x82366
#else
  int stops=spell_idx==SPELL_BLACK_SLEEP;                                      // 131:0x82359..0x8235D
#endif
  if(stops){
    F323_after_successful_black_sleep_store(g,target_idx,cause);
    return;
  }
  F322_F323_after_successful_class13_common_tail(g,target_idx);
}

// --- Warp_Creature_Writer(target_idx) -- combat.c, section F250.3 (warp) ---
// The Warp writer 0428:002A (131:0xAE020). Its draws are the random-outcome Ruling's (CLAUDE.md,
// *Rulings*): `draw` is the outcome the request's control states, 1 Warped Attack, 2 Warped
// Defense, 3 Warped Resistance, assumed drawn. Each outcome has a control of its own, so a
// preparation requests it once; Load_Battle_Unit clears Combat_Effects (131:0x8EAF5); and no
// other store the port makes sets a warped bit. So the stated outcome's bit is never set when the
// writer runs, and the port halts where it would be.
//   - 1.31 draws `Random(3)` (00B0:00D8 at 131:0xAE032) until it draws an outcome whose bit the
//     unit does not carry, and stores that bit.
//   - CP 1.60 never redraws (F250.4.dos.evidence.md, *CP 1.60 diff pass*; combat.c, section
//     F250.3): Attack where `Random(3)` is 1 and the unit is not Warped Attack; else Defense where
//     `Random(2)` is 1 and it is not Warped Defense; else Resistance where it is not Warped
//     Resistance; else a further `Random(2)` chooses Defense or Attack. With the stated outcome's
//     bit clear, the draws that store it are the first face of `Random(3)` for Attack; another face
//     and then the first of `Random(2)` for Defense; and another face of each for Resistance.
//     CoM 1's writer is CP 1.60's bytes to 0xAE0B1 (F449.5e).
static void Warp_Creature_Writer(EngineState *g,int64_t target_idx,int64_t draw){
  ROUTINE();
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  int64_t bit;
  switch(draw){
    case 1:bit=BUE_WARPED_ATTACK;break;
    case 2:bit=BUE_WARPED_DEFENSE;break;
    case 3:bit=BUE_WARPED_RESIST;break;
    default:halt_value(HALT_ERROR,
      "Warp_Creature_Writer: the stated draw %d is not a face of Random(3).",draw);
  }
  if(bu->Combat_Effects&bit){
    halt_value(HALT_ERROR,"Warp_Creature_Writer: the unit already carries the bit of the stated "
      "draw %d.",draw);
  }
  int64_t effects=(int64_t)bu->Combat_Effects|bit;
#if BUILD == MOM131
  // 131:0xAE03C..0xAE046: the outcome's arm; its bit test (131:0xAE066, 0xAE0AA, 0xAE0ED).
  switch(draw){
    case 1:PUT(bu,Combat_Effects,effects,CAUSE_WARP_ATTACK,0xAE08E);break;
    case 2:PUT(bu,Combat_Effects,effects,CAUSE_WARP_DEFENSE,0xAE0D2);break;
    default:PUT(bu,Combat_Effects,effects,CAUSE_WARP_RESIST,0xAE115);break;
  }
#else
  // 0xAE048..0xAE053, 0xAE063..0xAE06E, 0xAE07E: the draws and bit tests of the outcome.
  switch(draw){
    case 1:PUT(bu,Combat_Effects,effects,CAUSE_WARP_ATTACK,0xAE05B);break;
    case 2:PUT(bu,Combat_Effects,effects,CAUSE_WARP_DEFENSE,0xAE076);break;
    default:PUT(bu,Combat_Effects,effects,CAUSE_WARP_RESIST,0xAE086);break;
  }
#endif
}                                                                              // 131:0xAE11B..0xAE125

#if BUILD == COM1
// --- The returns: Raise Dead and Animate Dead -- combat.c, section F468, its COM1 branches ---
//
// Each routine scans the battle units for a dead one it admits, takes the one the player picks or
// the one the computer's target word names, restores it and runs its arrival animation
// (F468_Post_Raise). Not made, and why nothing modelled reads them: the squares the routines and
// the animation write (`cgx`, `cgy`, `target_cgx`, `target_cgy`; com1:0xAB289..0xAB29E,
// 0xAB796, 0xAB7AA, 0xAF471, 0xAF475), which the click states (CLAUDE.md, *Rulings*: City
// positions), with the random square loop that draws them for a computer caster
// (com1:0xAB1C7..0xAB213, 0xAB5EE..0xAB63A); the picture handle `bufpi` (com1:0xAB401, 0xAB7EC),
// which no ported routine reads; and the display, sound and list calls (0xF2840, 0x1278A,
// 0x767A0, 0x6DC3, 0x127E3, 0x883E4, 0xF2D72; F468, *Binding*), whose writes are display fields
// (F468, *What each writes*). The computer's target words DS:0x4995 and DS:0x4997, whose
// producers are not located, are the card's unit (CLAUDE.md, *Rulings*, as F818 proposes it):
// `ai_target` here. Player 0's list (0xCF89D) is taken to return the card's unit where it is a
// candidate, as the target screen's click holds the request's target, and to be cancelled where
// no unit is listed (F468, *Open questions* 2).

// F468_Post_Raise(bu_idx, cgx, cgy, spell_idx, caster) -- CoM 1's arrival animation 0xAF380,
// rewritten in place (F457.4.com1-returns.evidence.md, diff pass): its record writes are the
// target square, not made, and `status` 4 for the animation (com1:0xAF493), back to 0 at its frame
// 14 (com1:0xAF4E2); its callees 0x7A50E and 0x88174 are 1.31's, whose writes are display fields
// (F468, *What each writes*).
static void F468_Post_Raise(EngineState *g,int64_t bu_idx,int32_t cause){
  ROUTINE();
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,bu_idx);
  PUT(bu,status,F468_BUS_RAISE_ANIMATION,cause,0xAF493);
  PUT(bu,status,bus_Active,cause,0xAF4E2);                                     // frame 14, com1:0xAF4DA
}

// The candidate a return takes, from its `count` candidates `candidates`, for the caster player
// `player`: the computer's target word `ai_target` for a player other than 0, else the list's
// pick, the card's unit where it is a candidate; -1 where the player's list is cancelled.
static int64_t F468_return_pick(const int64_t *candidates,int64_t count,int64_t player,
                                int64_t ai_target){
  if(player!=HUMAN_PLAYER_IDX)return ai_target;
  for(int64_t k=0;k<count;k++)if(candidates[k]==ai_target)return ai_target;
  return -1;
}

// F468_Raise_Dead(player, caster, cgx, cgy) -- com1:0xAB04D. Admits a dead unit of the caster's
// player: status above 3 and neither 6 nor 3, a race below the first Fantastic, and a persistent
// record not on the combat-summon plane (com1:0xAB08A..0xAB0C6). A computer caster takes the unit
// at DS:0x4995 when there is any candidate (com1:0xAB15E..0xAB164, 0xAB215); player 0 takes its
// sole candidate, or the list's pick. The unit gets half its figures, rounded up, with front
// damage of half its hits for an odd count (com1:0xAB23B..0xAB25E); its battle enchantments,
// combat effects and the movement bits 0x1800 cleared, the race Fantastic of no realm, Attribs_1
// bit 0x8000 cleared, the movement cache reset; its persistent enchantments cleared and its level
// recomputed; then status 0, the rebuild and the arrival. Returns the resolution, unstored at
// the pick test (com1:0xAB1B8) where no unit is taken.
static Resolution F468_Raise_Dead(EngineState *g,int64_t player,int64_t ai_target,int32_t cause){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  int64_t candidates[F468_RAISE_DEAD_CANDIDATES],count=0;
  for(int64_t di=0;di<D->_combat_total_unit_count;di++){                       // com1:0xAB078
    const Rec_BATTLE_UNIT *c=engine_battle_unit(g,di);
    if(!((int8_t)c->status>F468_BUS_LAST_LIVE))continue;                       // com1:0xAB08A..0xAB091
    if((int8_t)c->controller_idx!=player)continue;                             // com1:0xAB094..0xAB09C
    if((int8_t)c->race>=RACE_FIRST_FANTASTIC)continue;                         // com1:0xAB09E..0xAB0A3
    if(c->status==F468_BUS_UNRETURNABLE)continue;                              // com1:0xAB0A5..0xAB0AA
    if(c->status==F468_BUS_LAST_LIVE)continue;                                 // com1:0xAB0AC..0xAB0B1
    if(engine_unit(g,c->unit_idx)->wp==UNITS_WP_COMBAT_SUMMON)continue;        // com1:0xAB0B3..0xAB0C6
    if(count>=F468_RAISE_DEAD_CANDIDATES)
      HALT("F468_Raise_Dead: a ninth candidate overwrites the routine's locals (com1:0xAB0FB).");
    candidates[count++]=di;                                                    // com1:0xAB0FB..0xAB105
  }
  int64_t si=-1;
  if(count>0){                                                                 // com1:0xAB158..0xAB15C
    if(player!=HUMAN_PLAYER_IDX)si=ai_target;                                  // com1:0xAB15E, 0xAB215
    else if(count==1)si=candidates[0];                                         // com1:0xAB16B, 0xAB222
    else si=F468_return_pick(candidates,count,player,ai_target);               // com1:0xAB19E
  }
  if(si<0)return (Resolution){.stored=0,.site=0xAB1B8};                       // com1:0xAB1B8..0xAB1BE
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
  int8_t figures=(int8_t)bu->Max_Figures;                                      // com1:0xAB23B
  if((figures&1)==0){                                                          // com1:0xAB23F..0xAB241
    PUT(bu,Cur_Figures,(int8_t)(figures>>1),cause,0xAB245);
    PUT(bu,front_figure_damage,0,cause,0xAB249);
  }else{
    PUT(bu,Cur_Figures,(int8_t)((int8_t)(figures+1)>>1),cause,0xAB254);
    PUT(bu,front_figure_damage,(int8_t)bu->hits>>1,cause,0xAB25E);
  }
  PUT(bu,Combat_Effects,0,cause,0xAB26F);
  PUT(bu,Move_Flags,bu->Move_Flags&~(uint32_t)(MV_UNKNOWN_0800|MV_UNKNOWN_1000),cause,0xAB275);
  PUT(bu,enchantments,0,cause,0xAB280);                                        // com1:0xAB27A..0xAB280
  PUT(bu,move_anim_ctr,0,cause,0xAB2A2);
  PUT(bu,Web_HP,0,cause,0xAB2A8);
  PUT(bu,Confusion_State,0,cause,0xAB2AD);
  PUT(bu,outline_magic_realm,0,cause,0xAB2B2);
  PUT(bu,race,rt_Fantastic_No_Realm,cause,0xAB2B8);
  PUT(bu,Attribs_1,bu->Attribs_1&~(uint32_t)USA_UNKNOWN_8000,cause,0xAB2BD);
  PUT(bu,Grey_Hits,GREY_HITS_UNINITIALIZED,cause,0xAB2C2);
  PUT(bu,Atk_FigLoss,0,cause,0xAB2C7);
  PUT(bu,Moving,0,cause,0xAB2CD);
  PUT(bu,action,0,cause,0xAB2D3);
  Rec__UNITS *unit=engine_unit(g,bu->unit_idx);
  PUT(unit,enchantments,0,cause,0xAB32A);                                      // com1:0xAB324..0xAB32A
  PUT(unit,Level,(int8_t)Calc_Unit_Level(g,bu->unit_idx),cause,0xAB3A6);       // com1:0xAB393
  PUT(bu,status,bus_Active,cause,0xAB412);
  BU_Construct(g,bu);                                                          // com1:0xAB429
  BU_Apply_Battlefield_Effects(g,bu);                                          // com1:0xAB442
  F468_Post_Raise(g,si,cause);                                                 // com1:0xAB457
  return RESOLUTION_STORED;
}

// F468_Animate_Dead(player, caster) -- com1:0xAB474. Admits a dead unit of either side, status
// above 3 and not 6, unless it has Magic Immunity and another controller, is Undead, is a hero or
// is on the combat-summon plane (com1:0xAB4B1..0xAB53F). A computer caster takes the unit at
// DS:0x4997 (com1:0xAB5BA..0xAB5C4); player 0 the list's pick, the list open whatever the count.
// The unit becomes the caster's, at full figures, its battle enchantments, combat effects,
// movement bits 0x1800, web and confusion cleared and its movement cache reset; its persistent
// enchantments are Animate Dead's bit alone, an owner other than the caster moves it to the
// combat-summon plane and makes the caster its owner, and it is Undead; then status 0, the
// rebuild and the arrival. Returns the resolution, unstored at the pick test (com1:0xAB5E5) where
// player 0's list is cancelled.
static Resolution F468_Animate_Dead(EngineState *g,int64_t player,int64_t ai_target,
                                    int32_t cause){
  ROUTINE();
  Rec_DGROUP *D=&g->DGROUP;
  int64_t candidates[F468_ANIMATE_DEAD_CANDIDATES],count=0;
  for(int64_t di=0;di<D->_combat_total_unit_count;di++){                       // com1:0xAB49F
    const Rec_BATTLE_UNIT *c=engine_battle_unit(g,di);
    const Rec__UNITS *u=engine_unit(g,c->unit_idx);
    if(!((int8_t)c->status>F468_BUS_LAST_LIVE))continue;                       // com1:0xAB4B1..0xAB4B8
    if(c->status==F468_BUS_UNRETURNABLE)continue;                              // com1:0xAB4C8..0xAB4CF
    if((c->Attribs_1&USA_IMMUNITY_MAGIC)&&(int8_t)c->controller_idx!=player)continue; // com1:0xAB4EE..0xAB50D
    if(u->mutations&UM_UNDEAD)continue;                                        // com1:0xAB52B
    if(u->Hero_Slot!=HERO_SLOT_NONE)continue;                                  // com1:0xAB533
    if(u->wp==UNITS_WP_COMBAT_SUMMON)continue;                                 // com1:0xAB53A
    if(count>=F468_ANIMATE_DEAD_CANDIDATES)
      HALT("F468_Animate_Dead: an eighteenth candidate overwrites the routine's locals "
        "(com1:0xAB55C).");
    candidates[count++]=di;                                                    // com1:0xAB55C..0xAB566
  }
  int64_t si=F468_return_pick(candidates,count,player,ai_target);              // com1:0xAB5BA..0xAB5E2
  if(si<0)return (Resolution){.stored=0,.site=0xAB5E5};                       // com1:0xAB5E5..0xAB5EB
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
  PUT(bu,controller_idx,(int8_t)player,cause,0xAB665);
  PUT(bu,Cur_Figures,bu->Max_Figures,cause,0xAB66D);
  PUT(bu,Move_Flags,bu->Move_Flags&~(uint32_t)(MV_UNKNOWN_0800|MV_UNKNOWN_1000),cause,0xAB671);
  PUT(bu,Grey_Hits,GREY_HITS_UNINITIALIZED,cause,0xAB676);
  PUT(bu,front_figure_damage,0,cause,0xAB68D);
  PUT(bu,Combat_Effects,0,cause,0xAB69F);
  PUT(bu,enchantments,0,cause,0xAB6B8);                                        // com1:0xAB6B2..0xAB6B8
  PUT(bu,move_anim_ctr,0,cause,0xAB6CB);
  PUT(bu,outline_magic_realm,0,cause,0xAB6DE);
  PUT(bu,Atk_FigLoss,0,cause,0xAB6F1);
  PUT(bu,Web_HP,0,cause,0xAB6F7);
  PUT(bu,Confusion_State,0,cause,0xAB6FC);
  PUT(bu,Moving,0,cause,0xAB704);
  PUT(bu,action,0,cause,0xAB70A);
  Rec__UNITS *unit=engine_unit(g,bu->unit_idx);
  PUT(unit,enchantments,UE_ANIMATED,cause,0xAB724);                            // com1:0xAB71E..0xAB724
  if(unit->owner_idx!=player)                                                  // com1:0xAB72A..0xAB735
    PUT(unit,wp,UNITS_WP_COMBAT_SUMMON,cause,0xAB737);
  PUT(unit,owner_idx,(int8_t)player,cause,0xAB73F);
  PUT(unit,mutations,unit->mutations|UM_UNDEAD,cause,0xAB782);
  PUT(bu,status,bus_Active,cause,0xAB7FD);
  BU_Construct(g,bu);                                                          // com1:0xAB814
  BU_Apply_Battlefield_Effects(g,bu);                                          // com1:0xAB82D
  F468_Post_Raise(g,si,cause);                                                 // com1:0xAB842
  return RESOLUTION_STORED;
}
#endif

// --- F471_Resolve_Class5 -- combat.c, section F471 (the Warp Creature arm: F250.3 warp) ---
// `F471_Resolve_Class5` is the resolver's class-5 case (131:0x82B84) as far as record 89 runs it:
// the prefix, the resistance check, the writer when the check's margin is above 0, and the
// rebuild with byte +0x07 kept around it, which runs either way (F471, *The resolver's class-5
// case*). `draw` is the writer's die (Warp_Creature_Writer). Returns the resolution, unstored at
// the check's test (131:0x82DA0) where no face of the curse Ruling's die passes it (curse_roll).
// CoM 1's case (F449.5e, *The resolver*) has no rebuild after the writer. Its Stasis arm, which
// sends Stasis to the class-13/16 island without its own prefix call (com1:0x82B84..0x82BB2), is
// not ported: CoM 1 does not offer Stasis.
static Resolution F471_Resolve_Class5(EngineState *g,int64_t spell_idx,int64_t target_idx,
                                      int64_t resistance_modifier,int64_t draw,int64_t caster_player,
                                      int64_t ai_target,int32_t cause){
  ROUTINE();
#if BUILD == COM1
  // Raise Dead and Animate Dead skip the prefix and every test before 1.31's arms at 0x82ED0 and
  // 0x82EEA, which call them with the caster's player (com1:0x82B89..0x82B93, 0x82ED0..0x82EF6).
  if(spell_idx==SPELL_RAISE_DEAD)                                              // com1:0x82ED0
    return F468_Raise_Dead(g,caster_player,ai_target,cause);                   // com1:0x82EE2
  if(spell_idx==SPELL_ANIMATE_DEAD)                                            // com1:0x82EEA
    return F468_Animate_Dead(g,caster_player,ai_target,cause);                 // com1:0x82EF6
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  if(spell_idx==SPELL_STASIS_COM1)                                             // com1:0x82B84
    NOT_PORTED("the resolver's class-5 Stasis arm (com1:0x82B84..0x82BB2)");
  Spell_Resolve_Prefix(g,spell_idx);                                           // com1:0x82B95..0x82BAA
  // Heroic Heart, Exaltation and Healing share one call of Battle_Unit_Heal (com1:0x82BB5..0x82CA3,
  // F449.5e, *The resolver*): heal 3 with the clamp, 8 with the surplus arm, 5 with the clamp.
  // The case then runs 1.31's record tests, which none of them passes, to the resolver's exit.
  int64_t heal=-1,temp_hits=TEMP_HITS_DISABLED;
  if(spell_idx==SPELL_HEROIC_HEART_COM1){                                      // com1:0x82BB5
    heal=COM1_HEROIC_HEART_HEALING;                                            // com1:0x82BBB, 0x82C27
  }else if(spell_idx==SPELL_EXALTATION_COM1){                                  // com1:0x82BC0
    heal=COM1_EXALTATION_HEALING;temp_hits=COM1_EXALTATION_TEMP_HITS;          // com1:0x82C1E, 0x82C21
  }else if(spell_idx==SPELL_WARP_WOOD){                                        // com1:0x82BCD
    NOT_PORTED("the resolver's Warp Wood stores (com1:0x82BE2, 0x82BE7)");
  }else if(spell_idx==SPELL_HEALING){                                          // com1:0x82C96
    heal=COM1_HEALING_HEALING;                                                 // com1:0x82C9B, 0x82C9E
  }
  if(heal>=0){
    Battle_Unit_Heal_Record(g,target_idx,heal,temp_hits,cause);                // com1:0x82CA1..0x82CA3
    return RESOLUTION_STORED;
  }
  if(spell_idx!=SPELL_WARP_CREATURE){                                          // com1:0x82CAB..0x82D5E
    NOT_PORTED_VALUE("the resolver's class-5 case for record %d (com1:0x82CAB..0x82EFD)",
      spell_idx);
  }
  int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);                // com1:0x82D61..0x82D72
  int64_t margin=Combat_Resistance_Check(g,bu,resistance_modifier,realm,
    curse_roll);                                                               // com1:0x82D73..0x82D99
  Resolution resolved={.stored=0,.site=0x82DA0};
  if(margin>0){                                                                // com1:0x82D9C..0x82DA0
    Warp_Creature_Writer(g,target_idx,draw);                                   // com1:0x82DA2..0x82DA8
    resolved=RESOLUTION_STORED;
  }
  // com1:0x82DA9 -> 0x82E53: no rebuild. Records 0xCD, 0x2F, 0x69, 0x01, 0x0B, 0x52, 0x89 and
  // 0xC3 fail their tests (com1:0x82E53..0x82EEA), and the case ends at the resolver's exit
  // (com1:0x82EFD).
  return resolved;
#else
  (void)cause;(void)caster_player;(void)ai_target;
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
  if(spell_idx==0x03||spell_idx==0x89||spell_idx==0xC3){                       // 131:0x82B84..0x82B8F
    NOT_PORTED_VALUE("the resolver's class-5 case for record %d (131:0x82BAD)",spell_idx);
  }
  Spell_Resolve_Prefix(g,spell_idx);                                           // 131:0x82B95..0x82BAA
  if(spell_idx!=SPELL_WARP_CREATURE){                                          // 131:0x82BC0..0x82D5E
    NOT_PORTED_VALUE("the resolver's class-5 case for record %d (131:0x82BC0..0x82EFD)",
      spell_idx);
  }
  int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);                // 131:0x82D61..0x82D72
  int64_t margin=Combat_Resistance_Check(g,bu,resistance_modifier,realm,
    curse_roll);                                                               // 131:0x82D73..0x82D99
  Resolution resolved={.stored=0,.site=0x82DA0};
  if(margin>0){                                                                // 131:0x82D9C..0x82DA0
    Warp_Creature_Writer(g,target_idx,draw);                                   // 131:0x82DA2..0x82DA8
    resolved=RESOLUTION_STORED;
  }
  int64_t moves=Battle_Unit_Moves2(g,target_idx);                              // 131:0x82DA9..0x82DB0
  int64_t full=0;                                                              // 131:0x82DB3
  if(bu->movement_points==moves){                                              // 131:0x82DB8..0x82DCD
    full=1;                                                                    // 131:0x82DCF
  }else{
    moves=bu->movement_points;                                                 // 131:0x82DD6..0x82DE8
  }
  BU_Construct(g,bu);                                                          // 131:0x82DFD
  BU_Apply_Battlefield_Effects(g,bu);                                          // 131:0x82E16
  if(full==1){                                                                 // 131:0x82E1D..0x82E21
    PUT(bu,movement_points,Battle_Unit_Moves2(g,target_idx),CAUSE_MOVEMENT,0x82E39);
  }else{
    PUT(bu,movement_points,moves,CAUSE_MOVEMENT,0x82E4F);
  }
  // Records 205, 47, 105, 1, 11, 82, 137 and 195 fail their tests (131:0x82E53..0x82EEA), and
  // the case ends at the resolver's exit (131:0x82EFD).
  return resolved;
#endif
}

#if BUILD == COM1
// --- CoM 1's cast exit -- combat.c, sections F313.D, P1.1
//
// Spell_Resolve_Exit(): the resolver's exit, which every CoM 1 case leaves through (F449.5e,
// *The resolver*): the two opaque calls 0318:0020 (0x767A0) and 0008:0503 (0x6DC3)
// (com1:0x82F61, 0x82F66), which write no field a ported routine reads (the census at the head
// of this file; F455.3.com1-summon.evidence.md for CoM 1), and the jump to
// `Calc_Battlefield_Bonuses(g_C520)` (com1:0x82F6B -> 0x82A9C, 0x82AA0; P1.1), whose CoM 1 tail
// rebuilds every battle unit (com1_relocated_battle_unit_tail, native/combat_start.c).
static void Spell_Resolve_Exit(EngineState *g){
  ROUTINE();
  Calc_Battlefield_Bonuses(g,g->DGROUP.g_C520);                                // com1:0x82AA0
}
#endif

// --- The units created during the combat -- combat.c, sections F455.3 and F837
//
// Spell_Resolve_Summon_Case(ctrl_idx, unit_idx): the resolver's class-0 case (131:0x82EFF..
// 0x82F5F, 160:=, com1:=) from its test of Create_Unit's return, for the unit `unit_idx` the
// case's `Create_Unit(type, ctrl_idx, 0, 0, UNITS_WP_COMBAT_SUMMON, CREATE_UNIT_NO_CITY)` made
// (131:0x82EFF..0x82F21, com1:0x82F04..0x82F21), which the translation states
// (native/translate.c), and then the exit. CoM 1's `g_C51E = 0` (com1:0x82EFF) is not made:
// nothing modelled reads it. The arrival call `0xAF380(count - 1, cgx, cgy, spell, caster)`
// (131:0x82F57, 160:=, com1:=) writes the unit's target square, the redraw's display fields and
// its status, 4 and then 0 again, which it already holds (F468.raise-animate-dead.evidence.md;
// F455.3.com1-summon.evidence.md, *The arrival call*); none is read before the click, which
// states the squares and whose redraw computes the display fields (CLAUDE.md, *Rulings*), so it
// is not made. MoM 1.31's and CP 1.60's exit makes only the two opaque calls 0318:0020 and
// 0008:0503 (131:0x82F61, 0x82F66, 160:=) and returns: no battle unit is rebuilt. `demon_lost`
// states CoM 1's loader Demon draw (demon_grant_draw, native/combat_start.c).
static void Spell_Resolve_Summon_Case(EngineState *g,int64_t ctrl_idx,int64_t unit_idx,
                                      int demon_lost){
  ROUTINE();
  FUN_75BE4(g,ctrl_idx,unit_idx,demon_lost);                                   // 131:0x82F32..0x82F45  160:=  com1:=
#if BUILD == COM1
  Spell_Resolve_Exit(g);                                                       // com1:0x82F5F -> 0x82F61
#endif
  // 131:0x82F5F -> 0x82F61..0x82F70 (160:=): the exit's two opaque calls and its return.
}

#if BUILD == MOM131 || BUILD == CP160
// FUN_87BAA_Summon_Tail(ctrl_idx, unit_idx): the tail of FUN_87BAA(bu_idx) -- combat.c, section
// F837 (131:0x87BAA..0x87D2C, 160:=; far 0388:004D): the Demon Lord's summon of a Demon, for the unit `unit_idx` its `Create_Unit(UT_DEMON, controller,
// 0, 0, UNITS_WP_COMBAT_SUMMON, CREATE_UNIT_NO_CITY)` made (131:0x87C67..0x87C91, 160:=), which
// the translation states (native/translate.c), owned by `ctrl_idx`, the summoner's controller
// (131:0x87C82). The summon runs from the Demon Lord's spell choice (131:0x832E5, 160:=). Its
// stores on the summoner, the summon count in `Attribs_1` (131:0x87BC2..0x87C66) and, in CP
// 1.60, its movement (160:0x87C58), and its caller's store of the summoner's movement
// (131:0x832F9; CP 1.60 NOPs it, 160:0x832EB..0x832FD) are not made: the summoner is no card's
// unit. The square draw (131:0x87C94..0x87CEC) is not made: the click states the squares. From
// 131:0x87C67 the routine is the same bytes in MoM 1.31 and CP 1.60
// (F847.mom-combat-summon.evidence.md). After the placement it calls the arrival
// `0xAF380(count - 1, cgx, cgy, 0, bu_idx)` (131:0x87D12..0x87D24, 160:=), whose writes
// Spell_Resolve_Summon_Case does not make either, and neither it nor its caller, which returns
// (131:0x83301 -> 0x83F0C, 160:=), rebuilds a battle unit.
static void FUN_87BAA_Summon_Tail(EngineState *g,int64_t ctrl_idx,int64_t unit_idx){
  ROUTINE();
  FUN_75BE4(g,ctrl_idx,unit_idx,0);                                            // 131:0x87CEE..0x87D0F  160:=
}
#endif

// --- Spell_Resolve(spell_idx, target_idx, arg_0A, ...) -- combat.c, section F313.D ---
// The resolver 0378:0048 (131:0x81DBE): its prologue, class dispatch, the class-1 island (Haste's
// store and the enchantment store), the class-13/16 island, the class-14 island, the class-5 case
// for Warp Creature, the class-0x0A/0x15 case (F402) and the cast exit. `arg_0A` is the caster
// (DOS_CASTER_WIZARD_BASE plus a player: 131:0x81DCC, 0x81DD2; a smaller value is a battle unit
// casting). The other arguments are not taken: they feed the prefix's opaque animation or Counter
// Magic's store, which is not ported, and `arg_12` is DOS_RESOLVER_ARG_12. `draw` is the Warp
// writer's die, which the random-outcome Ruling states (Warp_Creature_Writer), and `ai_target`
// the battle unit a return takes for a computer caster (F468_Raise_Dead). The target is read
// only by the islands that read it: a class-0x0A/0x15 cast's is DOS_NO_TARGET. `cause` is the
// cast's, its request's control (NativeRequest), which the stores of the spell's own effect state.
// Returns the resolution: an island's, where the effect was not stored the test that left it
// unstored. The dispatch's exit for a class past the table (131:0x81F65) is not reached: no
// SPELLDAT record the port states (DOS_SPELL_DATA, Calculator/dos_records.js) has one, and the
// port halts there. CoM 1's entry is CP 1.60's but for its target test (F449.5e, *The resolver*),
// and each of its cases leaves through the exit's all-unit rebuild (Spell_Resolve_Exit) instead of
// rebuilding its target.
static Resolution Spell_Resolve(EngineState *g,int64_t spell_idx,int64_t target_idx,int64_t arg_0A,
                                int64_t draw,int64_t ai_target,int32_t cause){
  ROUTINE();
#if BUILD == COM1
  // com1:0x81DC9 -> 0x82039..0x82043: a negative target goes to the exit; a request's target is
  // a battle unit or DOS_NO_TARGET.
  if(target_idx<0)HALT("Spell_Resolve: a request's target is negative (com1:0x82040).");
#endif
  if(arg_0A<DOS_CASTER_WIZARD_BASE){                                           // 131:0x81DCC..0x81DD0
    NOT_PORTED("a battle unit's cast (131:0x81DDA)");
  }
  // 131:0x81DD2: ctrl_idx = arg_0A - 0x14, which the prefix's arguments and the class-0x0A/0x15
  // store read.
  // 131:0x81DF0..0x81E4A: the merged enchantment words [bp-0xC]/[bp-0xE], which 1.31 builds over
  // the battle record indexed by [bp-4] before writing [bp-4] (F313.D), and CP 1.60 and CoM 1 over
  // the target's (160:0x81DF0, com1:0x81DF0). Only the class-14 Chaos/Death guard reads them; in
  // 1.31 and CP 1.60 the port halts there.
  int64_t local_0A=Spell_Resistance_Modifier(g,spell_idx);                     // 131:0x81E4D..0x81E54
  // 131:0x81E57..0x81E5B: a wizard's cast (arg_0A >= 0x13; CoM 1, 0x14) skips the hero-item
  // spell-save loop (131:0x81E7C..0x81F2B), the one site that lowers [bp-0xA] before the dispatch
  // (0x81F1F).
  int64_t type=spell_field(spell_idx,SPELL_FIELD_TYPE);                        // 131:0x81F4C..0x81F5D
  Resolution resolved;
  if(type>0x17){                                                               // 131:0x81F60..0x81F63
    halt_value(HALT_ERROR,"Spell_Resolve: the stated record's class %d is past the class table "
      "(131:0x81F65).",type);
  }else if(type==SPELL_CLASS_UNIT_ENCHANTMENT
#if BUILD == COM1
      ||type==SPELL_CLASS_UNKNOWN_0F                                           // com1: slot 15 -> 0x8262D
#endif
      ){                                                                       // table word 0x82F73 -> 0x8262D
    Spell_Resolve_Prefix(g,spell_idx);                                         // 131:0x8262D..0x82642
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
#if BUILD == COM1
    if(spell_idx==SPELL_HASTE_COM1){                                           // com1:0x82645..0x82648
      PUT(bu,Combat_Effects,(int64_t)bu->Combat_Effects|BUE_HASTE,CAUSE_HASTE,0x82657);
    }else{
      if(spell_idx==SPELL_MYSTIC_SURGE_COM1)                                   // com1:0x82678
        F328_mystic_random_grants(g,bu,cause);                                 // com1:0x8267D
      // com1:0x82680..0x826B6: the record's mask words ORed into the battle record's enchantments.
      uint32_t lo=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
      uint32_t hi=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
      uint32_t mask=lo|(hi<<16);
      PUT(bu,enchantments,(int64_t)(bu->enchantments|mask),cause,0x82680);
    }
    // com1:0x826BA..0x826C4: 00E0:001A, 0318:0020, 0008:0503, opaque calls; then the exit
    // (com1:0x826C9).
    resolved=RESOLUTION_STORED;
#else
    if(spell_idx==SPELL_HASTE_131){                                            // 131:0x82645..0x82648
#if BUILD == MOM131
      PUT(bu,Combat_Effects,(int64_t)bu->Combat_Effects|BUE_HASTE,CAUSE_HASTE,0x8266D);    // 131:0x82657, 0x8265B
#elif BUILD == CP160
      PUT(bu,Combat_Effects,(int64_t)bu->Combat_Effects|BUE_HASTE,CAUSE_HASTE,0x82657);
      // `shl byte [bx+0x07],1`: the movement points doubled, which the continuation's sample
      // below keeps (F313.D.evidence.md, *Findings* 2).
      PUT(bu,movement_points,(int64_t)(uint8_t)bu->movement_points<<1,CAUSE_HASTE,0x8265D);
#endif
    }else{
      // 131:0x82673..0x826B6: the record's mask words ORed into the battle record's enchantments.
      uint32_t lo=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
      uint32_t hi=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
      uint32_t mask=lo|(hi<<16);
      PUT(bu,enchantments,(int64_t)(bu->enchantments|mask),cause,0x82673);
    }
    // 131:0x826BA..0x826C4: 00E0:001A, 0318:0020, 0008:0503, opaque calls.
    int64_t local_16=Battle_Unit_Moves2(g,target_idx);                         // 131:0x826C9
    int64_t local_18=ST_FALSE;                                                 // 131:0x826D3
    if(bu->movement_points==local_16){                                         // 131:0x826E5
      local_18=ST_TRUE;                                                        // 131:0x826EF
    }else{
      local_16=bu->movement_points;                                            // 131:0x826F6
    }
    BU_Construct(g,bu);                                                        // 131:0x8270B
    BU_Apply_Battlefield_Effects(g,bu);                                        // 131:0x82724
    // 131:0x8273D clears the flag before its test at 0x82742, so the reload branch
    // (131:0x82748) never runs and the saved byte is written back: a game bug, kept.
    local_18=ST_FALSE;
    if(local_18!=ST_TRUE)PUT(bu,movement_points,local_16,CAUSE_MOVEMENT,0x82764);
    resolved=RESOLUTION_STORED;
#endif
  }else if(type==SPELL_CLASS_MENTAL_CURSE){                                    // table slot 14 -> 0x82451
#if BUILD == COM1
    const Rec_BATTLE_UNIT *bu=engine_battle_unit(g,target_idx);
    uint32_t merged=record_merged_enchantments(engine_unit(g,bu->unit_idx),bu); // com1:0x81DF0..0x81E47
#else
    uint32_t merged=0;
#endif
    resolved=F250_MT_fragment_notation(g,spell_idx,target_idx,merged,cause);
  }else if(type==SPELL_CLASS_SPECIAL_CURSE
      ||type==SPELL_CLASS_MUNDANE_CURSE){                                      // table slots 13, 16 -> 0x82256
    resolved=A32_apply_class_16_effect(g,spell_idx,target_idx,local_0A,cause);
    if(resolved.stored)F449_5e_class13_16_post_store(g,spell_idx,target_idx,cause); // 131:0x822E9
  }else if(type==SPELL_CLASS_UNKNOWN_05){                                      // table slot 5 -> 0x82B84
    resolved=F471_Resolve_Class5(g,spell_idx,target_idx,local_0A,draw,
      arg_0A-DOS_CASTER_WIZARD_BASE,ai_target,cause);
  }else if(type==SPELL_CLASS_UNKNOWN_0A
      ||type==SPELL_CLASS_UNKNOWN_15){                                         // table slots 10, 21 -> 0x8277B
    resolved=F402_Resolve_Combat_Enchantment(g,spell_idx,arg_0A-DOS_CASTER_WIZARD_BASE,cause);
  }else{
    NOT_PORTED_VALUE("the resolver's class %d island (131:0x81F6A)",type);
  }
  // 131:0x82F61, 0x82F66: 0318:0020, 0008:0503, opaque calls.
#if BUILD == COM1
  Spell_Resolve_Exit(g);                                                       // com1:0x82F61..0x82F6B
#endif
  return resolved;
}
