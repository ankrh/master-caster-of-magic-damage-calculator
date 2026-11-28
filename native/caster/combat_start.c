// The combat start of Caster.exe, ported on the engine state's records: combat entry from
// `@Preparecombat@Movetocombat` to `@Combat@Normalcombat` (Reference docs/Caster binary/
// F459.1.evidence.md), the combat city and the starting squares (F459.6.evidence.md), the
// half-turn start `@Combat@CombatEndTurn` (F857.1.evidence.md) and the end-of-turn phases
// `@Combat@CETProcess` (F459.10.evidence.md) that run before card A's side's click
// (F459.8.evidence.md, *Which half-turn holds the click*), with the predicates they read; it runs
// `Combatheal` as the click does (native/caster/frontier_state.c). A write
// the game makes to a global no ported routine reads (the screen, the dialogs, the AI's and the
// animations' state) is not made; each such site is named where it stands.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Combat@Insidewalls(u)`, defined with the click's tests (native/caster/click.c).
static int Insidewalls(CasterEngineState *g,int64_t u);

// `@Units@Seaworthy(i)` ($005A8760..$005A886E, F459.1.evidence.md R15): calculated flying,
// Sailing, Water Walking, Wind Walking or Non-Corporeal.
static int Seaworthy(CasterEngineState *g,int64_t i){
  const Rec_Units *u=calc_unit(g,i);
  int result=0;                                                 // $005A8769
  if(u->flying)result=1;                                        // $005A8799
  if(u->Sailing)result=1;                                       // $005A87CB
  if(u->Waterwalking)result=1;                                  // $005A87FD
  if(u->windwalking)result=1;                                   // $005A882F
  if(u->noncorporeal)result=1;                                  // $005A8861
  return result;
}

// `@Preparecombat@InitIncombatStatus` ($00594750..$00594BDC, F459.1.evidence.md R13): the island
// flags and each unit's `incombat`. On land every unit on the combat square takes part unless it
// is a transport that neither flies nor walks as a Non-Corporeal ship, or unit type 190; on water
// only the two sides' units that are seaworthy or whose side has an island.
// A card's stated Wind Walking ally (CLAUDE.md, *Rulings*: the Ally has Wind Walking control) is a
// unit of the card's original side on the combat square, whose `windwalking` the scan reads as it
// reads that side's units' ($00594894, $00594906); it is no unit of the engine state, so no
// `incombat` of it is stored, and the scan reads nothing else of it. It is read after the units,
// since the scan only sets the island flags.
static void InitIncombatStatus(CasterEngineState *g){
  ROUTINE();
  Rec_CD *cd=&g->CD;
  const int64_t P=g->Vars.CombatPlane,X=g->Vars.CombatX,Y=g->Vars.CombatY;
  PUT(cd,DefenderIsland,0,CAUSE_COMBAT_PARTICIPANT,0x0059475B);
  PUT(cd,Attackerisland,0,CAUSE_COMBAT_PARTICIPANT,0x00594767);
  for(int64_t i=1;i<=g->GD.Maxunits;i++){                       // $0059477B..$00594A99
    Rec_BaseUnits *b=base_unit(g,i);
    PUT(b,incombat,0,CAUSE_COMBAT_PARTICIPANT,0x005947AF);
    if(!unitonoverlandtile(g,i,P,X,Y))continue;                 // $005947D9
    const Rec_Units *u=calc_unit(g,i);
    if(IsNonlandTile(g,P,X,Y)){                                 // $005947FD
      if(u->owner==g->Vars.Defender){                           // $00594843
        if(u->transport&&u->flying)PUT(cd,DefenderIsland,1,CAUSE_COMBAT_PARTICIPANT,0x00594862);
        if(u->unittype==190)PUT(cd,DefenderIsland,1,CAUSE_COMBAT_PARTICIPANT,0x0059487C);
        if(u->windwalking)PUT(cd,DefenderIsland,1,CAUSE_COMBAT_PARTICIPANT,0x00594894);
      }
      if(u->owner==g->Vars.Attacker){                           // $005948AD
        if(u->transport&&u->flying)PUT(cd,Attackerisland,1,CAUSE_COMBAT_PARTICIPANT,0x005948D0);
        if(u->unittype==190)PUT(cd,Attackerisland,1,CAUSE_COMBAT_PARTICIPANT,0x005948EA);
        if(u->windwalking)PUT(cd,Attackerisland,1,CAUSE_COMBAT_PARTICIPANT,0x00594906);
      }
    }else{
      PUT(b,incombat,!u->transport||u->flying                    // $0059496E, $0059497A
        ||(u->noncorporeal&&VAR_SHIPNONCORPOREALWALK),          // $00594986, $00594991
        CAUSE_COMBAT_PARTICIPANT,0x00594999);
      if(u->unittype==190)PUT(b,incombat,0,CAUSE_COMBAT_PARTICIPANT,0x005949D2);  // $005949AC
      // Call the Wild's removal of a quarter of the defender's lair content draws Random(100),
      // which no Ruling decides.
      if(g->Vars.Attacker!=NEUTRAL_PLAYER&&b->laircontent       // $005949E2, $00594A14
         &&wizard_record(g,g->Vars.Attacker)->GlobalEnchantments[28-1]  // $00594A42
         &&u->owner==g->Vars.Defender)                          // $00594A56
        SUPPORT_GAP("InitIncombatStatus: Call the Wild's removal of the defender's lair content "
          "draws Random(100), which no Ruling decides ($00594A5D).");
    }
  }
  if(IsNonlandTile(g,P,X,Y))
    for(int64_t u=1;u<=2&&u<=g->GD.Maxunits;u++){
      if(!g->ally_wind_walking[u-1])continue;
      // The card's original side is its unit's player (Calculator/caster_translate.js,
      // conventions).
      const int64_t owner=u-1;
      if(owner==g->Vars.Defender)PUT(cd,DefenderIsland,1,CAUSE_COMBAT_PARTICIPANT,0x00594894);
      if(owner==g->Vars.Attacker)PUT(cd,Attackerisland,1,CAUSE_COMBAT_PARTICIPANT,0x00594906);
    }
  if(IsNonlandTile(g,P,X,Y))                                    // $00594ABD
    for(int64_t i=1;i<=g->GD.Maxunits;i++){                     // $00594AD0..$00594BD2
      Rec_BaseUnits *b=base_unit(g,i);
      if(!unitonoverlandtile(g,i,P,X,Y)||b->unittype==190)continue;  // $00594B30, $00594B42
      if(b->owner==g->Vars.Defender){                           // $00594B5A
        if(Seaworthy(g,i))PUT(b,incombat,1,CAUSE_COMBAT_PARTICIPANT,0x00594B6B);
        if(cd->DefenderIsland)PUT(b,incombat,1,CAUSE_COMBAT_PARTICIPANT,0x00594B83);
      }
      if(b->owner==g->Vars.Attacker){                           // $00594B9C
        if(Seaworthy(g,i))PUT(b,incombat,1,CAUSE_COMBAT_PARTICIPANT,0x00594BAD);
        if(cd->Attackerisland)PUT(b,incombat,1,CAUSE_COMBAT_PARTICIPANT,0x00594BC5);
      }
    }
}

