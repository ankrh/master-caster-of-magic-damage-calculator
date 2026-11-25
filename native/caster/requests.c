// The request runner: a card's marked requests (CasterRequest, Calculator/caster_abi.js), in the
// request list's order (COM2_REQUESTS, Calculator/control_tables.js), run in the stages CLAUDE.md's
// *Rulings* state (marked effects are admitted in stages). Each request is its caster's cast:
// `SpellInvalidConditions`, then the target screen, then the routine that applies the effect
// (CLAUDE.md, *Rulings*: in CoM2 a request's admission runs the human's cast; *Architecture*: an
// effect is applied by calling the routine the engine applies it with, followed by its caller's
// continuation). The screens are native/caster/spelltargeting.c's. The overland effect is
// `SpellEffect` (native/caster/spelleffect.c) and the combat effect `CombatSpellEffect`
// (native/caster/combat_spells.c), each of which halts at every arm it does not port. The Undead
// marker and Animated earlier are no casts: each is a stage the Rulings state (`undead_marker`,
// `animated_earlier`). The combat-stage returns, Raise Dead and Animate Dead, kill the card's unit
// and return it (`combat_return`); Warlord's other combat-stage conversion, Revenant, is a combat
// cast. A Combat Summoned card's unit is made by its summon, a combat
// cast (`combat_summon`). The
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

// Whether request `rq` is a marked global: side -1 for one card A's side casts, -2 for one card
// B's side casts. A global addresses the whole battlefield, or a whole army, and no unit.
static int request_is_global(const CasterRequest *rq){
  return rq->side<0;
}

// The unit a request targets: the card's own (CLAUDE.md, *Rulings*: the target is on the side the
// spell addresses, and each card is prepared independently, so a request names the card's own
// side). A marked global targets none.
static int64_t request_target(const CasterPreparation *in,const CasterRequest *rq){
  if(request_is_global(rq)||rq->side!=in->card)
    HALT("request_target: the request names no unit of the translation.");
  return (int64_t)in->card+1;
}

// The player who casts the request: the targeted side's player for a beneficial spell, the other
// side's for a curse (CLAUDE.md, *Rulings*: the caster's side). A card's side is the player its
// index names (Calculator/caster_translate.js, conventions). A marked global is cast by the side
// it names: the globals frame's Darkness and Warp Reality are stored for card A's side (CLAUDE.md,
// *Rulings*), so player 0 casts them, and its Blur is the tactical defender's army's, card B's
// side's, so player 1 casts it. A Warlord card's True Light and Eye of Heaven are its card's
// side's (CLAUDE.md, *Rulings*), stated as the global of that side (CASTER_SIDE_GLOBAL_SIDES,
// Calculator/caster_translate.js).
static int64_t request_caster(const CasterPreparation *in,const CasterRequest *rq){
  if(rq->side==-1)return 0;
  if(rq->side==-2)return 1;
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
// ($005BEF4F, F853.3.evidence.md), which is not ported. Its stores name the request's `cause`, and
// its random draw's outcome is the request's `drawn`. Returns whether it stored the effect: `SpellEffect`
// halts at every arm it does not port.
static int overland_effect(CasterEngineState *g,int64_t sp,int64_t w,int64_t u,int32_t cause,
                           int64_t drawn){
  PUT_STATED(&g->Vars,SpellTargetUnit,u,CAUSE_CONVENTION,
    "convention:a request's target is the card's unit");
  PUT_STATED(&g->Vars,SpellHadEffect,0,CAUSE_CONVENTION,
    "convention:a request's cast starts as InitializeSpellCasting leaves it");
  SpellEffect(g,sp,w,cause,drawn);
  return 1;
}

// The refusal of the outcome request `rq` states of its spell's random draw on unit `u` (CLAUDE.md,
// *Rulings*: an outcome the engine's draw can never produce for the unit is refused, as the
// engine's own redraw would refuse it): the address of the effect routine's test that makes it
// draw again, 0 where the draw stands or the request states none (`drawn` 0). Chaos Channels' draw is
// `ChaosChannelsEffect`'s (native/caster/spells.c), whose test reads only the unit's persistent
// record, which the cast does not write before it.
static int64_t stated_draw_refusal(CasterEngineState *g,const CasterRequest *rq,int64_t u){
  if(!rq->drawn)return 0;
  if(rq->spell!=SP_CHAOS_CHANNELS)HALT("stated_draw_refusal: the request states a draw of a spell "
    "whose overland effect makes none.");
  const int64_t i=ChaosChannelsDrawOf(rq->drawn);
  if(i<0)HALT("stated_draw_refusal: no draw of Chaos Channels stores the request's outcome.");
  return ChaosChannelsDrawRefusal(g,u,i);
}

// The effect of a combat request admitted on its target `SpellTargetUnit`: the cast's start,
// `InitializeCombatSpellcasting` (native/caster/combat_spells.c), then
// `@Spells@CombatSpellEffect(sp)`, which the cast's animation runs once the cast has started
// (F250.4.modern.evidence.md: the completed animation runs it with `SpellBeingCast`). Its stores
// name the request's `cause`, and a random outcome is the request's `drawn`; `offcard`, an
// off-card unit of `@Vars@Caster`'s player casts it (a Warlord `Disabled` spell, CLAUDE.md,
// *Rulings*). Returns 0 where the effect ran, else the address of the refusal that skipped it.
static int64_t combat_effect(CasterEngineState *g,int64_t sp,int32_t cause,int64_t drawn,
                             int offcard){
  InitializeCombatSpellcasting(g,sp,offcard?OFFCARD_UNSTATED_TYPE:0,cause);
  return CombatSpellEffect(g,sp,cause,drawn,offcard);
}

// Whether a summon created the card's unit during the combat, the Combat Summoned control's
// (CLAUDE.md, *Rulings*).
static int card_summoned_in_combat(const CasterPreparation *in){
  return in->summon!=0;
}

// The square a placement the player `w` casts targets, a summon's or a return's: the first of the
// squares of its side, those `ValidCombatSpellTarget`'s arm 2 does not refuse as the wrong half
// ($0053C907..$0053C92B), x outer and y inner, that the screen admits for the spell `sp`
// (conventions; CLAUDE.md, *Rulings*: the square a return's caster clicks is one the screen's
// no-unit arm admits on the caster's half), stored in `SpellTargetX` and `SpellTargetY`. Returns
// 0 where it stored one, else the address of the last refusal.
static int64_t placement_square(CasterEngineState *g,int64_t sp,int64_t w){
  int64_t site=0;
  for(int64_t x=1;x<=29;x++){
    if((g->Vars.Defender==w&&x>11)||(g->Vars.Attacker==w&&x<13))continue;
    for(int64_t y=1;y<=29;y++){
      if(!Isvalidcombattile(x,y))continue;
      const ScreenResult screen=ValidCombatSpellTarget(g,sp,x,y);
      if(screen.result<0){
        site=screen.site;
        continue;
      }
      PUT_STATED(&g->Vars,SpellTargetX,x,CAUSE_CONVENTION,
        "convention:a placement targets the first square of its side the screen admits");
      PUT_STATED(&g->Vars,SpellTargetY,y,CAUSE_CONVENTION,
        "convention:a placement targets the first square of its side the screen admits");
      return 0;
    }
  }
  if(!site)HALT("placement_square: its side has no square.");
  return site;
}

// The card's summon, which creates its unit (CLAUDE.md, *Rulings*: a card marked Combat Summoned
// states the unit as the combat summon makes it, created by the summon during the combat): its
// side's cast of the spell `in->summon`, the human's combat cast, judged for its caster as a
// request is: `SpellInvalidConditions`, then `ValidCombatSpellTarget` on the square it targets
// (placement_square); then `InitializeCombatSpellcasting`, which makes the summon
// (F856.5.evidence.md). Its caster is the card's side's player, or the off-card unit of that
// player whose type `summon_caster` states: a Demon Lord for the Lesser Demon control, or in
// Warlord a Mechaniacs unit for Construct Catapult (CLAUDE.md, *Rulings*), whose admission is that
// unit's cast, its mana test (C1b) taken as passing, as run_combat_request's of a `Disabled` spell
// is. Where the screens admit no square, the summon cannot be cast (CLAUDE.md, *Rulings*: a summon
// the combat spellbook refuses on every square of its side is an invalid matchup): the unit is not
// made, and `summon_site` names the last refusal. Returns whether the summon made the unit.
static int combat_summon(CasterEngineState *g,const CasterPreparation *in){
  const int64_t sp=in->summon,w=in->card;
  PUT_STATED(&g->Vars,Caster,w,CAUSE_CONVENTION,"convention:a summon's caster is its side's player");
  ScreenResult screen=SpellInvalidConditions(g,sp,w);
  if(!screen.result){
    g->summon_site=(uint32_t)screen.site;
    return 0;
  }
#if BUILD == WARLORD
  // In Warlord the square the summon targets is of the kind the card states (CLAUDE.md, *Rulings*:
  // the Warlord terrain Ruling): for Earth Elemental, the square its summon targeted; for any
  // other summon, its unit's square, on which the unit stands at its creation's recalculation
  // (`CombatSummonUnit`, $005CC061), with no store of the map between.
  g->placement_kind=sp==CAS_SEARTHELEMENTAL?g->summon_square_kind:g->square_kind[w];
#endif
  g->summon_site=(uint32_t)placement_square(g,sp,w);
#if BUILD == WARLORD
  g->placement_kind=0;
#endif
  if(g->summon_site)return 0;
  InitializeCombatSpellcasting(g,sp,in->summon_caster,CAUSE_COMBAT_SUMMON);
  return 1;
}

static int run_overland_request(CasterEngineState *g,const CasterPreparation *in,int r,int stage);

// The engine state the overland stages start from, the card's unit as the translation states it
// before any request (run_overland_stages), and a trial built from it (raising_refusal).
static CasterEngineState stages_start,raising_trial;

// The raising's refusal of unit `u` on its record at the stage of the conversion request `r`,
// without the card's requests that are not conversions (CLAUDE.md, *Rulings*: the CoM2 Undead
// marker): the address of `Combatend`'s first test, in its order, that refuses the unit, 0 where
// the raising takes it (F867.evidence.md T3: calculated not Non-Corporeal, not Death Immune and not
// Magic Immune, ..., not a hero; the Black Sleep test and the casting-skill test are taken as
// passed). The record is the one the stages start from, with a Werewolves card's conversion
// (werewolf_conversion) and each conversion admitted before `r` cast on it again, and
// recalculated, as every unit is between one stage's casts and the next's; the trial leaves the
// engine state and its trace as they were.
static void werewolf_conversion(CasterEngineState *g,const CasterPreparation *in);
static int64_t raising_refusal(CasterEngineState *g,const CasterPreparation *in,int r,int64_t u){
  raising_trial=stages_start;
  CasterEngineState *t=&raising_trial;
  int32_t mark=trace_mark();
  if(in->werewolf)werewolf_conversion(t,in);
  for(int k=0;k<r;k++){
    if(!g->outcome_admitted[k])continue;
    const CasterRequest *rq=&in->requests[k];
    if(rq->undead_marker||rq->animated_earlier)
      HALT("raising_refusal: a stage that states a raised unit precedes another.");
    if(!run_overland_request(t,in,k,0))
      HALT("raising_refusal: a conversion the stages admitted is refused without the other "
        "requests.");
  }
  RecalculateUnit(t,u);
  const Rec_Units *c=calc_unit(t,u);
  int64_t site=0;
  if(c->noncorporeal)site=0x005B64F9;                           // $005B64F9
  else if(c->deathimmunity)site=0x005B652B;                     // $005B652B
  else if(c->magicimmunity)site=0x005B655D;                     // $005B655D
  else if(c->ishero)site=0x005B6657;                            // $005B6657
  trace_rewind(mark);
  return site;
}

// A stage that states a raised or animated unit (undead_marker, animated_earlier): its outcome at
// request `r` from the stage `stage`, refused at `site` or, with `site` 0, stored. It is no cast,
// so it has no caster. Returns whether it stored.
static int stated_stage_outcome(CasterEngineState *g,int r,int64_t site,int stage){
  if(site){
    request_outcome(g,r,REQUEST_OUTCOME_REFUSED,site,stage,-1,1);
    return 0;
  }
  request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,-1,1);
  return 1;
}

