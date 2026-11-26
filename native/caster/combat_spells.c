// The combat cast of Caster.exe's `Spells` unit and its target screen, ported on the engine state's
// records: the caster accessors `@Spells@MainCaster` (Reference docs/Caster binary/
// F856.1.evidence.md, extent 11) and `@Spells@UnitCaster` (F853.2.evidence.md; F856.5.evidence.md);
// `@Combat@humancombatturn` (F856.1.evidence.md, extent 12); the combat target screen
// `@Spelltargeting@ValidCombatSpellTarget` with `@Combat@Isvalidcombattile` and
// `@Combat@CombatUnitOnTile` (F856.2.evidence.md); and `@Spells@CombatSpellEffect` ($005C9AAC):
// its prefix with `GetSpellSaveModifier` and the calculated-record immunity refusals, its group 1
// and 15 store, its resistance roll and curse stores with `WarpCreatureEffect`, the dispatch after
// them (F250.2.combat.reconstruction.md; F250.2.truesight-continuation.reconstruction.md, the heads
// at $005CA369) with Exaltation's arm and `@Combat@AmplifiedHeal` (F856.1.evidence.md) and Cracks
// Call's arm (F856.3.evidence.md), and the common tail every arm joins at $005CBBCA. The dispatch
// halts NOT_PORTED at each arm it does not port.
// The start of a combat cast, `@Spells@InitializeCombatSpellcasting` (F856.5.evidence.md), with
// the summon it makes, `@Spells@CombatSummonUnit` (Spells.CombatSummonUnit.pas), and their
// helpers `SpellIDToSummon` and `@Game@RealmtoRace` (G06.R.1.evidence.md).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// MASTER.CAS's `SMysticSurge` (Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"SMysticSurge = 94;").
#define SP_MYSTIC_SURGE 94

// --- The caster ---

// `@Spells@MainCaster` ($005C328C..$005C3342, F856.1.evidence.md extent 11): the wizard casting
// the spell or owning the unit that casts it, from `@Vars@Caster`: a caster of 0 or more is a
// wizard, one of -999999 or less a unit's item, and any other a unit, `-Caster`. The owner is
// read from the calculated record.
static int64_t MainCaster(CasterEngineState *g){
  const int64_t c=g->Vars.Caster;
  if(c>=0)return c;                                             // $005C3298, $005C32A1
  if(c<=-999999)return calc_unit(g,-(c+999999))->owner;         // $005C32AE, $005C32B4, $005C32FB
  return calc_unit(g,-c)->owner;                                // $005C3339
}
// `@Spells@UnitCaster` ($005C3344..$005C33A0): the unit that casts the spell, 0 for a wizard
// (F853.2.evidence.md, the caster accessors; F856.5.evidence.md, `UnitCaster is 0 for a wizard`).
static int64_t UnitCaster(CasterEngineState *g){
  const int64_t c=g->Vars.Caster;
  if(c>=0)return 0;
  if(c<=-999999)return -(c+999999);
  return -c;
}

// `@Spells@SpellIDToSummon(sp)` ($005C2FA4, F856.2.evidence.md, its callees): the spell's
// `summonedunit` (+$8C, $005C2FCC), the spell range-checked.
static int64_t SpellIDToSummon(int64_t sp){
  return VAR_SPELLTABLE_SUMMONEDUNIT[spell_index(sp)];
}
// `@Spells@IsCombatSpell(sp)` (F853.2.evidence.md, *The computer's combat path*,
// $005C23FA..$005C242A): the spell's `Loc` is one the combat spellbook offers, 0, 2, 3, 4, 6, 7,
// 254 or 255.
static int IsCombatSpell(int64_t sp){
  const int64_t loc=VAR_SPELLTABLE_LOC[spell_index(sp)];
  return loc==0||loc==2||loc==3||loc==4||loc==6||loc==7||loc==254||loc==255;
}
// The value `Unittable[t]` holds in the member `field`, as `@Vars@Unittable` (template_value).
#define UNITTABLE(t,field) template_value(g,(t),RECORD_FIELD((Rec_BaseUnits *)0,field),0)

// `@Game@RealmtoRace(r)` ($005ECA5C..$005ECAD2, G06.R.1.evidence.md): the race of a realm's
// summoned creatures, 0 outside realms 1..6.
static int64_t RealmtoRace(int64_t r){
  switch(r){                                                    // $005ECA68..$005ECA6D
    case 1:return 16;                                           // $005ECA99
    case 2:return 17;                                           // $005ECAA2
    case 3:return 18;                                           // $005ECAAB
    case 4:return 19;                                           // $005ECA90
    case 5:return 20;                                           // $005ECAB4
    case 6:return 15;                                           // $005ECABD
    default:return 0;                                           // $005ECAC6
  }
}

// `@Combat@humancombatturn` ($005BAF78..$005BAFBE, F856.1.evidence.md extent 12): the half-turn
// is the attacker's and the attacker is player 0, or the defender's and the defender is player 0.
static int humancombatturn(const CasterEngineState *g){
  int result=0;                                                 // $005BAF7C
  if(g->CD.attackerturn&&g->Vars.Attacker==0)result=1;          // $005BAF8C, $005BAF96, $005BAF98
  if(!g->CD.attackerturn&&g->Vars.Defender==0)result=1;         // $005BAFA8, $005BAFB2, $005BAFB4
  return result;
}

// --- `@Spelltargeting@ValidCombatSpellTarget` ---