// `@Preparecombat@CombatInitialize` ($00594D4C..$00594FE1, F459.1.evidence.md R10).
static void CombatInitialize(CasterEngineState *g){
  ROUTINE();
  Rec_CD *cd=&g->CD;
  for(int64_t i=1;i<=2;i++)                                     // $00594D52..$00594DB7
    for(int64_t j=1;j<=VAR_MAXCOMBATENCHANTMENTS;j++){          // $00594D59..$00594DAE
      if(j>100)HALT("CombatInitialize: MaxCombatEnchantments reads past [1..100] ($00594DA1).");
      PUT_AT(cd,CombatEnchantments,(i-1)*100+j-1,0,CAUSE_COMBAT_SETUP,0x00594DA1);
    }
  PUT(&g->Vars,CombatCity,cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY),
    CAUSE_COMBAT_SETUP,0x00594DDB);
  // The combat city's seeds of the defender's combat enchantments, Philosopher's Stone's
  // Counter Magic and Cloud of Shadow's Darkness, Black Prayer, Terror and Mana Leak.
  if(g->Vars.CombatCity>0){                                     // $00594DE5
    const Rec_Cities *c=city_record(g,g->Vars.CombatCity);
    if(c->Enchantments[27-1]>-1)                                // $00594E1B
      PUT_AT(cd,CombatEnchantments,5-1,0x46,CAUSE_COMBAT_SETUP,0x00594E22);
    if(c->Enchantments[7-1]>-1){                                // $00594E59
      PUT_AT(cd,CombatEnchantments,CG_DARKNESS-1,2,CAUSE_COMBAT_SETUP,0x00594E60);
      PUT_AT(cd,CombatEnchantments,CG_BLACK_PRAYER-1,2,CAUSE_COMBAT_SETUP,0x00594E6C);
      PUT_AT(cd,CombatEnchantments,CG_TERROR-1,2,CAUSE_COMBAT_SETUP,0x00594E78);
      PUT_AT(cd,CombatEnchantments,CG_MANA_LEAK-1,2,CAUSE_COMBAT_SETUP,0x00594E84);
    }
  }
  for(int64_t i=1;i<=2;i++)                                     // $00594E8B..$00594EE3
    for(int64_t j=1;j<=3;j++)PUT_AT(cd,Skyfire,(i-1)*3+j-1,0,CAUSE_COMBAT_SETUP,0x00594ECC);
  // `SkyFiresInit(side)` ($00594C28..$00594D4A, R12) draws three distinct turns, `Random(7) + 1`
  // each, which no Ruling decides.
  if(g->Vars.Defender!=NEUTRAL_PLAYER                           // $00594EED
     &&wizard_record(g,g->Vars.Defender)->GlobalEnchantments[35-1])  // $00594F1B
    SUPPORT_GAP("CombatInitialize: SkyFiresInit draws the defender's Sky Fires turns, which no "
      "Ruling decides ($00594F22).");
  if(g->Vars.Attacker!=NEUTRAL_PLAYER                           // $00594F2F
     &&wizard_record(g,g->Vars.Attacker)->GlobalEnchantments[35-1])  // $00594F5D
    SUPPORT_GAP("CombatInitialize: SkyFiresInit draws the attacker's Sky Fires turns, which no "
      "Ruling decides ($00594F64).");
  PUT(&g->Vars,CombatNode,NodeAuraType(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY),
    CAUSE_COMBAT_SETUP,0x00594F8B);
  InitIncombatStatus(g);                                        // $00594F8D
#if BUILD == WARLORD
  // The Goblin Pox slots of the Poxbearers units the records do not hold, set from combat entry
  // (CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed setting; goblin_pox_stated).
  goblin_pox_stated(g);
#endif
  RecalculateUnits(g,1,-1,-1,-1);                               // $00594F9C
  // `Initcombatskill(Defender)` and `(Attacker)` ($00594FA8, $00594FB4, R16) store each wizard's
  // `Combatskill` from the `EconomySkillScript`: not made, since only the casting of a spell reads
  // it and the Rulings take a cast's cost test as passing.
  PUT(&g->Vars,Destructionrate,0,CAUSE_COMBAT_SETUP,0x00594FC0);
  PUT(cd,LastAISpellTurn,0,CAUSE_COMBAT_SETUP,0x00594FC9);
  EnterCombat_CAS(g);                                           // `RunScript(EnterCombatScript, True)`, $00594FD8
}

// `@Combat@HasWall` ($005B40AC..$005B411C, Combat.AttackAndWallHelpers.pas): the combat square's
// city has City Walls, `Buildings[37]`.
static int HasWall(CasterEngineState *g){
  int64_t c=cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $005B40C9
  if(c<=0)return 0;                                             // $005B40D1
  return city_record(g,c)->Buildings[37-1]>=1;                  // $005B4101
}

// `@Combat@HasWallOfFire` ($005B403C..$005B40AC), `@Combat@HasWallOfDarkness`
// ($005B3F5C..$005B3FCC) and `@Combat@HasFlyingCity` ($005B3FCC..$005B403C): the combat square's
// city holds the enchantment (`F521.evidence.md`; CEWallofFire 1, CEFlyingFortress 9,
// CEWallofDarkness 24).
static int city_enchanted(CasterEngineState *g,int64_t ce){
  int64_t c=cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);
  if(c<=0)return 0;
  return city_record(g,c)->Enchantments[ce-1]>=0;
}
static int HasWallOfFire(CasterEngineState *g){return city_enchanted(g,1);}     // $005B4091
static int HasWallOfDarkness(CasterEngineState *g){return city_enchanted(g,24);} // $005B3FB1
static int HasFlyingCity(CasterEngineState *g){return city_enchanted(g,9);}      // $005B4021

// `@Combat@ctws(cx, cy)` ($005BB0D0..$005BB1CC, Combat.AttackAndWallHelpers.pas): the wall
// segment 1..12 of the square, or 0.
static int64_t ctws(int64_t cx,int64_t cy){
  static const int8_t square[12][2]={{9,13},{9,12},{9,11},{9,10},{8,10},{7,10},{6,10},{6,11},
    {6,12},{6,13},{7,13},{8,13}};
  int64_t result=0;                                             // $005BB0DC
  for(int k=0;k<12;k++)if(cx==square[k][0]&&cy==square[k][1])result=k+1;
  return result;
}

// `inferred_InsideWallCoordinates(x, y)`, defined with the click's tests (native/caster/click.c).
static int InsideWallCoordinates(int64_t x,int64_t y);