// The card's unit is the one a city or `NewUnit` made overland (native/caster/prepare.c): these
// stages do not run on a Combat Summoned card's unit, which the combat stage refuses them
// (run_half_turn).
static void stated_stage_unit_check(CasterEngineState *g,int64_t u){
  if(base_unit(g,u)->combatsummoned)
    HALT("A stage that states a raised or animated unit meets a combat-summoned unit.");
}

// The Undead marker's stage (CLAUDE.md, *Rulings*: the CoM2 Undead marker): a unit `Combatend`
// raised as Undead after an earlier combat. It is admitted on a unit that is not a hero and not
// Combat Summoned whose record at the marker's stage, without the card's requests that are not
// conversions, the raising takes (raising_refusal). An admitted stage makes the raising's stores of
// base `EncUndead` and Death Immunity ($005B6718, $005B6744, F867.evidence.md), with the marker's
// cause, and the unit is recalculated, as every unit is before the next stage's casts. Returns
// whether it admitted the unit.
static int undead_marker(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  int64_t u=request_target(in,rq);
  stated_stage_unit_check(g,u);
  if(!stated_stage_outcome(g,r,raising_refusal(g,in,r,u),stage))return 0;
  Rec_BaseUnits *b=base_unit(g,u);
  PUT_STATED_AT(b,EnchantmentFlags,ENC_UNDEAD-1,1,rq->cause,
    "ruling:the Undead marker's stage makes the raising's EncUndead store ($005B6718)");
  PUT_STATED(b,deathimmunity,1,rq->cause,
    "ruling:the Undead marker's stage makes the raising's Death Immunity store ($005B6744)");
  RecalculateUnit(g,u);
  return 1;
}

