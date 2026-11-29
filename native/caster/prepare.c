// Preparation: one card's unit, from the engine state the translation states
// (native/caster/translate.c) through the routines that create it and the combat start
// (native/caster/combat_start.c). A card's own `UNITS.INI` section is first loaded into its row by
// `@Init@LoadUnitsINI` (native/caster/init.c). A unit the stated city built is made by
// `Newunitfromcity(1, type, False)`, which runs the city's `CreateUnit` script, after the
// production step's `refreshreplacedbuildings` (native/caster/city.c), and has since moved
// to the combat square; any other by `NewUnit(type, owner, plane, x, y)` there. The card's experience is then the unit's, and its level
// `UnitEXPToLevel`'s of it (CLAUDE.md, *Rulings*: the stored level; state_card_experience). The
// card's overland requests and conversions then run in their stages (run_overland_stages,
// native/caster/requests.c), a Werewolves card's conversion by the Lycanthropy cast among them,
// after which its experience is stated (werewolf_conversion). The unit then enters the combat on its own square and the half-turns
// before card A's side's click start, with the combat stage's requests cast in their half-turns
// (prepare_combat), and it
// receives the card's Damage Taken (apply_card_damage). A Combat Summoned card's unit is instead
// created in the combat stage by its summon (combat_summon, native/caster/requests.c).
// The stated combat city's replaced buildings are first refreshed (native/caster/city.c).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Preparecombat@nonlaircombat` ($00594254..$00594540, F459.1.evidence.md R3): the attacker, the
// owner of the moving stack's first unit, which is the strategic attacker's (`in`'s
// strategic_defender names the other side; CLAUDE.md, *Rulings*: card A's side is player 0 and
// card B's player 1, and the Overland defender control states which is the strategic defender);
// then the defender: the owner of a city on the combat square, the strategic defender the
// translation states as the city's owner (the combat city, native/caster/translate.c), else
// `otherplayerontile(Attacker, ...)` ($00594338), the other card's side, the one other player on
// the square. Then its stops, each a cancel or a dialog that no click follows: the attacker owns
// the city (Stop A); an attacker other than player 0 whose wizard has no hostility towards the
// defender cancels its move (Stop B); player 0 attacking a wizard it holds a pact or an alliance
// with is asked to break it (Stop C). The translation states the attacker's `Diplomacy[defender]`
// (CLAUDE.md, *Rulings*: hostile, no treaty), so neither B nor C stops the combat, and
// `ContinueAttacking` follows (prepare_combat).
static void nonlaircombat(CasterEngineState *g,const CasterPreparation *in){
  ROUTINE();
  if(in->strategic_defender!=0&&in->strategic_defender!=1)
    HALT("nonlaircombat: the preparation input names no strategic defender.");
  PUT_STATED(&g->Vars,Attacker,1-in->strategic_defender,CAUSE_GLOBALS,
    "globals:the strategic attacker's unit moves");             // $005942BC
  const int64_t k=cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $005942D5
  if(k>0)PUT(&g->Vars,Defender,city_record(g,k)->Owner,CAUSE_COMBAT_SETUP,0x00594315);
  else PUT_STATED(&g->Vars,Defender,in->strategic_defender,CAUSE_GLOBALS,
    "globals:the strategic defender's unit is the other on the square");  // $00594343
  const int64_t attacker=g->Vars.Attacker,defender=g->Vars.Defender;
  if(attacker==defender)                                        // $00594354
    HALT("nonlaircombat: the attacker owns the combat city, which cancels the attack "
      "($00594356).");
  if(attacker==NEUTRAL_PLAYER||defender==NEUTRAL_PLAYER)return; // $00594368, $00594376
  if(defender<0||defender>1)HALT("nonlaircombat: the defender is neither card's side.");
  const Rec_Wizards *w=wizard_record(g,attacker);                // $005943C9
  const int64_t hostility=defender?w->Diplomacy_1_Hostility:w->Diplomacy_0_Hostility;
  const int64_t treaty=defender?w->Diplomacy_1_Treaty:w->Diplomacy_0_Treaty;
  if(attacker!=0&&hostility==0)                                 // $005943D4, $005943E0
    HALT("nonlaircombat: the computer attacker has no hostility and cancels its move "
      "($00594478).");
  if(attacker==0&&(treaty==1||treaty==2))                       // $00594487..$0059449F
    HALT("nonlaircombat: player 0 is asked to break a treaty before the combat ($005944A6).");
}