// The City positions' kinds of square (CASTER_CITY_POSITIONS, Calculator/caster_translate.js).
enum { CITY_POSITION_OUTSIDE = 0, CITY_POSITION_WALL = 1, CITY_POSITION_INNER = 2 };
// Whether the square (x, y) of the 29 by 29 combat map is of the kind `kind`: outside the city's
// 4x4 (`Insidewalls`), one of its twelve wall squares (`ctws` 1..12), or one of its four inner
// squares (`Reference docs/Caster binary/F459.6.evidence.md`, *The city squares*).
static int city_position_square(int kind,int64_t x,int64_t y){
  if(kind==CITY_POSITION_OUTSIDE)return !InsideWallCoordinates(x,y);
  if(kind==CITY_POSITION_WALL)return ctws(x,y)>0;
  return InsideWallCoordinates(x,y)&&ctws(x,y)==0;
}

// `@Combat@GetWallState(cx, cy)` ($005BB738..$005BB785, Combat.AttackAndWallHelpers.pas): the
// state of the square's wall segment, or 0 off the wall.
static int64_t GetWallState(CasterEngineState *g,int64_t cx,int64_t cy){
  const int64_t w=ctws(cx,cy);                                  // $005BB74A
  if(w>0)return g->CD.Wallstate[w-1];                           // $005BB752, $005BB767..$005BB774
  return 0;                                                     // $005BB779
}

// `@Combat@SetWallState(cx, cy, ws)` ($005BB788..$005BB7CE, Combat.AttackAndWallHelpers.pas): the
// square's wall segment takes the state `ws`; off the wall nothing is stored.
static void SetWallState(CasterEngineState *g,int64_t cx,int64_t cy,int64_t ws,int32_t cause){
  ROUTINE();
  const int64_t w=ctws(cx,cy);                                  // $005BB79D
  if(w>0)PUT_AT(&g->CD,Wallstate,w-1,ws,cause,0x005BB7C3);      // $005BB7A5, $005BB7C3
}

// `@Combat@destroywall(cx, cy)` ($005BB7D0..$005BB7FE, Combat.AttackAndWallHelpers.pas): an
// intact segment, state 1, is damaged, state 2.
static void destroywall(CasterEngineState *g,int64_t cx,int64_t cy,int32_t cause){
  ROUTINE();
  if(GetWallState(g,cx,cy)==1)SetWallState(g,cx,cy,2,cause);   // $005BB7E2, $005BB7F5
}

// `CD.Terrain[x][y]`, `array[1..29] of array[1..29] of Integer` with x the first index
// (`Reference docs/Caster binary/F856.2.evidence.md`, *Displacement decoding*): its element
// (x-1)*29 + (y-1), each index range-checked.
static int32_t terrain_index(int64_t x,int64_t y){
  if(x<1||x>29||y<1||y>29)HALT("CD.Terrain: an index is outside its [1..29] (BoundErr).");
  return (int32_t)((x-1)*29+(y-1));
}

// `@Map@IsRiverTile(p, x, y)` ($005D9CE8..$005D9D35, F459.4.evidence.md): the tile's `LandType`
// is 16 or 11.
static int IsRiverTile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  const int64_t lt=map_tile(g,p,x,y)->LandType;                 // $005D9D1A
  return lt==16||lt==11;                                        // $005D9D21, $005D9D26
}

// `@Combatterrain@GenerateCombatTerrain` ($0053FD28..$00541BE2, F459.3.evidence.md,
// F459.4.evidence.md and F459.5.evidence.md, each R1): the combat map's terrain grid
// `CD.Terrain`, by the combat square's land type, then the road and river walks and the
// islands. Its `Saveseed`, its reseed of `RandSeed` from the combat square and its `Loadseed`
// ($0053FD4D, $0053FD97, $005FD133) leave the caller's generator as they found it, and the arms
// ported draw nothing. Its clears of the `Ismud`, `Road`, `River`, `Rivertiletype`, `RoadFlowX` and
// `RoadFlowY` grids ($00540895..$005409D6) are not made: no ported routine reads them. The arms of
// the land types the translation does not state halt. In Warlord the combat map is stated
// instead (CLAUDE.md, *Rulings*: the Warlord terrain Ruling; native/caster/translate.c): the
// routine's fill, walks and islands are not made.
static void GenerateCombatTerrain(CasterEngineState *g){
  ROUTINE();
#if BUILD == WARLORD
  return;
#endif
  Rec_CD *cd=&g->CD;
  const int64_t P=g->Vars.CombatPlane,X=g->Vars.CombatX,Y=g->Vars.CombatY;
  // `c := cityontile(...)` ($0053FD45) is read only by the road walk's start.
  const int64_t lt=map_tile(g,P,X,Y)->LandType;                 // $0053FE0A
  if(lt>=0&&lt<=3){                                             // $0053FE65: Ocean, Shore, Lake, River Mouth
    for(int64_t i=1;i<=29;i++)for(int64_t j=1;j<=29;j++)
      PUT_AT(cd,Terrain,terrain_index(i,j),2,CAUSE_COMBAT_TERRAIN,0x0053FEA4);
  }else if(lt==4||lt==11||lt==15||lt==16){                      // $0053FEC6: Grassland, River,
    for(int64_t i=1;i<=29;i++)for(int64_t j=1;j<=29;j++)       //   Sorcery Node, River Start
      PUT_AT(cd,Terrain,terrain_index(i,j),1,CAUSE_COMBAT_TERRAIN,0x0053FF05);
  }else NOT_PORTED_VALUE("GenerateCombatTerrain's arm for land type %d ($0053FF27..$00540856)",lt);
  if(map_tile(g,P,X,Y)->Road>=VAR_ROADCOMPLETED)               // $00540A68, $00540A75
    NOT_PORTED("GenerateCombatTerrain's road walk ($00540A7D..$00540DB3)");
  if(IsRiverTile(g,P,X,Y))                                      // $00540DCA
    NOT_PORTED("GenerateCombatTerrain's river walk ($00540DD7..$00541B06)");
  if(cd->DefenderIsland)                                        // $00541B0B
    for(int64_t x=6;x<=9;x++)for(int64_t y=9;y<=14;y++)
      PUT_AT(cd,Terrain,terrain_index(x,y),12,CAUSE_COMBAT_TERRAIN,0x00541B53);
  if(cd->Attackerisland)                                        // $00541B75
    for(int64_t x=14;x<=17;x++)for(int64_t y=9;y<=14;y++)
      PUT_AT(cd,Terrain,terrain_index(x,y),12,CAUSE_COMBAT_TERRAIN,0x00541BBD);
}

// `@City@fortress(cityID)` ($005347D0..$0053491A, F459.6.evidence.md T3): the city is its owner's
// fortress city, and the owner, a wizard, is neither banished nor defeated.
static int fortress(CasterEngineState *g,int64_t cityID){
  if(cityID<=0)return 0;                                        // $005347E1
  const int64_t owner=city_record(g,cityID)->Owner;
  if(owner==NEUTRAL_PLAYER)return 0;                            // $00534813
  const Rec_Wizards *w=wizard_record(g,owner);
  return w->FortressCity==cityID                                // $00534869
    &&w->banished==0&&w->defeated==0;                           // $005348BD, $0053490D
}

