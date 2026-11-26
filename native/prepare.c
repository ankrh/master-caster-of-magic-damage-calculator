// Preparation: one card's unit prepared through the engine port, from the engine state the
// translation states (native/translate.c). Combat entry runs on that single-unit translation:
// the combat routine's entry, its loader, the preparation passes and any non-input side's turn,
// as F399 schedules them for this click. Card a's unit is player 0's and `g_BD8C` is 0
// (CLAUDE.md, *Rulings*; `Reference docs/DOS reconstructed/F444.player-zero.evidence.md`): with
// card b's side the strategic defender that is F399's case A, two passes with the defender's
// non-input turn between them; with card a's side the strategic defender, one pass, and the click
// is still card a's first action. The unit's stored level is stated first, then the marked
// overland requests and conversions run in their stages on the persistent records the combat loads
// from (run_overland_stages, through native/overland.c; none on a unit summoned during the
// combat, card_summoned_in_combat, which has no overland existence), then the combat start
// (FUN_6B110, native/combat_start.c) and the damaged city walls on the battlefield it built, then,
// for a unit summoned during the combat, the summon, then the combat requests in the request
// list's order, with a summoned unit's overland requests as combat casts among them
// (run_requests, through native/combat_casts.c; in CoM 1 the combat stage, run_combat_stage,
// whose returns come first, then the Ruling's one more all-unit rebuild,
// Ruling_Rebuild_Before_Click), and then the card's Damage Taken is applied to its unit; the
// records as they stand are the click's state. Which of the combat
// requests and the damage comes first is a convention: both fall after the combat start and
// before the click (CLAUDE.md, *Architecture* and *Rulings*), and taking the damage last leaves
// the unit with the card's damage at the click. A supported unit is then packed for the click
// (native_unit_fill).
// Part of the engine module; included by native/engine.c, not compiled alone.

// The battle unit the card's unit loads into: the combat routine loads it first, alone, and a
// unit summoned during the combat is the first the summon loads (FUN_75BE4,
// native/combat_start.c), into a combat that loaded none.
#define CARD_BATTLE_UNIT 0

// The total damage the battle record `bu` holds: its damage kinds' sum, which must agree with its
// figures and front-figure damage; a record that does not halts, as the readers take one total
// (dosBattleDamage, Calculator/dos_prepare.js, reads the decoded record alike). In MoM 1.31 and
// CP 1.60 no request writes extra hits before the click, and a record holding them halts. CoM 1's
// total is the one its figures state, the hit points its standing figures have lost: its
// Exaltation writes extra hits (Battle_Unit_Heal's surplus arm), which `hits` holds
// (BU_HitPoints, 131:0x8EA97, com1:=), and its returns restore figures without writing the damage
// kinds, which keep the damage the unit died of (F468_Raise_Dead, F468_Animate_Dead;
// D35.evidence.md).
static int64_t battle_damage(const Rec_BATTLE_UNIT *bu){
  int64_t figured=((int64_t)bu->Max_Figures-bu->Cur_Figures)*bu->hits+bu->front_figure_damage;
#if BUILD == COM1
  return figured;
#else
  int64_t total=0;
  for(int i=0;i<BATTLE_DAMAGE_KIND_COUNT;i++)total+=bu->damage[i]&0xFF;
  if(figured!=total||bu->Extra_Hits!=0)
    HALT("battle_damage: the record holds damage beside figures, front-figure damage and extra "
      "hits that disagree with it; the readers take one total.");
  return total;
#endif
}

// Appends `text` to the engine state's unsupported reason.
static void unsupported_append(EngineState *g,const char *text){
  int at=0;
  while(g->unsupported[at])at++;
  for(;*text;text++){
    if(at+1>=(int)sizeof g->unsupported)HALT("The unsupported reason outgrew its bytes.");
    g->unsupported[at++]=(uint8_t)*text;
  }
  g->unsupported[at]=0;
}
// Appends the decimal digits of `value`, at least 0, to the engine state's unsupported reason.
static void unsupported_append_decimal(EngineState *g,int64_t value){
  if(value<0)HALT("An unsupported reason's number is negative.");
  char digits[24];
  int n=(int)sizeof digits-1;
  digits[n]=0;
  do{digits[--n]=(char)('0'+value%10);value/=10;}while(value);
  unsupported_append(g,digits+n);
}

// Damage Taken is the damage the unit has at the click: it entered the combat undamaged and
// received the card's damage during the combat, after the combat-start passes and before the click
// (CLAUDE.md, *Rulings*). It is applied as regular damage through the engine's own `BU_ApplyDamage`
// (`combat.c`, section R6.2f). Damage that leaves no figure standing would take the routine into
// its elimination tail, which is not ported: the unit could not make or receive the click, an
// invalid matchup, which the preparation states (`no_figure_standing`) without applying the damage.
// A unit the loader sets aside (CP 1.60 160:0x76233) is not
// a participant, and its Damage Taken is not applied (CLAUDE.md, *Rulings*).
//
// In CoM 1 the card's Damage Taken is the unit's damage at the click, whatever a return left
// (CLAUDE.md, *Rulings*): damage above what the unit's
// figures hold was taken after the return, and is applied as above; damage below it was healed
// after the return, and the difference is one `Battle_Unit_Heal` of it with `temp_hits` 0, the
// heal every returned unit can receive (Herb Mastery or a combat Regeneration, the preparation
// pass's arms, com1:0x6CAD3..0x6CB4D; `Reference docs/DOS reconstructed/F839.com1-returned-healing.evidence.md`).
// With `temp_hits` 0 each heal is capped at the healable damage kinds and lowers them by what it
// heals, and the figures and front-figure damage it leaves state the damage less the heal, floored
// at 0, so several heals of `temp_hits` 0 leave what one heal of their sum leaves. Where that cap
// leaves more damage than the card states (healable damage kinds below the figures' damage, as
// BU_ApplyDamage's 200 per kind can leave them, com1:0x87409), only an uncapped heal reaches it,
// and the card is unsupported with that reason.
static void apply_card_damage(EngineState *g,const NativePreparation *in){
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,CARD_BATTLE_UNIT);
  if(bu->status!=bus_Active)return;
  int64_t held=battle_damage(bu);
  if(held>in->damage){
#if BUILD == COM1
    Battle_Unit_Heal_Record(g,CARD_BATTLE_UNIT,held-in->damage,TEMP_HITS_DISABLED,
      CAUSE_DAMAGE_TAKEN);
    if(battle_damage(bu)!=in->damage){
      unsupported_append(g,in->card?"Defender: Damage Taken ":"Attacker: Damage Taken ");
      unsupported_append_decimal(g,in->damage);
      unsupported_append(g," is below what the returned unit's ordinary healing can reach");
    }
    return;
#else
    HALT("apply_card_damage: the unit holds more damage than its card states.");
#endif
  }
  int64_t damage=in->damage-held;
  if(damage==0)return;
  if(damage>=(int64_t)bu->Cur_Figures*bu->hits-bu->front_figure_damage){       // 131:0x8747E, 0x87518
    g->no_figure_standing=1;
    return;
  }
  int64_t damage_types[3]={0,0,0};
  damage_types[DMG_REGULAR]=damage;
  BU_ApplyDamage_Record(g,CARD_BATTLE_UNIT,damage_types,CAUSE_DAMAGE_TAKEN);
  if(battle_damage(bu)!=in->damage)
    HALT("apply_card_damage: BU_ApplyDamage left the record holding other damage than its card "
      "states.");
}

