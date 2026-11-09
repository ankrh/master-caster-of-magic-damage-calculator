// The admission screens a request's cast runs (CLAUDE.md, *Rulings*: in CoM2 a request's admission
// runs the human's cast, `SpellInvalidConditions` and then the target screen), ported on the engine
// state's records: the spell-table accessors they read; `@Uispell@SpellInvalidConditions`
// (Reference docs/Caster binary/F853.2.evidence.md, T1); and
// `@Spelltargeting@ValidUnitSpellTarget` (F264.1.evidence.md, its head; F368.evidence.md, its
// single-spell arms; F347.evidence.md, `Immunitycheck` and its unit-target tail). Each screen
// returns its result with the address of the last test that set it, which names a refusal.
// Neither screen writes a record: `SpellInvalidConditions`' messages and dialog codes (`Rederror`,
// `YESNOWINDOW`, `ConfirmSpell`) are the spellbook's, which nothing the calculator ports reads.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// --- The spell table ---
//
// `@Vars@SpellTable[sp]`, `array[0..400]`, as startup loads it (VAR_SPELLTABLE_<MEMBER>,
// CASTER_SPELL_TABLE_MEMBERS in Calculator/caster_abi.js): every accessor range-checks its index
// against the declared 0..400 (`cmp eax,$190; jbe`, F464.1.evidence.md; spell_index,
// native/caster/spelleffect.c).
static int64_t spell_row(int64_t sp){return spell_index(sp);}
// `@Castercore@SpellGroup(sp)` ($00643530, F264.1.evidence.md, *`SpellTableT` layout*): +$2C.
static int64_t SpellGroup(int64_t sp){return VAR_SPELLTABLE_SPELLGROUP[spell_row(sp)];}

// `@Spells@IsOverlandSpell(sp)` ($005C2394..$005C23D6, F464.1.evidence.md T1): `Loc` (+$38) read
// as a Cardinal is below 8.
static int IsOverlandSpell(int64_t sp){
  return (uint32_t)VAR_SPELLTABLE_LOC[spell_row(sp)]<8;        // $005C23B6..$005C23C3
}

// `@Spells@SpellIDToUnitEnchantment(sp)` ($005C2F24..$005C2FA1, F347.evidence.md): the spell's
// `EnchantmentID` (+$90), 0 read as -1 ($005C2F5C), and -1 for a group outside {1, 13..16}
// ($005C2F86..$005C2F93).
static int64_t SpellIDToUnitEnchantment(int64_t sp){
  int64_t result=VAR_SPELLTABLE_ENCHANTMENTID[spell_row(sp)];
  if(result==0)result=-1;                                       // $005C2F5C
  int64_t group=SpellGroup(sp);
  if(group!=1&&(group<13||group>16))result=-1;                  // $005C2F86..$005C2F93
  return result;
}
// `@Spells@SpellIDToGlobalEnchantment(sp)` ($005C2D40..$005C2DB5, F464.1.evidence.md T2): the
// spell's `EnchantmentID` where its group is 9, else -1; 0 read as -1.
static int64_t SpellIDToGlobalEnchantment(int64_t sp){
  int64_t result=SpellGroup(sp)==9?VAR_SPELLTABLE_ENCHANTMENTID[sp]:-1;  // $005C2D68, $005C2D9A
  if(result==0)result=-1;                                       // $005C2DA1..$005C2DA7
  return result;
}
// `@Spells@SpellIDToCityEnchantment(sp)` ($005C2EA8..$005C2F22, F464.1.evidence.md T3): as
// SpellIDToGlobalEnchantment, for a group of 2 or 3.
static int64_t SpellIDToCityEnchantment(int64_t sp){
  int64_t group=SpellGroup(sp);
  int64_t result=(uint32_t)(group-2)<2?VAR_SPELLTABLE_ENCHANTMENTID[sp]:-1;  // $005C2ED4..$005C2EDA
  if(result==0)result=-1;                                       // $005C2F0E..$005C2F14
  return result;
}
// `@Spells@SpellIDToCombatGlobalEnchantment(sp)` ($005C2E30..$005C2EA5, F856.3.evidence.md): the
// spell's `EnchantmentID` where its group is 10 and the ID is not 0, else -1 ($005C2E58,
// $005C2E7E, $005C2E8A, $005C2E97).
static int64_t SpellIDToCombatGlobalEnchantment(int64_t sp){
  int64_t id=VAR_SPELLTABLE_ENCHANTMENTID[spell_row(sp)];
  return SpellGroup(sp)==10&&id!=0?id:-1;
}

