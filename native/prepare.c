// Preparation: one card's unit prepared through the engine port (dosPrepareNativeUnit,
// Calculator/dos_run.js), from the engine state the translation states (native/translate.c):
// each unit's stored level is stated, then the combat routine's entry, its loader, the
// preparation passes and any non-input side's turn run (FUN_6B110, native/combat_start.c), the
// combat requests run (run_requests, through native/combat_casts.c), and the card's Damage Taken
// is applied to its unit. The marked overland requests, which run before the combat routine's
// entry, are not run here.
// Part of the engine module; included by native/engine.c, not compiled alone.

// The battle unit the card's unit loads into: the combat routine loads it first, alone
// (dosTranslateUnitState's `click`, Calculator/dos_translate.js).
#define CARD_BATTLE_UNIT 0

// The total damage the battle record `bu` holds (dosBattleDamage, Calculator/dos_run.js): its
// damage kinds' sum, which must agree with its figures, front-figure damage and no extra hits;
// a record that does not halts, as the readers take one total.
static int64_t battle_damage(const Rec_BATTLE_UNIT *bu){
  int64_t total=0;
  for(int i=0;i<BATTLE_DAMAGE_KIND_COUNT;i++)total+=bu->damage[i]&0xFF;
  if(((int64_t)bu->Max_Figures-bu->Cur_Figures)*bu->hits+bu->front_figure_damage!=total
      ||bu->Extra_Hits!=0)
    HALT("dosBattleDamage: the record holds damage beside figures, front-figure damage and extra "
      "hits that disagree with it; the readers take one total.");
  return total;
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
// its elimination tail, which is not ported: the unit could not make or receive the click, and the
// card is unsupported with that reason.
static void apply_card_damage(EngineState *g,const NativePreparation *in){
  Rec_BATTLE_UNIT *bu=engine_battle_unit(g,CARD_BATTLE_UNIT);
  int64_t damage=in->damage;
  if(damage>=(int64_t)bu->Cur_Figures*bu->hits-bu->front_figure_damage){       // 131:0x8747E, 0x87518
    unsupported_append(g,in->card?"Defender: Damage Taken ":"Attacker: Damage Taken ");
    unsupported_append_decimal(g,damage);
    unsupported_append(g," leaves no figure standing");
    return;
  }
  int64_t damage_types[3]={0,0,0};
  damage_types[DMG_REGULAR]=damage;
  BU_ApplyDamage_Record(g,CARD_BATTLE_UNIT,damage_types);
  if(battle_damage(bu)!=damage)
    HALT("dosPrepareNativeUnit: BU_ApplyDamage left the record holding other damage than its card "
      "states.");
}

// --- The combat requests: each marked cast through the engine's target screen and resolver ---
//
// A spell that can also be cast overland is an overland cast (CLAUDE.md, *Rulings*): a request is
// one when its record is in the overland spellbook, its signed eligibility non-negative and not
// DOS_ELIGIBILITY_NO_BOOK (dosRequestIsOverland, Calculator/dos_run.js;
// `Reference docs/DOS reconstructed/F405.spell-eligibility.evidence.md`, *The spellbook builder*).
static int request_is_overland(int64_t spell){
  int64_t eligibility=spell_field(spell,SPELL_FIELD_ELIGIBILITY);
  return eligibility>=0&&eligibility!=DOS_ELIGIBILITY_NO_BOOK;
}

// The request `request`, the input's request `r`, run as dosRunRequests runs each
// (Calculator/dos_run.js): a cast by one side's wizard on one card's unit. The caster is the
// target's own side for a beneficial spell and the other side for a curse, and the target screen
// is read with the caster's side as its player (CLAUDE.md, *Rulings*: the target screen). A
// wizard casts: the resolver's caster argument is DOS_CASTER_WIZARD_BASE plus its player
// (131:0x81DCC). A combat enchantment, class 0x0A or 0x15, has no target: the caster's routine
// skips the screen and passes the resolver the target DOS_NO_TARGET (131:0x83C01..0x83C1F,
// 0x83CBF), and the side it addresses is the caster's own or the enemy's as for a unit target. A
// marked global's request (side -1) is a combat enchantment its caster player casts. The card's
// unit stands in battle unit CARD_BATTLE_UNIT, and a request on the other card's side has no
// target (dosTranslateUnitState's `click`, Calculator/dos_translate.js). A request the screen
// refuses writes nothing, and its outcome names the site that left the screen's validity clear;
// one the resolver refuses stores nothing. A stored request marked `destroyed_web` (the Webbed
// control) is then given its destroyed web (state_destroyed_web). The outcome is stated at `r`.
static void run_request(EngineState *g,const NativePreparation *in,int r,
                        const NativeRequest *request){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  int64_t type=spell_field(request->spell,SPELL_FIELD_TYPE);
  int enchantment=type==SPELL_CLASS_UNKNOWN_0A||type==SPELL_CLASS_UNKNOWN_15;
  int64_t caster=request->caster;
  int64_t target=-1;
  if(request->side<0){
    if(!enchantment)HALT("dosRunRequests: a marked global is not a combat enchantment.");
  }else{
    if(request->side==in->card)target=CARD_BATTLE_UNIT;
    int64_t owner=request->side;
    caster=request->beneficial?owner:1-owner;
  }
  TargetScreen screen=enchantment?(TargetScreen){.target=DOS_NO_TARGET,.refused=0}
    :Combat_Spell_Target_Screen(g,request->spell,target,caster);
  g->outcome_caster[r]=(int8_t)caster;
  if(screen.refused){
    g->outcome[r]=REQUEST_OUTCOME_REFUSED;
    g->outcome_refused[r]=(uint32_t)screen.refused;
    return;
  }
  int stored=Spell_Resolve(g,request->spell,screen.target,DOS_CASTER_WIZARD_BASE+caster,
    request->draw);
  if(stored&&request->destroyed_web)state_destroyed_web(g,screen.target);
  g->outcome[r]=stored?REQUEST_OUTCOME_STORED:REQUEST_OUTCOME_NOT_STORED;
}

// The input's combat requests, in the request list's order: those that are not overland casts.
static void run_requests(EngineState *g,const NativePreparation *in){
  for(int r=0;r<in->request_count;r++){
    if(request_is_overland(in->requests[r].spell))continue;
    run_request(g,in,r,&in->requests[r]);
  }
}

// The preparation after the translation: the stored level, the combat start, the combat requests
// and the damage.
static void prepare_unit(EngineState *g,const NativePreparation *in){
  // The stored level at the click is `Calc_Unit_Level` of the card's base experience, Crusade and
  // the owner's Warlord retort, as the translation states them (CLAUDE.md, *Rulings*).
  int64_t level=Calc_Unit_Level(g,in->card);
  PUT_STATED(&g->_UNITS[in->card],Level,level,
    "ruling:the stored level is Calc_Unit_Level of the stated experience");
  // The combat routine's arguments, as dosTranslateUnitState states them: the strategic attacker
  // and defender, and the list of the attacker's units, which holds the card's unit where its side
  // attacks; the defender's is found by the loader on the square
  // (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
  int64_t S=in->strategic_defender,L=1-S;
  int64_t list[1];
  int64_t count=0;
  if(in->card==L)list[count++]=L;
  FUN_6B110(g,L,S,list,count,g->combat_square.wx,g->combat_square.wy,g->combat_square.wp);
  run_requests(g,in);
  apply_card_damage(g,in);
}

// One card's preparation from the input at native_prep_input, traced or not: the engine state it
// leaves is at native_prep_state. An input outside the ranges JavaScript packs halts.
static void prepare_input_check(const NativePreparation *in){
  if(in->card>1||in->strategic_defender>1||in->request_count>PREPARATION_REQUESTS
      ||in->wizard_global_count>sizeof in->wizard_globals)
    HALT("The preparation input is not one JavaScript packs.");
}
__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  const NativePreparation *in=&prep_input;
  prepare_input_check(in);
  prep_begin(traced);
  translate_unit_state(&prep_state,in);
  prepare_unit(&prep_state,in);
}

