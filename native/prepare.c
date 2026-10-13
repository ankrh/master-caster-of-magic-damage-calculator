// Preparation: one card's unit prepared through the engine port, from the engine state the
// translation states (native/translate.c). Combat entry runs on that single-unit translation:
// the combat routine's entry, its loader, the preparation passes and any non-input side's turn,
// as F399 schedules them for this click. Card a's unit is player 0's and `g_BD8C` is 0
// (CLAUDE.md, *Rulings*; `Reference docs/DOS reconstructed/F444.player-zero.evidence.md`): with
// card b's side the strategic defender that is F399's case A, two passes with the defender's
// non-input turn between them; with card a's side the strategic defender, one pass, and the click
// is still card a's first action. The unit's stored level is stated first, then the marked
// overland requests and conversions run in their stages on the persistent records the combat loads
// from (run_overland_stages, through native/overland.c), then the combat start (FUN_6B110,
// native/combat_start.c) and the damaged city walls on the battlefield it built, then the combat
// requests (run_requests, through native/combat_casts.c), and then the card's Damage Taken is
// applied to its unit; the records as they stand are the click's state. Which of the combat
// requests and the damage comes first is a convention: both fall after the combat start and
// before the click (CLAUDE.md, *Architecture* and *Rulings*), and taking the damage last leaves
// the unit with the card's damage at the click. A supported unit is then packed for the click
// (native_unit_fill).
// Part of the engine module; included by native/engine.c, not compiled alone.

// The battle unit the card's unit loads into: the combat routine loads it first, alone.
#define CARD_BATTLE_UNIT 0

// The total damage the battle record `bu` holds: its damage kinds' sum, which must agree with its
// figures, front-figure damage and no extra hits; a record that does not halts, as the readers
// take one total (dosBattleDamage, Calculator/dos_prepare.js, reads the decoded record alike).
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
  BU_ApplyDamage_Record(g,CARD_BATTLE_UNIT,damage_types,CAUSE_DAMAGE_TAKEN);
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
// one the resolver does not store names the test that left it unstored (Resolution). A stored
// request marked `destroyed_web` (the Webbed control) is then given its destroyed web
// (state_destroyed_web). The outcome is stated at `r`, from the stage `stage`
// (run_overland_stages).
static void run_request(EngineState *g,const NativePreparation *in,int r,
                        const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  g->outcome_stage[r]=(uint8_t)stage;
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
    g->outcome_site[r]=(uint32_t)screen.refused;
    return;
  }
  Resolution resolved=Spell_Resolve(g,request->spell,screen.target,
    DOS_CASTER_WIZARD_BASE+caster,request->draw,request->cause);
  if(resolved.stored){
    if(request->destroyed_web)state_destroyed_web(g,screen.target);
    g->outcome[r]=REQUEST_OUTCOME_STORED;
    return;
  }
  if(!resolved.site)HALT("run_request: the resolver stored nothing and named no site.");
  g->outcome[r]=REQUEST_OUTCOME_NOT_STORED;
  g->outcome_site[r]=(uint32_t)resolved.site;
}

// The input's combat requests, in the request list's order, the curses last: those that are not
// overland casts. They run after every conversion, in the stage after the `stage` conversions the
// overland stages admitted.
static void run_requests(EngineState *g,const NativePreparation *in,int stage){
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(request->undead_marker||request_is_overland(request->spell))continue;
    if(request->conversion)HALT("run_requests: a combat request is a conversion.");
    run_request(g,in,r,request,stage);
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
// outcome names the refusing site; the cast stores every request it does not refuse. The outcome
// is stated at `r`, from the stage `stage` (run_overland_stages): a request whose effect an
// earlier stage stored is in effect, and its refusal here by the screen's own-mask test
// (131:0xB30B5, "That unit already has ‹name› cast on it") does not count as a refusal of it
// (CLAUDE.md, *Rulings*: marked effects are admitted in stages), so its outcome stays its last
// admitting stage's. Returns whether the cast stored.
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
      if(cast.refused!=OVERLAND_OWN_MASK_SITE)
        HALT("run_overland_request: a request in effect is refused by another test than the "
          "screen's own-mask test.");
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

// One stage's overland requests, in the request list's order: those that are no conversion.
static void run_overland_stage(EngineState *g,const NativePreparation *in,int stage){
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(request->conversion||!request_is_overland(request->spell))continue;
    run_overland_request(g,in,r,request,stage);
  }
}