// `@Combat@Isvalidcombattile(x, y)` ($005B15C0..$005B162F, F856.2.evidence.md extent 5): the
// diamond 13 <= x+y <= 31, |x-y| <= 9.
static int Isvalidcombattile(int64_t x,int64_t y){
  int result=1;                                                 // $005B15CC
  if(x+y<13)result=0;                                           // $005B15DD, $005B15E2
  if(x+y>31)result=0;                                           // $005B15F3, $005B15F8
  if(y-x>9)result=0;                                            // $005B1609, $005B160E
  if(x-y>9)result=0;                                            // $005B161F, $005B1624
  return result;
}
// The placement arm's read of `CD.Terrain[x][y]` (F856.2.evidence.md, *Placement*). In Warlord the
// combat map is stated (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): the square a summon or
// a return targets is of the kind CasterEngineState's `placement_kind` states (combat_summon,
// combat_return, native/caster/requests.c), and no other placement is ported.
static int64_t placement_terrain(const CasterEngineState *g,int64_t x,int64_t y){
#if BUILD == WARLORD
  if(!g->placement_kind)
    NOT_PORTED_VALUE("the placement screen's read of the combat map's square (%d, ...), which the "
      "terrain Ruling does not state",x);
  (void)y;
  return g->placement_kind;
#else
  return g->CD.Terrain[terrain_index(x,y)];
#endif
}
// Arm 5's read of `CD.Terrain[x][y]` (F856.2.evidence.md, ARM 5). In Warlord the combat map is
// stated (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): the square is the one a card's unit
// stands on, of the kind its card states (script_unit_square, native/caster/scripts_warlord.c).
static int64_t CombatUnitOnTile(CasterEngineState *g,int64_t tx,int64_t ty);
static int64_t target_terrain(CasterEngineState *g,int64_t x,int64_t y){
#if BUILD == WARLORD
  const int64_t u=CombatUnitOnTile(g,x,y);
  if(u<1)NOT_PORTED_VALUE("arm 5's read of the combat map's square (%d, ...), which no card's "
    "unit stands on",x);
  return script_unit_square(g,u);
#else
  return g->CD.Terrain[terrain_index(x,y)];
#endif
}
// `@Combat@CombatUnitOnTile(tx, ty)` ($005B411C, F856.2.evidence.md, its callees): the last unit, on
// the base records, in combat, on the square and not dead, else -1.
static int64_t CombatUnitOnTile(CasterEngineState *g,int64_t tx,int64_t ty){
  int64_t result=-1;                                            // $005B4128
  for(int64_t i=1;i<=g->GD.Maxunits;i++){                       // $005B4134
    const Rec_BaseUnits *p=base_unit(g,i);
    if(p->incombat&&p->cox==tx&&p->coy==ty&&!p->dead)result=i;  // $005B4179..$005B41AD
  }
  return result;
}
// `@Combat@Cansee(w, u)` ($005B0C30..$005B0D00, F856.2.evidence.md extent 2) is taken as True
// (CLAUDE.md, *Rulings*: a curse's caster is taken to have been able to target it). For a unit the
// caster owns the routine returns True whatever else it reads ($005B0C96, $005B0CA3).
static int Cansee(int64_t w,int64_t u){
  (void)w;(void)u;
  return 1;
}

// `@Spelltargeting@ValidCombatSpellTarget(sp, x, y)` ($0053C754..$0053D3F7, F856.2.evidence.md
// extent 1) for the caster `MainCaster`: -29 off the board; else -999, then each arm whose
// predicate holds overwrites the result, the last write winning. Arms 1, the unit target, 2, the
// placement, 3, the direct damage, and 5, Cracks Call, which Buried's combat request casts
// (run_combat_request, native/caster/requests.c), are ported; arms 4 and 6 to 10 halt
// NOT_PORTED where their predicates hold: no request reaches them (F856.2.evidence.md, *The CoM2
// control set*). A result of 0 or more admits the target (`targetingresult >= 0`, F853.3.evidence.md).
static ScreenResult ValidCombatSpellTarget(CasterEngineState *g,int64_t sp,int64_t x,int64_t y){
  ROUTINE();
  if(!Isvalidcombattile(x,y))                                   // $0053C769, $0053C770
    return (ScreenResult){-29,0x0053C772};
  const int64_t u=CombatUnitOnTile(g,x,y);                      // $0053C784, $0053C789
  const int64_t w=MainCaster(g);                                // $0053C78C, $0053C791
  caster_check(w);
  ScreenResult r={-999,0x0053C794};
  const int64_t group=SpellGroup(sp);
  // Arm 1: the unit target.
  if(group==1||group==15||group==13||group==16||group==14       // $0053C7BA..$0053C85A
     ||sp==5||sp==68||sp==89||sp==125||sp==148){                // $0053C867..$0053C87B
    if(u>0){                                                    // $0053C87D
      if(!Cansee(w,u))r=(ScreenResult){-31,0x0053C892};         // $0053C889
      else r=ValidUnitSpellTarget(g,w,u,sp);                    // $0053C8A4, $0053C8A9
    }else r=(ScreenResult){-31,0x0053C8AE};
  }
  // Arm 2: the placement of a summon, or of a unit Raise Dead or Animate Dead returns.
  if(group==0||sp==137||sp==195){                               // $0053C8D4..$0053C8E8
    r=(ScreenResult){0,0x0053C8F0};
    if(u>0)r=(ScreenResult){-27,0x0053C8F9};                    // $0053C8F3
    if(g->Vars.Defender==w&&x>11)r=(ScreenResult){-28,0x0053C912};  // $0053C907, $0053C90C
    if(g->Vars.Attacker==w&&x<13)r=(ScreenResult){-28,0x0053C92B};  // $0053C920, $0053C925
    if(!(SpellGroup(sp)==0                                      // $0053C951
         &&UNITTABLE(SpellIDToSummon(sp),noncorporeal)!=0)){    // $0053C95B, $0053C97F
      if(HasWall(g)&&GetWallState(g,x,y)==1){                   // $0053C98D, $0053C99C
        const int64_t k=ctws(x,y);                              // $0053C9AA
        if(k==1||k==4||k==7||k==10)r=(ScreenResult){-30,0x0053C9C3};
      }
      if(sp!=137&&sp!=195                                       // $0053C9CA, $0053C9D7
         &&UNITTABLE(SpellIDToSummon(sp),Waterwalking)==0       // $0053C9E7, $0053CA0B
         &&UNITTABLE(SpellIDToSummon(sp),flying)==0             // $0053CA1C, $0053CA40
         &&UNITTABLE(SpellIDToSummon(sp),Sailing)==0            // $0053CA4D, $0053CA71
         &&placement_terrain(g,x,y)==2)                         // $0053CAAC
        r=(ScreenResult){-30,0x0053CAB6};
    }
    if(placement_terrain(g,x,y)==8)r=(ScreenResult){-30,0x0053CAF8};   // $0053CAEE
    if(placement_terrain(g,x,y)==11)r=(ScreenResult){-30,0x0053CB3A};  // $0053CB30
  }
  // Arm 3: the direct damage. An own unit's -14 is overwritten by any later write.
  if(group==4||group==12||sp==235){                             // $0053CB60..$0053CB94
    const int64_t k=spell_index(sp);
    r=(ScreenResult){0,0x0053CB9C};
    if(u>0){                                                    // $0053CB9F
      const Rec_Units *c=calc_unit(g,u);
      if(!Cansee(w,u))r=(ScreenResult){-31,0x0053CBB8};         // $0053CBAF
      else{
        if(c->owner==w)r=(ScreenResult){SPT_MUST_BE_ENEMY,0x0053CBF5};       // $0053CBE8
        if(sp==64&&!c->Fantastic)r=(ScreenResult){-5,0x0053CC30};            // $0053CBFC, $0053CC26
        if(sp==122&&!c->Fantastic)r=(ScreenResult){-5,0x0053CC6B};           // $0053CC37, $0053CC61
        if(sp==134&&!c->Fantastic)r=(ScreenResult){-5,0x0053CCA9};           // $0053CC72, $0053CC9F
        if(Immunitycheck(w)){                                   // $0053CCB3
          if(VAR_SPELLTABLE_COLD[k]&&c->coldimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CD14};
          if(VAR_SPELLTABLE_FIRE[k]&&c->Fireimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CD6F};
          if(VAR_SPELLTABLE_POISON[k]&&c->poisonimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CDCA};
          if(VAR_SPELLTABLE_CORPOREAL[k]&&c->noncorporeal)r=(ScreenResult){SPT_MUST_BE_CORPOREAL,0x0053CE25};
          if(VAR_SPELLTABLE_STONING[k]&&c->stoningimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CE80};
          if(VAR_SPELLTABLE_DEATH[k]&&c->deathimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CEDB};
          // The spell's Missile tag is paired with the unit's Cold Immunity, as the bytes do.
          if(VAR_SPELLTABLE_MISSILE[k]&&c->coldimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CF36};
          if(c->magicimmunity&&!VAR_SPELLTABLE_NONMAGIC[k])r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CF91};
          if(sp==134&&c->EnchantmentFlags[26-1])r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053CFCF};
          if(sp==64&&c->EnchantmentFlags[26-1])r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053D00A};
          if(sp==167&&c->deathimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053D048};
          if(sp==175&&c->deathimmunity)r=(ScreenResult){SPT_HAS_IMMUNITY,0x0053D086};
        }
      }
    }else r=(ScreenResult){-31,0x0053D08F};
  }
  // Arm 5: Cracks Call, refused on a sea or floating square.
  if(sp==11){                                                   // $0053D0E5
    const int64_t t=target_terrain(g,x,y);
    if(t==2||t==12)r=(ScreenResult){-35,0x0053D165};            // $0053D120, $0053D15B
    else r=(ScreenResult){0,0x0053D170};
  }
  if(sp==1||sp==82||sp==81||sp==204||sp==202||sp==105)          // $0053D096..$0053D3D6
    NOT_PORTED("ValidCombatSpellTarget's arms 4 and 6 to 10 ($0053D096..$0053D3F0)");
  return r;
}