// Whether a combat cast of `sp` is untargeted, `@Spelltargeting@UntargetedSpell(sp)`
// ($0053D6E0..$0053D808), which `ProcessUI` reads to hand the spell to `CastSpell` with no target
// screen ($006E05FB..$006E0613, F459.8.evidence.md). Its result starts False and each of its eight
// tests can only set it True (F886.evidence.md); in combat, of the spells the request list offers,
// only the group-10 test ($0053D76F..$0053D776) sets it, so the routine is this test for every
// offered request. Every other combat request is screened by `ValidCombatSpellTarget`, whose arms
// 1 and 2 admit each of them (F856.2.evidence.md, *The CoM2 control set*).
static int UntargetedCombatGlobal(int64_t sp){
  return SpellGroup(sp)==10;
}

// --- The game state the screens read ---

// `@Wizard@HasGlobalEnchantment(w, ge)` ($00590DAC..$00590E07, `Combat.CallClosureHelpers.pas`):
// True for the neutral player ($00590DB8..$00590DC2), else the wizard's flag.
static int HasGlobalEnchantment(CasterEngineState *g,int64_t w,int64_t ge){
  if(w==NEUTRAL_PLAYER)return 1;                                // $00590DB8..$00590DC2
  if(ge<1||ge>100)HALT("HasGlobalEnchantment: the enchantment is outside its [1..100].");
  return wizard_record(g,w)->GlobalEnchantments[ge-1]!=0;       // $00590DC4..$00590DFD
}

// `GetReviveTargets`' tests of spell `sp` on the unit `i` after its `incombat`, `dead` and
// `irrecoverable` tests ($005BF255..$005BF3BE): for Raise Dead not calculated Fantastic and of
// calculated owner `w`, for Animate Dead not a calculated hero, not combat-summoned, not calculated
// Undead and not calculated Magic Immune. The game waives the Magic Immunity test for a unit of
// calculated owner 0, the literal ($005BF382); the port does not, so that no result depends on
// which side is the human (CLAUDE.md, *Deliberate deviations*: Magic Immune units are not
// animated). The address of the test that refuses the unit, 0 where it is listed.
static int64_t revive_candidate_refusal(CasterEngineState *g,int64_t i,int64_t w,int64_t sp){
  const Rec_BaseUnits *b=base_unit(g,i);
  const Rec_Units *c=calc_unit(g,i);
  if(sp==0x89){                                                 // $005BF255
    if(c->Fantastic)return 0x005BF27C;                          // $005BF27C
    if(c->owner!=w)return 0x005BF2AA;                           // $005BF2AA
    return 0;
  }
  if(sp!=0xC3)return 0x005BF2C1;                                // $005BF2C1
  if(c->ishero)return 0x005BF2EC;                               // $005BF2EC
  if(b->combatsummoned)return 0x005BF31E;                       // $005BF31E
  if(c->EnchantmentFlags[ENC_UNDEAD-1])return 0x005BF350;       // $005BF350
  if(c->magicimmunity)return 0x005BF3B0;                        // $005BF3B0
  return 0;
}

// `GetReviveTargets`' tests of spell `sp` on the unit `i`: in combat, dead and not irrecoverable
// ($005BF1E3, $005BF215, $005BF247), then revive_candidate_refusal's. The address of the test that
// refuses the unit, 0 where it is listed.
static int64_t revive_listing_refusal(CasterEngineState *g,int64_t i,int64_t w,int64_t sp){
  const Rec_BaseUnits *b=base_unit(g,i);
  if(!b->incombat)return 0x005BF1E3;                            // $005BF1E3
  if(!b->dead)return 0x005BF215;                                // $005BF215
  if(b->irrecoverable)return 0x005BF247;                        // $005BF247
  return revive_candidate_refusal(g,i,w,sp);
}