// Animated earlier's stage (CLAUDE.md, *Rulings*: the CoM2 Animated earlier control), a unit an
// earlier combat animated, which survived it, in the way the request states:
// - Necromancy (1): Necromancy animated the unit at that combat's end and the raising copied it to
//   the card's side. It is admitted on a unit that Necromancy's pass admits, one not a hero
//   ($005B5A11, the budget taken as having sufficed), and that the raising takes at this stage
//   (raising_refusal). An admitted stage makes the copy's stores of base `EncAnimated`, `EncUndead`
//   and Death Immunity ($005B5B2D, $005B6718, $005B6744, F867.evidence.md).
// - Animate Dead (2): the card's side returned the unit with Animate Dead in that combat. It is
//   admitted where `GetReviveTargets` admits a unit (revive_candidate_refusal,
//   native/caster/spelltargeting.c), on its record at this stage. An admitted stage makes the
//   return's persistent stores, overland `EncAnimated` and `EncUndead` ($005CD41B, $005CD44B,
//   F856.1.evidence.md).
// The stores name the control's cause, and the unit is then recalculated, as every unit is before
// the next stage's casts. Returns whether it admitted the unit.
static int animated_earlier(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  int64_t u=request_target(in,rq);
  stated_stage_unit_check(g,u);
  Rec_BaseUnits *b=base_unit(g,u);
  if(rq->animated_earlier==1){
    int64_t site=b->ishero?0x005B5A11:raising_refusal(g,in,r,u);
    if(!stated_stage_outcome(g,r,site,stage))return 0;
    PUT_STATED_AT(b,EnchantmentFlags,ENC_ANIMATED-1,1,rq->cause,
      "ruling:Animated earlier's Necromancy stage makes Necromancy's EncAnimated store "
      "($005B5B2D)");
    PUT_STATED_AT(b,EnchantmentFlags,ENC_UNDEAD-1,1,rq->cause,
      "ruling:Animated earlier's Necromancy stage makes the raising's EncUndead store ($005B6718)");
    PUT_STATED(b,deathimmunity,1,rq->cause,
      "ruling:Animated earlier's Necromancy stage makes the raising's Death Immunity store "
      "($005B6744)");
  } else if(rq->animated_earlier==2){
    if(!stated_stage_outcome(g,r,revive_candidate_refusal(g,u,0,0xC3),stage))return 0;
    PUT_STATED_AT(b,OverlandEnchantmentFlags,ENC_ANIMATED-1,1,rq->cause,
      "ruling:Animated earlier's Animate Dead stage makes the return's EncAnimated store "
      "($005CD41B)");
    PUT_STATED_AT(b,OverlandEnchantmentFlags,ENC_UNDEAD-1,1,rq->cause,
      "ruling:Animated earlier's Animate Dead stage makes the return's EncUndead store "
      "($005CD44B)");
  } else HALT("animated_earlier: the request states no way of Animated earlier.");
  RecalculateUnit(g,u);
  return 1;
}

// The engine state a return starts from (combat_return).
static CasterEngineState return_start;

// A combat-stage conversion, request `r`, Raise Dead or Animate Dead, from the stage `stage`
// (CLAUDE.md, *Rulings*: in CoM2 such a card states a unit of its own side killed by regular
// damage through `Dealdamage` in this combat after the combat-start passes, and returned by that
// spell cast by its own side). A unit taking part in the combat is killed by its remaining hit
// points (`TotalHpLeft`) as regular damage, `Dealdamage(u, hp, 0, 0, False)`, followed by the
// `RecalculateUnits(True, -1, -1, -1)` each damage dealer's path makes before the next input (an
// attack's close, $005B3599, $005B3E4F). The return is then its side's cast, the human's combat
// cast judged for its caster: `SpellInvalidConditions`, whose test of a unit the spell can return
// reads `GetReviveTargets` (C7, C8); `ValidCombatSpellTarget` on the square it targets
// (placement_square); the player's unit list picks the card's unit (CLAUDE.md, *Rulings*), stored
// in `SpellTargetUnit`; and `InitializeCombatSpellcasting`, whose case for the spell returns it
// (D36.evidence.md, F856.1.evidence.md). A refused return states nothing: the engine state and its
// trace are as they were before the kill, and the outcome names the refusal; where the screen
// refuses for an empty list, which the card's unit alone could fill, the refusal named is the
// list's test that refuses the unit (revive_listing_refusal). Returns whether the return stored.
static int combat_return(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  const int64_t u=request_target(in,rq),w=request_caster(in,rq);
  return_start=*g;
  const int32_t mark=trace_mark();
  if(base_unit(g,u)->incombat&&!base_unit(g,u)->dead){
    dealdamage_on_unit(g,u,TotalHpLeft(g,u),0,0,rq->cause);
    RecalculateUnits(g,1,-1,-1,-1);
  }
  PUT_STATED(&g->Vars,Caster,w,CAUSE_CONVENTION,"convention:a request's caster is its side's player");
  ScreenResult screen=SpellInvalidConditions(g,rq->spell,w);
#if BUILD == WARLORD
  // In Warlord the square the return targets is of the kind the card states (CLAUDE.md,
  // *Rulings*: the Warlord terrain Ruling): the unit stands on it from the return to the click.
  g->placement_kind=g->square_kind[in->card];
#endif
  if(screen.result)screen.site=placement_square(g,rq->spell,w);
  else if(screen.site==0x0065936D||screen.site==0x0065939A){
    screen.site=revive_listing_refusal(g,u,w,rq->spell);
    if(!screen.site)HALT("combat_return: the unit list is empty, and the card's unit is listed.");
  }
#if BUILD == WARLORD
  g->placement_kind=0;
#endif
  if(!screen.result||screen.site){
    *g=return_start;
    trace_rewind(mark);
    request_outcome(g,r,REQUEST_OUTCOME_REFUSED,screen.site,stage,w,0);
    return 0;
  }
  if(revive_listing_refusal(g,u,w,rq->spell))
    HALT("combat_return: the screens admit a return the card's unit is not listed for.");
  PUT_STATED(&g->Vars,SpellTargetUnit,u,CAUSE_RULING,
    "ruling:the return's unit list picks the card's unit");
  InitializeCombatSpellcasting(g,rq->spell,0,rq->cause);
  request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,w,0);
  return 1;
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
  if(screen.result==SPT_VALID){
    int64_t site=stated_draw_refusal(g,rq,u);
    if(site)screen=(ScreenResult){-1,site};
  }
  if(screen.result!=SPT_VALID){
    if(g->outcome[r]!=REQUEST_OUTCOME_STORED)
      request_outcome(g,r,REQUEST_OUTCOME_REFUSED,screen.site,stage,w,1);
    return 0;
  }
  if(!overland_effect(g,rq->spell,w,u,rq->cause,rq->drawn))
    HALT("run_overland_request: the effect stored nothing.");
  request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,w,1);
  return 1;
}

// One run of request `r` as a combat cast from the stage `stage`: `SpellInvalidConditions` (its
// combat arm) and `ValidCombatSpellTarget` judge it for its caster, and an admitted cast's effect
// is `CombatSpellEffect`'s. The cast is the human's on the target's square: `@Vars@Caster` is the
// caster's player (CLAUDE.md, *Rulings*: the screens take the caster's side's player in place of
// the 0 the human's cast passes), the screen is called on the unit's combat square, and the target
// unit is the one there, as the targeting handler stores it (`SetSpellTargetUnit(CombatUnitOntile(
// tx, ty))`, $006D755C, F853.evidence.md T2). A result of 0 or more admits the target. An
// untargeted spell (UntargetedCombatGlobal, native/caster/spelltargeting.c) has no target screen:
// `ProcessUI` hands it to `CastSpell` directly ($006E05FB..$006E0613, F459.8.evidence.md), so
// `SpellInvalidConditions` alone judges it, and the cast names no unit: `SpellTargetUnit` is stated
// -1, which `CombatSpellEffect` reads only through `GetSpellSaveModifier`'s unit terms, gated on a
// positive unit. Returns whether the cast stored its effect.
#define SP_WEB 5
// The Webbed control's destroyed web: Web landed on the unit and its web was destroyed since, so
// only its remnants remain (user, 2026-10-06 and 2026-11-08), the combat-layer `EncWeb` that
// `CombatSpellEffect` stored ($005CA18B), which nothing clears. Web [5] is the Webbed control's
// spell alone (COM2_REQUESTS, Calculator/control_tables.js). The game breaks a web in
// `CombatEndTurn`'s burn of the other side's webs ($005BC48A..$005BC5D2), and that call's
// `RecalculateUnits(True, -1, -1, -1)` ($005BC9DA) carries it to the calculated record. The rounds
// before the click are not simulated (CLAUDE.md, *Rulings*), so this states what the burn leaves:
// `webleft` 0. Every read of it tests `webleft > 0` (`Immobile`, $005951D4; `CombatEndTurn`,
// $005BC0CA, $005BC48A; the Web screen, $0053E5EE), so any web left at or below 0 reads alike.
static void state_destroyed_web(CasterEngineState *g,int32_t cause){
  const int64_t u=g->Vars.SpellTargetUnit;
  PUT_STATED(base_unit(g,u),webleft,0,cause,
    "control:Webbed (the web was destroyed in an earlier round)");
  RecalculateUnits(g,1,-1,-1,-1);                               // $005BC9DA
}