// `@Preparecombat@Movetocombat(plane, x, y)` ($00594540..$005946BC, F459.1.evidence.md R2) for a
// combat that is not a lair's: the combat square, then `nonlaircombat`.
static void Movetocombat(CasterEngineState *g,const CasterPreparation *in,int64_t plane,int64_t x,
                         int64_t y){
  ROUTINE();
  PUT(&g->Vars,CombatX,x,CAUSE_COMBAT_SETUP,0x00594583);
  PUT(&g->Vars,CombatY,y,CAUSE_COMBAT_SETUP,0x0059458D);
  PUT(&g->Vars,CombatPlane,plane,CAUSE_COMBAT_SETUP,0x00594597);
  nonlaircombat(g,in);                                          // $00594626
}

// Damaged city walls, every segment in state 2 (CLAUDE.md, *Rulings*: a damaged segment is one
// Wall Crusher, Disrupt or Cracks Call left in state 2 of the combat wall-state array): the walls
// were damaged during the combat, after `GenerateCombatCity` stated them intact.
static void damage_city_walls(CasterEngineState *g){
  for(int i=1;i<=12;i++)
    PUT_STATED_AT(&g->CD,Wallstate,i-1,2,CAUSE_RULING,"ruling:damaged city walls");
}

// Whether the half-turn under way is card A's side's, player 0's: the attacker's half-turn with
// player 0 the attacker, or the defender's with player 0 the defender.
static int card_a_half_turn_under_way(const CasterEngineState *g){
  return g->CD.attackerturn?g->Vars.Attacker==0:g->Vars.Defender==0;
}

// The next half-turn: one `CombatEndTurn`, which starts the other side's, and the end-of-turn
// phases that run before its first input (`Reference docs/Caster binary/F459.8.evidence.md`,
// *Which half-turn holds the click*).
static void next_half_turn(CasterEngineState *g){
  CombatEndTurn(g);
  EndOfTurnPhases(g);
}

// The combat start before card A's side's click (CLAUDE.md, *Rulings*): the end of the attacking
// stack's move onto the combat square (F459.11.evidence.md, *Combat entry from the end of a move*),
// combat entry (F459.1.evidence.md, *Combat-entry schedule*), and the half-turns before the click,
// each started by a `CombatEndTurn` (CLAUDE.md, *Rulings*: in CoM2 the half-turns are made by
// `CombatEndTurn`): card A's side's, in which its benefiting combat requests, the globals it
// casts, its summon and its returns are cast; card B's side's, in which its combat requests are
// cast; and the click's, card A's side's, in which its requests that hinder card B's side are cast
// (run_half_turn, native/caster/requests.c). Round 1 opens with the defender's half-turn
// (F459.8.evidence.md): with card A's side the strategic defender it is card A's side's, and with
// card A's side the strategic attacker one `CombatEndTurn` first starts card A's side's. The
// combat stage runs from the stage `stage` the overland stages
// reached. Damaged city walls are stated once the combat has started (damage_city_walls). The end
// of the move's `RefreshUnitsOnMapStatus(True)` ($00677DCD) is not made: of what
// it writes, the combat start reads only `otherplanex`/`otherplaney`, through
// `unitonoverlandtile`'s other-plane clause, which a combat on the unit's own plane never takes.
static void prepare_combat(CasterEngineState *g,const CasterPreparation *in,int stage){
  RecalculateUnits(g,0,COMBAT_PLANE,COMBAT_X,COMBAT_Y);         // $00677DF2
  Movetocombat(g,in,COMBAT_PLANE,COMBAT_X,COMBAT_Y);
  ContinueAttacking(g);
  if(in->city_walls==1)damage_city_walls(g);
  if(!card_a_half_turn_under_way(g))next_half_turn(g);
  int combat=run_half_turn(g,in,stage,HALF_TURN_A_EARLIER);
  next_half_turn(g);
  combat=run_half_turn(g,in,combat,HALF_TURN_B);
  next_half_turn(g);
  if(!card_a_half_turn_under_way(g))
    HALT("prepare_combat: the click's half-turn is not card A's side's.");
  run_half_turn(g,in,combat,HALF_TURN_CLICK);
}