// --- `@Spells@CombatSpellEffect` ---

// `@Spells@GetSpellSaveModifier(sp, tu)` ($005C9720..$005C9945): Mislead's count of the caster's
// Fantastic units in combat, halved toward zero (a side holds one card's unit, so the count is at
// most 1 and the halved count 0); the spell's `savepen`; for a target unit its `Undeadpen` when
// Undead and its `normalpen` or `fantasticpen`; and a casting unit's `SaveModifier`. Every unit read
// is the calculated record. `offcard`: the casting unit is an off-card unit of `@Vars@Caster`'s
// player (CLAUDE.md, *Rulings*: a Warlord request for a `Disabled` spell is cast by a unit of the
// side, which supplies no other state), which no record holds; its `SaveModifier` term joins `sm`,
// which a cast of group 1 or 15 reads nowhere (the resistance roll, $005CA088, is not reached from
// its arm, $005CA006..$005CA082), so for such a cast it is not read, and any other halts.
static int64_t GetSpellSaveModifier(CasterEngineState *g,int64_t sp,int64_t tu,int offcard){
  int64_t sm=0;                                                 // $005C972C
  if(sp==230){                                                  // $005C9731
    for(int64_t i=1;i<=g->GD.Maxunits;i++){                     // $005C973E..$005C97C1
      const Rec_Units *p=calc_unit(g,i);
      if(p->incombat&&p->Fantastic                              // $005C9785, $005C9791
         &&MainCaster(g)==p->owner)                             // $005C979D, $005C97A2
        sm=checked_add(sm,-1,"GetSpellSaveModifier: sm overflows ($005C97B0).");
    }
    sm=sm/2;                                                    // $005C97C3..$005C97CE
  }
  sm=checked_add(sm,VAR_SPELLTABLE_SAVEPEN[spell_index(sp)],
    "GetSpellSaveModifier: sm overflows ($005C97D1).");
  if(tu>0){                                                     // $005C97FE
    const Rec_Units *t=calc_unit(g,tu);
    if(t->EnchantmentFlags[ENC_UNDEAD-1])                       // $005C9808
      sm=checked_add(sm,VAR_SPELLTABLE_UNDEADPEN[spell_index(sp)],
        "GetSpellSaveModifier: sm overflows ($005C985E).");
    if(!t->Fantastic)                                           // $005C9863
      sm=checked_add(sm,VAR_SPELLTABLE_NORMALPEN[spell_index(sp)],
        "GetSpellSaveModifier: sm overflows ($005C98B9).");
    if(t->Fantastic)                                            // $005C98BE
      sm=checked_add(sm,VAR_SPELLTABLE_FANTASTICPEN[spell_index(sp)],
        "GetSpellSaveModifier: sm overflows ($005C9914).");
  }
  if(offcard){
    if(SpellGroup(sp)!=1&&SpellGroup(sp)!=15)
      NOT_PORTED("GetSpellSaveModifier's off-card casting unit, @Units@SaveModifier, for a cast "
        "that reads it ($005C9927..$005C9934)");
    return sm;
  }
  const int64_t i=UnitCaster(g);                                // $005C9919, $005C991E
  if(i>0)NOT_PORTED("GetSpellSaveModifier's casting unit, @Units@SaveModifier ($005C9927..$005C9934)");
  return sm;
}

// `@Units@ResistanceRoll`'s threshold (native/caster/apply_attack.c).
static int64_t ResistanceRoll_threshold(CasterEngineState *g,int64_t u,int64_t realm,int64_t save);

// `@Units@ResistanceRoll(u, realm, save, fate, w)` ($00595CEC..$00595DAD) of a curse cast in a
// request, as the Rulings take it: the roll is taken as having landed, returning a positive margin,
// unless no face of `Random(10) + 1` exceeds the threshold, the effective resistance plus `save`,
// where it returns 0 (CLAUDE.md, *Rulings*: unit curses are assumed to have succeeded their
// resistance roll, and a curse whose roll no die can pass is refused). Fate Mastery's reroll
// ($00595D4B..$00595DA1), reached with `fate` True for a wizard `w`, rolls against the same
// threshold, so it lands no roll that no die passes.
static int64_t ResistanceRoll_cast(CasterEngineState *g,int64_t u,int64_t realm,int64_t save,
                                   int fate,int64_t w){
  (void)fate;(void)w;
  return ResistanceRoll_threshold(g,u,realm,save)<10?1:0;
}

// `@Spells@WarpCreatureEffect(u)` ($005C8E34..$005C8EFA) on the persistent record's combat layer,
// with its draw `Random(3)` ($5C8E94) taken as having picked the stated outcome `drawn`, its
// enchantment (CLAUDE.md, *Rulings*: a spell whose effect is one of several outcomes drawn at random
// is stated by the control for its outcome). The draw repeats until it picks a clear flag, so an
// outcome whose flag is set is one it can never produce, and is refused; so is any outcome where all
// three flags are set, where the routine stores nothing ($5C8E6B..$5C8E8D). Returns 0 where it
// stored the outcome, else the address of the test that refused it.
static int64_t WarpCreatureEffect(CasterEngineState *g,int64_t u,int64_t drawn,int32_t cause){
  ROUTINE();
  Rec_BaseUnits *p=base_unit(g,u);
  if(p->CombatEnchantmentFlags[6-1]&&p->CombatEnchantmentFlags[7-1]  // $005C8E6B..$005C8E8D
     &&p->CombatEnchantmentFlags[8-1])return 0x005C8E8D;
  if(drawn<6||drawn>8)HALT("WarpCreatureEffect: the stated outcome is no enchantment its draw maps to.");
  if(p->CombatEnchantmentFlags[drawn-1])return 0x005C8EDB;      // $005C8ED0..$005C8EDB
  PUT_AT(p,CombatEnchantmentFlags,drawn-1,1,cause,0x005C8EEF);
  return 0;
}

