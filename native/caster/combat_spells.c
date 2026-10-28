// The combat cast of Caster.exe's `Spells` unit and its target screen, ported on the engine state's
// records: the caster accessors `@Spells@MainCaster` (Reference docs/Caster binary/
// F856.1.evidence.md, extent 11) and `@Spells@UnitCaster` (F853.2.evidence.md; F856.5.evidence.md);
// `@Combat@humancombatturn` (F856.1.evidence.md, extent 12); the combat target screen
// `@Spelltargeting@ValidCombatSpellTarget` with `@Combat@Isvalidcombattile` and
// `@Combat@CombatUnitOnTile` (F856.2.evidence.md); and `@Spells@CombatSpellEffect` ($005C9AAC):
// its prefix with `GetSpellSaveModifier` and the calculated-record immunity refusals, its group 1
// and 15 store, its resistance roll and curse stores with `WarpCreatureEffect`, the dispatch after
// them (F250.2.combat.reconstruction.md; F250.2.truesight-continuation.reconstruction.md, the heads
// at $005CA369) and the common tail every arm joins at $005CBBCA. The dispatch halts NOT_PORTED at
// each arm it does not port.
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
// predicate holds overwrites the result, the last write winning. Arm 1, the unit target, is
// ported; arms 2 to 10 halt NOT_PORTED where their predicates hold: arm 2 reads the combat terrain
// grid `CD.Terrain`, which no record states, and no request reaches arms 3 to 10
// (F856.2.evidence.md, *The CoM2 control set*). A result of 0 or more admits the target
// (`targetingresult >= 0`, F853.3.evidence.md).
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
  if(group==0||sp==137||sp==195)                                // $0053C8D4..$0053C8E8
    NOT_PORTED("ValidCombatSpellTarget's arm 2, the placement, which reads CD.Terrain "
      "($0053C8EE..$0053CB41)");
  if(group==4||group==12||sp==235)                              // $0053CB60..$0053CB94
    NOT_PORTED("ValidCombatSpellTarget's arm 3, the direct damage ($0053CB9A..$0053D096)");
  if(sp==1||sp==11||sp==82||sp==81||sp==204||sp==202||sp==105)  // $0053D096..$0053D3D6
    NOT_PORTED("ValidCombatSpellTarget's arms 4 to 10 ($0053D096..$0053D3F0)");
  return r;
}

// --- `@Spells@CombatSpellEffect` ---