// `@Combatterrain@CentralStructure` ($0053F78C..$0053FA22, F459.6.evidence.md T2): the
// structure at the centre of the combat map, -1 for none: a city's, a lair's, a node's or a
// tower's, each later one overwriting the earlier.
static int64_t CentralStructure(CasterEngineState *g){
  const int64_t P=g->Vars.CombatPlane,X=g->Vars.CombatX,Y=g->Vars.CombatY;
  int64_t result=-1;                                            // $0053F792
  const int64_t c=cityontile(g,P,X,Y);                          // $0053F7B0
  if(c>0){                                                      // $0053F7BC
    if(city_record(g,c)->Population<1000)result=2;              // $0053F7E2, $0053F7EE
    if(fortress(g,c))result=1;                                  // $0053F7F8, $0053F801
  }
  if(lair_on_tile(g,P,X,Y)>0)                                   // $0053F81F, $0053F82B
    NOT_PORTED("CentralStructure's lair arm ($0053F831..$0053F8E9)");
  if(nodeontile(g,P,X,Y)>0)                                     // $0053F900, $0053F90C
    NOT_PORTED("CentralStructure's node arm ($0053F912..$0053F95D)");
  if(g->GD.MaxTowers>0)                                         // $0053F962, $0053F96A
    NOT_PORTED("CentralStructure's tower scan ($0053F970..$0053FA1B)");
  return result;
}

// `@Combatterrain@CityTile` ($0053F6D4..$0053F78C, F459.4.evidence.md R2): the city's terrain,
// by the combat square's overland land type.
static int64_t CityTile(CasterEngineState *g){
  const int64_t lt=map_tile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)->LandType;
  if(lt==6||lt==7||lt==13)return 6;                             // $0053F764
  if(lt==10)return 4;                                           // $0053F76D
  if(lt==8)return 9;                                            // $0053F776
  return 1;                                                     // $0053F77F
}

// `@Combatterrain@GenerateCombatCity` ($0053FA24..$0053FBEC, F459.6.evidence.md T1): the wall
// segments, intact where the combat square's city has City Walls; the city's squares, floating
// under Flying Fortress but for the column outside the walls, else the city's terrain; and the
// central structure's square. Its clears of `CD.Road` in the city's squares ($0053FBAE) are not
// made: no ported routine reads `CD.Road`.
static void GenerateCombatCity(CasterEngineState *g){
  ROUTINE();
  int64_t c=cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $0053FA41
  for(int i=1;i<=12;i++)PUT_AT(&g->CD,Wallstate,i-1,0,CAUSE_COMBAT_SETUP,0x0053FA67);
  if(c>0){                                                      // $0053FA7B
    if(city_record(g,c)->Buildings[37-1]>=1)                    // $0053FAAD
      for(int i=1;i<=12;i++)PUT_AT(&g->CD,Wallstate,i-1,1,CAUSE_COMBAT_SETUP,0x0053FACB);
    for(int64_t i=5;i<=9;i++)for(int64_t j=10;j<=13;j++){       // $0053FADF..$0053FBCA
      if(HasFlyingCity(g)&&i!=5)                                // $0053FAED, $0053FAFA
        PUT_AT(&g->CD,Terrain,terrain_index(i,j),12,CAUSE_COMBAT_TERRAIN,0x0053FB2D);
      else PUT_AT(&g->CD,Terrain,terrain_index(i,j),CityTile(g),CAUSE_COMBAT_TERRAIN,0x0053FB70);
    }
  }
  if(CentralStructure(g)>0)                                     // $0053FBD0, $0053FBD7
    PUT_AT(&g->CD,Terrain,terrain_index(7,11),11,CAUSE_COMBAT_TERRAIN,0x0053FBDE);
}

#if BUILD == WARLORD
// The kind of square `GenerateCombatCity` leaves on each of the combat city's sixteen squares, the
// city tile's kind (`CityTile`), Floating under Flying Fortress, or the central structure's: the
// kinds the combat-map rewrites then map (`city_square_kinds`, native/caster/scripts_warlord.c;
// CLAUDE.md, *Rulings*: the Warlord terrain Ruling). The Land combat tile states any land tile that
// is no node's centre, stated as Grassland (native/caster/translate.c), so a square the city tile's
// kind fills can hold any kind `CityTile` returns for one of those land types or a first-turn
// rewrite leaves on it: Grass, Ice, Rock and Desert ($0053F764..$0053F77F; the Frozen rewrites up to
// `UnitCalc.CAS!NOTWINTERFOREST!`, which make Rock Ice or Grass and Grass Ice).
#define LAND_CITY_KINDS (KIND(CAS_CTGRASS)|KIND(CAS_CTICE)|KIND(CAS_CTROCK)|KIND(CAS_CTDESERT))
static void city_generation_kinds(CasterEngineState *g){
  const int land=map_tile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)->LandType
    ==CAS_LTGRASSLAND;
  for(int64_t x=6;x<=9;x++)for(int64_t y=10;y<=13;y++){
    const int32_t kind=g->CD.Terrain[terrain_index(x,y)];
    if(kind<1||kind>12)HALT("city_generation_kinds: GenerateCombatCity left a square no kind.");
    g->city_square_kinds[city_square(x,y)]=land&&kind==CityTile(g)?LAND_CITY_KINDS:KIND(kind);
  }
}
#endif

// In Warlord the card's unit stands on a square of its card's City position at every recalculation
// after `CombatUnitStartingPosition`, or a combat summon or a return, places it, as if the moves
// that brought it there were made before them (CLAUDE.md, *Rulings*: City positions). In CoM2 it
// stands on one from a Buried control's Cracks Call, which targets the square it stands on at the
// click (CLAUDE.md, *Rulings*: the CoM2 and Warlord Buried controls; run_combat_request,
// native/caster/requests.c). Its square is the one the placement gave it where that is of the
// position's kind; else the first of that kind, by rows and then columns as the click tries
// squares (click_squares, native/caster/click.c), that is a combat tile (`Isvalidcombattile`),
// that the starting placement's own rejections would not refuse (the central structure's square
// and, under `HasWall`, a corner, $005BAA34, $005BAA7D) and that no other unit in combat holds. A
// summon's or a return's target square stays the one its screen admitted (`SpellTargetX`,
// `SpellTargetY`; placement_square, native/caster/requests.c).
// The recalculations before the click read only its kind (UnitCalc_CAS's `InsideWallCoordinates`
// tests); the click states the pair of squares it is made from.
static int Isvalidcombattile(int64_t x,int64_t y);
static void city_position_stand(CasterEngineState *g,int64_t u){
  if(cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)<=0)return;
  if(u<1||u>2)return;
  Rec_BaseUnits *b=base_unit(g,u);
#if BUILD == WARLORD
  if(!g->square_kind[u-1])return;
#endif
  if(!b->incombat||b->cox==-1)return;