// `@Spells@GetReviveTargets(w, sp, var L)` ($005BF188..$005BF402, F856.1.evidence.md extent 9):
// the count of the units the list holds, in ascending index, those revive_listing_refusal lists.
// The list's members are not kept: the screen reads only their count.
static int64_t GetReviveTargets(CasterEngineState *g,int64_t w,int64_t sp){
  int64_t count=0;                                              // $005BF19C
  for(int64_t i=1;i<=g->GD.Maxunits;i++)                        // $005BF1A2..$005BF1B8
    if(!revive_listing_refusal(g,i,w,sp))count++;               // $005BF3C3
  return count;
}

// The caster player `w` a screen judges a request's cast for: the player of the side that casts it
// (CLAUDE.md, *Rulings*: each screen takes the caster's side's player in place of the 0 the
// human's cast passes as its caster). A neutral or an out-of-range caster halts: no request is
// cast by one.
static void caster_check(int64_t w){
  if(w<0||w>=CASTER_PLAYERS)HALT("A request's caster is no player of the cards' sides.");
}

// --- `@Uispell@SpellInvalidConditions` ---

// A screen's result and the address of the last test that set it, 0 where none did.
typedef struct{int64_t result;int64_t site;}ScreenResult;

// `@Uispell@SpellInvalidConditions(sp)` ($006590A4..$006598CE, F853.2.evidence.md T1), judged for
// the caster `w` in place of its literal 0 (caster_check): True where no test fails, else False
// with the address of the last failing test's `Result := False` (no test stops the later ones,
// and the message the last one writes is the one shown). Its cost test (C1a) and its test of an
// overland spell already being cast (O1b) are taken as passing (CLAUDE.md, *Rulings*). A request
// is a wizard's cast, so `@Castercore@Caster` is the wizard's player, nonnegative, and C1's
// unit-caster arm (C1b) is not reached. An arm whose reads the engine state does not hold is
// reached only by a spell no request casts, and halts.
static ScreenResult SpellInvalidConditions(CasterEngineState *g,int64_t sp,int64_t w){
  ROUTINE();
  caster_check(w);
  ScreenResult r={1,0};                                         // $006590EC
  #define FAIL(address) (r.result=0,r.site=(address))
  if(Iscombat(g)){                                              // $006590F0..$006590F7
    // C1: `Caster >= 0` ($006590FD), whose `CanAffordCombatSpell` is taken as passing.
    // C2 Magic Vortex: `ownedvortexes(w)`, `CD.NofVortex[2]` if `Attacker = w`, else `[1]`.
    if(sp==0x69){                                               // $0065914A
      int64_t owned=g->Vars.Attacker==w?g->CD.NofVortex[1]:g->CD.NofVortex[0];
      if(owned>=3)FAIL(0x00659166);                             // $00659150..$0065915A
    }
    // C3 walls.
    if(sp==0x57||sp==0xB2){                                     // $0065916A..$00659177
      int64_t c=city_on_tile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $00659190
      if(!(c>0))FAIL(0x006591A8);                               // $00659198
      else if(g->Vars.Defender!=w)FAIL(0x006591C1);             // $006591AE..$006591B5
      else SUPPORT_GAP("SpellInvalidConditions: a wall spell's own-city test reads "
        "CityEnchantmentOwner, which no request reaches ($006591C7..$00659206).");
    }
    // C4 Heroic Heart: an own live hero in combat.
    if(sp==0xCC){                                               // $00659216
      int b=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $00659223
        if(base_unit(g,i)->incombat&&!base_unit(g,i)->dead&&base_unit(g,i)->ishero
           &&calc_unit(g,i)->owner==w)b=1;                      // $00659240..$00659264
      if(!b)FAIL(0x00659278);
    }
    // C5 Star Fires and Exorcise: an enemy live calculated-Fantastic unit in combat.
    if(sp==0x7A||sp==0x86){                                     // $00659286..$00659293
      int b=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $00659299
        if(base_unit(g,i)->incombat&&!base_unit(g,i)->dead&&calc_unit(g,i)->Fantastic
           &&calc_unit(g,i)->owner!=w)b=1;                      // $006592B6..$006592DA
      if(!b)FAIL(0x006592EE);
    }
    // C6 Darkness under Eternal Night, any player's, 0..Maxwizards.
    if(sp==0xA9){                                               // $006592FC
      int b=0;
      for(int64_t j=0;j<=g->GD.Maxwizards;j++)                  // $00659309..$00659316
        if(HasGlobalEnchantment(g,j,GE_ETERNAL_NIGHT))b=1;      // $0065931D..$0065932C
      if(b)FAIL(0x00659340);
    }
    // C7 Animate Dead and C8 Raise Dead: a unit the spell can return.
    if(sp==0xC3&&GetReviveTargets(g,w,sp)==0)FAIL(0x0065936D);  // $0065934E..$0065936B
    if(sp==0x89&&GetReviveTargets(g,w,sp)==0)FAIL(0x0065939A);  // $0065937B..$00659398
    // C9 a combat global already in effect on the side whose turn it is.
    if(SpellGroup(sp)==0x0A){                                   // $006593A8..$006593B3
      int64_t i=g->CD.attackerturn?2:1;                         // $006593B5..$006593C7
      if(CombatEnchantment(g,i,SpellIDToCombatGlobalEnchantment(sp))>0)  // $006593CE..$006593E2
        FAIL(0x006593EE);
    }
    // C10 group 16: an enemy live calculated-normal unit in combat.
    if(SpellGroup(sp)==0x10){                                   // $006593F2..$006593FD
      int b=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $00659403
        if(base_unit(g,i)->incombat&&!base_unit(g,i)->dead&&!calc_unit(g,i)->Fantastic
           &&calc_unit(g,i)->owner!=w)b=1;                      // $00659420..$00659444
      if(!b)FAIL(0x00659458);
    }
    // C11 group 15: an own live base-normal unit in combat.
    if(SpellGroup(sp)==0x0F){                                   // $00659466..$00659471
      int b=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $00659477
        if(base_unit(g,i)->incombat&&!base_unit(g,i)->dead&&!base_unit(g,i)->Fantastic
           &&calc_unit(g,i)->owner==w)b=1;                      // $00659494..$006594B8
      if(!b)FAIL(0x006594CC);
    }
    // C12 Holy Weapon under the caster's Holy Arms.
    if(sp==0x7C&&HasGlobalEnchantment(g,w,GE_HOLY_ARMS))FAIL(0x006594F8);  // $006594DA..$006594F2
  }else{
    // O1: the `ConfirmSpell` store is the spellbook's, and the test of a spell already being cast
    // (O1b, $0065952A..$00659540) is taken as passing.
    // O2 the hero summons: the caster holds at most five heroes (`Heroesowned`, base records).
    if(sp==0xD0||sp==0xD4||sp==0x8E){                           // $00659544..$0065955D
      int64_t heroes=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $00593503..$00593558
        if(base_unit(g,i)->owner==w&&base_unit(g,i)->ishero&&!base_unit(g,i)->dead)heroes++;
      if(heroes>=6)FAIL(0x00659576);                            // $0065955F..$00659569
    }
    if(sp==0x4C)SUPPORT_GAP("SpellInvalidConditions: Spell Binding's tests read the wizard's "
      "SpellBindingCooldown and SpellBindingUses, which no request reaches ($0065957A..$0065964F).");
    if(sp==0xD7)SUPPORT_GAP("SpellInvalidConditions: Tree of Knowledge's test reads the wizard's "
      "Treecast, which no request reaches ($0065964F..$00659671).");
    // O6 Chosen: one living Chosen of the caster's at a time.
    if(sp==0x8E){                                               // $00659671
      int b=0;
      for(int64_t i=1;i<=g->GD.Maxunits;i++)                    // $0065967E
        if(calc_unit(g,i)->owner==w&&!base_unit(g,i)->dead
           &&base_unit(g,i)->unittype==VAR_UNITCHOSEN)b=1;      // $0065969B..$006596BA
      if(b)FAIL(0x006596D8);
    }
    if(sp==0xD2)SUPPORT_GAP("SpellInvalidConditions: Disjunction's test reads @Vars@MaxGlobals, "
      "which no request reaches ($006596DC..$00659747).");
    if(sp==0x85)SUPPORT_GAP("SpellInvalidConditions: Resurrection's test reads the wizard's "
      "HeroState, which no request reaches ($00659747..$00659775).");
    // O9 Holy Weapon under the caster's Holy Arms.
    if(sp==0x7C&&HasGlobalEnchantment(g,w,GE_HOLY_ARMS))FAIL(0x0065978B);  // $00659775..$00659789
    if(sp==0x3A||sp==0xAB||SpellGroup(sp)==6)
      SUPPORT_GAP("SpellInvalidConditions: a wizard-targeted spell's test reads the wizards' "
        "diplomatic contact, which no request reaches ($00659799..$006597FA).");
    // O11 a global enchantment the caster already holds.
    if(SpellIDToGlobalEnchantment(sp)!=-1                       // $006597FA..$00659803
       &&HasGlobalEnchantment(g,w,SpellIDToGlobalEnchantment(sp)))FAIL(0x00659825);  // $00659805..$00659818
    if(SpellGroup(sp)==2&&SpellIDToCityEnchantment(sp)!=-1&&sp!=0x48)  // $00659829..$00659845
      SUPPORT_GAP("SpellInvalidConditions: a city enchantment's test reads every city's owner "
        "and enchantments, which no request reaches ($00659847..$006598A1).");
  }
  #undef FAIL
  return r;
}