// `@Spells@GetSpellSaveModifier(sp, tu)` ($005C9720..$005C9945): Mislead's count of the caster's
// Fantastic units in combat, halved toward zero (a side holds one card's unit, so the count is at
// most 1 and the halved count 0); the spell's `savepen`; for a target unit its `Undeadpen` when
// Undead and its `normalpen` or `fantasticpen`; and a casting unit's `SaveModifier`. Every unit read
// is the calculated record.
static int64_t GetSpellSaveModifier(CasterEngineState *g,int64_t sp,int64_t tu){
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
// CASTER, MAINCASTER and the six SPELLTARGET variables) and `RunScript(CombatSpellEffectScript,
// True)` ($005C9A21): CoM2's `CoSpell.CAS` holds no statement.
static void CallCombatSpellEffectScript(int64_t sp){
  (void)sp;
}

// `CombatSpellEffect`'s common tail ($005CBBCA..$005CBC0E): the script bridge, then
// `RecalculateUnits(True, -1, -1, -1)`, then the human's move-matrix refresh.
static void CombatSpellEffect_common_tail(CasterEngineState *g,int64_t sp){
  CallCombatSpellEffectScript(sp);                              // $005CBBCD
  RecalculateUnits(g,1,-1,-1,-1);                               // $005CBBDC
  if(g->CD.Selectedunit<=0)return;                              // $005CBBED
  if(!humancombatturn(g))return;                                // $005CBBEF, $005CBBF4
  NOT_PORTED("CombatSpellEffect's move-matrix refresh, CombatGetMoveMatrix ($005CBC09)");
}

// The heads of `CombatSpellEffect`'s dispatch from $005CA369 (F250.2.truesight-continuation.
// reconstruction.md, *Combat continuation*): group 4, group 12, nineteen spell ids, then group 10,
// each to its arm; a spell that meets none joins the common tail. No arm it reaches is ported.
static void CombatSpellEffect_dispatch(CasterEngineState *g,int64_t sp){
  static const int16_t ids[]={125,148,235,109,150,149,194,187,115,52,1,81,82,11,202,204,105,87,178};
  const int64_t group=SpellGroup(sp);
  if(group==4)NOT_PORTED("CombatSpellEffect's arm for group 4 ($005CA393)");  // $005CA388
  if(group==12)NOT_PORTED("CombatSpellEffect's arm for group 12 ($005CA49F)");  // $005CA494
  for(unsigned k=0;k<sizeof ids/sizeof ids[0];k++)              // $005CA575..$005CBAA3
    if(sp==ids[k])NOT_PORTED_VALUE("CombatSpellEffect's arm for spell %d ($005CA57B..$005CBAA3)",sp);
  if(group==10)NOT_PORTED("CombatSpellEffect's arm for group 10 ($005CBB55)");  // $005CBB4E, $005CBB53
  CombatSpellEffect_common_tail(g,sp);                          // $005CBBCA
}

// `@Spells@CombatSpellEffect(sp)` ($005C9AAC..$005CBC37) on the unit `Vars.SpellTargetUnit`: the
// cast's flag, the save modifier, the prefix's refusals, the group 1 and 15 store with Mystic
// Surge's script, the resistance roll and curse stores, the dispatch and the common tail. `cause`
// and `drawn` are the translation's: the cause of the store the effect makes, its request's, and
// the outcome Warp Creature's draw is taken to have picked. Returns 0 where the effect ran, else the
// address of the refusal that skipped it: a prefix refusal, which leaves for the routine's cleanup,
// a failed resistance roll, which joins the common tail without the curse's store, or Warp
// Creature's refused outcome (WarpCreatureEffect).
static int64_t CombatSpellEffect(CasterEngineState *g,int64_t sp,int32_t cause,int64_t drawn){
  ROUTINE();
  if(g->Vars.SpellHadEffect)return 0x005C9AE9;                  // $005C9AE1..$005C9AE9
  PUT(&g->Vars,SpellHadEffect,1,CAUSE_COMBAT_CAST,0x005C9AF4);
  const int64_t T=g->Vars.SpellTargetUnit;
  int64_t sm=0;                                                 // $005C9AF7
  if(sp!=150)sm=GetSpellSaveModifier(g,sp,T);                   // $005C9AFC, $005C9B10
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
    CombatSpellEffect_dispatch(g,sp);                           // $005CA369
    return 0;
  }
  // The resistance roll in the spell's realm, with the caster `@Vars@Caster` for Fate Mastery;
  // group 14 casts none.
  if(group!=14                                                  // $005CA088..$005CA0AC
     &&ResistanceRoll_cast(g,T,VAR_SPELLTABLE_REALM[k],sm,1,g->Vars.Caster)<=0){  // $005CA0E5, $005CA0EC
    CombatSpellEffect_common_tail(g,sp);                        // $005CBBCA
    return 0x005CA0EC;
  }
  if(sp==68)NOT_PORTED("CombatSpellEffect's arm for spell 68 ($005CA0F2..$005CA128)");
  if(sp==5)NOT_PORTED("CombatSpellEffect's arm for spell 5 ($005CA12D..$005CA193)");
  if(sp==89){                                                   // $005CA198
    const int64_t refused=WarpCreatureEffect(g,T,drawn,cause);  // $005CA1A5
    if(refused)return refused;
    CombatSpellEffect_common_tail(g,sp);                        // $005CBBCA
    return 0;
  }
  const int64_t e=SpellIDToUnitEnchantment(sp);                 // $005CA1B2
  if(e<1||e>100)HALT("CombatSpellEffect: the curse's enchantment is outside "
    "CombatEnchantmentFlags[1..100] (BoundErr, $005CA1BD).");
  PUT_AT(base_unit(g,T),CombatEnchantmentFlags,e-1,1,cause,0x005CA1F0);
  if(sp==46)NOT_PORTED("CombatSpellEffect's arm for spell 46 after its store ($005CA1F8..$005CA2E7)");
  if(sp==172||sp==73)
    NOT_PORTED("CombatSpellEffect's word copy for spells 172 and 73 ($005CA2EF..$005CA35C)");
  CombatSpellEffect_common_tail(g,sp);                          // $005CBBCA
  return 0;
}