#if BUILD == WARLORD
  g->city_placed[u-1]=1;
#endif
  const int kind=g->city_position[u-1];
  if(city_position_square(kind,b->cox,b->coy))return;
  int64_t sx=0,sy=0;
  for(int64_t y=1;y<=29&&!sx;y++)for(int64_t x=1;x<=29&&!sx;x++){
    if(!city_position_square(kind,x,y)||!Isvalidcombattile(x,y))continue;
    if(x==7&&y==11&&g->CD.Terrain[terrain_index(7,11)]==11)continue;
    const int64_t w=ctws(x,y);
    if(HasWall(g)&&(w==1||w==4||w==7||w==10))continue;
    int held=0;
    for(int64_t i=1;i<=g->GD.Maxunits;i++)
      if(i!=u&&base_unit(g,i)->incombat&&base_unit(g,i)->cox==x&&base_unit(g,i)->coy==y)held=1;
    if(!held){sx=x;sy=y;}
  }
  if(!sx)HALT("city_position_stand: the City position has no square.");
  PUT_STATED(b,cox,sx,CAUSE_RULING,"ruling:the unit stands on a square of its City position");
  PUT_STATED(b,coy,sy,CAUSE_RULING,"ruling:the unit stands on a square of its City position");
}

// `@Combat@Unitpositionpriority(u)` ($005BA668..$005BA6EA, F459.6.evidence.md T6): attack plus
// defense less twice the ranged attack, 50 less for an invisible unit.
static int64_t Unitpositionpriority(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  int64_t result=checked_add(checked_add(c->attack,c->defense,"Unitpositionpriority: the sum "
    "overflows."),-checked_mul(c->ranged,2,"Unitpositionpriority: the product overflows."),
    "Unitpositionpriority: the difference overflows.");         // $005BA6C9
  if(c->invisible)result=checked_add(result,-50,"Unitpositionpriority: the difference "
    "overflows ($005BA6D8).");                                  // $005BA6D6
  return result;
}

// The pick of CombatUnitStartingPosition's passes: the unit of `player` in combat and not yet
// placed (`cox` -1) of strictly greatest Unitpositionpriority above -9999, the lowest index on a
// tie, or -1 ($005BA77A..$005BA861, $005BABD7..$005BACBE).
static int64_t starting_position_pick(CasterEngineState *g,int64_t player){
  int64_t bestprio=-9999,chosenunit=-1;
  for(int64_t i=1;i<=g->GD.Maxunits;i++){
    const Rec_BaseUnits *b=base_unit(g,i);
    if(calc_unit(g,i)->owner!=player||!b->incombat||b->cox!=-1)continue;
    if(Unitpositionpriority(g,i)>bestprio){
      bestprio=Unitpositionpriority(g,i);
      chosenunit=i;
    }
  }
  return chosenunit;
}

// `@Combat@CombatUnitStartingPosition` ($005BA6EC..$005BAF77, F459.6.evidence.md T5): the
// defender's units, then the attacker's, each picked by priority and placed on the next square of
// its side's table (`Defenderpos[k] + (9, 12)`, `Attackerpos[k] + (15, 12)`, *The starting
// squares*), with its moves, mana, ammunition and charges restored.
static void CombatUnitStartingPosition(CasterEngineState *g){
  ROUTINE();
  static const int8_t defenderpos[16][2]={{9,12},{9,13},{9,11},{9,10},{8,12},{8,11},{8,13},
    {8,10},{7,12},{7,11},{7,13},{7,10},{6,12},{6,11},{6,13},{6,10}};
  static const int8_t attackerpos[16][2]={{15,12},{15,13},{15,11},{15,10},{16,12},{16,11},
    {16,13},{16,10},{17,12},{17,11},{17,13},{17,10},{18,12},{18,11},{18,13},{18,10}};
  for(int64_t i=1;i<=g->GD.Maxunits;i++)                        // $005BA6FF..$005BA770
    if(base_unit(g,i)->incombat)PUT(base_unit(g,i),cox,-1,CAUSE_STARTING_POSITION,0x005BA75D);
  // The defender's pass.
  int64_t totalunits=0,extra=0,chosenunit;
  while((chosenunit=starting_position_pick(g,g->Vars.Defender))>0){  // $005BA865, $005BABC7
    Rec_BaseUnits *p=base_unit(g,chosenunit);
    const Rec_Units *u=calc_unit(g,chosenunit);
    if(++totalunits>16)HALT("CombatUnitStartingPosition: a 17th pick reads past Defenderpos "
      "($005BA8AD).");
    PUT(p,cox,defenderpos[totalunits-1][0],CAUSE_STARTING_POSITION,0x005BA8C7);
    PUT(p,coy,defenderpos[totalunits-1][1],CAUSE_STARTING_POSITION,0x005BA8F0);
    if(g->CD.DefenderIsland&&u->transport&&!u->flying&&extra<4){  // $005BA902..$005BA96C
      PUT(p,cox,defenderpos[extra+12][0],CAUSE_STARTING_POSITION,0x005BA99B);
      PUT(p,coy,defenderpos[extra+12][1],CAUSE_STARTING_POSITION,0x005BA9CE);
      extra++;
    }
    if(p->cox==7&&p->coy==11                                    // $005BA9E9, $005BA9F5
       &&g->CD.Terrain[terrain_index(7,11)]==11)                // $005BAA34
      PUT(p,cox,-1,CAUSE_STARTING_POSITION,0x005BAA41);
    if(HasWall(g)){                                             // $005BAA52
      int64_t w=ctws(p->cox,p->coy);                            // $005BAA66
      if(w==1||w==4||w==7||w==10)PUT(p,cox,-1,CAUSE_STARTING_POSITION,0x005BAA82);
    }
    PUT(p,combatmovesleft,u->combatmaxmoves,CAUSE_STARTING_POSITION,0x005BAABB);
    PUT(p,combatattacksdone,0,CAUSE_STARTING_POSITION,0x005BAAC5);
    PUT(p,AIstayBehindWalls,1,CAUSE_STARTING_POSITION,0x005BAACF);
    PUT(p,mp,u->maxmp,CAUSE_STARTING_POSITION,0x005BAB05);
    PUT(p,ammo,u->maxammo,CAUSE_STARTING_POSITION,0x005BAB3A);
    PUT(p,chargesleft,u->maxcharges,CAUSE_STARTING_POSITION,0x005BAB6B);
    if(u->darkforce){                                           // $005BAB9D
      PUT(p,Totaldamage,0,CAUSE_STARTING_POSITION,0x005BABA2);
      PUT(p,Irrecoverabledamage,0,CAUSE_STARTING_POSITION,0x005BABAE);
      PUT(p,Undeaddamage,0,CAUSE_STARTING_POSITION,0x005BABBA);
    }
  }
  // The attacker's pass, with no attacks reset and neither of the defender's rejections.
  totalunits=0;
  extra=0;
  while((chosenunit=starting_position_pick(g,g->Vars.Attacker))>0){  // $005BACC2, $005BAF6D
    Rec_BaseUnits *p=base_unit(g,chosenunit);
    const Rec_Units *u=calc_unit(g,chosenunit);
    if(++totalunits>16)HALT("CombatUnitStartingPosition: a 17th pick reads past Attackerpos "
      "($005BAD0A).");
    PUT(p,cox,attackerpos[totalunits-1][0],CAUSE_STARTING_POSITION,0x005BAD24);
    PUT(p,coy,attackerpos[totalunits-1][1],CAUSE_STARTING_POSITION,0x005BAD4D);
    if(g->CD.Attackerisland&&u->transport&&!u->flying&&extra<4){  // $005BAD5F..$005BADC9
      PUT(p,cox,attackerpos[extra+12][0],CAUSE_STARTING_POSITION,0x005BADF8);
      PUT(p,coy,attackerpos[extra+12][1],CAUSE_STARTING_POSITION,0x005BAE2B);
      extra++;
    }
    PUT(p,combatmovesleft,u->combatmaxmoves,CAUSE_STARTING_POSITION,0x005BAE6B);
    PUT(p,AIstayBehindWalls,1,CAUSE_STARTING_POSITION,0x005BAE75);
    PUT(p,mp,u->maxmp,CAUSE_STARTING_POSITION,0x005BAEAB);
    PUT(p,ammo,u->maxammo,CAUSE_STARTING_POSITION,0x005BAEE0);
    PUT(p,chargesleft,u->maxcharges,CAUSE_STARTING_POSITION,0x005BAF11);
    if(u->darkforce){                                           // $005BAF43
      PUT(p,Totaldamage,0,CAUSE_STARTING_POSITION,0x005BAF48);
      PUT(p,Irrecoverabledamage,0,CAUSE_STARTING_POSITION,0x005BAF54);
      PUT(p,Undeaddamage,0,CAUSE_STARTING_POSITION,0x005BAF60);
    }
  }
}