// `CombatSpellEffect`'s script bridge ($005C9948..$005C9A28): the nine `SetScriptNumVar` calls (SP,
// CASTER, MAINCASTER and the six SPELLTARGET variables), of which a ported script reads SP,
// MAINCASTER and `SpellTargetUnit`, the engine state's, and `RunScript(CombatSpellEffectScript,
// True)` ($005C9A21), the version's `CoSpell.CAS`, whose stores name `cause`. Returns the script's
// refusal of a curse no face of its roll lets land, 0 for none (CoSpell_CAS).
static uint32_t CallCombatSpellEffectScript(CasterEngineState *g,int64_t sp,int32_t cause){
  return CoSpell_CAS(g,sp,MainCaster(g),cause);
}

// The off-card casting unit of a request whose type the translation does not state
// (InitializeCombatSpellcasting).
#define OFFCARD_UNSTATED_TYPE (-1)

// `@Spells@CombatSummonUnit(sp, w)` ($005CBEE0..$005CC3E3, Spells.CombatSummonUnit.pas): the unit
// the summon `sp` creates for the player `w` on the square `SpellTargetX`, `SpellTargetY`. Its
// `CombatSummoningHappened` and `CombatSummonedUnitID` stores ($005CC1EE, $005CC202), which start
// the summon's animation and name its unit to the screen (F459.10d.evidence.md), are not made, nor
// is its name store ($005CC357), a string no record holds. `offcard`: the type of the casting
// unit, an off-card unit of `w`'s, which no record holds, or 0 where a wizard casts the summon
// (InitializeCombatSpellcasting): a Demon Lord for the card's Lesser Demon control, and in Warlord a
// Mechaniacs unit for Construct Catapult (CLAUDE.md, *Rulings*), so the translation states
// `UnitCaster`'s type for the test of it ($005CC204..$005CC241).
#define DEMON_LORD_UNIT_TYPE 0xAD  // inferred_DemonLordUnitType, Spells.CombatSummonUnit.pas
static void CombatSummonUnit(CasterEngineState *g,int64_t sp,int64_t w,int64_t offcard){
  ROUTINE();
  const int64_t i=SpellIDToSummon(sp);                          // $005CBEF1
  NewUnit(g,i,w,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $005CBF17
  const int64_t n=g->GD.Maxunits;
  Rec_BaseUnits *b=base_unit(g,n);
  PUT(b,combatsummoned,1,CAUSE_COMBAT_SUMMON,0x005CBF48);
  PUT(b,cox,g->Vars.SpellTargetX,CAUSE_COMBAT_SUMMON,0x005CBF84);
  PUT(b,coy,g->Vars.SpellTargetY,CAUSE_COMBAT_SUMMON,0x005CBFBF);
#if BUILD == WARLORD
  city_position_stand(g,n);  // CLAUDE.md, *Rulings*: City positions
#endif
  PUT(b,Fantastic,1,CAUSE_COMBAT_SUMMON,0x005CBFF2);
  PUT(b,race,RealmtoRace(VAR_SPELLTABLE_REALM[spell_index(sp)]),CAUSE_COMBAT_SUMMON,
    0x005CC050);                                                // $005CC01D
  RecalculateUnits(g,1,-1,-1,-1);                               // $005CC061
  Rec_Units *c=calc_unit(g,n);
  PUT(b,mp,c->mp,CAUSE_COMBAT_SUMMON,0x005CC0C8);
  PUT(b,ammo,c->maxammo,CAUSE_COMBAT_SUMMON,0x005CC131);
  PUT(b,combatmovesleft,c->combatmaxmoves,CAUSE_COMBAT_SUMMON,0x005CC19A);
  PUT(b,AIstayBehindWalls,0,CAUSE_COMBAT_SUMMON,0x005CC1CE);
  PUT(&g->Vars,SpellTargetUnit,n,CAUSE_COMBAT_SUMMON,0x005CC1E7);
  if(offcard==OFFCARD_UNSTATED_TYPE)
    HALT("CombatSummonUnit: the casting unit's type is not stated.");
  if(offcard>0&&offcard==DEMON_LORD_UNIT_TYPE){                 // $005CC204..$005CC241
    PUT(c,maxmp,0,CAUSE_LESSER_DEMON,0x005CC273);
    PUT(b,mp,0,CAUSE_LESSER_DEMON,0x005CC2A9);
    PUT(c,mp,0,CAUSE_LESSER_DEMON,0x005CC2DF);
    PUT(b,maxmp,0,CAUSE_LESSER_DEMON,0x005CC315);
    PUT(b,attackflags_lifesteal,1,CAUSE_LESSER_DEMON,0x005CC387);
    PUT(b,attackflags_lifestealvalue,-2,CAUSE_LESSER_DEMON,0x005CC3BB);
  }
  if(CallCombatSpellEffectScript(g,sp,CAUSE_COMBAT_SUMMON))     // $005CC3C9
    HALT("CombatSummonUnit: the script refuses a summon as a curse.");
  RecalculateUnits(g,1,-1,-1,-1);                               // $005CC3D8
}

// --- The enchantment removal a return makes ---

// `@Spells@UnitEnchantmentToSpellID(e)` ($005C31A8..$005C328A, F856.1.evidence.md extent 8): the
// first spell, 1..Maxspells, whose `EnchantmentID` is `e` and whose group is 1 or 13..16; else
// Stasis for 9 and 10, Warp Creature for 6..8, Chaos Channels for 33..35, and -1.
static int64_t UnitEnchantmentToSpellID(int64_t e){
  for(int64_t i=1;i<=VAR_MAXSPELLS;i++){                        // $005C31B1..$005C31BF
    const int64_t group=SpellGroup(i);
    if(VAR_SPELLTABLE_ENCHANTMENTID[spell_index(i)]==e          // $005C31E5..$005C31EF
       &&(group==1||(group>=13&&group<=16)))return i;           // $005C3210..$005C3227
  }
  if(e==10||e==9)return 0x44;                                   // $005C3231..$005C3244
  if(e==6||e==7||e==8)return 0x59;                              // $005C3246..$005C325F
  if(e==0x21||e==0x23||e==0x22)return 0x5D;                     // $005C3261..$005C327A
  return -1;                                                    // $005C327C
}
// `@Spells@IsUnitCurse(e)` ($005C07F4..$005C089A, F856.1.evidence.md extent 6): the enchantment
// is one of the fixed curses, or a custom spell's of group 13, 14 or 16 stores it.
static int IsUnitCurse(int64_t e){
  int result=0;                                                 // $005C07FD
  if((e>=6&&e<=14)||e==17||e==25||e==46||e==58)result=1;        // $005C0801..$005C0824
  const int64_t sp=UnitEnchantmentToSpellID(e);                 // $005C0828..$005C0830
  if(sp>0&&VAR_SPELLTABLE_ISCUSTOM[spell_index(sp)]){           // $005C0837, $005C0858
    const int64_t group=SpellGroup(sp);
    if(group==13||group==14||group==16)result=1;                // $005C087E..$005C088F
  }
  return result;
}
// `@Spells@IsUnitBuff(e)` ($005C089C..$005C0950, F856.1.evidence.md extent 7): the enchantment is
// one of the fixed buffs, or a custom spell's of group 1 or 15 stores it.
static int IsUnitBuff(int64_t e){
  int result=0;                                                 // $005C08A5
  if(e==15||e==16||(e>=18&&e<=24)||(e>=26&&e<=31)||(e>=36&&e<=45)  // $005C08A9..$005C08DD
     ||(e>=47&&e<=49)||e==51||e==56)result=1;
  const int64_t sp=UnitEnchantmentToSpellID(e);                 // $005C08E1..$005C08E9
  if(sp>0&&VAR_SPELLTABLE_ISCUSTOM[spell_index(sp)]){           // $005C08F0, $005C0911
    const int64_t group=SpellGroup(sp);
    if(group==1||group==15)result=1;                            // $005C0937..$005C0945
  }
  return result;
}
// `@Units@RemoveAllCurses(u)` ($00595668..$00595753, F856.1.evidence.md extent 4): each curse's
// flag cleared on the persistent record's overland, combat and persistent layers. Its stores name
// `cause`, its caller's.
static void RemoveAllCurses(CasterEngineState *g,int64_t u,int32_t cause){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,u);
  for(int64_t i=1;i<=100;i++){                                  // $00595671, $00595742..$00595749
    if(!IsUnitCurse(i))continue;                                // $00595678..$00595682
    PUT_AT(b,OverlandEnchantmentFlags,i-1,0,cause,0x005956BE);
    PUT_AT(b,CombatEnchantmentFlags,i-1,0,cause,0x005956FC);
    PUT_AT(b,EnchantmentFlags,i-1,0,cause,0x0059573A);
  }
}
// `@Units@RemoveAllEnchantments(u)` ($00595544..$00595667, F856.1.evidence.md extent 5): as
// RemoveAllCurses for each buff or curse, then the combat layer's `EncFrozen` (61) cleared.
static void RemoveAllEnchantments(CasterEngineState *g,int64_t u,int32_t cause){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,u);
  for(int64_t i=1;i<=100;i++){                                  // $0059554D, $0059562A..$00595631
    if(!IsUnitBuff(i)&&!IsUnitCurse(i))continue;                // $00595557..$0059556A
    PUT_AT(b,OverlandEnchantmentFlags,i-1,0,cause,0x005955A6);
    PUT_AT(b,CombatEnchantmentFlags,i-1,0,cause,0x005955E4);
    PUT_AT(b,EnchantmentFlags,i-1,0,cause,0x00595622);
  }
  PUT_AT(b,CombatEnchantmentFlags,61-1,0,cause,0x0059565B);
}