// --- `@Spelltargeting@ValidUnitSpellTarget` ---

// The target-screen codes the routine writes (SharedConstants.pas:500-538, F264.1.evidence.md).
#define SPT_VALID 0
#define SPT_MUST_BE_OWN (-3)
#define SPT_MUST_BE_NORMAL (-4)
#define SPT_MUST_BE_FANTASTIC (-5)
#define SPT_ALREADY_HAS_BUFF (-6)
#define SPT_ALREADY_HAS_ABILITY (-7)
#define SPT_MUST_BE_CORPOREAL (-8)
#define SPT_ALREADY_HAS_MAX_RESISTANCE (-9)
#define SPT_HAS_IMMUNITY (-10)
#define SPT_NO_HEROES (-11)
#define SPT_NO_SHIPS (-12)
#define SPT_MUST_BE_ENEMY (-14)
#define SPT_NO_HEALING (-26)
#define SPT_NO_SETTLERS (-37)

// `@Spelltargeting@Immunitycheck(w)` ($0053C714..$0053C752, F347.evidence.md) is taken as True
// (CLAUDE.md, *Rulings*: a unit-targeted spell's immunity screen runs), so the target's calculated
// immunities refuse the spells whose target tail reaches them.
static int Immunitycheck(int64_t w){
  (void)w;
  return 1;
}