// `@Combat@Normalcombat` ($005BE6C8..$005BE782, F459.1.evidence.md R18). `GamestateChangeRequest
// := 1` ($005BE6D0) and `VortexManualMove := False` ($005BE76E), the screen's and the vortex
// animation's, are not made.
static void Normalcombat(CasterEngineState *g){
  ROUTINE();
  Rec_CD *cd=&g->CD;
  PUT(cd,CastingAvailable,1,CAUSE_COMBAT_SETUP,0x005BE6DB);
  PUT(cd,Aiturninit,0,CAUSE_COMBAT_SETUP,0x005BE6E7);
  PUT(cd,attackerturn,0,CAUSE_COMBAT_SETUP,0x005BE6F3);
  PUT(cd,Turn,1,CAUSE_COMBAT_SETUP,0x005BE6FF);
  PUT(cd,LastAIAction,1,CAUSE_COMBAT_SETUP,0x005BE70E);
  PUT(cd,Selectedunit,-1,CAUSE_COMBAT_SETUP,0x005BE71D);
  PUT(cd,allimmobilized,1,CAUSE_COMBAT_SETUP,0x005BE72C);
  PUT_AT(cd,NofVortex,0,0,CAUSE_COMBAT_SETUP,0x005BE73A);
  PUT_AT(cd,NofVortex,1,0,CAUSE_COMBAT_SETUP,0x005BE747);
  PUT(cd,Auto,0,CAUSE_COMBAT_SETUP,0x005BE754);
  GenerateCombatTerrain(g);                                     // $005BE75A
  GenerateCombatCity(g);                                        // $005BE75F
#if BUILD == WARLORD
  if(cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)>0)
    city_generation_kinds(g);
#endif
  CombatUnitStartingPosition(g);                                // $005BE764
#if BUILD == WARLORD
  for(int64_t u=1;u<=2&&u<=g->GD.Maxunits;u++)city_position_stand(g,u);
#endif
  RecalculateUnits(g,1,-1,-1,-1);                               // $005BE77B
}

// `@Preparecombat@ContinueAttacking` ($005946F4..$0059472C, R7) and `ContinueAttacking2(True)`
// ($0059472C..$0059474F, R8): combat initialization, then the tactical combat. A battle with
// player 0 as a side is strategic only through the byte GD+$AFB8410, which the Ruling that the
// battle is tactical combat leaves clear (CLAUDE.md, *Rulings*), so `Preparecombatui` is not set
// and `StrategicCombat` is not reached.
static void ContinueAttacking(CasterEngineState *g){
  ROUTINE();
  CombatInitialize(g);                                          // $005946F7
  if((g->Vars.Attacker==0||g->Vars.Defender==0)&&IsStrategic(g))  // $00594704, $0059470E, $00594717
    HALT("ContinueAttacking: the combat-UI deferral is reached ($0059471E).");
  if(IsStrategic(g))                                            // $00594733
    HALT("ContinueAttacking2: StrategicCombat is reached ($0059473F).");
  Normalcombat(g);                                              // $00594747
}

// `@Combat@CGADEnemy` ($005BD25C..$005BD284, F857.1.evidence.md): the side of
// `CD.CombatEnchantments` that is not the moving side's.
static int64_t CGADEnemy(const CasterEngineState *g){
  return g->CD.attackerturn?CG_DEFENDER:CG_ATTACKER;            // $005BD26C
}

