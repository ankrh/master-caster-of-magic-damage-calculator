// Preparation: one card's unit prepared through the engine port, from the engine state the
// translation states (native/translate.c). Combat entry runs on that single-unit translation:
// the combat routine's entry, its loader, the preparation passes and any non-input side's turn,
// as F399 schedules them for this click. Card a's unit is player 0's and `g_BD8C` is 0
// (CLAUDE.md, *Rulings*; `Reference docs/DOS reconstructed/F444.player-zero.evidence.md`): with
// card b's side the strategic defender that is F399's case A, two passes with the defender's
// non-input turn between them; with card a's side the strategic defender, one pass, and the click
// is still card a's first action. The unit's stored level is stated first, then the marked
// overland requests run on the persistent records the combat loads from (run_overland_requests,
// through native/overland.c), then the combat start (FUN_6B110, native/combat_start.c), then the
// combat requests (run_requests, through native/combat_casts.c), and then the card's Damage Taken
// is applied to its unit; the records as they stand are the click's state. Which of the combat
// requests and the damage comes first is a convention: both fall after the combat start and
// before the click (CLAUDE.md, *Architecture* and *Rulings*), and taking the damage last leaves
// the unit with the card's damage at the click. A supported unit is then packed for the click
// (native_unit_fill).
// Part of the engine module; included by native/engine.c, not compiled alone.

// The battle unit the card's unit loads into: the combat routine loads it first, alone.
#define CARD_BATTLE_UNIT 0

