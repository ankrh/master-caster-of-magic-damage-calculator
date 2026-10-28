// The request runner: a card's marked requests (CasterRequest, Calculator/caster_abi.js), in the
// request list's order (COM2_REQUESTS, Calculator/control_tables.js), run in the stages CLAUDE.md's
// *Rulings* state (marked effects are admitted in stages). Each request is its caster's cast:
// `SpellInvalidConditions`, then the target screen, then the routine that applies the effect
// (CLAUDE.md, *Rulings*: in CoM2 a request's admission runs the human's cast; *Architecture*: an
// effect is applied by calling the routine the engine applies it with, followed by its caller's
// continuation). The screens are native/caster/spelltargeting.c's. The overland effect is
// `SpellEffect` (native/caster/spelleffect.c) and the combat effect `CombatSpellEffect`
// (native/caster/combat_spells.c), each of which halts at every arm it does not port; the Undead
// marker and the combat-stage returns are not ported yet (`undead_marker`, `combat_return`). The
// translation's support table lists the requests the module executes (CASTER_SUPPORT_TABLES,
// Calculator/caster_translate.js).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

static void request_outcome(CasterEngineState *g,int r,int outcome,int64_t site,int stage,
                            int64_t caster,int overland);

// Every request not run, before the first stage: the engine state is reused from one preparation
// to the next, and its outcomes are no record the translation states.
static void request_outcomes_clear(CasterEngineState *g,const CasterPreparation *in){
  if(in->request_count>CASTER_REQUESTS)HALT("The preparation input's requests overrun.");
  for(int r=0;r<CASTER_REQUESTS;r++){
    request_outcome(g,r,REQUEST_OUTCOME_NOT_RUN,0,0,0,0);
    g->outcome_admitted[r]=0;
  }
}

// The unit a request targets: the card's own (CLAUDE.md, *Rulings*: the target is on the side the
// spell addresses, and each card is prepared independently, so a request names the card's own
// side; a marked global, side -1, addresses the whole battlefield).
static int64_t request_target(const CasterPreparation *in,const CasterRequest *rq){
  if(rq->side!=-1&&rq->side!=in->card)
    HALT("request_target: the request names no unit of the translation.");
  return (int64_t)in->card+1;
}

// The player who casts the request: the targeted side's player for a beneficial spell, the other
// side's for a curse (CLAUDE.md, *Rulings*: the caster's side). A card's side is the player its
// index names (Calculator/caster_translate.js, conventions). A marked global is stored for card
// A's side (CLAUDE.md, *Rulings*: the globals frame's Darkness and Warp Reality), so player 0
// casts it.
static int64_t request_caster(const CasterPreparation *in,const CasterRequest *rq){
  if(rq->side==-1)return 0;
  return rq->beneficial?(int64_t)in->card:1-(int64_t)in->card;
}

// The outcome of request `r` from the stage `stage`, ran by `caster`, overland or not; `site` names
// the test that refused a refused one.
static void request_outcome(CasterEngineState *g,int r,int outcome,int64_t site,int stage,
                            int64_t caster,int overland){
  if(r<0||r>=CASTER_REQUESTS)HALT("A request's index is past the outcomes.");
  g->outcome[r]=(uint8_t)outcome;
  g->outcome_site[r]=(uint32_t)site;
  g->outcome_stage[r]=(uint8_t)stage;
  g->outcome_caster[r]=(int8_t)caster;
  g->outcome_overland[r]=(uint8_t)overland;
}

// The effect of an overland request admitted on unit `u`: `@Spells@SpellEffect(sp, w)`
// ($005C47E4, F853.3.evidence.md: the overland cast's effect, with the caster's player;
// native/caster/spelleffect.c) on its target `SpellTargetUnit`, through its common tail. The cast
// starts with `SpellHadEffect` clear, as the cast-start routine `InitializeSpellCasting` leaves it
// ($005BEF4F, F853.3.evidence.md), which is not ported. Its stores name the request's `cause`.
// Returns whether it stored the effect: `SpellEffect` halts at every arm it does not port.
static int overland_effect(CasterEngineState *g,int64_t sp,int64_t w,int64_t u,int32_t cause){
  PUT_STATED(&g->Vars,SpellTargetUnit,u,CAUSE_CONVENTION,
    "convention:a request's target is the card's unit");
  PUT_STATED(&g->Vars,SpellHadEffect,0,CAUSE_CONVENTION,
    "convention:a request's cast starts as InitializeSpellCasting leaves it");
  SpellEffect(g,sp,w,cause);
  return 1;
}