// --- The conversions ---
//
// The conversion a roster card of an in-place row was made by (CLAUDE.md, *Rulings*: a card that
// states an already-converted unit): the translation states its unit as High Men Spearmen
// (Calculator/dos_translate.js, conventions), which every such conversion admits, and the
// conversion's own stores of the `_UNITS` record then apply: the row `in_place` names in
// UT_IN_PLACE_FANTASTIC_ROWS over its type, XP 0 and Level 0. Neither conversion writes
// `mutations` or `enchantments`, so the unit keeps its weapon quality and the enchantments the
// first stage stored (`Reference docs/DOS reconstructed/F774.in-place-conversions.evidence.md`).
// The 1.31 routines that make them, the post-combat routine 0x9BCE0 and the Lycanthropy routine
// 0xAD83C, are not reconstructed, so each store is stated by the Ruling with the address the
// evidence gives it. Zombie Mastery's stores of the unit's owner and position (131:0x9C464,
// 0x9C4C7..0x9C50A) are not applied: the owner is the card's side, and the unit stands on the
// combat square.
static void in_place_conversion(EngineState *g,const NativePreparation *in){
  Rec__UNITS *unit=engine_unit(g,in->card);
  switch(in->in_place){
    case 0:
      if(UT_IN_PLACE_FANTASTIC_ROWS[0]!=0xAE)HALT("in_place_conversion: row 0 is not Zombies.");
      PUT_STATED(unit,type,UT_IN_PLACE_FANTASTIC_ROWS[0],CAUSE_ZOMBIE_MASTERY,
        "ruling:Zombie Mastery stores the Zombies row (131:0x9C441)");
      PUT_STATED(unit,XP,0,CAUSE_ZOMBIE_MASTERY,"ruling:Zombie Mastery stores XP 0 (131:0x9C483)");
      PUT_STATED(unit,Level,0,CAUSE_ZOMBIE_MASTERY,
        "ruling:Zombie Mastery stores Level 0 (131:0x9C4A4)");
      return;
    case 1:
      if(UT_IN_PLACE_FANTASTIC_ROWS[1]!=0xA8)HALT("in_place_conversion: row 1 is not Werewolves.");
      PUT_STATED(unit,type,UT_IN_PLACE_FANTASTIC_ROWS[1],CAUSE_LYCANTHROPY,
        "ruling:Lycanthropy stores the Werewolves row (131:0xADA5A)");
      PUT_STATED(unit,XP,0,CAUSE_LYCANTHROPY,"ruling:Lycanthropy stores XP 0 (131:0xADA6B)");
      PUT_STATED(unit,Level,0,CAUSE_LYCANTHROPY,"ruling:Lycanthropy stores Level 0 (131:0xADA7E)");
      return;
  }
  HALT("in_place_conversion: the input names no in-place conversion.");
}