// --- The start of a combat cast ---

// The checked `SmallInt` a store of `value` narrows to (`add $8000; cmp $FFFF; jbe`, else
// `BoundErr` $00406EE0, `Reference docs/Caster binary/F273.1e.reconstruction.md`).
static int64_t smallint_checked(int64_t value,const char *bound){
  if(value<-32768||value>32767)HALT(bound);
  return value;
}

// `@Spells@InitializeCombatSpellcasting(sp)` ($005CC49C..$005CD586): the start of a combat cast,
// its prefix (F856.5.evidence.md), its cases (D36.evidence.md, F856.1.evidence.md) and its shared
// return. The cost ($005CC4E3..$005CCA38) is not made: a wizard's is its `Mana` and
// `Combatskill`, which no ported routine reads, and a casting unit's is the off-card Demon Lord's
// `mp` and moves, which no record holds. The counter tests ($005CCA72..$005CD057) are taken as
// failing (CLAUDE.md, *Rulings*: a marked effect states that its cast landed; *Deliberate
// deviations*: a spell ward's counter of combat spells is not modelled), so its False exits are
// not reached. `offcard`, nonzero where the caster is an off-card unit of `Vars.Caster`'s player,
// which no record holds: the casting unit's type, which CombatSummonUnit reads, for a summon's
// (a Demon Lord's, or a Warlord Mechaniacs' Construct Catapult), or OFFCARD_UNSTATED_TYPE for a
// unit casting any other Warlord `Disabled` spell (CLAUDE.md, *Rulings*), whose type no ported read
// takes; `Caster` is then no wizard's: `MainCaster`, its owner, is the player `Vars.Caster` states. `cause` names the stores of the Raise Dead and Animate Dead cases. Their
// `CombatSummonedUnitID` stores ($005CD361, $005CD541), which name the unit to the screen
// (F459.10d.evidence.md, A16), are not made.
static void InitializeCombatSpellcasting(CasterEngineState *g,int64_t sp,int64_t offcard,
                                         int32_t cause){
  ROUTINE();
  if(!offcard&&g->Vars.Caster==0)                              // $005CC4AA
    PUT(&g->CD,CastingAvailable,0,CAUSE_COMBAT_CAST,0x005CC4B4);
  PUT(&g->Vars,SpellHadEffect,0,CAUSE_COMBAT_CAST,0x005CC4C0);
  if(MainCaster(g)!=0)                                          // $005CC4C3, $005CC4CA
    PUT(&g->CD,LastAISpellTurn,g->CD.Turn,CAUSE_COMBAT_CAST,0x005CC4DD);
  if(SpellGroup(sp)==0)CombatSummonUnit(g,sp,MainCaster(g),offcard);  // $005CD085, $005CD096
  if(sp==0x73)NOT_PORTED("InitializeCombatSpellcasting's Apocalypse case ($005CD09B..$005CD1FF)");
  if(sp==0x89){                                                 // $005CD1FF
    // Raise Dead (D36.evidence.md) on `SpellTargetUnit`'s persistent record.
    const int64_t t=g->Vars.SpellTargetUnit;
    Rec_BaseUnits *b=base_unit(g,t);
    RemoveAllEnchantments(g,t,cause);                           // $005CD245
    PUT(b,Irrecoverabledamage,0,cause,0x005CD24D);
    PUT(b,Undeaddamage,0,cause,0x005CD259);
    PUT_AT(b,CombatEnchantmentFlags,ENC_NO_HEAL-1,1,cause,0x005CD265);
    PUT(b,dead,0,cause,0x005CD26F);
    PUT(b,undeaded,0,cause,0x005CD279);
    PUT(b,irrecoverable,0,cause,0x005CD283);
    PUT(b,confusioneffect,0,cause,0x005CD28D);
    PUT(b,webleft,0,cause,0x005CD297);
    PUT(b,Displayrace,0,cause,0x005CD2A1);
    PUT(b,cox,g->Vars.SpellTargetX,cause,0x005CD2B2);
    PUT(b,coy,g->Vars.SpellTargetY,cause,0x005CD2C2);
#if BUILD == WARLORD
    city_position_stand(g,t);  // CLAUDE.md, *Rulings*: City positions
#endif
    PUT(b,combatmovesleft,calc_unit(g,t)->combatmaxmoves,cause,0x005CD2FB);
    RecalculateUnits(g,1,-1,-1,-1);                             // $005CD30C
    const int64_t full=checked_mul(HpPerFigure(g,t),b->figures, // $005CD318, $005CD320
      "InitializeCombatSpellcasting: Raise Dead's product overflows (IntOver, $005CD328).");
    PUT(b,Totaldamage,smallint_checked(full/2,                  // $005CD32D..$005CD331
      "InitializeCombatSpellcasting: Raise Dead's half is outside SmallInt (BoundErr, $005CD340)."),
      cause,0x005CD34D);
    RecalculateUnits(g,1,-1,-1,-1);                             // $005CD36D
  }
  if(sp==0xC3){                                                 // $005CD372
    // Animate Dead (F856.1.evidence.md extent 3) on `SpellTargetUnit`'s persistent record.
    const int64_t t=g->Vars.SpellTargetUnit;
    Rec_BaseUnits *b=base_unit(g,t);
    PUT(b,Totaldamage,0,cause,0x005CD3B4);
    PUT(b,Irrecoverabledamage,0,cause,0x005CD3C0);
    PUT(b,Undeaddamage,0,cause,0x005CD3CC);
    PUT(b,dead,0,cause,0x005CD3D8);
    PUT(b,undeaded,0,cause,0x005CD3E2);
    PUT(b,irrecoverable,0,cause,0x005CD3EC);
    PUT_AT(b,OverlandEnchantmentFlags,ENC_ANIMATED-1,1,cause,0x005CD41B);
    PUT_AT(b,OverlandEnchantmentFlags,ENC_UNDEAD-1,1,cause,0x005CD44B);
    if(MainCaster(g)!=b->owner){                                // $005CD453..$005CD464
      PUT(b,combatsummoned,1,cause,0x005CD469);
      PUT(b,owner,(int8_t)MainCaster(g),cause,0x005CD4B3);      // $005CD470..$005CD489
    }
    RemoveAllCurses(g,t,cause);                                 // $005CD4C1
    PUT(b,confusioneffect,0,cause,0x005CD4C9);
    PUT(b,webleft,0,cause,0x005CD4D3);
    PUT(b,cox,g->Vars.SpellTargetX,cause,0x005CD4E4);
    PUT(b,coy,g->Vars.SpellTargetY,cause,0x005CD4F4);
#if BUILD == WARLORD
    city_position_stand(g,t);  // CLAUDE.md, *Rulings*: City positions
#endif
    PUT(b,combatmovesleft,calc_unit(g,t)->combatmaxmoves,cause,0x005CD52D);
    RecalculateUnits(g,1,-1,-1,-1);                             // $005CD54D
  }
  if(g->CD.Selectedunit>0&&humancombatturn(g))                  // $005CD552..$005CD57A
    NOT_PORTED("InitializeCombatSpellcasting's move-matrix refresh, CombatGetMoveMatrix "
      "($005CD552..$005CD57A)");
}