// --- The combat requests: each marked cast through the engine's target screen and resolver ---
//
// A spell that can also be cast overland is an overland cast (CLAUDE.md, *Rulings*): a request is
// one when its record is in the overland spellbook, its signed eligibility non-negative and not
// DOS_ELIGIBILITY_NO_BOOK (`Reference docs/DOS reconstructed/F405.spell-eligibility.evidence.md`,
// *The spellbook builder*).
static int request_is_overland(int64_t spell){
  int64_t eligibility=spell_field(spell,SPELL_FIELD_ELIGIBILITY);
  return eligibility>=0&&eligibility!=DOS_ELIGIBILITY_NO_BOOK;
}

#if BUILD == COM1
// A marked Terror states that the opposing side holds Terror and that the preparation pass has
// marked the unit (CLAUDE.md, *Rulings*, as F818 proposes it): Terror's store is its
// combat-enchantment slot only (F402_Resolve_Combat_Enchantment), and its mark is the pass's,
// which sets `Move_Flags` MV_COM1_TERROR on each status-0 unit of the side opposed to the slot's
// holder before its cower roll, taken as resisted (FUN_6C5C7, com1:0x6C6F4..0x6C73D), and then
// rebuilds every unit through `Calc_Battlefield_Bonuses` (com1:0x6CA8E), from which the mark's
// To Hit penalty applies. The mark is stated with the request's cause; the rebuild is the
// engine's own.
static void state_terror_mark(EngineState *g,int32_t cause){
  Rec_DGROUP *D=&g->DGROUP;
  const int8_t *CE=g->combat_enchantments.CE;
  for(int64_t si=0;si<D->_combat_total_unit_count;si++){
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,si);
    if(bu->status!=0)continue;
    if((CE[0x10]!=0&&bu->controller_idx==D->_combat_defender_player)
        ||(CE[0x11]!=0&&bu->controller_idx==D->_combat_attacker_player))
      PUT_STATED(bu,Move_Flags,bu->Move_Flags|MV_COM1_TERROR,cause,
        "ruling:a marked Terror states the preparation pass's mark (com1:0x6C73D)");
  }
  Calc_Battlefield_Bonuses(g,D->g_C520);
}
#endif

#if BUILD == COM1
// Whether the request is a return, Raise Dead or Animate Dead, a conversion of the combat stage
// (run_combat_stage).
static int request_is_return(const NativeRequest *request){
  return request->spell==SPELL_RAISE_DEAD||request->spell==SPELL_ANIMATE_DEAD;
}
// The square a return's caster `caster` clicks, which holds no unit: the click states the units'
// squares, and preparation none (CLAUDE.md, *Rulings*: City positions), so the clicked square is
// a convention, one the screen's no-unit arm admits on the caster's half of the battlefield
// (F457_4_target_screen_no_unit_arm, com1:0x86775..0x86896): RETURN_SQUARE_ATTACKER where the
// caster's side attacks, of a column of 11 or more, and RETURN_SQUARE_OTHER otherwise, each inside
// the arm's bounds and off the city's corners and the square (6, 11).
static Square return_clicked_square(EngineState *g,int64_t caster){
  if(g->DGROUP._combat_attacker_player==caster)
    return (Square){.cgx=RETURN_SQUARE_ATTACKER_CGX,.cgy=RETURN_SQUARE_CGY};
  return (Square){.cgx=RETURN_SQUARE_OTHER_CGX,.cgy=RETURN_SQUARE_CGY};
}
#endif