// A Buried control's Cracks Call [11] (CLAUDE.md, *Rulings*: the CoM2 Buried control): the unit
// cannot move from the cast to the click, so the cast targets the square it stands on at the
// click, a square of its card's City position (city_position_stand, native/caster/
// combat_start.c), and its target screen and `destroywall` read that square. A cast that would
// damage an intact wall segment there, where `CracksCallDestroyWall` is positive ($005CB724,
// $005CB738), is refused: City walls states the walls at the click, and a segment the cast broke
// is stated by City walls Damaged.
#define SP_CRACKS_CALL 11
#define SITE_BURY_INTACT_WALL 0xCA500010u

#if BUILD == WARLORD
// Warlord's Conjuring Pact, `spells.ini` [343], and its refusal on a Fantastic unit (user,
// 2026-11-20; `Reference docs/Warlord control set.md`, D9): on a unit `FANTASTIC(U)` holds for,
// `UnitCalcPre.CAS!NOCONJURERINGPACT!-7 "IF FANTASTIC(U) THEN {"` stores combat-layer Creature
// Binding, which moves the unit to the other side, and the cards state a side by where the unit is
// placed (CLAUDE.md, *Purpose and scope*). Where the cast's own recalculation stores it, the cast
// is taken back and the request refused at that test (SITE_CONJURING_PACT_FANTASTIC).
#define SP_CONJURING_PACT 343
#define SITE_CONJURING_PACT_FANTASTIC 0xCA500003u
// The engine state before a Conjuring Pact cast (run_combat_request).
static CasterEngineState conjuring_pact_start;
// At the preparation's end: a Creature Binding the block stored after the cast, on a unit that
// became Fantastic later, is a side change the cards do not state; the card is unsupported.
static void conjuring_pact_binding_check(CasterEngineState *g,int64_t u){
  if(base_unit(g,u)->CombatEnchantmentFlags[CAS_ENCCREATUREBINDING-1])
    SUPPORT_GAP("UnitCalcPre.CAS's Conjuring Pact block stores Creature Binding on a unit that "
      "became Fantastic after the cast, which moves it to the other side.");
}

// Warlord's statements (CasterRequest's `statement`; WARLORD_REQUEST_ROWS,
// Calculator/control_tables.js): a state the other side left on the card's unit before the click,
// by a draw whose damage is the card's Damage Taken (`Reference docs/Warlord control set.md`, D8).
// A statement is no cast: it is made where the request list puts it, among the curses that make
// no resistance roll in the half-turn of the other side's curses on the unit (run_half_turn), the
// last in which the other side acts on it before the click. It is refused where the draw's own
// tests, on the record there, skip the unit; else it makes the draw's stores, with the control's
// cause, and the units are recalculated, as `CombatEndTurn` ($005BBF62) and a cast's tail
// ($005CBBDC) recalculate them after the draws they make.
#define STATEMENT_FROZEN 1
#define STATEMENT_TRAPPED 2
#define STATEMENT_BURIED 3
#define SITE_STATEMENT_NOT_IN_COMBAT 0xCA500004u
#define SITE_FROZEN_COLD_IMMUNE 0xCA500005u
#define SITE_FROZEN_NONCORPOREAL 0xCA500006u
#define SITE_FROZEN_IMMOLATION 0xCA500007u
#define SITE_TRAP_FLYING 0xCA500008u
#define SITE_TRAP_NONCORPOREAL 0xCA500009u
#define SITE_TRAP_INSTALLER 0xCA50000Au
#define SITE_TRAP_TYPE 0xCA50000Bu
#define SITE_TRAP_NO_DAMAGE 0xCA50000Cu
#define SITE_BURY_NO_DEFENSE 0xCA50000Eu

// Frozen's refusal of unit `u` (CLAUDE.md, *Rulings*: the Warlord Frozen control): no freeze
// reaches a unit that is Cold Immune, Non-Corporeal or under Immolation at the click, as the
// draws' own tests read them (Freezing Rain's,
// `CombatEndTurn.CAS~"IF (GETSTAT(U,AColdImmunity,0)>0) THEN { GOTO"` and
// `CombatEndTurn.CAS~"(GETENCHANTMENTFLAG(U,EncImmolation,0)=0) THEN {"`).
// 0 where none refuses it.
static int64_t frozen_refusal(CasterEngineState *g,int64_t u){
  if(script_GETSTAT(g,u,CAS_ACOLDIMMUNITY,0)>0)return SITE_FROZEN_COLD_IMMUNE;
  if(script_GETSTAT(g,u,CAS_ANONCORPOREAL,0)!=0)return SITE_FROZEN_NONCORPOREAL;
  if(script_GETENCHANTMENTFLAG(g,u,CAS_ENCIMMOLATION,0)!=0)return SITE_FROZEN_IMMOLATION;
  return 0;
}

// Trapped's refusal of unit `u`: the trap square's tests at the end of the unit's half-turn
// (`CombatEndTurn.CAS!NOTFAIRYMAZE!` to `CombatEndTurn.CAS!NOTTRAPTILE!`): a flying or
// Non-Corporeal unit, an Install Trap caster (`SpellAbility` 283) and the types 8, 16, 135 and 210
// are skipped, and the trap stores Trapped only after a draw that leaves damage: `ATTACK` rolls, 5
// times the unit's `SCombatMaxMoves` and at least 10, each a hit where `RND(100)`, 0..99
// (F929.evidence.md T1: `RND(n)` is 0..n-1), is below 61, then up to `SDefense` blocks, each where
// a roll is below its `SToDefend` + 1. No draw leaves damage where every hit can be blocked and
// every block roll blocks: `SDefense` at least `ATTACK` and `SToDefend` at least 99. The square is
// a trap the other side laid where the unit stands, the kind its card states raised by 12 or 24
// (`COSpell.CAS~"GETTERRAIN(CBX,CBY,0)+12);"`, `COSpell.CAS~"GETTERRAIN(CBX,CBY,0)+24);"`), which
// the draw lowers back; every stated kind is 1 or more, so it is a trap square either way.
// 0 where no test refuses it.
static int64_t trapped_refusal(CasterEngineState *g,int64_t u){
  if(script_GETSTAT(g,u,CAS_AFLYING,0)>0)return SITE_TRAP_FLYING;
  if(script_GETSTAT(g,u,CAS_ANONCORPOREAL,0)>0)return SITE_TRAP_NONCORPOREAL;
  if(script_GETSTAT(g,u,CAS_SSPELLABILITY,0)==283)return SITE_TRAP_INSTALLER;
  const int64_t type=script_GETSTAT(g,u,CAS_STYPEID,1);
  if(type==8||type==16||type==135||type==210)return SITE_TRAP_TYPE;
  const int64_t attack=Max(10,5*script_GETSTAT(g,u,CAS_SCOMBATMAXMOVES,0));
  if(script_GETSTAT(g,u,CAS_SDEFENSE,0)>=attack&&script_GETSTAT(g,u,CAS_STODEFEND,0)>=99)
    return SITE_TRAP_NO_DAMAGE;
  return 0;
}