// `CombatSpellEffect`'s common tail ($005CBBCA..$005CBC0E): the script bridge, then
// `RecalculateUnits(True, -1, -1, -1)`, then the human's move-matrix refresh. Returns the script's
// refusal (CallCombatSpellEffectScript).
static uint32_t CombatSpellEffect_common_tail(CasterEngineState *g,int64_t sp,int32_t cause){
  const uint32_t refused=CallCombatSpellEffectScript(g,sp,cause);  // $005CBBCD
  RecalculateUnits(g,1,-1,-1,-1);                               // $005CBBDC
  if(g->CD.Selectedunit<=0)return refused;                      // $005CBBED
  if(!humancombatturn(g))return refused;                        // $005CBBEF, $005CBBF4
  NOT_PORTED("CombatSpellEffect's move-matrix refresh, CombatGetMoveMatrix ($005CBC09)");
}

// `@Combat@AmplifiedHeal(u, sp)` ($005BED8C..$005BEED3, F856.1.evidence.md extent 2): in combat,
// whether a unit not `dead` and in combat is an Amplifier of `u`'s calculated owner, `u` included;
// `sp` is not read.
static int AmplifiedHeal(CasterEngineState *g,int64_t u){
  ROUTINE();
  if(!Iscombat(g))return 0;                                     // $005BED98..$005BEDA1
  int b=0;                                                      // $005BEDAA
  for(int64_t i=1;i<=g->GD.Maxunits;i++){                       // $005BEDAE..$005BEEC0
    if(base_unit(g,i)->dead)continue;                           // $005BEDEF
    if(!base_unit(g,i)->incombat)continue;                      // $005BEE21
    if(!calc_unit(g,i)->amplifier)continue;                     // $005BEE53
    if(calc_unit(g,i)->owner==calc_unit(g,u)->owner)b=1;        // $005BEEAD, $005BEEB6
  }
  return b;                                                     // $005BEEC6
}

// The arm for Exaltation, `sp` 148 ($005CA5C4..$005CA604, F856.1.evidence.md extent 1):
// `ExaltationHealedamount`, 1 more where `AmplifiedHeal`, healed with `Combatheal(SpellTargetUnit,
// j, True, False)`, whose overheal arm banks what no damage takes as bonus HP; then the common tail.
static void CombatSpellEffect_exaltation(CasterEngineState *g,int64_t sp,int32_t cause){
  const int64_t T=g->Vars.SpellTargetUnit;
  int64_t j=VAR_EXALTATIONHEALEDAMOUNT;                          // $005CA5C4..$005CA5CB
  if(AmplifiedHeal(g,T))                                        // $005CA5D8, $005CA5DF
    j=checked_add(j,1,"CombatSpellEffect: Exaltation's amount overflows ($005CA5E1).");
  combatheal_on_unit(g,T,j,1,0,cause);                          // $005CA5FA
  if(CombatSpellEffect_common_tail(g,sp,cause))                 // $005CA5FF → $005CBBCA
    HALT("CombatSpellEffect: the script refuses Exaltation as a curse.");
}