// The request `request`, the input's request `r`: a cast by one side's wizard on one card's unit,
// in the request list's order (dosOrderedRequests, Calculator/dos_translate.js). The caster is the
// target's own side for a beneficial spell and the other side for a curse, and the target screen
// is read with the caster's side as its player (CLAUDE.md, *Rulings*: the target screen). A
// wizard casts: the resolver's caster argument is DOS_CASTER_WIZARD_BASE plus its player
// (131:0x81DCC). A combat enchantment, class 0x0A or 0x15, has no target: the caster's routine
// skips the screen and passes the resolver the target DOS_NO_TARGET (131:0x83C01..0x83C1F,
// 0x83CBF), and the side it addresses is the caster's own or the enemy's as for a unit target. A
// marked global's request (side -1) is a combat enchantment its caster player casts. The card's
// unit stands in battle unit CARD_BATTLE_UNIT, and a request on the other card's side has no
// target: no other unit is present during preparation. A request the screen
// refuses writes nothing, and its outcome names the site that left the screen's validity clear;
// one the resolver does not store names the test that left it unstored (Resolution); CoM 1's
// resolver then still runs its exit's all-unit rebuild (Spell_Resolve_Exit). A stored
// request marked `destroyed_web` (the Webbed control) is then given its destroyed web
// (state_destroyed_web). The outcome is stated at `r`, from the stage `stage`
// (run_overland_stages).
static void run_request(EngineState *g,const NativePreparation *in,int r,
                        const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  g->outcome_stage[r]=(uint8_t)stage;
  g->outcome_overland[r]=0;
  int64_t type=spell_field(request->spell,SPELL_FIELD_TYPE);
  int enchantment=type==SPELL_CLASS_UNKNOWN_0A||type==SPELL_CLASS_UNKNOWN_15;
  int64_t caster=request->caster;
  int64_t target=-1;
  Square clicked={0};
  if(request->side<0){
    if(!enchantment)HALT("run_request: a marked global is not a combat enchantment.");
  }else{
    if(request->side==in->card)target=CARD_BATTLE_UNIT;
    int64_t owner=request->side;
    caster=request->beneficial?owner:1-owner;
  }
#if BUILD == COM1
  // A return's square holds no unit: the one the request states (return_clicked_square).
  if(request_is_return(request)){
    if(request->side!=in->card)HALT("run_request: a return names no unit of the translation.");
    clicked=return_clicked_square(g,caster);
    target=-1;
  }
#endif
  TargetScreen screen=enchantment?(TargetScreen){.target=DOS_NO_TARGET,.refused=0}
    :Combat_Spell_Target_Screen(g,request->spell,target,caster,clicked);
  g->outcome_caster[r]=(int8_t)caster;
  if(screen.refused){
    g->outcome[r]=REQUEST_OUTCOME_REFUSED;
    g->outcome_site[r]=(uint32_t)screen.refused;
    return;
  }
  Resolution resolved=Spell_Resolve(g,request->spell,screen.target,
    DOS_CASTER_WIZARD_BASE+caster,request->draw,CARD_BATTLE_UNIT,request->cause);
  if(resolved.stored){
    if(request->destroyed_web)state_destroyed_web(g,screen.target);
#if BUILD == COM1
    if(request->spell==SPELL_TERROR_COM1)state_terror_mark(g,request->cause);
#endif
    g->outcome[r]=REQUEST_OUTCOME_STORED;
    return;
  }
  if(!resolved.site)HALT("run_request: the resolver stored nothing and named no site.");
  g->outcome[r]=REQUEST_OUTCOME_NOT_STORED;
  g->outcome_site[r]=(uint32_t)resolved.site;
}

#if BUILD == COM1
static void run_recast_after_return(EngineState *g,const NativePreparation *in,int r,
                                    const NativeRequest *request,int stage);
#endif

// The overland request `request`, the input's request `r`, of a unit summoned during the combat
// (card_summoned_in_combat), which has no overland existence (CLAUDE.md, *Rulings*), so the
// overland stages ran none of its requests (run_overland_stages). It runs as a combat cast where
// it can be cast in combat; where it cannot, its eligibility DOS_ELIGIBILITY_OVERLAND_ONLY, it is
// refused by the Ruling (RULING_REFUSAL_SUMMONED_OVERLAND_ONLY), a conversion among them, as after
// a return. No conversion the version offers can be cast in combat; one that could halts.
static void run_summoned_request(EngineState *g,const NativePreparation *in,int r,
                                 const NativeRequest *request,int stage){
  if(spell_field(request->spell,SPELL_FIELD_ELIGIBILITY)==DOS_ELIGIBILITY_OVERLAND_ONLY){
    g->outcome[r]=REQUEST_OUTCOME_RULED_OUT;
    g->outcome_site[r]=RULING_REFUSAL_SUMMONED_OVERLAND_ONLY;
    g->outcome_caster[r]=(int8_t)(request->beneficial?request->side:1-request->side);
    g->outcome_stage[r]=(uint8_t)stage;
    g->outcome_overland[r]=0;
    return;
  }
  if(request->conversion)
    HALT("run_summoned_request: a conversion on a summoned unit can be cast in combat.");
  run_request(g,in,r,request,stage);
}

// The combat stage's casts after every conversion, from the stage `stage`, once each in the
// request list's order, which is the cast-order Ruling's (CLAUDE.md, *Rulings*: within a stage,
// the requests are assumed cast in three groups; controlRequestRows,
// Calculator/control_tables.js): each combat request; on a unit summoned during the combat, each
// overland request (run_summoned_request); and in CoM 1, where a return stored (`returned`), each
// overland request it makes run again or refuses (run_recast_after_return). The Undead marker,
// Animated earlier and CoM 1's returns are stages of their own.
static void run_requests(EngineState *g,const NativePreparation *in,int stage,int returned){
  const int summoned=card_summoned_in_combat(in);
  if(summoned&&returned)HALT("run_requests: a return stored on a unit summoned during the combat.");
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(request->undead_marker||request->animated_earlier)continue;
#if BUILD == COM1
    if(request_is_return(request))continue;
#endif
    if(request_is_overland(request->spell)){
      if(summoned)run_summoned_request(g,in,r,request,stage);
#if BUILD == COM1
      else if(returned)run_recast_after_return(g,in,r,request,stage);
#endif
      continue;
    }
    if(request->conversion)HALT("run_requests: a combat request is a conversion.");
    run_request(g,in,r,request,stage);
  }
}

#if BUILD == COM1
// --- CoM 1's combat stage: the returns ---
//
// The engine state a return starts from (run_combat_stage).
static EngineState trial_return;
//
// Raise Dead and Animate Dead are conversions of the combat stage and run before its other
// requests (CLAUDE.md, *Rulings*, as F818 proposes it). A card marking one states a unit killed by
// regular damage in this combat after the combat-start passes and returned by that spell: the
// unit takes its remaining hit points as regular damage through BU_ApplyDamage, whose elimination
// tail sets it aside dead, and the return is then cast on it (run_request). A return the screen
// or the routine refuses states nothing, and the unit is as it was before the kill. After a
// stored return, the overland unit enchantments (class 1 and 15), which the return cleared from
// the persistent record (com1:0xAB32A, 0xAB724), are in effect only as combat casts: each request
// for such a spell that can be cast in combat runs again as one, and each that cannot and was
// stored is refused by the Ruling (RULING_REFUSAL_RETURN_CLEARED) (run_recast_after_return); the
// overland requests do not run again. Those runs and the combat requests then run once, in the
// stage after the last stored return (run_requests).
//
// A unit summoned during the combat (Combat Summoned) has no overland existence: here, after the
// summon and the returns, which refuse it (com1:0xAB0B3..0xAB0C6, 0xAB53A), its overland requests
// run among the combat requests (run_requests).
static void run_combat_stage(EngineState *g,const NativePreparation *in,int stage){
  int last=-1;
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(!request_is_return(request))continue;
    trial_return=*g;
    int32_t mark=trace_mark();
    Rec_BATTLE_UNIT *bu=engine_battle_unit(g,CARD_BATTLE_UNIT);
    if(bu->status==bus_Active){
      int64_t kill[3]={0,0,0};
      kill[DMG_REGULAR]=(int64_t)bu->Cur_Figures*bu->hits-bu->front_figure_damage;
      BU_ApplyDamage_Record(g,CARD_BATTLE_UNIT,kill,request->cause);
    }
    run_request(g,in,r,request,stage+1);
    if(g->outcome[r]!=REQUEST_OUTCOME_STORED){
      uint8_t outcome=g->outcome[r];
      uint32_t site=g->outcome_site[r];
      int8_t caster=g->outcome_caster[r];
      *g=trial_return;
      trace_rewind(mark);
      g->outcome[r]=outcome;
      g->outcome_site[r]=site;
      g->outcome_caster[r]=caster;
      g->outcome_stage[r]=(uint8_t)(stage+1);
      g->outcome_overland[r]=0;
      continue;
    }
    stage++;
    last=r;
  }
  if(card_summoned_in_combat(in)&&last>=0)
    HALT("run_combat_stage: a return stored on a unit summoned during the combat.");
  run_requests(g,in,stage,last>=0);
}