// `@Combat@CombatEndTurn` ($005BB9DC..$005BCC04, F857.1.evidence.md): the other side's half-turn
// starts, and its units are reset.
static void CombatEndTurn(CasterEngineState *g){
  ROUTINE();
  Rec_CD *cd=&g->CD;
  if(cd->Auto==3||cd->Auto==4)PUT(cd,Auto,0,CAUSE_TURN_START,0x005BBA05);  // $005BB9EE, $005BB9FC
  PUT(cd,attackerturn,cd->attackerturn^1,CAUSE_TURN_START,0x005BBA1E);
  if(!cd->attackerturn)                                         // $005BBA30
    PUT(cd,Turn,checked_add(cd->Turn,1,"CombatEndTurn: Turn overflows ($005BBA3E)."),
      CAUSE_TURN_START,0x005BBA37);
  if(cd->Turn>25)                                               // $005BBA51
    NOT_PORTED("CombatEndTurn's turn limit, Combatend(3) ($005BBA60..$005BBA7B)");
  const int64_t activeplayer=cd->attackerturn?g->Vars.Attacker:g->Vars.Defender;  // $005BBA8C
  // `SetScriptNumVar('ACTIVEPLAYER', …)` and `RunScript(CombatEndTurnScript, True)`.
  CombatEndTurn_CAS(g,activeplayer);                            // $005BBAB1, $005BBABF
  PUT(cd,CastingAvailable,1,CAUSE_TURN_START,0x005BBAC9);
  PUT(cd,Aiturninit,0,CAUSE_TURN_START,0x005BBAD5);
  PUT(cd,allimmobilized,1,CAUSE_TURN_START,0x005BBAE1);
  // The other side's units leave Confusion's second outcome.
  for(int64_t j=1;j<=g->GD.Maxunits;j++){                       // $005BBAF5..$005BBBC8
    Rec_BaseUnits *b=base_unit(g,j);
    if(b->incombat&&calc_unit(g,j)->owner!=activeplayer&&b->confusioneffect==2)  // $005BBB31,
      PUT(b,confusioneffect,0,CAUSE_TURN_START,0x005BBBBA);     // $005BBB66, $005BBB94
  }
  const int64_t i=CGADEnemy(g);                                 // $005BBBCE
  // The other side's Mana Leak drains the moving side's units: their mana, and a shot of a
  // magical ranged attack, with the ranged attack gone once the shots are below zero. Its drain
  // of the moving player's wizard mana ($005BBE0C..$005BBE6C) is not made: no ported routine
  // reads a wizard's mana.
  if(CombatEnchantment(g,i,CG_MANA_LEAK)>0)                     // $005BBBFD
    for(int64_t j=1;j<=g->GD.Maxunits;j++){                     // $005BBC10..$005BBE06
      Rec_BaseUnits *b=base_unit(g,j);
      Rec_Units *u=calc_unit(g,j);
      if(!b->incombat||u->owner!=activeplayer)continue;         // $005BBC4C, $005BBC81
      if(u->maxmp>0)                                            // $005BBCB4
        PUT(b,mp,checked_smallint(Max(0,b->mp-VAR_MANALEAKMPDRAINFROMUNIT),"CombatEndTurn: "
          "the mana left fails its SmallInt range ($005BBD36)."),CAUSE_MANA_LEAK,0x005BBD36);
      if(Ismagicalranged(u->rangedtype))                        // $005BBD69
        PUT(b,ammo,checked_add(b->ammo,-1,"CombatEndTurn: the shots left overflow ($005BBD96)."),
          CAUSE_MANA_LEAK,0x005BBD96);
      if(b->ammo<0)PUT(u,rangedtype,0,CAUSE_MANA_LEAK,0x005BBDF9);  // $005BBDD1
    }
  // The attacker's units inside the walls count towards the destruction when the defender's
  // half-turn starts.
  if(!cd->attackerturn)                                         // $005BBE7C
    for(int64_t j=1;j<=g->GD.Maxunits;j++){                     // $005BBE8F..$005BBF52
      const Rec_BaseUnits *b=base_unit(g,j);
      if(b->incombat&&calc_unit(g,j)->owner==g->Vars.Attacker&&!b->dead  // $005BBECB, $005BBF01,
         &&Insidewalls(g,j))                                    // $005BBF2F, $005BBF3B
        PUT(&g->Vars,Destructionrate,checked_add(g->Vars.Destructionrate,1,"CombatEndTurn: the "
          "destruction rate overflows ($005BBF42)."),CAUSE_TURN_START,0x005BBF42);
    }
  // The moving side's units: their moves, attacks and suppression reset, then no moves for an
  // immobile or confused unit.
  RecalculateUnits(g,1,-1,-1,-1);                               // $005BBF62
  for(int64_t j=1;j<=g->GD.Maxunits;j++){                       // $005BBF74..$005BC3D4
    Rec_BaseUnits *b=base_unit(g,j);
    const Rec_Units *u=calc_unit(g,j);
    if(!b->incombat||u->owner!=activeplayer)continue;           // $005BBFB0, $005BBFE5
    PUT(b,combatattacksdone,0,CAUSE_TURN_START,0x005BC00F);
    PUT(b,suppression,0,CAUSE_TURN_START,0x005BC03B);
    PUT(b,combatmovesleft,u->combatmaxmoves,CAUSE_TURN_START,0x005BC096);
    if(b->webleft>0){                                           // $005BC0CA
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC0F0);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC11E);
    }
    if(u->EnchantmentFlags[ENC_BLACK_SLEEP-1]){                 // $005BC152
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC178);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC1A6);
    }
    if(u->EnchantmentFlags[ENC_STASIS_COMBAT-1]){               // $005BC1DA
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC200);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC22E);
    }
    if(u->EnchantmentFlags[ENC_BURIED-1]){                      // $005BC262
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC288);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC2B6);
    }
    if(u->EnchantmentFlags[ENC_FROZEN-1]){                      // $005BC2EA
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC310);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC33E);
    }
    if(b->confusioneffect==1){                                  // $005BC372
      PUT(b,combatmovesleft,0,CAUSE_TURN_START,0x005BC398);
      PUT(b,combatattacksdone,2,CAUSE_TURN_START,0x005BC3C6);
    }
  }
  // The other side's units: web burnt by their strongest attack, and Frozen ended.
  for(int64_t j=1;j<=g->GD.Maxunits;j++){                       // $005BC3E7..$005BC60B
    Rec_BaseUnits *b=base_unit(g,j);
    const Rec_Units *u=calc_unit(g,j);
    if(!b->incombat||u->owner==activeplayer)continue;           // $005BC423, $005BC458
    if(b->webleft>0){                                           // $005BC48A
      int64_t k=Max(u->thrown,u->attack);                       // $005BC4E6
      k=Max(u->firebreath,k);                                   // $005BC51C
      if(u->immolation)k=checked_add(k,VAR_IMMOLATIONWEBBURN,"CombatEndTurn: the web burn "
        "overflows ($005BC559).");                              // $005BC550
      PUT(b,webleft,checked_shortint(checked_add(b->webleft,-k,"CombatEndTurn: the web left "
        "overflows ($005BC58F)."),"CombatEndTurn: the web left fails its ShortInt range "
        "($005BC5D2)."),CAUSE_WEB_BURN,0x005BC5D2);
    }
    PUT_AT(b,CombatEnchantmentFlags,ENC_FROZEN-1,0,CAUSE_FROZEN_CLEARED,0x005BC5FD);
  }
  // Terror, side i's (`$005BC611..$005BC7AB`): every cower roll before the click is taken as
  // resisted (CLAUDE.md, *Rulings*), so `ResistanceRoll` ($005BC73C) returns no positive result
  // and no unit of the moving side loses its moves to it.
  // The other side's confused units roll their outcome, Random(4) + 1, which no Ruling decides.
  for(int64_t j=1;j<=g->GD.Maxunits;j++){                       // $005BC7B8..$005BC9CA
    const Rec_BaseUnits *b=base_unit(g,j);
    if(b->incombat&&b->owner!=activeplayer                      // $005BC7F4, $005BC829
       &&calc_unit(g,j)->EnchantmentFlags[ENC_CONFUSION-1])     // $005BC85B
      SUPPORT_GAP("CombatEndTurn: a confused unit rolls its outcome, Random(4) + 1, which no "
        "Ruling decides ($005BC866).");
  }
  // The moving side's units heal by Herb Mastery or their regeneration. A Dark Force unit's
  // damage, `Dealdamage(j, 0, 0, 1, False)` ($005BCBB0, F857.1.evidence.md), is part of the card's
  // Damage Taken (user, 2026-11-04; CLAUDE.md, *Rulings*): it is taken as not dealt, and the
  // unit's damage at the click is the Damage Taken the card states.
  RecalculateUnits(g,1,-1,-1,-1);                               // $005BC9DA
  for(int64_t j=1;j<=g->GD.Maxunits;j++){                       // $005BC9EC..$005BCBBB
    const Rec_BaseUnits *b=base_unit(g,j);
    const Rec_Units *u=calc_unit(g,j);
    if(!b->incombat||b->dead||u->owner!=activeplayer)continue;  // $005BCA28, $005BCA5A, $005BCA8F
    if(activeplayer!=NEUTRAL_PLAYER                             // $005BCA99
       &&wizard_record(g,activeplayer)->GlobalEnchantments[10-1]  // $005BCAC3
       &&u->regeneration<VAR_HERBMASTERYCOMBATHEAL)             // $005BCAF9
      combatheal_on_unit(g,j,VAR_HERBMASTERYCOMBATHEAL,0,1,CAUSE_COMBAT_HEAL);  // $005BCB0A
    else if(u->regeneration>0)                                  // $005BCB3D
      combatheal_on_unit(g,j,u->regeneration,0,1,CAUSE_COMBAT_HEAL);  // $005BCB72
  }
  RecalculateUnits(g,1,-1,-1,-1);                               // $005BCBCB
  PUT(cd,Selectedunit,-1,CAUSE_TURN_START,0x005BCBD5);
  PUT(cd,CombatEndPhase,1,CAUSE_TURN_START,0x005BCBE4);
}