// `@Spells@ApplyDamageSpell(u, sp, ov)` ($005C1974..$005C1C45, `Spells.DamageSpells.pas`) as a
// combat request's cast runs it, on unit `u`. Its damage is part of the card's Damage Taken
// (CLAUDE.md, *Rulings*: the CoM2 Frozen control), so `DamageSpell`, `AmplifiedDamage` and
// `Dealdamage` ($005C1983..$005C19EA) are not executed. Ice Bolt's gate reads the calculated record
// and stores the persistent record's combat-layer `EncFrozen` (61). `UnitDies` is reached only out
// of combat ($005C1C02). Returns 0 where Ice Bolt stored Frozen, else the address of the gate's
// test that left the unit unfrozen.
static int64_t ApplyDamageSpell(CasterEngineState *g,int64_t u,int64_t sp,int64_t ov,int32_t cause){
  ROUTINE();
  (void)ov;
  if(sp==42)NOT_PORTED("ApplyDamageSpell's AEther Sparks stores ($005C19EF..$005C1B10)");
  if(sp!=13)NOT_PORTED_VALUE("ApplyDamageSpell's damage for spell %d ($005C1983..$005C19EA)",sp);
  const Rec_Units *c=calc_unit(g,u);
  if(c->coldimmunity)return 0x005C1B46;                         // $005C1B3E
  if(c->noncorporeal)return 0x005C1B78;                         // $005C1B70
  if(c->immolation)return 0x005C1BA6;                           // $005C1B9E
  PUT_AT(base_unit(g,u),CombatEnchantmentFlags,ENC_FROZEN-1,1,cause,0x005C1BCC);
  if(calc_unit(g,u)->dead&&!Iscombat(g))                        // $005C1BF8, $005C1C02
    NOT_PORTED("ApplyDamageSpell's UnitDies ($005C1C3C)");
  return 0;
}

// The arm for SpellGroup 4, the direct damage ($005CA393..$005CA475, F933.evidence.md): Life
// Drain (167) and Syphon Life (175) roll, deal and heal, which no request casts; every other
// spell is `ApplyDamageSpell(SpellTargetUnit, sp, 0)`, through the two-argument routine at
// $005C1954; then the common tail. Returns 0 where the effect ran, else `ApplyDamageSpell`'s
// refusal.
static int64_t CombatSpellEffect_direct_damage(CasterEngineState *g,int64_t sp,int32_t cause){
  if(sp==0xA7||sp==0xAF)                                        // $005CA393, $005CA39C
    NOT_PORTED("CombatSpellEffect's arm for Life Drain and Syphon Life ($005CA3A9..$005CA461)");
  const int64_t refused=ApplyDamageSpell(g,g->Vars.SpellTargetUnit,sp,0,cause);  // $005CA46B, $005C1968
  const uint32_t script=CombatSpellEffect_common_tail(g,sp,cause);  // $005CA470 → $005CBBCA
  return refused?refused:script;
}

// The arm for Cracks Call, `sp` 11 ($005CB71F..$005CB7AA, F856.3.evidence.md extent 2): where
// `CracksCallDestroyWall` is positive, `destroywall` at the target square; then, for a unit on it,
// `SpellCracksCall.CAS` with U the unit; then the common tail. Returns 0 where the script buried
// the unit, else its refusal (SpellCracksCall_CAS).
static int64_t CombatSpellEffect_cracks_call(CasterEngineState *g,int64_t sp,int32_t cause){
  if(VAR_CRACKSCALLDESTROYWALL>0)                               // $005CB724, $005CB727
    destroywall(g,g->Vars.SpellTargetX,g->Vars.SpellTargetY,cause);  // $005CB738
  uint32_t refused=0;
  if(g->Vars.SpellTargetUnit>0){                                // $005CB742, $005CB745
    refused=SpellCracksCall_CAS(g,g->Vars.SpellTargetUnit,cause);  // $005CB75D, $005CB76B
    if(g->CD.Selectedunit>0&&humancombatturn(g))                // $005CB775, $005CB782
      NOT_PORTED("CombatSpellEffect's Cracks Call move-matrix refresh, CombatGetMoveMatrix "
        "($005CB7A0)");
  }
  const uint32_t script=CombatSpellEffect_common_tail(g,sp,cause);  // $005CB7A5 → $005CBBCA
  return refused?refused:script;
}

// The heads of `CombatSpellEffect`'s dispatch from $005CA369 (F250.2.truesight-continuation.
// reconstruction.md, *Combat continuation*): group 4, group 12, nineteen spell ids, then group 10,
// each to its arm. Of the arms before group 10's only group 4's, Exaltation's and Cracks Call's
// are ported; group 10's body is CombatSpellEffect's, and a spell that meets none joins the common
// tail. Returns
// whether an arm ran, which joins the common tail itself, and stores in `refused` the address of
// the refusal of an arm that ran without its effect, 0 where it stored it.
static int CombatSpellEffect_dispatch_heads(CasterEngineState *g,int64_t sp,int32_t cause,
                                            int64_t *refused){
  static const int16_t ids[]={125,148,235,109,150,149,194,187,115,52,1,81,82,11,202,204,105,87,178};
  const int64_t group=SpellGroup(sp);
  *refused=0;
  if(group==4){                                                 // $005CA388
    *refused=CombatSpellEffect_direct_damage(g,sp,cause);
    return 1;
  }
  if(group==12)NOT_PORTED("CombatSpellEffect's arm for group 12 ($005CA49F)");  // $005CA494
  for(unsigned k=0;k<sizeof ids/sizeof ids[0];k++){             // $005CA575..$005CBAA3
    if(sp!=ids[k])continue;
    if(sp==148){                                                // $005CA5BB
      CombatSpellEffect_exaltation(g,sp,cause);
      return 1;
    }
    if(sp==11){                                                 // $005CB715
      *refused=CombatSpellEffect_cracks_call(g,sp,cause);
      return 1;
    }
    NOT_PORTED_VALUE("CombatSpellEffect's arm for spell %d ($005CA57B..$005CBAA3)",sp);
  }
  return 0;
}