// Buried's refusal of unit `u` by the player `w`'s Cracks Call [11], whose draw buries it: the
// cast's screens, `SpellInvalidConditions` and `ValidCombatSpellTarget` on the unit's square
// (CLAUDE.md, *Rulings*: a request's admission runs the human's cast, for its caster's side), then
// `SpellCracksCall.CAS`'s tests: a unit that merges, flies or is Non-Corporeal is skipped
// (`SpellCracksCall.CAS~"IF (GETSTAT(U,AMERGING,ACURR))"`), and the draw buries only where
// `RANDOMA=RND(101)`, 0..100, falls below 4 times the unit's `SDEFENSE`
// (`SpellCracksCall.CAS~"IF (RANDOMA<BURIED) THEN"`), which no face does below a defense of 1.
// 0 where nothing refuses it.
static int64_t buried_refusal(CasterEngineState *g,int64_t u,int64_t w){
  PUT_STATED(&g->Vars,Caster,w,CAUSE_CONVENTION,
    "convention:a request's caster is its side's player");
  ScreenResult screen=SpellInvalidConditions(g,SP_CRACKS_CALL,w);
  if(!screen.result)return screen.site;
  screen=ValidCombatSpellTarget(g,SP_CRACKS_CALL,base_unit(g,u)->cox,base_unit(g,u)->coy);
  if(screen.result<0)return screen.site;
  if(script_GETSTAT(g,u,CAS_AMERGING,0)||script_GETSTAT(g,u,CAS_AFLYING,0)
     ||script_GETSTAT(g,u,CAS_ANONCORPOREAL,0))return SITE_BURY_SKIPPED;
  if(4*script_GETSTAT(g,u,CAS_SDEFENSE,0)<=0)return SITE_BURY_NO_DEFENSE;
  return 0;
}

// The statement of request `r` from the stage `stage` on the card's unit, as the comment above
// says: Frozen's store is Freezing Rain's, base `EncFrozen`
// (`CombatEndTurn.CAS~"SETENCHANTMENTFLAG(U,EncFrozen,1,FREEZE);"`), which no `CombatEndTurn`
// before the click clears (its clear, $005BC5FD, is of the combat layer); Trapped's the trap's,
// base `EncTrapped` and `SEnabler` 4
// (`CombatEndTurn.CAS!NOTTRAPTILE!-7 "SETENCHANTMENTFLAG(U,EncTrapped,1,1);"`);
// Buried's Cracks Call's combat-layer base `EncBuried`
// (`SpellCracksCall.CAS~"SETCOMBATENCHANTMENTFLAG(U,EncBuried,ABase,1);"`), after the cast's wall
// store, `destroywall` at its target square, the unit's, where `MODDING.INI`'s
// `CracksCallDestroyWall` is positive ($005CB724, $005CB738, F856.3.evidence.md), which changes
// only an intact segment, state 1 (`Combat.AttackAndWallHelpers.pas`, `destroywall`). Off a wall
// segment, or on a damaged one, it stores nothing. On an intact segment it is a support gap: the
// buried unit has no moves after it (`CombatEndTurn`, $005BC262..$005BC2B6), so it stands at the
// click on the square it was buried on, which the click chooses
// (click_squares, native/caster/click.c) after the preparation. A unit that takes no
// part in the combat is refused. Returns whether it stored.
static int run_statement(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  const int64_t u=request_target(in,rq),w=request_caster(in,rq);
  Rec_BaseUnits *b=base_unit(g,u);
  int64_t site;
  if(!b->incombat)site=SITE_STATEMENT_NOT_IN_COMBAT;
  else if(rq->statement==STATEMENT_FROZEN)site=frozen_refusal(g,u);
  else if(rq->statement==STATEMENT_TRAPPED)site=trapped_refusal(g,u);
  else if(rq->statement==STATEMENT_BURIED)site=buried_refusal(g,u,w);
  else HALT("run_statement: the request states no statement.");
  if(site){
    request_outcome(g,r,REQUEST_OUTCOME_REFUSED,site,stage,-1,0);
    return 0;
  }
  if(rq->statement==STATEMENT_FROZEN)
    PUT_STATED_AT(b,EnchantmentFlags,CAS_ENCFROZEN-1,1,rq->cause,
      "control:Frozen (Freezing Rain's EncFrozen store)");
  else if(rq->statement==STATEMENT_TRAPPED){
    PUT_STATED_AT(b,EnchantmentFlags,CAS_ENCTRAPPED-1,1,rq->cause,
      "control:Trapped (the trap's EncTrapped store)");
    PUT_STATED_AT(b,custom,CAS_SENABLER-100,4,rq->cause,
      "control:Trapped (the trap's SEnabler store)");
  }else{
    if(VAR_CRACKSCALLDESTROYWALL>0&&GetWallState(g,b->cox,b->coy)==1)
      SUPPORT_GAP("Buried on an intact wall segment: Cracks Call's wall store at the square of the "
        "unit it buries, which the click chooses after the preparation, is not modelled.");
    PUT_STATED_AT(b,CombatEnchantmentFlags,CAS_ENCBURIED-1,1,rq->cause,
      "control:Buried (Cracks Call's EncBuried store)");
  }
  RecalculateUnits(g,1,-1,-1,-1);
  request_outcome(g,r,REQUEST_OUTCOME_STORED,0,stage,-1,0);
  return 1;
}

// At the preparation's end: Frozen's refusal is of the record at the click (CLAUDE.md, *Rulings*),
// which run_statement read where the statement was made. Where the two differ, the card is
// unsupported.
static void statements_at_click(CasterEngineState *g,const CasterPreparation *in){
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(rq->statement!=STATEMENT_FROZEN||g->outcome[r]==REQUEST_OUTCOME_NOT_RUN)continue;
    const int64_t u=request_target(in,rq);
    if(!base_unit(g,u)->incombat)continue;
    const int stored=g->outcome[r]==REQUEST_OUTCOME_STORED;
    if(stored!=!frozen_refusal(g,u))
      SUPPORT_GAP("Frozen's refusal at the click differs from its refusal where it was stated.");
  }
}
#endif