// The Undead marker (the card's Undead control; CLAUDE.md, *Rulings*: a card that states an
// already-converted unit), a conversion after the first stage. It is admitted if either the unit
// type isn't Fantastic, or the unit isn't a hero, isn't Death-race and isn't one of the six
// combat-summon types (UT_COMBAT_SUMMON_ROWS): the rule the user approved, from the paths that
// give a unit the Undead marker (`Reference docs/DOS reconstructed/F777.undead-paths.evidence.md`:
// Black Channels admits a non-Fantastic type, Animate Dead and the post-combat raising a non-hero
// whose battle race is not Death). The race is the battle race at this stage: the type's, or Chaos
// where a Chaos Channels outcome makes it Chaos (BU_Apply_Specials, 131:0x8F6FE, 0x8F71B,
// 0x8F738). Undead and Black Channels, whose Death race (0x8F3E4, 0x8F4A1) would decide it, follow
// the marker in the conversions' order (CONTROL_CONVERSIONS, Calculator/control_tables.js), and
// halt here. An admitted marker stores the Undead bit in `mutations` with its control's cause; a
// refused one writes nothing, and its outcome names the Ruling's refusal (RULING_REFUSAL_*). The
// outcome is stated at `r`, from the stage `stage`. Returns whether the marker stored.
static int undead_marker(EngineState *g,const NativePreparation *in,int r,
                         const NativeRequest *request,int stage){
  if(r<0||r>=PREPARATION_REQUESTS)HALT("A request's index is past the outcomes.");
  if(request->side!=in->card)HALT("undead_marker: the marker names no unit of the translation.");
  Rec__UNITS *unit=engine_unit(g,in->card);
  if((unit->mutations&UM_UNDEAD)||(unit->enchantments&UE_BLACK_CHANNELS))
    HALT("undead_marker: the unit is already Undead or has Black Channels, which follow the "
      "marker.");
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  int64_t refusal=0;
  if(row.Abilities&UA_FANTASTIC){
    int64_t race=row.race;
    if(unit->mutations&(UM_CHAOS_CHANNELS_ARMOR|UM_CHAOS_CHANNELS_WINGS|UM_CHAOS_CHANNELS_BREATH))
      race=rt_Chaos;
    int summon=0;
    for(int k=0;k<(int)(sizeof UT_COMBAT_SUMMON_ROWS/sizeof UT_COMBAT_SUMMON_ROWS[0]);k++)
      if(unit->type==UT_COMBAT_SUMMON_ROWS[k])summon=1;
    if(unit->Hero_Slot>HERO_SLOT_NONE)refusal=RULING_REFUSAL_UNDEAD_HERO;
    else if(race==rt_Death)refusal=RULING_REFUSAL_UNDEAD_DEATH_RACE;
    else if(summon)refusal=RULING_REFUSAL_UNDEAD_COMBAT_SUMMON;
  }
  g->outcome_caster[r]=-1;
  g->outcome_overland[r]=1;
  g->outcome_stage[r]=(uint8_t)stage;
  if(refusal){
    g->outcome[r]=REQUEST_OUTCOME_RULED_OUT;
    g->outcome_site[r]=(uint32_t)refusal;
    return 0;
  }
  PUT_STATED(unit,mutations,unit->mutations|UM_UNDEAD,request->cause,
    "ruling:the Undead marker is a conversion after the first stage");
  g->outcome[r]=REQUEST_OUTCOME_STORED;
  return 1;
}

// The overland stages (CLAUDE.md, *Rulings*: marked effects are admitted in stages): the overland
// requests run once before any conversion; then the card's in-place conversion, where it has one,
// and each marked conversion in the request list's order, which is the declared conversion order
// (DOS_REQUEST_ORDER, Calculator/dos_translate.js), each followed, where admitted, by every
// overland request once more. A marked conversion runs once, in the stage after the conversions
// admitted before it. Returns the number of conversions admitted.
static int run_overland_stages(EngineState *g,const NativePreparation *in){
  int stage=0;
  run_overland_stage(g,in,stage);
  if(in->in_place>=0){
    in_place_conversion(g,in);
    run_overland_stage(g,in,++stage);
  }
  for(int r=0;r<in->request_count;r++){
    const NativeRequest *request=&in->requests[r];
    if(!request->conversion)continue;
    int admitted;
    if(request->undead_marker)admitted=undead_marker(g,in,r,request,stage);
    else if(request_is_overland(request->spell))
      admitted=run_overland_request(g,in,r,request,stage);
    else HALT("run_overland_stages: a conversion is a combat request.");
    if(admitted)run_overland_stage(g,in,++stage);
  }
  return stage;
}