// `@Spelltargeting@ValidUnitSpellTarget(w, u, sp)` ($0053DB78..$0053E9BA): the caster `w`'s
// screen of unit `u` for spell `sp`. `Result` starts `SPTValid` ($0053DB89) and each test that
// fires overwrites it, none exiting early, so the last test that fires, in address order, is
// returned with its store's address: the head (F264.1.evidence.md; F368.evidence.md, A1..A4), the
// single-spell arms (F368.evidence.md, C1..C27 with A5..A8) and the unit-target tail behind
// `Immunitycheck` (F347.evidence.md, T1..T9).
static ScreenResult ValidUnitSpellTarget(CasterEngineState *g,int64_t w,int64_t u,int64_t sp){
  ROUTINE();
  caster_check(w);
  const Rec_BaseUnits *b=base_unit(g,u);
  const Rec_Units *c=calc_unit(g,u);
  ScreenResult r={SPT_VALID,0};                                 // $0053DB89
  #define SET(code,address) (r.result=(code),r.site=(address))
  int64_t group=SpellGroup(sp);                                 // $0053DB8C (+$2C)
  // A1..A4: ownership and the normal-unit tests.
  if((group==1||group==15||sp==125||sp==148)&&c->owner!=w)SET(SPT_MUST_BE_OWN,0x0053DBF7);  // $0053DBEA
  if((group==13||group==14||group==16||sp==5||sp==67||sp==68||sp==89)&&c->owner==w)  // $0053DC67
    SET(SPT_MUST_BE_ENEMY,0x0053DC74);
  if(group==15&&b->Fantastic)SET(SPT_MUST_BE_NORMAL,0x0053DCCF);  // $0053DCC5
  if(group==16&&c->Fantastic)SET(SPT_MUST_BE_NORMAL,0x0053DD2A);  // $0053DD20
  // C1..C27 and A5..A8.
  if(sp==93&&b->Fantastic)SET(SPT_MUST_BE_NORMAL,0x0053DD65);   // C1 $0053DD5B
  if(sp==130&&b->experience>=VAR_EXPTOLEVEL[4-1])               // C2 $0053DD99, $0053DDA7
    SET(SPT_ALREADY_HAS_ABILITY,0x0053DDAC);
  if(sp==172&&c->Fantastic)SET(SPT_MUST_BE_NORMAL,0x0053DDEA);  // C3 $0053DDE0
  if(sp==173&&b->Fantastic)SET(SPT_MUST_BE_NORMAL,0x0053DE28);  // C4 $0053DE1E
  if(sp==173&&c->EnchantmentFlags[ENC_UNDEAD-1])SET(SPT_MUST_BE_NORMAL,0x0053DE66);   // C5 $0053DE5C
  if(sp==173&&c->EnchantmentFlags[ENC_CC_ARMOR-1])SET(SPT_MUST_BE_NORMAL,0x0053DEA4); // C6 $0053DE9A
  if(sp==173&&c->EnchantmentFlags[ENC_CC_BREATH-1])SET(SPT_MUST_BE_NORMAL,0x0053DEE2);  // C7 $0053DED8
  if(sp==173&&c->EnchantmentFlags[ENC_CC_FLIGHT-1])SET(SPT_MUST_BE_NORMAL,0x0053DF20);  // C8 $0053DF16
  if(VAR_SPELLTABLE_NONHERO[sp]&&b->ishero)SET(SPT_NO_HEROES,0x0053DF7B);  // A5 $0053DF46, $0053DF71
  if(sp==229&&b->createoutpost)SET(SPT_NO_SETTLERS,0x0053DFB9); // C9 $0053DFAF
  if(sp==73&&!c->Fantastic)SET(SPT_MUST_BE_FANTASTIC,0x0053DFF4);  // C10 $0053DFEA
  int64_t enchantflag=SpellIDToUnitEnchantment(sp);             // A6 $0053DFFE
  if(enchantflag>-1&&sp!=5){                                    // $0053E00A, $0053E010
    if(enchantflag<1||enchantflag>100)
      HALT("ValidUnitSpellTarget: the enchantment flag is outside its [1..100].");
    if(b->OverlandEnchantmentFlags[enchantflag-1]||b->CombatEnchantmentFlags[enchantflag-1])  // $0053E050, $0053E090
      SET(SPT_ALREADY_HAS_BUFF,0x0053E09A);
  }
  if(sp==2&&u==81)SET(SPT_ALREADY_HAS_ABILITY,0x0053E0AD);      // C11 $0053E0A7: the unit index
  int64_t i=2;                                                  // A7 $0053E0B4
  if(w>0)i=0;                                                   // $0053E0BB
  if(sp==31&&b->regeneration>=i)SET(SPT_ALREADY_HAS_ABILITY,0x0053E0FD);  // C12 $0053E0F0
  if(sp==41&&b->magicimmunity)SET(SPT_ALREADY_HAS_MAX_RESISTANCE,0x0053E138);  // C13 $0053E12E
  if(sp==44&&b->missileImmunity)SET(SPT_ALREADY_HAS_ABILITY,0x0053E173);  // C14 $0053E169
  if(sp==56&&b->flying&&b->overlandmaxmoves>=6&&b->combatmaxmoves>=6)  // C15 $0053E1A8, $0053E1D6, $0053E204
    SET(SPT_ALREADY_HAS_ABILITY,0x0053E20F);
  if(sp==68&&Iscombat(g)&&b->CombatEnchantmentFlags[ENC_STASIS_COMBAT-1])  // C16 $0053E21C, $0053E249
    SET(SPT_ALREADY_HAS_BUFF,0x0053E253);
  if(sp==68&&!Iscombat(g)&&b->OverlandEnchantmentFlags[10-1])  // C17 $0053E260, $0053E28D
    SET(SPT_ALREADY_HAS_BUFF,0x0053E297);
  if(sp==69&&b->magicimmunity)SET(SPT_ALREADY_HAS_ABILITY,0x0053E2D2);  // C18 $0053E2C8
  if(sp==89&&c->EnchantmentFlags[ENC_WARP_ATTACK-1]&&c->EnchantmentFlags[ENC_WARP_DEFENSE-1]
     &&c->EnchantmentFlags[ENC_WARP_RESIST-1])                  // A8 $0053E307, $0053E335, $0053E363
    SET(SPT_ALREADY_HAS_BUFF,0x0053E36D);
  if(sp==93&&(c->EnchantmentFlags[ENC_CC_BREATH-1]||c->EnchantmentFlags[ENC_CC_ARMOR-1]
     ||c->EnchantmentFlags[ENC_CC_FLIGHT-1]))                   // C19 $0053E3A2, $0053E3D0, $0053E3FE
    SET(SPT_ALREADY_HAS_BUFF,0x0053E408);
  if(sp==99&&b->immolation)SET(SPT_ALREADY_HAS_ABILITY,0x0053E443);  // C20 $0053E439
  if(sp==131&&b->illusionimmunity)SET(SPT_ALREADY_HAS_ABILITY,0x0053E481);  // C21 $0053E477
  if(sp==164&&b->fear)SET(SPT_ALREADY_HAS_ABILITY,0x0053E4BF);  // C22 $0053E4B5
  if(sp==62&&b->invisible)SET(SPT_ALREADY_HAS_ABILITY,0x0053E4FA);  // C23 $0053E4F0
  if(sp==173&&b->transport)SET(SPT_NO_SHIPS,0x0053E538);        // C24 $0053E52E
  if(sp==168&&b->weaponimmunity&&b->noncorporeal)               // C25 $0053E56C, $0053E59A
    SET(SPT_ALREADY_HAS_ABILITY,0x0053E5A4);
  if(sp==125&&!CanHealNaturally(g,u))SET(SPT_NO_HEALING,0x0053E5BD);  // C26 $0053E5B4
  if(sp==5&&b->webleft>0)SET(SPT_ALREADY_HAS_BUFF,0x0053E5F8);  // C27 $0053E5EE
  // The unit-target tail: groups {4, 13, 14, 16} and slots {5, 68, 89}, on the calculated record.
  if(Immunitycheck(w)                                           // $0053E5FF..$0053E609
     &&(group==4||group==13||group==14||group==16||sp==5||sp==68||sp==89)){  // $0053E62E..$0053E654
    if(VAR_SPELLTABLE_COLD[sp]&&c->coldimmunity)SET(SPT_HAS_IMMUNITY,0x0053E6AE);      // T1 $0053E679, $0053E6A4
    if(VAR_SPELLTABLE_FIRE[sp]&&c->Fireimmunity)SET(SPT_HAS_IMMUNITY,0x0053E709);      // T2 $0053E6D4, $0053E6FF
    if(VAR_SPELLTABLE_POISON[sp]&&c->poisonimmunity)SET(SPT_HAS_IMMUNITY,0x0053E764);  // T3 $0053E72F, $0053E75A
    if(VAR_SPELLTABLE_CORPOREAL[sp]&&c->noncorporeal)SET(SPT_MUST_BE_CORPOREAL,0x0053E7BF);  // T4 $0053E78A, $0053E7B5
    if(VAR_SPELLTABLE_STONING[sp]&&c->stoningimmunity)SET(SPT_HAS_IMMUNITY,0x0053E81A);  // T5 $0053E7E5, $0053E810
    if(VAR_SPELLTABLE_DEATH[sp]&&c->deathimmunity)SET(SPT_HAS_IMMUNITY,0x0053E875);    // T6 $0053E840, $0053E86B
    // T7 pairs the spell's Missile tag with the unit's Cold Immunity, as the bytes do.
    if(VAR_SPELLTABLE_MISSILE[sp]&&c->coldimmunity)SET(SPT_HAS_IMMUNITY,0x0053E8D0);   // T7 $0053E89B, $0053E8C6
    if(group!=4&&VAR_SPELLTABLE_ILLUSION[sp]&&c->illusionimmunity)  // T8 $0053E8F6, $0053E91C, $0053E947
      SET(SPT_HAS_IMMUNITY,0x0053E951);
    if(c->magicimmunity&&!VAR_SPELLTABLE_NONMAGIC[sp])SET(SPT_HAS_IMMUNITY,0x0053E9AC);  // T9 $0053E97C, $0053E9A5
  }
  #undef SET
  return r;                                                     // $0053E9B3
}