static int run_combat_request(CasterEngineState *g,const CasterPreparation *in,int r,int stage){
  const CasterRequest *rq=&in->requests[r];
  int64_t w=request_caster(in,rq);
  // A `Disabled` spell's caster is an off-card unit of the side (CLAUDE.md, *Rulings*), which no
  // record holds: `@Vars@Caster` is stated as its owner's player, which `MainCaster` returns for
  // it, and the cast is made as an off-card unit's (combat_effect). `SpellInvalidConditions`' test
  // of such a caster is C1b, its mana test, taken as passing (the Ruling), as the wizard's C1a is.
  PUT_STATED(&g->Vars,Caster,w,CAUSE_CONVENTION,"convention:a request's caster is its side's player");
  ScreenResult screen=SpellInvalidConditions(g,rq->spell,w);
  if(UntargetedCombatGlobal(rq->spell)){
    if(screen.result)screen.result=0;
    else screen.result=-1;
    if(screen.result>=0)
      PUT_STATED(&g->Vars,SpellTargetUnit,-1,CAUSE_CONVENTION,
        "convention:an untargeted cast names no unit");
  }else{
    const int64_t u=request_target(in,rq);
    if(rq->spell==SP_CRACKS_CALL)city_position_stand(g,u);
    const int64_t x=base_unit(g,u)->cox,y=base_unit(g,u)->coy;
    if(screen.result)screen=ValidCombatSpellTarget(g,rq->spell,x,y);
    else screen.result=-1;
    if(screen.result>=0&&rq->spell==SP_CRACKS_CALL&&VAR_CRACKSCALLDESTROYWALL>0
       &&GetWallState(g,x,y)==1)
      screen=(ScreenResult){-1,SITE_BURY_INTACT_WALL};
    if(screen.result>=0){
      PUT_STATED(&g->Vars,SpellTargetUnit,CombatUnitOnTile(g,x,y),CAUSE_CONVENTION,
        "convention:a request's target is the unit on the card's unit's square");
      PUT_STATED(&g->Vars,SpellTargetX,x,CAUSE_CONVENTION,
        "convention:a request's target square is the card's unit's");
      PUT_STATED(&g->Vars,SpellTargetY,y,CAUSE_CONVENTION,
        "convention:a request's target square is the card's unit's");
    }
  }
  if(screen.result>=0){
#if BUILD == WARLORD
    const int conjuring=rq->spell==SP_CONJURING_PACT;
    const int64_t T=g->Vars.SpellTargetUnit;
    int32_t mark=0;
    uint8_t binding=0;
    if(conjuring){
      conjuring_pact_start=*g;
      mark=trace_mark();
      binding=base_unit(g,T)->CombatEnchantmentFlags[CAS_ENCCREATUREBINDING-1];
    }
#endif
    int64_t refused=combat_effect(g,rq->spell,rq->cause,rq->drawn,rq->unit_cast);
#if BUILD == WARLORD
    if(conjuring&&!refused&&!binding
       &&base_unit(g,T)->CombatEnchantmentFlags[CAS_ENCCREATUREBINDING-1]){
      *g=conjuring_pact_start;
      trace_rewind(mark);
      refused=SITE_CONJURING_PACT_FANTASTIC;
    }
#endif
    if(!refused){
      if(rq->spell==SP_WEB)state_destroyed_web(g,rq->cause);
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
// *Rulings*). The Undead marker, Animated earlier and a Warlord statement (run_statement) are no
// casts, and a marked global is a combat enchantment.
static int request_is_overland(const CasterRequest *rq){
  return !rq->undead_marker&&!rq->animated_earlier&&!rq->statement&&!request_is_global(rq)
    &&!rq->combat&&IsOverlandSpell(rq->spell);
}
// Whether request `r` is a return, Raise Dead or Animate Dead (CLAUDE.md, *Rulings*).
static int request_is_return(const CasterRequest *rq){
  return rq->conversion&&(rq->spell==0x89||rq->spell==0xC3);
}
// Whether request `r` is a conversion of the combat stage (CLAUDE.md, *Rulings*): a conversion that
// is a combat cast, a return or, in Warlord, Revenant.
static int request_is_combat_conversion(const CasterRequest *rq){
  return rq->conversion&&!rq->undead_marker&&!rq->animated_earlier&&!request_is_overland(rq);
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

// The overland enchantment a stored overland request `rq` keeps on the persistent record while it
// is in effect: its spell's (`SpellIDToUnitEnchantment`), or for a Chaos Channels outcome the
// outcome's (`ChaosChannelsEffect`, native/caster/spells.c), as an index into
// `OverlandEnchantmentFlags`.
static int64_t request_overland_flag(const CasterRequest *rq){
  if(rq->spell==SP_CHAOS_CHANNELS){
    if(ChaosChannelsDrawOf(rq->drawn)<0)
      HALT("request_overland_flag: a Chaos Channels request states no outcome.");
    return rq->drawn-1;
  }
  int64_t e=SpellIDToUnitEnchantment(rq->spell);
  if(e<1||e>100)HALT("request_overland_flag: the request's spell stores no unit enchantment.");
  return e-1;
}

// The requests the admitted conversion took out of effect (CLAUDE.md, *Rulings*: a request's
// effect is the one its last admitting stage left): each stored overland request whose enchantment
// the conversion's stage cleared from the overland layer, which held it before the conversion
// (`before`, the layer then); a Warlord script that moved a request's enchantment to the base
// layer (`OLSpell.CAS`) left none there for the conversion to clear, and one that copied it there
// (Chaos Channels' outcome, `OLSpell.CAS!NOTTIMESTOP!`'s block) keeps it in effect on the base
// layer, which the clears do not reach. The clears are the
// `RemoveNormalUniteffects` call of Destiny ($005C4E6B,
// F276-source.evidence.md) and of `WereWolfEffect` ($005C470B, F854.4.evidence.md) clears twelve
// of them. The conversion is the marked request `r` whose spell is `sp`, or, with `r` -1, a
// Werewolves card's conversion (werewolf_conversion). Such a request that is no conversion is no
// longer stored, and the stage after the conversion casts it again; a conversion, which runs once,
// is refused at Destiny's clearing call. A Werewolves card's conversion precedes every marked
// conversion, so none is stored when it clears.
static void requests_out_of_effect(CasterEngineState *g,const CasterPreparation *in,int r,
                                   int64_t sp,const uint8_t *before){
  const Rec_BaseUnits *b=base_unit(g,(int64_t)in->card+1);
  for(int k=0;k<in->request_count;k++){
    const CasterRequest *rq=&in->requests[k];
    if(k==r||g->outcome[k]!=REQUEST_OUTCOME_STORED||!request_is_overland(rq))continue;
    const int64_t e=request_overland_flag(rq);
    if(!before[e]||b->OverlandEnchantmentFlags[e]||b->EnchantmentFlags[e])continue;
    if(sp!=SP_DESTINY&&sp!=SP_LYCANTHROPY)
      HALT("requests_out_of_effect: a conversion other than Destiny or Lycanthropy cleared a "
        "stored request.");
    if(rq->conversion){
      if(sp!=SP_DESTINY||r<0)
        HALT("requests_out_of_effect: a Werewolves card's conversion cleared a conversion.");
      request_outcome(g,k,REQUEST_OUTCOME_REFUSED,0x005C4E6B,g->outcome_stage[r],
        g->outcome_caster[k],1);
    }
    else request_outcome(g,k,REQUEST_OUTCOME_NOT_RUN,0,0,0,0);
  }
}

// The card's unit's persistent overland layer, copied to `out`.
static void overland_layer(CasterEngineState *g,const CasterPreparation *in,uint8_t *out){
  const Rec_BaseUnits *b=base_unit(g,(int64_t)in->card+1);
  for(int k=0;k<100;k++)out[k]=b->OverlandEnchantmentFlags[k];
}

// The card's stated experience on its unit `u`, and its level `UnitEXPToLevel`'s of it
// (CLAUDE.md, *Rulings*: the stored level). On a Werewolves card it is the Werewolf's, stated
// after its conversion (werewolf_conversion; user, 2026-10-28).
static void state_card_experience(CasterEngineState *g,const CasterPreparation *in,int64_t u){
  PUT_STATED(base_unit(g,u),experience,in->experience,CAUSE_CARD,CARD_SOURCE(in->card,"Level"));
  UnitEXPToLevel(g,u);
}

// A Werewolves card's conversion, the conversion of the overland stages it is stated by (user,
// 2026-10-28; CLAUDE.md, *Rulings*: a card that states an already-converted unit had that
// conversion run as such a stage): the Lycanthropy cast that made the unit, by its owner, the
// card's side, on the High Men Spearmen unit the card states (Calculator/caster_translate.js,
// conventions). Its admission is the overland cast's, `SpellInvalidConditions` and
// `ValidUnitSpellTarget`, on the records the first stage's requests left; the Rulings state that
// it admits the unit, so a refusal halts. Its effect is `SpellEffect(173, w)`, whose Lycanthropy
// arm runs `WereWolfEffect` (native/caster/spelleffect.c), and the requests that arm's
// `RemoveNormalUniteffects` cleared are cast again in the stage after it
// (requests_out_of_effect). It precedes the marked conversions, each of which, cast before it,
// would make its admission fail (CLAUDE.md, *Rulings*: such a request is taken as cast after it):
// Destiny makes the persistent record Fantastic ($0059A3E3, refused at $0053DE28), Blood Lust,
// the Undead marker and Animated earlier make the unit Undead ($0053DE66), and a Chaos Channels
// outcome is refused at $0053DEA4..$0053DF20. The card's experience is then stated, the
// Werewolf's (state_card_experience).
static void werewolf_conversion(CasterEngineState *g,const CasterPreparation *in){
  const int64_t u=(int64_t)in->card+1,w=in->card;
  ScreenResult screen=SpellInvalidConditions(g,SP_LYCANTHROPY,w);
  if(screen.result)screen=ValidUnitSpellTarget(g,w,u,SP_LYCANTHROPY);
  else screen.result=-1;
  if(screen.result!=SPT_VALID)
    HALT("werewolf_conversion: Lycanthropy's screens refuse the unit the Werewolves card states.");
  uint8_t before[100];
  overland_layer(g,in,before);
  overland_effect(g,SP_LYCANTHROPY,w,u,CAUSE_LYCANTHROPY,0);
  requests_out_of_effect(g,in,-1,SP_LYCANTHROPY,before);
  state_card_experience(g,in,u);
}

// The overland stages (CLAUDE.md, *Rulings*: marked effects are admitted in stages): the overland
// requests run once before any conversion, then a Werewolves card's conversion
// (werewolf_conversion) and each marked overland conversion in the request list's order, which is
// CoM2's declared conversion order, each followed, where admitted, by every overland request once
// more. A marked conversion runs once, in the stage after the conversions admitted before it, and
// is flagged in `outcome_admitted` where admitted; the requests a conversion took out of effect
// follow requests_out_of_effect. Returns the number of conversions admitted.
static int run_overland_stages(CasterEngineState *g,const CasterPreparation *in){
  int stage=0;
  stages_start=*g;
  run_overland_stage(g,in,stage);
  if(in->werewolf){
    werewolf_conversion(g,in);
    run_overland_stage(g,in,++stage);
  }
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(!rq->conversion||request_is_combat_conversion(rq))continue;
    int admitted;
    uint8_t before[100];
    overland_layer(g,in,before);
    if(rq->undead_marker)admitted=undead_marker(g,in,r,stage);
    else if(rq->animated_earlier)admitted=animated_earlier(g,in,r,stage);
    else admitted=run_overland_request(g,in,r,stage);
    if(admitted){
      g->outcome_admitted[r]=1;
      requests_out_of_effect(g,in,r,rq->spell,before);
      run_overland_stage(g,in,++stage);
    }
  }
  return stage;
}

// The half-turns before the click in which requests are cast (CLAUDE.md, *Rulings*: in CoM2 the
// half-turns are made by `CombatEndTurn`): card A's side's, in which its benefiting combat
// requests, the globals it casts, its combat summon and its returns are cast; card B's side's, in
// which its combat requests are cast; and the click's, card A's side's again, in which its
// combat requests that hinder card B's side are cast.
enum { HALF_TURN_A_EARLIER, HALF_TURN_B, HALF_TURN_CLICK };

// Whether request `rq` hinders the side of the unit it lands on: a curse, cast by the enemy. A
// marked global is a combat enchantment of the globals frame, of the cast-order Ruling's first
// group (CLAUDE.md, *Rulings*).
static int request_hinders(const CasterRequest *rq){
  return !request_is_global(rq)&&!rq->beneficial;
}

// The half-turn request `rq`'s combat cast is made in: card B's side's for one its player casts,
// and for one player 0 casts the click's where it hinders, else card A's side's earlier one.
static int request_half_turn(const CasterPreparation *in,const CasterRequest *rq){
  if(request_caster(in,rq)!=0)return HALF_TURN_B;
  return request_hinders(rq)?HALF_TURN_CLICK:HALF_TURN_A_EARLIER;
}

// The half-turn of the card's own side's casts on its unit: its summon's, its returns' and its
// benefiting requests'.
static int card_half_turn(const CasterPreparation *in){
  return in->card==0?HALF_TURN_A_EARLIER:HALF_TURN_B;
}

// Whether request `rq` is one a stored combat-stage conversion makes run again or refuses
// (requests_after_combat_conversion): an overland cast that is no stated stage.
static int request_recast_after_return(const CasterRequest *rq){
  return !rq->undead_marker&&!rq->animated_earlier&&request_is_overland(rq);
}

// Whether request `rq` runs again as a combat cast after a stored combat-stage conversion: an
// overland request that can be cast in combat (`IsCombatSpell`).
static int request_recast(const CasterRequest *rq){
  return request_recast_after_return(rq)&&IsCombatSpell(rq->spell);
}

// The card's unit's persistent overland, combat and base layers, copied to `out`.
static void enchantment_layers(CasterEngineState *g,const CasterPreparation *in,
                               uint8_t out[3][100]){
  const Rec_BaseUnits *b=base_unit(g,(int64_t)in->card+1);
  for(int k=0;k<100;k++){
    out[0][k]=b->OverlandEnchantmentFlags[k];
    out[1][k]=b->CombatEnchantmentFlags[k];
    out[2][k]=b->EnchantmentFlags[k];
  }
}

// The requests after a stored combat-stage conversion, a return or Revenant (CLAUDE.md,
// *Rulings*: after one, a request for a spell that can be cast in combat runs again as a combat
// cast, and the overland requests do not run again; after a return, a stored overland unit
// enchantment that cannot be cast in combat is refused, the return having cleared it), from the
// stage `stage`, on the records the conversion leaves; `before` holds the card's unit's
// enchantment layers before it (enchantment_layers). Each overland request that is no conversion
// and can be cast in combat is to run again as one, cast by the card's own side in the half-turn
// of the conversion (run_half_turn); where the conversion cleared its enchantment from every layer
// of the persistent record that held it (Raise Dead's `RemoveAllEnchantments` and Animate Dead's
// `RemoveAllCurses` clear the overland, combat and base layers; the latter clears no buff), it is
// first no longer stored, so the recast decides its outcome. A stored overland request whose
// enchantment the conversion cleared and that cannot be cast in combat is refused by the Ruling
// (REQUEST_OUTCOME_RULED_OUT), conversions among them; a stated stage (the Undead marker, Animated
// earlier) makes no store either removal clears. A stored request whose enchantment no layer held
// keeps its effect in another a Warlord script stored in its place (`OLSpell.CAS`'s Tattoo Magic
// permanence: Holy Armor's `EncDummyArmor`, Tactical Drill's `EncDiscipline`), which the
// conversion may have cleared; where it cleared any enchantment, the card is unsupported.
static void requests_after_combat_conversion(CasterEngineState *g,const CasterPreparation *in,
                                             int stage,uint8_t before[3][100]){
  const Rec_BaseUnits *b=base_unit(g,(int64_t)in->card+1);
  uint8_t after[3][100];
  enchantment_layers(g,in,after);
  int clears=0;
  for(int l=0;l<3;l++)for(int k=0;k<100;k++)if(before[l][k]&&!after[l][k])clears=1;
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(!request_recast_after_return(rq))continue;
    const int64_t e=request_overland_flag(rq);
    const int stored=g->outcome[r]==REQUEST_OUTCOME_STORED;
    const int held=before[0][e]||before[1][e]||before[2][e];
    if(stored&&!held&&clears)
      NOT_PORTED("the return's clear of an enchantment a Warlord script stored in place of a "
        "request's own");
    const int cleared=stored&&held&&!b->OverlandEnchantmentFlags[e]
      &&!b->CombatEnchantmentFlags[e]&&!b->EnchantmentFlags[e];
    if(IsCombatSpell(rq->spell)){
      if(rq->conversion)
        HALT("requests_after_combat_conversion: an overland conversion can be cast in combat.");
      if(request_half_turn(in,rq)!=card_half_turn(in))
        HALT("requests_after_combat_conversion: a recast is not its card's own side's cast.");
      if(cleared)request_outcome(g,r,REQUEST_OUTCOME_NOT_RUN,0,0,0,0);
    }else if(cleared)
      request_outcome(g,r,REQUEST_OUTCOME_RULED_OUT,0,stage,g->outcome_caster[r],0);
  }
}

// The recasts after a stored combat-stage conversion (request_recast), once each in the request
// list's order, from the stage `stage`.
static void run_recasts(CasterEngineState *g,const CasterPreparation *in,int stage){
  for(int r=0;r<in->request_count;r++)
    if(request_recast(&in->requests[r]))run_combat_request(g,in,r,stage);
}

// Whether request `rq` is a combat cast of the combat stage: a request that is no conversion and
// no overland cast, or, on a unit `summoned` during the combat, an overland request that can be
// cast in combat (`IsCombatSpell`).
static int request_combat_cast(const CasterRequest *rq,int summoned){
  if(rq->conversion)return 0;
  if(!request_is_overland(rq))return 1;
  return summoned&&IsCombatSpell(rq->spell);
}

// The engine state before the recasts of a stage that a later combat-stage conversion may end
// (run_half_turn).
static CasterEngineState recasts_start;

// The combat stage's casts in the half-turn `half` (HALF_TURN_*), from the stage `stage`. In the
// half-turn of the card's own side (card_half_turn): a Combat Summoned card's summon, which
// creates its unit, first; then its combat-stage conversions (request_is_combat_conversion), in
// the request list's order, each in the stage after the conversions stored before it: a return,
// Raise Dead or Animate Dead (combat_return), or Warlord's Revenant, a combat cast
// (run_combat_request); each stored one is followed by the requests after it
// (requests_after_combat_conversion). Then each combat request of the half-turn
// (request_half_turn) once, in the request list's order, which is the cast-order Ruling's
// (CLAUDE.md, *Rulings*: within a stage, the requests are assumed cast in three groups;
// COM2_REQUESTS, Calculator/control_tables.js), with the recasts after the last stored conversion
// among them. The recasts of a stage that another conversion then ends are cast before that
// conversion; where it is refused, the engine state and trace are taken back to before them, so
// that they are cast among the stage's requests. A summoned unit has no existence before the combat, so the
// overland stages ran none of its requests: each that can be cast in combat (`IsCombatSpell`) is
// a combat cast, and each that cannot is refused by the Ruling (REQUEST_OUTCOME_RULED_OUT), with
// every overland conversion: the Undead marker and Animated earlier, which the Rulings admit only
// on a unit not Combat Summoned, and the conversions cast overland, of which a combat-castable
// one halts. Returns the stage the next half-turn's casts run from, or -1, from a summon that
// cannot be cast on, and no request runs then.
static int run_half_turn(CasterEngineState *g,const CasterPreparation *in,int stage,int half){
  if(stage<0)return stage;
  const int summoned=card_summoned_in_combat(in);
  const int own=half==card_half_turn(in);
  int pending=0;
  if(own){
    if(summoned&&!combat_summon(g,in))return -1;
    for(int r=0;r<in->request_count;r++){
      const CasterRequest *rq=&in->requests[r];
      if(!request_is_combat_conversion(rq))continue;
      int32_t mark=0;
      if(pending){
        recasts_start=*g;
        mark=trace_mark();
        run_recasts(g,in,stage);
      }
      uint8_t before[3][100];
      enchantment_layers(g,in,before);
      if(!(request_is_return(rq)?combat_return(g,in,r,stage):run_combat_request(g,in,r,stage))){
        if(pending){
          const uint8_t outcome=g->outcome[r],at=g->outcome_stage[r],
            overland=g->outcome_overland[r];
          const uint32_t site=g->outcome_site[r];
          const int8_t caster=g->outcome_caster[r];
          *g=recasts_start;
          trace_rewind(mark);
          request_outcome(g,r,outcome,site,at,caster,overland);
        }
        continue;
      }
      if(summoned&&request_is_return(rq))
        HALT("run_half_turn: a return stored on a unit summoned during the combat.");
      g->outcome_admitted[r]=1;
      requests_after_combat_conversion(g,in,++stage,before);
      pending=1;
    }
  }
  for(int r=0;r<in->request_count;r++){
    const CasterRequest *rq=&in->requests[r];
    if(pending&&request_recast(rq)){
      run_combat_request(g,in,r,stage);
      continue;
    }
    if(own&&summoned&&rq->conversion&&!request_is_combat_conversion(rq)){
      if(!rq->undead_marker&&!rq->animated_earlier&&IsCombatSpell(rq->spell))
        HALT("run_half_turn: a summoned unit's overland conversion can be cast in combat.");
      request_outcome(g,r,REQUEST_OUTCOME_RULED_OUT,0,stage,
        rq->undead_marker||rq->animated_earlier?-1:request_caster(in,rq),0);
      continue;
    }
    if(own&&summoned&&!rq->conversion&&request_is_overland(rq)&&!IsCombatSpell(rq->spell)){
      request_outcome(g,r,REQUEST_OUTCOME_RULED_OUT,0,stage,request_caster(in,rq),0);
      continue;
    }
    if(request_combat_cast(rq,summoned)&&request_half_turn(in,rq)==half){
#if BUILD == WARLORD
      if(rq->statement){
        run_statement(g,in,r,stage);
        continue;
      }
#endif
      run_combat_request(g,in,r,stage);
    }
  }
  return stage;
}

// Whether a return brought the card's unit back in the combat stage (combat_return).
static int card_returned(const CasterEngineState *g,const CasterPreparation *in){
  for(int r=0;r<in->request_count;r++)
    if(request_is_return(&in->requests[r])&&g->outcome[r]==REQUEST_OUTCOME_STORED)return 1;
  return 0;
}