// After a stored return, the overland request `request`, the input's request `r`, of an overland
// unit enchantment (class 1 or 15), which the return cleared from the persistent record
// (com1:0xAB32A, 0xAB724): it is in effect only as a combat cast. One that can be cast in combat
// runs again as one; one that cannot and was stored is refused by the Ruling
// (RULING_REFUSAL_RETURN_CLEARED). An overland request of another class is left as its stage
// left it.
static void run_recast_after_return(EngineState *g,const NativePreparation *in,int r,
                                    const NativeRequest *request,int stage){
  int64_t type=spell_field(request->spell,SPELL_FIELD_TYPE);
  if(type!=SPELL_CLASS_UNIT_ENCHANTMENT&&type!=SPELL_CLASS_UNKNOWN_0F)return;
  int64_t eligibility=spell_field(request->spell,SPELL_FIELD_ELIGIBILITY);
  if(eligibility!=DOS_ELIGIBILITY_OVERLAND_ONLY)run_request(g,in,r,request,stage);
  else if(g->outcome[r]==REQUEST_OUTCOME_STORED){
    g->outcome[r]=REQUEST_OUTCOME_RULED_OUT;
    g->outcome_site[r]=RULING_REFUSAL_RETURN_CLEARED;
    g->outcome_stage[r]=(uint8_t)stage;
    g->outcome_overland[r]=0;
  }
}

// The battle records at the click are those one more all-unit rebuild leaves after the last
// request's (CLAUDE.md, *Rulings*): one more `Calc_Battlefield_Bonuses`, whose CoM 1 tail rebuilds
// every battle unit (com1:0x9ACFE -> 0x99874; com1_relocated_battle_unit_tail,
// native/combat_start.c), as each round's preparation pass makes it (com1:0x6CA8E). Its own frame
// is this Ruling's, so the call has its own position and trace entry. It runs on every card:
// where no combat request reached the resolver, the last rebuild was the combat start's, and one
// more reads the same records and rebuilds them to the same values. It runs before the card's
// Damage Taken, as the combat requests do (CLAUDE.md, *Rulings*: Damage Taken); the rebuild
// writes none of the damage kinds, figures or front-figure damage.
static void Ruling_Rebuild_Before_Click(EngineState *g){
  ROUTINE();
  Calc_Battlefield_Bonuses(g,g->DGROUP.g_C520);
}
#endif

// --- The overland requests: each marked cast through the overland target screen and writer ---
//
// The request `request`, the input's request `r`: a cast stored on the persistent unit record
// before the combat loads (CLAUDE.md, *Rulings*). Its target is the `_UNITS` record of the card it
// names, which only the card's own side has (translate_unit_state, native/translate.c); a
// request on no card, or on the other card, names none and halts. The caster is the target's own
// side for a beneficial spell and the other side for a curse, and the screen's player is the
// caster's (OverlandCast_B29D4, native/overland.c). A refused request writes nothing, and its
// outcome names the refusing site; the cast stores every request it does not refuse. The outcome
// is stated at `r`, from the stage `stage` (run_overland_stages): a request whose effect an
// earlier stage stored is in effect, and its refusal here does not count as a refusal of it
// (CLAUDE.md, *Rulings*: marked effects are admitted in stages), so its outcome stays its last
// admitting stage's. While the unit keeps the spell's mask bits, that refusal is the screen's
// own-mask test (131:0xB30B5, "That unit already has ‹name› cast on it"), the first of its tests.
// A later write can clear them, as Calc_Unit_Level clears Heroism from a unit already at its level
// (131:0x97775), and another test can then refuse the recast. Returns whether the cast stored.
#define OVERLAND_OWN_MASK_SITE 0xB30B5
static int run_overland_request(EngineState *g,const NativePreparation *in,int r,
                                const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  if(request->side!=in->card)
    HALT("run_overland_request: the request names no unit record of the translation.");
  int64_t target=in->card;
  int64_t owner=engine_unit(g,target)->owner_idx;
  int64_t caster=request->beneficial?owner:1-owner;
  OverlandCast cast=OverlandCast_B29D4(g,request->spell,target,caster,request->draw,
    request->cause);
  g->outcome_caster[r]=(int8_t)caster;
  g->outcome_overland[r]=1;
  if(cast.refused){
    if(g->outcome[r]==REQUEST_OUTCOME_STORED){
      const Rec__UNITS *unit=engine_unit(g,target);
      uint32_t mask=(uint32_t)spell_field(request->spell,SPELL_FIELD_EFFECT_LO)
        |(uint32_t)spell_field(request->spell,SPELL_FIELD_EFFECT_HI)<<16;
      if((unit->enchantments&mask)&&cast.refused!=OVERLAND_OWN_MASK_SITE)
        HALT("run_overland_request: a request whose mask the unit keeps is refused by another "
          "test than the screen's own-mask test.");
      return 0;
    }
    g->outcome[r]=REQUEST_OUTCOME_REFUSED;
    g->outcome_site[r]=(uint32_t)cast.refused;
    g->outcome_stage[r]=(uint8_t)stage;
    return 0;
  }
  if(!cast.stored)HALT("run_overland_request: the overland cast neither stored nor refused.");
  g->outcome[r]=REQUEST_OUTCOME_STORED;
  g->outcome_site[r]=0;
  g->outcome_stage[r]=(uint8_t)stage;
  return 1;
}