// Damage Taken is the damage the unit has at the click: it entered the combat undamaged and
// received the card's damage during the combat, after the combat-start passes and before the
// click, and healing the engine applies before the click, such as `CombatEndTurn`'s regeneration
// heal ($005BCB72), does not reduce it (CLAUDE.md, *Rulings*). So it is received after the
// end-of-turn phases, the last of the combat start before the click. It is regular damage
// (CLAUDE.md, *Deliberate deviations*: only total Damage Taken is a starting-state input), dealt
// as every damage of the combat is, by `Dealdamage(u, normal, 0, 0, False)`, whose dealer each
// path of the game follows with `RecalculateUnits(True, -1, -1, -1)` before the next input (an
// attack's close, `Combat.PerformAttacks.pas`:123 and :330, $005B3599 and $005B3E4F;
// `CombatEndTurn`'s Dark Force damage, $005BCBCB). A unit that does not take part in the combat
// (`incombat` clear) receives no damage during it, so none is dealt. Damage that leaves no figure standing kills the unit
// (`Dealdamage`'s `dead`, $005B44B5): it cannot make or receive the click, an invalid matchup,
// which JavaScript reads off the record (casterPrepareUnit, Calculator/caster_prepare.js).
// A unit a return brought back (`returned`) holds the damage the return and the half-turn start
// left it: the card's Damage Taken is the unit's damage at the click, whatever the return left
// (CLAUDE.md, *Rulings*), so damage above what it holds was taken after the return, and is dealt
// as above, and damage below it was healed after the return. That heal is one `Combatheal(u,
// held - damage, False, True)`, the heal `CombatEndTurn` makes with Herb Mastery or Regeneration
// ($005BCB0A, $005BCB72, F857.1.evidence.md), which reaches a unit that cannot heal naturally,
// as Raise Dead's `EncNoHeal` leaves it; it is capped at the healable damage and lowers it by what
// it heals, so several such heals leave what one heal of their sum leaves. Where that cap leaves
// more damage than the card states, the card is unsupported.
static void apply_card_damage(CasterEngineState *g,int64_t u,int64_t damage,int returned){
  if(!base_unit(g,u)->incombat)return;
  const int64_t held=base_unit(g,u)->Totaldamage;
  if(held!=0&&!returned)HALT("apply_card_damage: the unit holds damage before the card's.");
  if(held>damage){
    combatheal_on_unit(g,u,held-damage,0,1,CAUSE_DAMAGE_TAKEN);
    RecalculateUnits(g,1,-1,-1,-1);
    if(base_unit(g,u)->Totaldamage!=damage)
      SUPPORT_GAP("Damage Taken is below what the returned unit's healing can reach.");
    return;
  }
  if(damage==held)return;
  dealdamage_on_unit(g,u,damage-held,0,0,CAUSE_DAMAGE_TAKEN);
  RecalculateUnits(g,1,-1,-1,-1);
}

// The engine state the translation states, before the card's unit exists: the records, the
// request outcomes, the combat city's replaced buildings and a custom card's row.
static void prepare_engine_state(CasterEngineState *g,const CasterPreparation *in){
  engine_state_new(g,in);
  request_outcomes_clear(g,in);
  g->summon_site=0;
  // The combat city's buildings are as a refresh of its replaced buildings leaves them:
  // `ProductionCompleted` refreshes them after each building it completes ($005F5463), and
  // `CityProductionProgress` at each production step of its owner ($005F59BB, $005F59AE)
  // (F938.evidence.md, *The callers and the loader*). A building it marks replaced counts as
  // built (`ISBUILT`, the wall tests): with Moats, Fortification, `buildings.ini` [41], which
  // requires and replaces City Walls (`Requirement1=37`, `Replaces=37`), the refresh marks City
  // Walls present ($005350D1). Moats is stated only with City Walls (Warlord's City walls options,
  // CITY_WALLS_WITH_MOATS, Calculator/fields.js).
  if(in->combat_city)refreshreplacedbuildings(g,2);
  if(in->section)LoadUnitsINI(g,in->type,&in->units_ini);
}