// The effect of a combat request admitted on its target `SpellTargetUnit`:
// `@Spells@CombatSpellEffect(sp)` (native/caster/combat_spells.c), which the cast's animation runs
// once the cast has started (F250.4.modern.evidence.md: the completed animation runs it with
// `SpellBeingCast`). The cast's start, `InitializeCombatSpellcasting` (F856.5.evidence.md), is not
// made but for its clear of `SpellHadEffect` ($005CC4C0): its cost stores the caster's `Mana` and
// `Combatskill`, which no ported routine reads; its counter rolls are taken as failed (CLAUDE.md,
// *Rulings*: a marked effect states that its cast landed); its clear of `CastingAvailable` is
// undone by the `CombatEndTurn` that follows the combat stage ($005BBAC9); and its
// `LastAISpellTurn` store is read by no ported routine. Its stores name the request's `cause`, and a
// random outcome is the request's `drawn`. Returns 0 where the effect ran, else the address of the
// refusal that skipped it.
static int64_t combat_effect(CasterEngineState *g,int64_t sp,int32_t cause,int64_t drawn){
  PUT_STATED(&g->Vars,SpellHadEffect,0,CAUSE_CONVENTION,
    "convention:a request's cast starts as InitializeCombatSpellcasting leaves it");
  return CombatSpellEffect(g,sp,cause,drawn);
}

// The Undead marker's stage (CLAUDE.md, *Rulings*: the CoM2 Undead marker): its admission, of a unit
// not a hero and not combat-summoned whose record at the marker's stage, without the card's
// requests that are not conversions, is not Non-Corporeal, Death Immune or Magic Immune; then the
// raising's stores of base `EncUndead` and Death Immunity ($005B6718, $005B6744,
// F867.evidence.md). Returns whether it admitted the unit.
static int undead_marker(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  (void)g;(void)in;(void)r;(void)stage;
  NOT_PORTED("The CoM2 Undead marker's stage (CLAUDE.md, Rulings; F867.evidence.md)");
}

// A combat-stage conversion, Raise Dead or Animate Dead: the card's unit killed by regular damage
// after the combat-start passes and returned by its side's cast (CLAUDE.md, *Rulings*; D36 and
// F856.1.evidence.md).
static int combat_return(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  (void)g;(void)in;(void)r;(void)stage;
  NOT_PORTED_VALUE("A combat-stage return of spell %d (CLAUDE.md, Rulings; F856.1.evidence.md)",
    in->requests[r].spell);
}

// One run of request `r` as an overland cast from the stage `stage`: `SpellInvalidConditions` and
// `ValidUnitSpellTarget` judge it for its caster, and an admitted cast's effect is
// `SpellEffect`'s (F853.3.evidence.md: the overland unit-spell path screens the target with the
// caster and applies the effect with it). A request an earlier stage stored is in effect, and a
// refusal at a later stage, such as its own already-has test, leaves its outcome its last admitting
// stage's (CLAUDE.md, *Rulings*). Returns whether the cast stored its effect.
static int run_overland_request(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  int64_t u=request_target(in,rq);
  int64_t w=request_caster(in,rq);
  ScreenResult screen=SpellInvalidConditions(g,rq->spell,w);
  if(screen.result)screen=ValidUnitSpellTarget(g,w,u,rq->spell);
  else screen.result=-1;
  if(screen.result!=SPT_VALID){
    if(g->outcome[r]!=REQUEST_OUTCOME_STORED)
      request_outcome(g,r,REQUEST_OUTCOME_REFUSED,screen.site,stage,w,1);
    return 0;
  }
  if(!overland_effect(g,rq->spell,w,u,rq->cause))HALT("run_overland_request: the effect stored nothing.");
  request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,w,1);
  return 1;
}