// `@Combat@CETProcess` ($005BD2AC..$005BE154, F459.10.evidence.md): one end-of-turn phase. A
// phase whose effect fires sets its trigger, or moves a vortex, and returns without advancing, and
// an animation deals its damage or heals (F459.10c.evidence.md, *Result*). Each phase that would
// deal damage or heal before the click is taken as not firing (CLAUDE.md, *Rulings*): it advances
// as its gate's failing branch does, at that branch's site, and its gate's reads, of the side `i`
// that is not moving (`CGADEnemy`, $005BD2D8) and the moving player `w` (`CombatturnPlayer`,
// $005BD2E0), are not made.
static void CETProcess(CasterEngineState *g){
  ROUTINE();
  Rec_CD *cd=&g->CD;
  #define NEXT_PHASE(address) PUT(cd,CombatEndPhase,checked_add(cd->CombatEndPhase,1, \
    "CETProcess: the phase overflows."),CAUSE_END_OF_TURN_PHASE,address)
  switch(cd->CombatEndPhase){                                   // $005BD2ED..$005BD2F6
    case 1:
      PUT(cd,VortexCounter,1,CAUSE_END_OF_TURN_PHASE,0x005BD32C);
      PUT(cd,VortexStepCounter,0,CAUSE_END_OF_TURN_PHASE,0x005BD33D);
      PUT(cd,HadesID,0,CAUSE_END_OF_TURN_PHASE,0x005BD34A);
      // `Callligcounter := Random(3) + 3` ($005BD355, $005BD36A) is not made: only phase 5's
      // Call Lightning reads it.
      NEXT_PHASE(0x005BD375);
      break;
    case 2:
      // `MoveVortex` ($005BD3B6): side i's vortices move and damage the units they meet
      // (`Vortexdamage`) while `NofVortex[i] >= VortexCounter` ($005BD3A1..$005BD3B4). Not firing.
      NEXT_PHASE(0x005BD3C5);
      break;
    case 3:
      // Gate of Hades: while side i holds it and `HadesID < Maxunits` ($005BD3FB, $005BD420), the
      // scan rolls the figures of w's units for the damage its animation deals
      // ($005BD426..$005BD5CD). Not firing.
      NEXT_PHASE(0x005BD5DD);
      break;
    case 4:
      // `c := cityontile(...)` ($005BD60B) is read only by the fortress lightning's gate.
      if(g->Vars.Defender==NEUTRAL_PLAYER){NEXT_PHASE(0x005BD894);break;}  // $005BD618
      // The fortress lightning's strength and turns: `CastingskillCombat(Defender)`, the
      // `FortLigScript` with the defender's skill and player ($005BD628..$005BD6CC) and, for a
      // defender other than player 0, the scaling by `AILightningMultiplier[GD.Difficulty]`
      // ($005BD6EF..$005BD71A). Only the fortress lightning reads what they compute, so they are
      // not made.
      RecalculateUnits(g,1,-1,-1,-1);                           // $005BD6DB
      // The fortress lightning, at a unit not the defender's, from a city with a fortress on the
      // combat square ($005BD71D..$005BD776). Not firing.
      NEXT_PHASE(0x005BD878);
      break;
    case 5:
      // Call Lightning: while side i holds it ($005BD8CA), its bolts strike
      // ($005BD8E6..$005BD99C). Not firing. `Callligcounter := 0` ($005BD8DB) is not made
      // (phase 1).
      NEXT_PHASE(0x005BD9B8);
      break;
    case 6:
      NEXT_PHASE(0x005BD9D4);
      // Pandora's Box: a living unit in combat draws Random(2) ($005BDA68), whose face decides
      // only for a budget of at least 30 ($005BDA98).
      for(int64_t j=1;j<=g->GD.Maxunits;j++){                   // $005BD9E7..$005BDDA4
        const Rec_BaseUnits *b=base_unit(g,j);
        if(!b->dead&&b->incombat&&b->PandoraBoxBudget>=30)      // $005BDA23, $005BDA55
          SUPPORT_GAP("CETProcess phase 6: Pandora's Box draws its summon, which no Ruling "
            "decides ($005BDA68..$005BDD7C).");
      }
      break;
    case 7:
      // Sky Fires: on a turn side 3 - i's schedule holds (`Skyfire[3 - i, j] = Turn`,
      // $005BDDB3..$005BDE19), a bolt strikes ($005BDE1D..$005BDECC). Not firing.
      NEXT_PHASE(0x005BDEE8);
      break;
    case 8:
      // The healing aura: where w has a unit with a healing aura and a unit
      // `ValidHealingAuraTarget` admits ($005BDF01..$005BE059), `HealingAuraEffect` heals
      // ($005BE079). Not firing.
      NEXT_PHASE(0x005BE064);
      break;
    default:                                                    // entry 0, and above 8
      PUT(cd,CombatEndPhase,0,CAUSE_END_OF_TURN_PHASE,0x005BE085);
      RecalculateUnits(g,1,-1,-1,-1);                           // $005BE095
      break;
  }
  #undef NEXT_PHASE
}

// The end-of-turn phases as `@Ui@ProcessUI` runs them before the moving side's first input: one
// `CETProcess` call per frame while `CD.CombatEndPhase` is positive
// (`Reference docs/Caster binary/F459.10.evidence.md`, *Result*).
static void EndOfTurnPhases(CasterEngineState *g){
  while(g->CD.CombatEndPhase>0)CETProcess(g);
}