// --- The conversions ---
//
// The conversion a roster card of an in-place row was made by (CLAUDE.md, *Rulings*: a card that
// states an already-converted unit): the translation states its unit as High Men Spearmen
// (Calculator/dos_translate.js, conventions), which every such conversion admits, and the
// conversion's routine then runs on its records: Zombie Mastery's branch of the post-combat
// routine, or the Lycanthropy routine cast by the unit's owner, whose picker admits only the
// caster's own unit (native/overland.c, the conversions). Each runs its tests of the unit's
// records and stores the row over the unit's type, XP 0 and Level 0. Returns the address of the
// test that refused the unit, 0 where the routine stored.
static int64_t in_place_conversion_routine(EngineState *g,const NativePreparation *in){
  switch(in->in_place){
    case 0:return Post_Combat_Zombie_Mastery_Branch(g,in->card,CAUSE_ZOMBIE_MASTERY);
    case 1:return Cast_Lycanthropy(g,engine_unit(g,in->card)->owner_idx,in->card,
      CAUSE_LYCANTHROPY);
  }
  HALT("in_place_conversion: the input names no in-place conversion.");
}

// The card's in-place conversion, after the first stage. Its tests admit the unit: the Ruling
// states that the conversion admitted the stated original, and a request that would have made it
// refuse is held back to the stage after it (run_overland_stage); a refusal halts. Neither
// routine writes `mutations` or `enchantments`, so the unit keeps its weapon quality and the
// enchantments the first stage stored (`Reference docs/DOS reconstructed/
// F778.in-place-conversions.evidence.md`). The row the conversion stores is the card's row
// (UT_IN_PLACE_FANTASTIC_ROWS), or the translation and the routine disagree, which halts.
static void in_place_conversion(EngineState *g,const NativePreparation *in){
  if(in_place_conversion_routine(g,in))
    HALT("in_place_conversion: the conversion refused the unit, which the Ruling states it "
      "admitted.");
  if(engine_unit(g,in->card)->type!=UT_IN_PLACE_FANTASTIC_ROWS[in->in_place])
    HALT("in_place_conversion: the conversion stores another row than the card's.");
}

// The Undead marker's refusal of the card's unit as its records stand: a RULING_REFUSAL_*, 0
// where the marker admits it (undead_marker). The marker is admitted if either the unit type
// isn't Fantastic, or the unit isn't a hero, isn't Death-race and isn't one of the six
// combat-summon types (UT_COMBAT_SUMMON_ROWS): the rule the user approved, from the paths that
// give a unit the Undead marker (`Reference docs/DOS reconstructed/F777.undead-paths.evidence.md`:
// Black Channels admits a non-Fantastic type, Animate Dead and the post-combat raising a non-hero
// whose battle race is not Death). The race is the battle race at this stage (loaded_battle_race,
// native/overland.c): the type's, or Chaos where a Chaos Channels outcome makes it Chaos
// (BU_Apply_Specials, 131:0x8F6FE, 0x8F71B, 0x8F738). Undead and Black Channels, whose Death race
// (0x8F3E4, 0x8F4A1) would decide it, follow the marker in the conversions' order
// (controlConversionRows, Calculator/control_tables.js), and halt here; in CoM 1 Blood Lust, whose
// Undead store follows the marker, and Animate Dead, whose `UE_ANIMATED` is Black Channels' bit.
static int64_t undead_marker_refusal(EngineState *g,const NativePreparation *in){
  const Rec__UNITS *unit=engine_unit(g,in->card);
  if((unit->mutations&UM_UNDEAD)||(unit->enchantments&UE_BLACK_CHANNELS))
    HALT("undead_marker: the unit is already Undead or has Black Channels, which follow the "
      "marker.");
#if BUILD == COM1
  // In CoM 1 the marker is admitted on every unit that is not Combat Summoned (CLAUDE.md,
  // *Rulings*, as F818 proposes it).
  if(in->combat_summoned)return RULING_REFUSAL_UNDEAD_COMBAT_SUMMON;
  return 0;
#endif
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  if(!(row.Abilities&UA_FANTASTIC))return 0;
  int64_t race=loaded_battle_race(g,unit);
  int summon=0;
  for(int k=0;k<(int)(sizeof UT_COMBAT_SUMMON_ROWS/sizeof UT_COMBAT_SUMMON_ROWS[0]);k++)
    if(unit->type==UT_COMBAT_SUMMON_ROWS[k])summon=1;
  if(unit->Hero_Slot>HERO_SLOT_NONE)return RULING_REFUSAL_UNDEAD_HERO;
  if(race==rt_Death)return RULING_REFUSAL_UNDEAD_DEATH_RACE;
  if(summon)return RULING_REFUSAL_UNDEAD_COMBAT_SUMMON;
  return 0;
}

// The Undead marker (the card's Undead control; CLAUDE.md, *Rulings*: a card that states an
// already-converted unit), a conversion after the first stage, admitted as undead_marker_refusal
// decides. An admitted marker stores the Undead bit in `mutations` with its control's cause; a
// refused one writes nothing, and its outcome names the Ruling's refusal (RULING_REFUSAL_*). The
// outcome is stated at `r`, from the stage `stage`. Returns whether the marker stored.
static int undead_marker(EngineState *g,const NativePreparation *in,int r,
                         const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  if(request->side!=in->card)HALT("undead_marker: the marker names no unit of the translation.");
  int64_t refusal=undead_marker_refusal(g,in);
  g->outcome_caster[r]=-1;
  g->outcome_overland[r]=1;
  g->outcome_stage[r]=(uint8_t)stage;
  if(refusal){
    g->outcome[r]=REQUEST_OUTCOME_RULED_OUT;
    g->outcome_site[r]=(uint32_t)refusal;
    return 0;
  }
  Rec__UNITS *unit=engine_unit(g,in->card);
  PUT_STATED(unit,mutations,unit->mutations|UM_UNDEAD,request->cause,
    "ruling:the Undead marker is a conversion after the first stage");
  g->outcome[r]=REQUEST_OUTCOME_STORED;
  return 1;
}