// The card's unit `u`, not a summoned one, as its creation leaves it: built by the stated city,
// whose production step `CityProductionProgress` refreshes its replaced buildings ($005F59BB)
// before `ProductionCompleted` builds the unit (F938.evidence.md, *The callers and the loader*),
// and since moved to the combat square; or else made by `NewUnit` there. A non-Werewolves card's
// experience is then stated (state_card_experience); a Werewolves card's is stated after its
// conversion (werewolf_conversion).
static void create_card_unit(CasterEngineState *g,const CasterPreparation *in,int64_t u){
  if(in->city){
    refreshreplacedbuildings(g,1);
    Newunitfromcity(g,1,in->type,0);
  }else NewUnit(g,in->type,in->card,COMBAT_PLANE,COMBAT_X,COMBAT_Y);
  if(g->GD.Maxunits!=u)HALT("create_card_unit: the card's unit is not its own slot.");
  // A unit the stated city built has since moved to the combat square (conventions).
  if(in->city){
    Rec_BaseUnits *b=base_unit(g,u);
    PUT_STATED(b,plane,COMBAT_PLANE,CAUSE_CONVENTION,
      "convention:the unit moved from the city to the combat square");
    PUT_STATED(b,overlandx,COMBAT_X,CAUSE_CONVENTION,
      "convention:the unit moved from the city to the combat square");
    PUT_STATED(b,overlandy,COMBAT_Y,CAUSE_CONVENTION,
      "convention:the unit moved from the city to the combat square");
  }
  if(!in->werewolf)state_card_experience(g,in,u);
}

// The card's unit as its creation leaves it (create_card_unit), and in Warlord the owner-turn
// stores native_prepare_unit makes next, with no stage after them: the record the translation
// reads to choose the creation city's completion for a stated Weapon or Armor
// (casterCreationCompletion, Calculator/caster_translate.js; CLAUDE.md, *Rulings*: the city-build
// Ruling). `CreateUnit.CAS` makes those stores on a city-built unit (`CreateUnit.CAS!NOTGENERIC!`
// block), so without them a unit no city built would differ from one a city did in them alone.
__attribute__((export_name("native_create_unit")))
void native_create_unit(int32_t traced){
  trace_begin(traced);
  CasterEngineState *g=&prep_state;
  const CasterPreparation *in=&prep_input;
  prepare_engine_state(g,in);
  if(card_summoned_in_combat(in))HALT("native_create_unit: the summon creates the card's unit.");
  const int64_t u=(int64_t)in->card+1;
  create_card_unit(g,in,u);
#if BUILD == WARLORD
  UnitCalcPre_CAS_owner_turn(g,u);
#endif
  trace_end();
}

__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  trace_begin(traced);
  CasterEngineState *g=&prep_state;
  const CasterPreparation *in=&prep_input;
  prepare_engine_state(g,in);
  // The card's unit: card a's is unit 1 and card b's unit 2 (conventions).
  const int64_t u=(int64_t)in->card+1;
  if(card_summoned_in_combat(in)){
    // A Combat Summoned card's unit is created by its summon during the combat and has no
    // overland existence (CLAUDE.md, *Rulings*): the combat stage makes it (combat_summon,
    // native/caster/requests.c), with the experience its template holds, and no overland stage
    // runs.
    if(in->city||in->werewolf)HALT("native_prepare_unit: a summoned unit is stated as built.");
    prepare_combat(g,in,0);
    if(!g->summon_site)apply_card_damage(g,u,in->damage,0);
#if BUILD == WARLORD
    if(!g->summon_site)statements_at_click(g,in);
    if(!g->summon_site)generation_refusal(g,u);
    if(!g->summon_site)conjuring_pact_binding_check(g,u);
#endif
    trace_end();
    return;
  }
  create_card_unit(g,in,u);
#if BUILD == WARLORD
  // The stores a script makes only in the unit owner's turn and that later turns keep, made in an
  // earlier turn of the owner, before the overland stages (CLAUDE.md, *Rulings*).
  UnitCalcPre_CAS_owner_turn(g,u);
#endif
  int stage=run_overland_stages(g,in);
#if BUILD == WARLORD
  // `OverlandEndTurn.CAS`'s Obsolescence Rearmament pass at an end of the owner's turn, a stage of
  // its own after every overland stage and conversion, before the combat loads (CLAUDE.md,
  // *Rulings*: the Obsolescence Rearmament control). The control states it as the owner's research
  // of Obsolescence Rearmament (Calculator/control_tables.js), which no script but that pass reads.
  if(wizard_record(g,in->card)->Spells[CAS_STOBSOLESCENCEREARMAMENT-1]==2)
    OverlandEndTurn_CAS_obsolescence(g,in->card,u);
#endif
  prepare_combat(g,in,stage);
  apply_card_damage(g,u,in->damage,card_returned(g,in));
#if BUILD == WARLORD
  statements_at_click(g,in);
  // The card's square kind against what the combat city's generation and rewrites left
  // (CLAUDE.md, *Rulings*: the Warlord terrain Ruling).
  generation_refusal(g,u);
  conjuring_pact_binding_check(g,u);
#endif
  trace_end();
}