// `@Spells@CombatSpellEffect(sp)` ($005C9AAC..$005CBC37) on the unit `Vars.SpellTargetUnit`: the
// cast's flag, the save modifier, the prefix's refusals, the group 1 and 15 store with Mystic
// Surge's script, the resistance roll, Web's arm and the curse stores, the dispatch with the
// direct-damage, Exaltation and Cracks Call arms and the combat-global body, and the common tail. `cause` and
// `drawn` are the translation's: the cause of the store the effect makes, its request's, and the
// outcome Warp Creature's draw is taken to have picked. Returns 0 where the effect ran, else the
// address of the refusal that skipped it: a prefix refusal, which leaves for the routine's
// cleanup, a failed resistance roll, which joins the common tail without the curse's store, Warp
// Creature's refused outcome (WarpCreatureEffect), or Ice Bolt's Frozen gate, which joins it
// without the store (ApplyDamageSpell), Cracks Call's script leaving the unit unburied
// (SpellCracksCall_CAS), or the script's refusal of a curse no face of its own roll lets land
// (CoSpell_CAS). `offcard`: an off-card unit casts it (GetSpellSaveModifier).
static int64_t CombatSpellEffect(CasterEngineState *g,int64_t sp,int32_t cause,int64_t drawn,
                                 int offcard){
  ROUTINE();
  if(g->Vars.SpellHadEffect)return 0x005C9AE9;                  // $005C9AE1..$005C9AE9
  PUT(&g->Vars,SpellHadEffect,1,CAUSE_COMBAT_CAST,0x005C9AF4);
  const int64_t T=g->Vars.SpellTargetUnit;
  int64_t sm=0;                                                 // $005C9AF7
  if(sp!=150)sm=GetSpellSaveModifier(g,sp,T,offcard);           // $005C9AFC, $005C9B10
  const int64_t group=SpellGroup(sp);
  const int64_t k=spell_index(sp);
  // The calculated-record immunity refusals, each on a tag of the spell and an immunity of the
  // target; group 14 and a Nonmagic spell skip the Magic Immunity refusal ($5C9CCE, $5C9CF4).
  if(group==4||group==12||group==13||group==14||group==16       // $005C9B3B..$005C9B4B
     ||sp==5||sp==68||sp==89){                                  // $005C9B50..$005C9B5D
    const Rec_Units *c=calc_unit(g,T);
    if(VAR_SPELLTABLE_STONING[k]&&c->stoningimmunity)return 0x005C9BBB;
    if(group!=4&&VAR_SPELLTABLE_ILLUSION[k]&&c->illusionimmunity)return 0x005C9C43;
    if(VAR_SPELLTABLE_DEATH[k]&&c->deathimmunity)return 0x005C9CA5;
    if(group!=14&&!VAR_SPELLTABLE_NONMAGIC[k]&&c->magicimmunity)return 0x005C9D2D;
    if(VAR_SPELLTABLE_FIRE[k]&&c->Fireimmunity)return 0x005C9D8F;
    if(VAR_SPELLTABLE_COLD[k]&&c->coldimmunity)return 0x005C9DF1;
    if(VAR_SPELLTABLE_POISON[k]&&c->poisonimmunity)return 0x005C9E53;
    if(VAR_SPELLTABLE_CORPOREAL[k]&&c->noncorporeal)return 0x005C9EB5;
  }
  if(sp==134&&calc_unit(g,T)->EnchantmentFlags[26-1])return 0x005C9EFA;  // $005C9EBF..$005C9EFF
  if(sp==64&&calc_unit(g,T)->EnchantmentFlags[26-1])return 0x005C9F3C;   // $005C9F04..$005C9F41
  if(group==15||group==1){                                      // $005C9F46..$005C9F90
    const int64_t e=SpellIDToUnitEnchantment(sp);               // $005C9F95
    if(e<1||e>100)HALT("CombatSpellEffect: the enchantment is outside CombatEnchantmentFlags[1..100] "
      "(BoundErr, $005C9FA0).");
    PUT_AT(base_unit(g,T),CombatEnchantmentFlags,e-1,1,cause,0x005C9FD3);
    // `SetScriptNumVar('TU', SpellTargetUnit, 1)` ($005C9FF3) and
    // `RunScript(MysticSurgeScript, True)` ($005CA001), whose script is `SpellMysticSurge`
    // (F855.evidence.md, `@Vars@MysticSurgeScript`).
    if(sp==SP_MYSTIC_SURGE)SpellMysticSurge_CAS(g,T);           // $005C9FDB
  }
  if(!(group==16||group==13||group==14||sp==68||sp==89)){       // $005CA006..$005CA082
    int64_t refused;
    if(CombatSpellEffect_dispatch_heads(g,sp,cause,&refused))return refused;  // $005CA369
    if(group==10){                                              // $005CBB4E, $005CBB53
      // The combat-global body ($005CBB55..$005CBBCA, F856.3.evidence.md extent 5):
      // `CD.CombatEnchantments[j, SpellIDToCombatGlobalEnchantment(sp)] := k`, `j` the side whose
      // half-turn it is, 2 on an attacker turn and 1 otherwise, and `k` 1, or
      // `CounterMagicStartingStrength` for Counter Magic, which no request casts.
      const int64_t j=g->CD.attackerturn?2:1;                   // $005CBB5A..$005CBB6C
      const int64_t v=1;                                        // $005CBB73
      if(sp==0x33)                                              // $005CBB7A
        NOT_PORTED("CombatSpellEffect's Counter Magic strength, CounterMagicStartingStrength "
          "($005CBB87)");
      const int64_t e=SpellIDToCombatGlobalEnchantment(sp);     // $005CBB8D
      if(e<1||e>100)HALT("CombatSpellEffect: the combat global is outside "
        "CombatEnchantments[.., 1..100] (BoundErr, $005CBB92).");
      PUT_AT(&g->CD,CombatEnchantments,(j-1)*100+e-1,v,cause,0x005CBBC3);
    }
    return CombatSpellEffect_common_tail(g,sp,cause);           // $005CBBCA
  }
  // The resistance roll in the spell's realm, with the caster `@Vars@Caster` for Fate Mastery;
  // group 14 casts none.
  if(group!=14                                                  // $005CA088..$005CA0AC
     &&ResistanceRoll_cast(g,T,VAR_SPELLTABLE_REALM[k],sm,1,g->Vars.Caster)<=0){  // $005CA0E5, $005CA0EC
    CombatSpellEffect_common_tail(g,sp,cause);                  // $005CBBCA
    return 0x005CA0EC;
  }
  if(sp==68)NOT_PORTED("CombatSpellEffect's arm for spell 68 ($005CA0F2..$005CA128)");
  if(sp==5){                                                    // $005CA12D
    // Web: twelve web left and the combat-layer `EncWeb` (17).
    PUT(base_unit(g,T),webleft,12,cause,0x005CA15B);
    PUT_AT(base_unit(g,T),CombatEnchantmentFlags,ENC_WEB-1,1,cause,0x005CA18B);
    return CombatSpellEffect_common_tail(g,sp,cause);           // $005CA193 → $005CBBCA
  }
  if(sp==89){                                                   // $005CA198
    const int64_t refused=WarpCreatureEffect(g,T,drawn,cause);  // $005CA1A5
    if(refused)return refused;
    return CombatSpellEffect_common_tail(g,sp,cause);           // $005CBBCA
  }
  const int64_t e=SpellIDToUnitEnchantment(sp);                 // $005CA1B2
  if(e<1||e>100)HALT("CombatSpellEffect: the curse's enchantment is outside "
    "CombatEnchantmentFlags[1..100] (BoundErr, $005CA1BD).");
  PUT_AT(base_unit(g,T),CombatEnchantmentFlags,e-1,1,cause,0x005CA1F0);
  if(sp==46)NOT_PORTED("CombatSpellEffect's arm for spell 46 after its store ($005CA1F8..$005CA2E7)");
  if(sp==172||sp==73)
    NOT_PORTED("CombatSpellEffect's word copy for spells 172 and 73 ($005CA2EF..$005CA35C)");
  return CombatSpellEffect_common_tail(g,sp,cause);             // $005CBBCA
}