// The total damage the battle record `bu` holds: its damage kinds' sum, which must agree with its
// figures, front-figure damage and no extra hits; a record that does not halts, as the readers
// take one total (dosBattleDamage, Calculator/dos_run.js, reads the decoded record alike).
static int64_t battle_damage(const Rec_BATTLE_UNIT *bu){
  int64_t total=0;
  for(int i=0;i<BATTLE_DAMAGE_KIND_COUNT;i++)total+=bu->damage[i]&0xFF;
  if(((int64_t)bu->Max_Figures-bu->Cur_Figures)*bu->hits+bu->front_figure_damage!=total
      ||bu->Extra_Hits!=0)
    HALT("battle_damage: the record holds damage beside figures, front-figure damage and extra "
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
    if(!enchantment)HALT("run_request: a marked global is not a combat enchantment.");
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

// --- The overland requests: each marked cast through the overland target screen and writer ---
//
// The request `request`, the input's request `r`: a cast stored on the persistent unit record
// before the combat loads (CLAUDE.md, *Rulings*). Its target is the `_UNITS` record of the card it
// names, which only the card's own side has (translate_unit_state, native/translate.c); a
// request on no card, or on the other card, names none and halts. The caster is the target's own
// side for a beneficial spell and the other side for a curse, and the screen's player is the
// caster's (OverlandCast_B29D4, native/overland.c). A refused request writes nothing, and its
// outcome names the refusing site. The outcome is stated at `r`.
static void run_overland_request(EngineState *g,const NativePreparation *in,int r,
                                 const NativeRequest *request){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  if(request->side!=in->card)
    HALT("run_overland_request: the request names no unit record of the translation.");
  int64_t target=in->card;
  int64_t owner=engine_unit(g,target)->owner_idx;
  int64_t caster=request->beneficial?owner:1-owner;
  OverlandCast cast=OverlandCast_B29D4(g,request->spell,target,caster,request->draw);
  g->outcome_caster[r]=(int8_t)caster;
  g->outcome_overland[r]=1;
  if(cast.refused){
    g->outcome[r]=REQUEST_OUTCOME_REFUSED;
    g->outcome_refused[r]=(uint32_t)cast.refused;
    return;
  }
  g->outcome[r]=cast.stored?REQUEST_OUTCOME_STORED:REQUEST_OUTCOME_NOT_STORED;
}

// The input's overland requests, in the request list's order.
static void run_overland_requests(EngineState *g,const NativePreparation *in){
  for(int r=0;r<in->request_count;r++){
    if(!request_is_overland(in->requests[r].spell))continue;
    run_overland_request(g,in,r,&in->requests[r]);
  }
}

// --- The prepared unit for the click ---
//
// The NativeUnit the click reads (DOS_NATIVE_UNIT, Calculator/dos_native.js), filled from the
// engine state's records member for member: its battle record, BATTLE_UNIT[CARD_BATTLE_UNIT]; its
// persistent record, that record's `unit_idx`'s; its `unit_types` row; the loader's snapshot; the
// battlefield, DGROUP and combat-enchantment words; the special type word; and
// Combat_Effective_Resistance's hero test (record_hero_charmed). Each member has its record
// field's type, so the copy holds its value; the padding is zero. JavaScript reads it at
// native_prep_unit.
static NativeUnit prep_unit;
__attribute__((export_name("native_prep_unit")))
int32_t native_prep_unit(void){return (int32_t)(uintptr_t)&prep_unit;}

#define UNIT_COPY(group,source,field) do{ \
  _Static_assert(__builtin_types_compatible_p(__typeof__(out->group.field), \
    __typeof__((source)->field)),"NativeUnit." #group "." #field " is not its field's type"); \
  __builtin_memcpy(&out->group.field,&(source)->field,sizeof out->group.field); }while(0)
static void native_unit_fill(EngineState *g,NativeUnit *out){
  __builtin_memset(out,0,sizeof *out);
  const Rec_BATTLE_UNIT *battle=engine_battle_unit(g,CARD_BATTLE_UNIT);
  const Rec__UNITS *unit=engine_unit(g,battle->unit_idx);
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  if(!g->entry_stated)
    HALT("Native matrix input: entry.battle is absent: the loader stated no snapshot.");
  #define B(field) UNIT_COPY(battle,battle,field)
  B(status);B(controller_idx);B(movement_points);B(Confusion_State);B(melee);B(ranged);
  B(ranged_type);B(ammo);B(mana);B(tohit);B(melee_tohit);B(ranged_tohit);B(toblock);B(defense);
  B(resist);B(race);B(Suppression);B(Weapon_Plus1);B(Cur_Figures);B(Max_Figures);B(hits);
  B(Extra_Hits);B(damage);B(front_figure_damage);B(Move_Flags);B(Attribs_1);B(Attribs_2);
  B(Abilities);B(attack_attributes);B(melee_attack_attributes);B(ranged_attack_attributes);
  B(Combat_Effects);B(Spec_Att_Attrib);B(Poison_Strength);B(enchantments);B(item_enchantments);
  #undef B
  UNIT_COPY(unit,unit,type);UNIT_COPY(unit,unit,mutations);UNIT_COPY(unit,unit,enchantments);
  UNIT_COPY(row,&row,Move_Flags);
  UNIT_COPY(entry_battle,&g->entry_battle,UNKNOWN_12);
  UNIT_COPY(entry_battle,&g->entry_battle,Move_Flags);
  UNIT_COPY(entry_battle,&g->entry_battle,Abilities);
  UNIT_COPY(entry_unit,&g->entry_unit,type);UNIT_COPY(entry_unit,&g->entry_unit,enchantments);
  UNIT_COPY(battlefield,&g->battlefield,walled);UNIT_COPY(battlefield,&g->battlefield,walls);
  UNIT_COPY(battlefield,&g->battlefield,wall_of_fire);
  UNIT_COPY(battlefield,&g->battlefield,wall_of_darkness);
  UNIT_COPY(dgroup,&g->DGROUP,_combat_attacker_player);
  UNIT_COPY(dgroup,&g->DGROUP,_combat_defender_player);
  UNIT_COPY(dgroup,&g->DGROUP,g_C436);UNIT_COPY(dgroup,&g->DGROUP,g_C51C);
  UNIT_COPY(combat_enchantments,&g->combat_enchantments,CE);
  out->special_type_word=g->special_type_word;
  out->hero_charmed=(uint8_t)record_hero_charmed(g,unit);
}
#undef UNIT_COPY

// The preparation after the translation: the stored level, the overland requests, the combat
// start, the combat requests and the damage; then, for a supported unit, its NativeUnit, and a
// zero NativeUnit for one whose Damage Taken is unsupported.
static void prepare_unit(EngineState *g,const NativePreparation *in){
  // The stored level at the click is `Calc_Unit_Level` of the card's base experience, Crusade and
  // the owner's Warlord retort, as the translation states them (CLAUDE.md, *Rulings*). A Heroism
  // request's writer recomputes it with Heroism (overland_writer_splice, native/overland.c).
  int64_t level=Calc_Unit_Level(g,in->card);
  PUT_STATED(&g->_UNITS[in->card],Level,level,
    "ruling:the stored level is Calc_Unit_Level of the stated experience");
  run_overland_requests(g,in);
  // The combat routine's arguments: the strategic attacker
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
  if(g->unsupported[0])__builtin_memset(&prep_unit,0,sizeof prep_unit);
  else native_unit_fill(g,&prep_unit);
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
  trace_begin(traced);
  translate_unit_state(&prep_state,in);
  prepare_unit(&prep_state,in);
  trace_end();
}