// One run of request `r` as a combat cast from the stage `stage`: `SpellInvalidConditions` (its
// combat arm) and `ValidCombatSpellTarget` judge it for its caster, and an admitted cast's effect
// is `CombatSpellEffect`'s. The cast is the human's on the target's square: `@Vars@Caster` is the
// caster's player (CLAUDE.md, *Rulings*: the screens take the caster's side's player in place of
// the 0 the human's cast passes), the screen is called on the unit's combat square, and the target
// unit is the one there, as the targeting handler stores it (`SetSpellTargetUnit(CombatUnitOntile(
// tx, ty))`, $006D755C, F853.evidence.md T2). A result of 0 or more admits the target. Returns
// whether the cast stored its effect.
static int run_combat_request(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  int64_t u=request_target(in,rq);
  int64_t w=request_caster(in,rq);
  PUT_STATED(&g->Vars,Caster,w,CAUSE_CONVENTION,"convention:a request's caster is its side's player");
  const int64_t x=base_unit(g,u)->cox,y=base_unit(g,u)->coy;
  ScreenResult screen=SpellInvalidConditions(g,rq->spell,w);
  if(screen.result)screen=ValidCombatSpellTarget(g,rq->spell,x,y);
  else screen.result=-1;
  if(screen.result>=0){
    PUT_STATED(&g->Vars,SpellTargetUnit,CombatUnitOnTile(g,x,y),CAUSE_CONVENTION,
      "convention:a request's target is the unit on the card's unit's square");
    const int64_t refused=combat_effect(g,rq->spell,rq->cause,rq->drawn);
    if(!refused){
      request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,w,0);
      return 1;
    }
    screen.site=refused;
  }
  if(g->outcome[r]!=REQUEST_OUTCOME_STORED)
    request_outcome(g,r,REQUEST_OUTCOME_REFUSED,screen.site,stage,w,0);
  return 0;
}

// Whether request `r` is cast overland: a spell that can be cast overland is modelled as an
// overland cast, and one that cannot as a combat cast (CLAUDE.md, *Rulings*), except where the card
// states it cast in combat (`combat`: CoM2 Discipline's card states the layer, CLAUDE.md,
// *Rulings*). The Undead marker is no cast, and a marked global is a combat enchantment.
static int request_is_overland(const CasterRequest *rq){
  return !rq->undead_marker&&rq->side!=-1&&!rq->combat&&IsOverlandSpell(rq->spell);
}
// Whether request `r` is a conversion of the combat stage, Raise Dead or Animate Dead (CLAUDE.md,
// *Rulings*).
static int request_is_return(const CasterRequest *rq){
  return rq->conversion&&(rq->spell==0x89||rq->spell==0xC3);
}

// One overland stage: each overland request that is no conversion, once, in the request list's
// order.
static void run_overland_stage(CasterEngineState *g,const CasterPreparation *in,int stage){
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(rq->conversion||!request_is_overland(rq))continue;
    run_overland_request(g,in,r,stage);
  }
}

// The overland stages (CLAUDE.md, *Rulings*: marked effects are admitted in stages): the overland
// requests run once before any conversion, then each marked overland conversion in the request
// list's order, which is CoM2's declared conversion order, each followed, where admitted, by every
// overland request once more. A marked conversion runs once, in the stage after the conversions
// admitted before it, and is flagged in `outcome_admitted` where admitted. Returns the number of
// conversions admitted.
static int run_overland_stages(CasterEngineState *g,const CasterPreparation *in){
  int stage=0;
  run_overland_stage(g,in,stage);
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(!rq->conversion||request_is_return(rq))continue;
    int admitted;
    if(rq->undead_marker)admitted=undead_marker(g,in,r,stage);
    else if(request_is_overland(rq))admitted=run_overland_request(g,in,r,stage);
    else HALT("run_overland_stages: an overland conversion is a combat cast.");
    if(admitted){
      g->outcome_admitted[r]=1;
      run_overland_stage(g,in,++stage);
    }
  }
  return stage;
}

// The combat stage, from the stage `stage` the overland stages reached: its conversions, Raise
// Dead and Animate Dead, first, then each combat request once in the request list's order, the
// curses, whose rows are last, last (CLAUDE.md, *Rulings*). What a return leaves for the requests
// after it, a request for a spell that can be cast in combat run again as a combat cast and the
// overland requests not run again (CLAUDE.md, *Rulings*), is the return's port (`combat_return`).
static void run_combat_stage(CasterEngineState *g,const CasterPreparation *in,int stage){
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(!request_is_return(rq))continue;
    if(combat_return(g,in,r,stage))g->outcome_admitted[r]=1;
  }
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(rq->conversion||request_is_overland(rq))continue;
    run_combat_request(g,in,r,stage);
  }
}