#if BUILD == COM1
// Blood Lust, a conversion in CoM 1 (controlConversionRows, Calculator/control_tables.js): its cast
// stores only its enchantment bit, and the constructor's Blood Lust block makes the unit Undead on
// its persistent record (`BU_Apply_Specials`, com1:0x8F4AC) the next time it builds the unit. The
// conversion's stage states that store, as a build of the unit between the cast and the later
// stages leaves it (CLAUDE.md, *Rulings*: marked effects are admitted in stages), so that the later
// overland requests and the stored level read the Undead unit the click's records hold.
static void state_blood_lust_undead(EngineState *g,const NativePreparation *in,
                                    const NativeRequest *request){
  Rec__UNITS *unit=engine_unit(g,in->card);
  PUT_STATED(unit,mutations,unit->mutations|UM_UNDEAD,request->cause,
    "ruling:Blood Lust's stage states the constructor's Undead store (com1:0x8F4AC)");
}

// Animated earlier's refusal of the card's unit as its records stand: the address of the test of
// Animate Dead's candidate loop that refuses it, 0 where the loop admits it (CLAUDE.md, *Rulings*:
// the Animated earlier control is admitted where the return admits a unit). The loop refuses an
// Undead unit, a hero and a unit on the combat-summon plane (F468_Animate_Dead,
// native/combat_casts.c; com1:0xAB52B, 0xAB533, 0xAB53A); a unit summoned during the combat
// (Combat Summoned), which is created after these stages, is refused at the plane's test. The
// loop's other tests read a dead unit's battle record, which the stage does not state.
static int64_t animated_earlier_refusal(EngineState *g,const NativePreparation *in){
  const Rec__UNITS *unit=engine_unit(g,in->card);
  if(unit->mutations&UM_UNDEAD)return 0xAB52B;
  if(unit->Hero_Slot!=HERO_SLOT_NONE)return 0xAB533;
  if(in->combat_summoned||unit->wp==UNITS_WP_COMBAT_SUMMON)return 0xAB53A;
  return 0;
}

// Animated earlier (the card's Animated earlier control; CLAUDE.md, *Rulings*), a conversion of
// the overland stages after the Undead marker (controlConversionRows, Calculator/control_tables.js):
// a unit Animate Dead returned in an earlier combat, which survived it. An admitted stage makes
// the return's persistent stores, the enchantments Animate Dead's bit alone and the Undead
// mutation (com1:0xAB724, 0xAB782), with its control's cause; the unit is the card side's own and
// not on the combat-summon plane, as the translation states it, so the return's owner and plane
// stores (com1:0xAB72A..0xAB73F) change nothing, and none of its battle-record stores is made.
// The enchantments the earlier stages stored are gone, so the overland requests those stages
// stored are no longer in effect: their outcomes are cleared, and the stage after this one, which
// casts them on the animated unit, states them again. A refused stage writes nothing, and its
// outcome names the refusing test (animated_earlier_refusal). The outcome is stated at `r`, from
// the stage `stage`. Returns whether the stage stored.
static int animated_earlier(EngineState *g,const NativePreparation *in,int r,
                            const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  if(request->side!=in->card)
    HALT("animated_earlier: the request names no unit of the translation.");
  int64_t refused=animated_earlier_refusal(g,in);
  g->outcome_caster[r]=-1;
  g->outcome_overland[r]=1;
  g->outcome_stage[r]=(uint8_t)stage;
  if(refused){
    g->outcome[r]=REQUEST_OUTCOME_REFUSED;
    g->outcome_site[r]=(uint32_t)refused;
    return 0;
  }
  Rec__UNITS *unit=engine_unit(g,in->card);
  if(unit->owner_idx!=in->card)HALT("animated_earlier: the unit is not owned by the card's side.");
  PUT_STATED(unit,enchantments,UE_ANIMATED,request->cause,
    "ruling:Animated earlier's stage makes the return's enchantment store (com1:0xAB724)");
  PUT_STATED(unit,mutations,unit->mutations|UM_UNDEAD,request->cause,
    "ruling:Animated earlier's stage makes the return's Undead store (com1:0xAB782)");
  for(int k=0;k<in->request_count;k++){
    const NativeRequest *other=&in->requests[k];
    if(other->conversion||!request_is_overland(other->spell))continue;
    if(g->outcome[k]==REQUEST_OUTCOME_STORED)g->outcome[k]=REQUEST_OUTCOME_NOT_RUN;
  }
  g->outcome[r]=REQUEST_OUTCOME_STORED;
  return 1;
}
#endif

// --- The hold-back before an implicit conversion ---
//
// The implicit conversions: those a card that states an already-converted unit had run as a
// stage (CLAUDE.md, *Rulings*), each with its admission, a predicate on the records as they
// stand. A marked conversion (a Chaos Channels outcome, Black Channels) is explicit and has
// none. A conversion opts in with an index here, its case in implicit_conversion_refuses, and
// its bit in the pending set run_overland_stages keeps from the start until the conversion runs.
enum{IMPLICIT_IN_PLACE,IMPLICIT_UNDEAD_MARKER,IMPLICIT_CONVERSION_COUNT};

// The engine state a trial starts from (implicit_conversion_refuses, run_overland_stage).
static EngineState trial_conversion,trial_request;

// Whether the implicit conversion `c` would refuse the card's unit as its records stand, which it
// leaves as they are, its trace included: the in-place conversion's routine runs on them and its
// stores and trace are then undone; the Undead marker's admission stores nothing.
static int implicit_conversion_refuses(EngineState *g,const NativePreparation *in,int c){
  switch(c){
    case IMPLICIT_IN_PLACE:{
      trial_conversion=*g;
      int32_t mark=trace_mark();
      int64_t refused=in_place_conversion_routine(g,in);
      *g=trial_conversion;
      trace_rewind(mark);
      return refused!=0;
    }
    case IMPLICIT_UNDEAD_MARKER:return undead_marker_refusal(g,in)!=0;
  }
  HALT("implicit_conversion_refuses: no implicit conversion has that index.");
}

// The implicit conversions of the bit set `pending` that would refuse the card's unit as its
// records stand, as a bit set.
static uint32_t implicit_refusals(EngineState *g,const NativePreparation *in,uint32_t pending){
  uint32_t refusing=0;
  for(int c=0;c<IMPLICIT_CONVERSION_COUNT;c++)
    if((pending&(1u<<c))&&implicit_conversion_refuses(g,in,c))refusing|=1u<<c;
  return refusing;
}