// --- The prepared unit for the click ---
//
// The NativeUnit the click reads (DOS_NATIVE_UNIT, Calculator/dos_abi.js): the engine state's
// records as the preparation leaves them, each copied whole: its battle record,
// BATTLE_UNIT[CARD_BATTLE_UNIT]; its persistent record, that record's `unit_idx`'s; its owner's
// `_HEROES2` record of its type where it is a hero (record_hero), zero for any other unit; its
// `unit_types` row; the loader's snapshot; the battlefield, DGROUP and combat-enchantment records;
// and the special type word. The padding is zero. JavaScript reads it at native_prep_unit.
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
}

// The preparation after the translation: the stored level, the overland stages, the combat
// start, the combat requests and the damage; then, for a supported unit, its NativeUnit, and a
// zero NativeUnit for one whose Damage Taken is unsupported.
static void prepare_unit(EngineState *g,const NativePreparation *in){
  // The stored level at the click is `Calc_Unit_Level` of the card's base experience, Crusade and
  // the owner's Warlord retort, as the translation states them (CLAUDE.md, *Rulings*); for a
  // Fantastic-type unit, the level 0 the translation states (native/translate.c). A Heroism
  // request's writer recomputes it with Heroism (overland_writer_splice, native/overland.c). The
  // game recomputes it every turn, so a conversion that changes `Calc_Unit_Level`'s return, such as
  // the Undead marker, which takes Crusade out of it (131:0x97802), leaves no stale level: where
  // the return after the overland stages differs from the stored level, it is stored.
  int64_t level=Calc_Unit_Level(g,in->card);
  PUT_STATED(&g->_UNITS[in->card],Level,level,CAUSE_RULING,
    "ruling:the stored level is Calc_Unit_Level of the stated experience");
  int stage=run_overland_stages(g,in);
  level=Calc_Unit_Level(g,in->card);
  if(level!=g->_UNITS[in->card].Level)
    PUT_STATED(&g->_UNITS[in->card],Level,level,CAUSE_RULING,
      "ruling:the stored level is Calc_Unit_Level of the converted unit");
  // The combat routine's arguments: the strategic attacker
  // and defender, and the list of the attacker's units, which holds the card's unit where its side
  // attacks; the defender's is found by the loader on the square
  // (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
  int64_t S=in->strategic_defender,L=1-S;
  int64_t list[1];
  int64_t count=0;
  if(in->card==L)list[count++]=L;
  FUN_6B110(g,L,S,list,count,g->combat_square.wx,g->combat_square.wy,g->combat_square.wp);
  // Damaged city walls are walls whose every segment Wall Crusher damaged, the `walls[]` word 2
  // (CLAUDE.md, *Rulings*), before the click: each segment the builder (FUN_D8FC8) left intact is
  // stated damaged.
  if(in->walls_word==WALLS_CELL_DAMAGED)
    for(int i=0;i<(int)(sizeof g->battlefield.walls/sizeof g->battlefield.walls[0]);i++)
      if(g->battlefield.walls[i]==WALLS_CELL_UNKNOWN_1)
        PUT_STATED_AT(&g->battlefield,walls,i,WALLS_CELL_DAMAGED,CAUSE_CITY_WALLS,
          "ruling:damaged city walls are walls whose every segment is damaged");
  run_requests(g,in,stage);
  apply_card_damage(g,in);
  if(g->unsupported[0])__builtin_memset(&prep_unit,0,sizeof prep_unit);
  else native_unit_fill(g,&prep_unit);
}

// One card's preparation from the input at native_prep_input, traced or not: the engine state it
// leaves is at native_prep_state. An input outside the ranges JavaScript packs halts.
static void prepare_input_check(const NativePreparation *in){
  if(in->card>1||in->strategic_defender>1||in->request_count>PREPARATION_REQUESTS
      ||in->wizard_global_count>sizeof in->wizard_globals||in->in_place<-1
      ||in->in_place>=(int)(sizeof UT_IN_PLACE_FANTASTIC_ROWS/sizeof UT_IN_PLACE_FANTASTIC_ROWS[0]))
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
