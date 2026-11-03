// Preparation: one card's unit, from the engine state the translation states
// (native/caster/translate.c) through the routines that create it and the combat start
// (native/caster/combat_start.c). A card's own `UNITS.INI` section is first loaded into its row by
// `@Init@LoadUnitsINI` (native/caster/init.c). A unit the stated city built is made by
// `Newunitfromcity(1, type, False)`, which runs the city's `CreateUnit` script; any other by
// `NewUnit(type, owner, plane, x, y)`. The card's experience is then the unit's, and its level
// `UnitEXPToLevel`'s of it (CLAUDE.md, *Rulings*: the stored level; state_card_experience). The
// card's overland requests and conversions then run in their stages (run_overland_stages,
// native/caster/requests.c), a Werewolves card's conversion by the Lycanthropy cast among them,
// after which its experience is stated (werewolf_conversion); each overland cast ends in
// `Checkfordrowning`, which on water can drown the unit (card_drowned). The unit then enters the combat on its own square and the half-turns
// before card A's side's click start, with the combat stage's requests cast in their half-turns
// (prepare_combat), and it
// receives the card's Damage Taken (apply_card_damage). A Combat Summoned card's unit is instead
// created in the combat stage by its summon (combat_summon, native/caster/requests.c).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Preparecombat@Movetocombat(plane, x, y)` ($00594540..$005946BC, F459.1.evidence.md R2) for a
// combat that is not a lair's, and `@Preparecombat@nonlaircombat` ($00594254..$00594540, R3): the
// combat square, then the attacker, the moving player, and the defender, which the cards state
// (CLAUDE.md, *Rulings*: card A's side is player 0 and card B's player 1, and with no Overland
// defender control card B's side is the strategic defender; the translation offers none). With no
// city on the square, no cancel or treaty stop applies: the sides differ (Stop A, $00594354), the
// attacker is player 0 (Stop B, $005943D4), and no treaty is stated (Stop C, $00594487).
static void Movetocombat(CasterEngineState *g,int64_t plane,int64_t x,int64_t y){
  ROUTINE();
  PUT(&g->Vars,CombatX,x,CAUSE_COMBAT_SETUP,0x00594583);
  PUT(&g->Vars,CombatY,y,CAUSE_COMBAT_SETUP,0x0059458D);
  PUT(&g->Vars,CombatPlane,plane,CAUSE_COMBAT_SETUP,0x00594597);
  if(cityontile(g,plane,x,y)>0)                                 // $005942D5
    SUPPORT_GAP("nonlaircombat: a city on the combat square makes its owner the defender "
      "($00594315), which no preparation states.");
  PUT_STATED(&g->Vars,Attacker,0,CAUSE_RULING,"ruling:card A's side is player 0");
  PUT_STATED(&g->Vars,Defender,1,CAUSE_RULING,"ruling:card B's side is player 1");
}

// Whether the half-turn under way is card A's side's, player 0's: the attacker's half-turn with
// player 0 the attacker, or the defender's with player 0 the defender.
static int card_a_half_turn_under_way(const CasterEngineState *g){
  return g->CD.attackerturn?g->Vars.Attacker==0:g->Vars.Defender==0;
}

// The next half-turn: one `CombatEndTurn`, which starts the other side's, and the end-of-turn
// phases that run before its first input (F459.8.evidence.md, *Which half-turn holds the click*).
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
// (F459.8.evidence.md), so with card A's side the strategic attacker one `CombatEndTurn` first
// starts card A's side's. The combat stage runs from the stage `stage` the overland stages
// reached. The end of the move's `RefreshUnitsOnMapStatus(True)` ($00677DCD) is not made: of what
// it writes, the combat start reads only `otherplanex`/`otherplaney`, through
// `unitonoverlandtile`'s other-plane clause, which a combat on the unit's own plane never takes.
static void prepare_combat(CasterEngineState *g,const CasterPreparation *in,int stage){
  RecalculateUnits(g,0,UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);   // $00677DF2
  Movetocombat(g,UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);
  ContinueAttacking(g);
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

__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  trace_begin(traced);
  CasterEngineState *g=&prep_state;
  const CasterPreparation *in=&prep_input;
  engine_state_new(g,in);
  request_outcomes_clear(g,in);
  g->summon_site=0;
  g->drowned_site=0;
  if(in->section)LoadUnitsINI(g,in->type,&in->units_ini);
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
    trace_end();
    return;
  }
  if(in->city)Newunitfromcity(g,1,in->type,0);
  else NewUnit(g,in->type,in->card,UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);
  if(g->GD.Maxunits!=u)HALT("native_prepare_unit: the card's unit is not its own slot.");
  // A Werewolves card's experience is stated after its conversion (werewolf_conversion).
  if(!in->werewolf)state_card_experience(g,in,u);
  // A unit a city built stands in that city, which the cards do not state as the combat's.
  if(in->city)
    SUPPORT_GAP("The combat square of a unit the stated city built is that city's, which no "
      "preparation states as the combat's city.");
  int stage=run_overland_stages(g,in);
  // A unit that drowned is dead before the combat starts: it takes no part in it (card_drowned,
  // native/caster/requests.c).
  if(card_drowned(g)){
    trace_end();
    return;
  }
  prepare_combat(g,in,stage);
  apply_card_damage(g,u,in->damage,card_returned(g,in));
  trace_end();
}