// One stage's overland requests, in the request list's order: those that are no conversion. A
// request whose admission before an implicit conversion would make that conversion's own
// admission fail is taken as cast after it (CLAUDE.md, *Rulings*: a card that states an
// already-converted unit): while the bit set `pending` names implicit conversions still to run,
// each request the stage stores is followed by their admissions on the records it leaves, and
// where one that admitted the unit before the request now refuses it, the request's stores, its
// outcome and what it listed in the trace are undone, so that a later stage is its next attempt.
// Returns the bit set of the conversions a request was held back for.
static uint32_t run_overland_stage(EngineState *g,const NativePreparation *in,int stage,
                                   uint32_t pending){
  uint32_t held=0;
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(request->conversion||!request_is_overland(request->spell))continue;
    if(!pending){
      run_overland_request(g,in,r,request,stage);
      continue;
    }
    uint32_t refusing=implicit_refusals(g,in,pending);
    trial_request=*g;
    int32_t mark=trace_mark();
    if(!run_overland_request(g,in,r,request,stage))continue;
    uint32_t made=implicit_refusals(g,in,pending)&~refusing;
    if(made){
      *g=trial_request;
      trace_rewind(mark);
      held|=made;
    }
  }
  return held;
}

// The overland stages (CLAUDE.md, *Rulings*: marked effects are admitted in stages): the overland
// requests run once before any conversion; then the card's in-place conversion, where it has one,
// and each marked conversion in the request list's order, which is the declared conversion order
// (DOS_REQUEST_ORDER, Calculator/dos_translate.js), each followed, where admitted, by every
// overland request once more. A marked conversion runs once, in the stage after the conversions
// admitted before it. Where a request was held back for an implicit conversion that is then
// refused, the overland requests still run once more after it, in the same stage, since no
// conversion was admitted. Each admitted conversion is flagged in `outcome_admitted`. Returns the
// number of conversions admitted.
static int run_overland_stages(EngineState *g,const NativePreparation *in){
  // A unit summoned during the combat has no overland existence (CLAUDE.md, *Rulings*): no
  // overland request or conversion runs on it here, and run_requests states them after the
  // combat loads. The Undead marker and CoM 1's Animated earlier, which are no casts, state
  // their refusals of it, which no overland request can change.
  if(card_summoned_in_combat(in)){
    for(int r=0;r<in->request_count;r++){
      const NativeRequest *request=&in->requests[r];
      int admitted=0;
      if(request->undead_marker)admitted=undead_marker(g,in,r,request,0);
#if BUILD == COM1
      else if(request->animated_earlier)admitted=animated_earlier(g,in,r,request,0);
#endif
      if(admitted)HALT("run_overland_stages: a conversion admitted a unit summoned during the "
        "combat.");
    }
    return 0;
  }
  uint32_t pending=0;
  if(in->in_place>=0)pending|=1u<<IMPLICIT_IN_PLACE;
  for(int r=0;r<in->request_count;r++)
    if(in->requests[r].undead_marker)pending|=1u<<IMPLICIT_UNDEAD_MARKER;
  int stage=0;
  uint32_t held=run_overland_stage(g,in,stage,pending);
  if(in->in_place>=0){
    in_place_conversion(g,in);
    pending&=~(1u<<IMPLICIT_IN_PLACE);
    held&=~(1u<<IMPLICIT_IN_PLACE);
    held|=run_overland_stage(g,in,++stage,pending);
  }
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(!request->conversion)continue;
    int admitted;
    uint32_t ran=0;
    if(request->undead_marker){
      admitted=undead_marker(g,in,r,request,stage);
      ran=1u<<IMPLICIT_UNDEAD_MARKER;
    }
#if BUILD == COM1
    else if(request->animated_earlier)admitted=animated_earlier(g,in,r,request,stage);
#endif
    else if(request_is_overland(request->spell)){
      admitted=run_overland_request(g,in,r,request,stage);
#if BUILD == COM1
      if(admitted&&request->spell==SPELL_BLOOD_LUST_COM1)state_blood_lust_undead(g,in,request);
#endif
    }else HALT("run_overland_stages: a conversion is a combat request.");
    // The admission is kept apart from the outcome, which a later stage can change (the combat
    // stage's Ruling refusal after a return, run_combat_stage), so that the stages stay named by
    // the conversions they followed.
    if(admitted)g->outcome_admitted[r]=1;
    pending&=~ran;
    int retry=admitted||(held&ran);
    held&=~ran;
    if(retry)held|=run_overland_stage(g,in,admitted?++stage:stage,pending);
  }
  if(held)HALT("run_overland_stages: a request is held back for a conversion that never ran.");
  return stage;
}

// --- The prepared unit for the click ---
//
// The NativeUnit the click reads (DOS_NATIVE_UNIT, Calculator/dos_abi.js): the engine state's
// records as the preparation leaves them, each copied whole: its battle record,
// BATTLE_UNIT[CARD_BATTLE_UNIT]; its persistent record, that record's `unit_idx`'s; its owner's
// `_HEROES2` record of its type where it is a hero (record_hero), zero for any other unit; its
// `unit_types` row; the loader's snapshot; the battlefield, DGROUP and combat-enchantment records;
// the special type word; the ally flags; and whether the card's unit was summoned during the
// combat, which prepare_unit states. The padding is zero. JavaScript reads it at native_prep_unit.
static NativeUnit prep_unit;
__attribute__((export_name("native_prep_unit")))
int32_t native_prep_unit(void){return (int32_t)(uintptr_t)&prep_unit;}

static void native_unit_fill(EngineState *g,NativeUnit *out){
  __builtin_memset(out,0,sizeof *out);
  const Rec_BATTLE_UNIT *battle=engine_battle_unit(g,CARD_BATTLE_UNIT);
  const Rec__UNITS *unit=engine_unit(g,battle->unit_idx);
  if(!g->entry_stated)
    HALT("Native matrix input: entry.battle is absent: the loader stated no snapshot.");
  out->battle=*battle;
  out->unit=*unit;
  const Rec_s_HERO *hero=record_hero(g,unit);
  if(hero)out->hero=*hero;
  engine_unit_type(g,unit->type,&out->row);
  out->entry_battle=g->entry_battle;
  out->entry_unit=g->entry_unit;
  out->battlefield=g->battlefield;
  out->DGROUP=g->DGROUP;
  out->combat_enchantments=g->combat_enchantments;
  out->special_type_word=g->special_type_word;
  out->ally_wind_walking=(uint8_t)g->ally_wind_walking;
}