// --- Probe exports ---
//
// scaffolding — delete when F688.8 closes: the exports tools/unit_checks/f688_translation.js
// drives: the translation alone, and the routines of the combat start and the preparation's steps
// on the engine state at native_prep_state, within the run native_probe_trace or
// native_probe_translate starts.
__attribute__((export_name("native_probe_translate")))
void native_probe_translate(int32_t traced){
  prepare_input_check(&prep_input);
  prep_begin(traced);
  translate_unit_state(&prep_state,&prep_input);
}
__attribute__((export_name("native_probe_stated_level")))
void native_probe_stated_level(void){
  int64_t level=Calc_Unit_Level(&prep_state,prep_input.card);
  PUT_STATED(&prep_state._UNITS[prep_input.card],Level,level,
    "ruling:the stored level is Calc_Unit_Level of the stated experience");
}
__attribute__((export_name("native_probe_fun_6b110")))
void native_probe_fun_6b110(int32_t p6,int32_t p8,int32_t unit,int32_t count,int32_t pE,
                            int32_t p10,int32_t p12){
  int64_t list[1]={unit};
  if(count<0||count>1)HALT("The probe's list holds at most one unit.");
  FUN_6B110(&prep_state,p6,p8,list,count,pE,p10,p12);
}
// The request of `spell` on `side` (-1 for a marked global), `beneficial`, by the global's
// `caster` (-1 for a card's), with `draw` (-1 for none) and `destroyed_web`, run as the input's
// request `r`; returns its outcome, whose caster and refusing site the engine state holds.
__attribute__((export_name("native_probe_request")))
int32_t native_probe_request(int32_t r,int32_t spell,int32_t side,int32_t beneficial,
                             int32_t caster,int32_t draw,int32_t destroyed_web){
  NativeRequest request={.spell=(uint8_t)spell,.side=(int8_t)side,.beneficial=(uint8_t)beneficial,
    .caster=(int8_t)caster,.draw=(int8_t)draw,.destroyed_web=(uint8_t)destroyed_web};
  if(request.spell!=spell||request.side!=side||request.caster!=caster||request.draw!=draw)
    HALT("The probe's request is not one NativeRequest holds.");
  run_request(&prep_state,&prep_input,r,&request);
  return prep_state.outcome[r];
}
// The target screen of `spell` on battle unit `selected` for `player`: the refusing site's
// address, or minus one less the target it returns.
__attribute__((export_name("native_probe_target_screen")))
int32_t native_probe_target_screen(int32_t spell,int32_t selected,int32_t player){
  TargetScreen screen=Combat_Spell_Target_Screen(&prep_state,spell,selected,player);
  return screen.refused?(int32_t)screen.refused:-(int32_t)screen.target-1;
}
__attribute__((export_name("native_probe_spell_resolve")))
int32_t native_probe_spell_resolve(int32_t spell,int32_t target,int32_t arg_0A,int32_t draw){
  return Spell_Resolve(&prep_state,spell,target,arg_0A,draw);
}
__attribute__((export_name("native_probe_apply_damage")))
void native_probe_apply_damage(void){apply_card_damage(&prep_state,&prep_input);}
__attribute__((export_name("native_probe_calc_battlefield_bonuses")))
void native_probe_calc_battlefield_bonuses(int32_t combat_structure){
  Calc_Battlefield_Bonuses(&prep_state,combat_structure);
}
__attribute__((export_name("native_probe_fun_6c5c7")))
void native_probe_fun_6c5c7(void){FUN_6C5C7(&prep_state);}
__attribute__((export_name("native_probe_fun_7b750")))
int32_t native_probe_fun_7b750(void){return (int32_t)FUN_7B750(&prep_state);}
__attribute__((export_name("native_probe_fun_7464f")))
void native_probe_fun_7464f(int32_t side){FUN_7464F(&prep_state,side);}
__attribute__((export_name("native_probe_fun_9e8c0")))
int32_t native_probe_fun_9e8c0(int32_t a,int32_t b,int32_t c,int32_t d){
  return (int32_t)FUN_9E8C0(&prep_state,a,b,c,d);
}
__attribute__((export_name("native_probe_fun_d89f0")))
void native_probe_fun_d89f0(int32_t x,int32_t y,int32_t layer){FUN_D89F0(&prep_state,x,y,layer);}
__attribute__((export_name("native_probe_battle_unit_heal")))
void native_probe_battle_unit_heal(int32_t idx,int32_t healing,int32_t temp_hits){
  Battle_Unit_Heal_Record(&prep_state,idx,healing,temp_hits);
}
__attribute__((export_name("native_probe_bu_apply_damage")))
void native_probe_bu_apply_damage(int32_t idx,int32_t regular,int32_t undeath,
                                  int32_t irreversible){
  int64_t damage_types[3];
  damage_types[DMG_REGULAR]=regular;
  damage_types[DMG_UNDEATH]=undeath;
  damage_types[DMG_IRREVERSIBLE]=irreversible;
  BU_ApplyDamage_Record(&prep_state,idx,damage_types);
}