// The preparation after the translation: the stored level, the overland stages, the combat
// start, the combat requests, in CoM 1 one more all-unit rebuild, and the damage; then, for a
// supported unit, its NativeUnit, and a zero NativeUnit for one whose Damage Taken is unsupported
// or leaves no figure standing.
static void prepare_unit(EngineState *g,const NativePreparation *in){
  // The stored level at the click is `Calc_Unit_Level` of the card's base experience, Crusade and
  // the owner's Warlord retort, as the translation states them (CLAUDE.md, *Rulings*); for a
  // Fantastic-type unit, the level 0 the translation states (native/translate.c). A Heroism
  // request's writer recomputes it with Heroism (overland_writer_splice, native/overland.c). The
  // game recomputes it every turn, so a conversion that changes `Calc_Unit_Level`'s return, such as
  // the Undead marker, which takes Crusade out of it (131:0x97802), leaves no stale level: where
  // the return after the overland stages differs from the stored level, it is stored. In CoM 1 a
  // Combat Summoned unit keeps the 0 `Create_Unit` stores (com1:0x97CF5; native/translate.c): no
  // `Calc_Unit_Level` store reaches it before the click, so Crusade and the Warlord retort raise
  // it only through `BU_Apply_Level_Bonus`'s Heroism floor (com1:0x8F8EE; CLAUDE.md, *Rulings*).
  // In MoM 1.31 and CP 1.60 a unit summoned during the combat likewise keeps `Create_Unit`'s 0
  // (131:0x97C9A, 160:=), which `Calc_Unit_Level` would return unchanged: its type is at or above
  // Magic Spirit's row, so the routine skips to its clamp (131:0x9765B -> 0x9780C).
  int stage;
  if(card_summoned_in_combat(in))stage=run_overland_stages(g,in);
  else{
    int64_t level=Calc_Unit_Level(g,in->card);
    PUT_STATED(&g->_UNITS[in->card],Level,level,CAUSE_RULING,
      "ruling:the stored level is Calc_Unit_Level of the stated experience");
    stage=run_overland_stages(g,in);
    level=Calc_Unit_Level(g,in->card);
    if(level!=g->_UNITS[in->card].Level)
      PUT_STATED(&g->_UNITS[in->card],Level,level,CAUSE_RULING,
        "ruling:the stored level is Calc_Unit_Level of the converted unit");
  }
  // The combat routine's arguments: the strategic attacker and defender, card b's side the
  // defender unless the globals' Overland defender control states card a's (CLAUDE.md, *Rulings*;
  // only CoM 1 offers it, native/translate.c), and the list of the attacker's units, which holds
  // the card's unit where its side attacks; the defender's is found by the loader on the square
  // (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
  const int64_t L=in->strategic_defender_a?1:0,S=1-L;
  int64_t list[1];
  int64_t count=0;
  // A unit summoned during the combat is not on the attacker's list: it does not exist yet.
  if(in->card==L&&!card_summoned_in_combat(in))list[count++]=L;
  FUN_6B110(g,L,S,list,count,g->combat_square.wx,g->combat_square.wy,g->combat_square.wp);
  // Damaged city walls are walls whose every segment Wall Crusher damaged, the `walls[]` word 2
  // (CLAUDE.md, *Rulings*), before the click: each segment the builder (FUN_D8FC8) left intact is
  // stated damaged.
  if(in->walls_word==WALLS_CELL_DAMAGED)
    for(int i=0;i<(int)(sizeof g->battlefield.walls/sizeof g->battlefield.walls[0]);i++)
      if(g->battlefield.walls[i]==WALLS_CELL_UNKNOWN_1)
        PUT_STATED_AT(&g->battlefield,walls,i,WALLS_CELL_DAMAGED,CAUSE_CITY_WALLS,
          "ruling:damaged city walls are walls whose every segment is damaged");
  // A unit summoned during the combat is summoned after the combat start and before the combat
  // requests, which may target it, by its owner, on the unit its Create_Unit made
  // (native/translate.c): the resolver's class-0 case (Spell_Resolve_Summon_Case,
  // native/combat_casts.c), and in MoM 1.31 and CP 1.60 for a Demon the Demon Lord's summon
  // (FUN_87BAA_Summon_Tail), the one path that gives a wizard a Demon
  // (`Reference docs/DOS reconstructed/SUM.mom-combat-summons.evidence.md`).
  if(card_summoned_in_combat(in)){
    int64_t owner=engine_unit(g,in->card)->owner_idx;
#if BUILD == COM1
    Spell_Resolve_Summon_Case(g,owner,in->card,in->demon_lost_draw);
#else
    if(in->unit.type==UT_DEMON)FUN_87BAA_Summon_Tail(g,owner,in->card);
    else Spell_Resolve_Summon_Case(g,owner,in->card,0);
#endif
  }
#if BUILD == COM1
  run_combat_stage(g,in,stage);
  Ruling_Rebuild_Before_Click(g);
#else
  run_requests(g,in,stage,0);
#endif
  apply_card_damage(g,in);
  if(g->unsupported[0]||g->no_figure_standing)__builtin_memset(&prep_unit,0,sizeof prep_unit);
  else{
    native_unit_fill(g,&prep_unit);
    prep_unit.combat_summoned=(uint8_t)card_summoned_in_combat(in);
  }
}

// One card's preparation from the input at native_prep_input, traced or not: the engine state it
// leaves is at native_prep_state. An input outside the ranges JavaScript packs halts.
static void prepare_input_check(const NativePreparation *in){
  if(in->card>1||in->request_count>PREPARATION_REQUESTS
      ||in->wizard_global_count>sizeof in->wizard_globals||in->in_place<-1
      ||in->in_place>=(int)(sizeof UT_IN_PLACE_FANTASTIC_ROWS/sizeof UT_IN_PLACE_FANTASTIC_ROWS[0])
      // A combat-summoned unit is as its summon's Create_Unit makes it, with no in-place
      // conversion (Calculator/dos_translate.js, conventions).
      ||(in->combat_summoned&&in->in_place>=0))
    HALT("The preparation input is not one JavaScript packs.");
}
__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  const NativePreparation *in=&prep_input;
  prepare_input_check(in);
  trace_begin(traced);
  translate_unit_state(&prep_state,in);
  prepare_unit(&prep_state,in);
  trace_end();
}
