// The overland cast of Caster.exe's `Spells` unit, ported on the engine state's records:
// `@Spells@SpellEffect(sp, w)` ($005C47E4..$005C8E08) on its target `SpellTargetUnit`, with its
// prefix (Reference docs/Caster binary/F273.1b.reconstruction.md), the cost `OverlandBaseCost` and
// `TimeStop` read (F273.1d.reconstruction.md), the dispatch down to the arms it ports, and the
// common tail every arm joins at $005C84B5 (F250.2.truesight-continuation.reconstruction.md), whose
// final calls are F273.1f.reconstruction.md's. A write the tail makes that no routine reads before
// the click is not made; each such site is named where it stands.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// MASTER.CAS's `GEPowerLink`, `GETimeStop`, `GEFairyRing` and `GESeismicMastery`, and its spell
// ids `SSeismicMastery`, Chaos Channels' (spells.ini [93]) and Lycanthropy's ([173]).
#define GE_POWER_LINK 6
#define GE_TIME_STOP 7
#define GE_FAIRY_RING 8
#define GE_SEISMIC_MASTERY 9
#define SP_SEISMIC_MASTERY 34
#define SP_CHAOS_CHANNELS 93
#define SP_LYCANTHROPY 173
// The spells whose bodies stand between the group 1/15 arm's continuation and its recalculation:
// Destiny's (spells.ini [229]) and Wraith Form's ([168]).
#define SP_DESTINY 229
#define SP_WRAITH_FORM 168

// native/caster/spelltargeting.c.
static int64_t SpellIDToUnitEnchantment(int64_t sp);

// `SpellScaled(sp)`'s bound check (`cmp $190; jbe`, else `@System@@BoundErr`): the spell table
// is `array[0..400]`.
static int64_t spell_index(int64_t sp){
  if(sp<0||sp>400)HALT("SpellTable: the spell is outside its declared [0..400].");
  return sp;
}

// `@Spells@IsSliderSpell(sp)` ($005C07BC..$005C07F2): sp is 52, 202, 205, 210 or 233.
static int IsSliderSpell(int64_t sp){
  return sp==52||sp==202||sp==205||sp==210||sp==233;           // $005C07CC..$005C07E5
}

// `@Spells@OverlandBaseCost(w, sp)` ($005C2508..$005C27B5): the spell table's `CCost`, times
// the casting location's modifier for locations 0, 2, 3, 6 and 7, with the slider's share for a
// slider spell the caster is casting, and spell 209 halved under GD+$AFB8413, `GD.options`'
// fourth byte.
static int64_t OverlandBaseCost(CasterEngineState *g,int64_t w,int64_t sp){
  if(sp==207||sp==211){                                         // $005C2514..$005C2521
    if(wizard_record(g,w)->CurrentCasting==sp)                  // $005C2543
      NOT_PORTED("OverlandBaseCost's item cost, Item.getitemcost ($005C254F..$005C2583)");
  }
  int64_t Cost=VAR_SPELLTABLE_CCOST[spell_index(sp)];           // $005C25A7
  int64_t overlandmodifier=5;                                   // $005C25AE
  if(VAR_SPELLTABLE_LOC[spell_index(sp)]==3)overlandmodifier=3; // $005C25D4, $005C25DB
  if(VAR_SPELLTABLE_LOC[spell_index(sp)]==6)overlandmodifier=4; // $005C2601, $005C2608
  if(VAR_SPELLTABLE_LOC[spell_index(sp)]==7)overlandmodifier=2; // $005C262E, $005C2635
  const int64_t category=VAR_SPELLTABLE_LOC[spell_index(sp)];   // $005C265B
  if(category==0||category==2||category==3||category==6||category==7)  // $005C265F..$005C2671
    Cost=checked_mul(overlandmodifier,Cost,"OverlandBaseCost: the cost overflows ($005C267F).");
  if(w!=15){                                                    // $005C2684
    if(wizard_record(g,w)->CurrentCasting==sp&&IsSliderSpell(sp))  // $005C26AE, $005C26BD
      SUPPORT_GAP("OverlandBaseCost reads the caster's OverlandSlider, which no card states "
        "($005C26E6).");
  }
  int64_t Result=Cost;                                          // $005C2736
  if(sp==213)                                                   // $005C2739
    NOT_PORTED("OverlandBaseCost's plane-ratio scaling of spell 213 ($005C2742..$005C2789)");
  if(g->GD.options[3]&&sp==209)Result=Result/2;                 // $005C278E, $005C2797, $005C27A9
  return Result;
}

// `@Spells@TimeStop` ($005C0370..$005C03E7): the last player through `GD.Maxwizards` holding
// Time Stop, or -1, when the Time Stop counter is cleared.
static int64_t TimeStop(CasterEngineState *g){
  ROUTINE();
  int64_t Result=-1;                                            // $005C0376
  const int64_t upper=g->GD.Maxwizards;                         // $005C0382
  for(int64_t i=0;i<=upper;i++)                                 // $005C038E..$005C03CB
    if(wizard_record(g,i)->GlobalEnchantments[GE_TIME_STOP-1])  // $005C03B5
      Result=i;                                                 // $005C03C2
  if(Result==-1)                                                // $005C03CD
    PUT(&g->GD,TimeStopCounter,0,CAUSE_OVERLAND_CAST,0x005C03DA);
  return Result;
}

// `@Game@SeaworthyStack(p, x, y)` ($00537024..$0053710A): no unit on the tile is a transport or
// Wind Walking while one of them is not seaworthy, else true; true for an empty tile.
static int SeaworthyStack(CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  int seaok=0,seabad=0;                                         // $00537033..$00537037
  for(int64_t i=1;i<=g->GD.Maxunits;i++){
    if(!unitonoverlandtile(g,i,p,x,y))continue;                 // $00537065
    const Rec_Units *u=calc_unit(g,i);
    if(u->transport)seaok=1;                                    // $00537092..$0053709C
    if(u->windwalking)seaok=1;                                  // $005370C4..$005370CE
    if(!Seaworthy(g,i))seabad=1;                                // $005370D5..$005370DE
  }
  return !(seaok==0&&seabad);                                   // $005370FA, $005370FE
}

static void Checkfordrowning(CasterEngineState *g);

// `@Units@UnitDies(u, irrecoverable, w)` ($00595F3C..$005963E3; F867.2.evidence.md, X1's context,
// and F867.4.evidence.md): on a unit not yet dead, base `dead`, then for a hero the wizard's hero
// bookkeeping, and outside combat the drowning check, the recalculation of the unit's tile and the
// reset of a city there. `cause` is the caller's, the cause of the `dead` store.
static void UnitDies(CasterEngineState *g,int64_t u,int irrecoverable,int64_t w,int32_t cause){
  ROUTINE();
  (void)irrecoverable;(void)w;
  Rec_BaseUnits *b=base_unit(g,u);
  const int64_t dep=b->plane,dex=b->overlandx,dey=b->overlandy;  // $00595F7D..$00595F9B
  if(b->dead)return;                                            // $00595FCA
  PUT(b,dead,1,cause,0x00595FF4);
  // `w := Units[u].owner` for `w = -1` ($00595FFC..$0059602E) is read only by the hero arm.
  if(b->ishero)                                                 // $00596055
    NOT_PORTED("UnitDies' hero bookkeeping and item transfer ($00596063..$00596317)");
  // `RefreshUnitsOnMapStatus(True)` ($0059631F) is not made: of what it writes, the ported
  // routines read only `otherplanex`/`otherplaney`, through `unitonoverlandtile`'s other-plane
  // clause, which no query before the click takes.
  if(Iscombat(g))return;                                        // $00596324..$0059632B
  Checkfordrowning(g);                                          // $00596331
  RecalculateUnits(g,0,dep,dex,dey);                            // $00596342
  // `ResetCitydata(c)` of a city on the unit's tile ($005963C8..$005963D9) is not made: it writes
  // -999 into `CityResCache` (F827.evidence.md), which no ported routine reads.
}

// `@Game@Checkfordrowning` ($005F298C..$005F2B4B): every live unit that is not seaworthy, on a
// tile that is not land, in a stack that is not seaworthy, dies, `UnitDies(i, True, -1)`
// ($005F2B2E..$005F2B36, F857.4.evidence.md). The one live unit is the card's, the other card's
// slot being dead (native/caster/translate.c); where it dies, `drowned_site` names the call, and
// the unit takes no part in the combat (native/caster/requests.c).
static void Checkfordrowning(CasterEngineState *g){
  RecalculateUnits(g,0,-1,-1,-1);                               // $005F299C
  const int64_t count=g->GD.Maxunits;                           // $005F29A1
  for(int64_t i=1;i<=count;i++){
    const Rec_BaseUnits *b=base_unit(g,i);
    if(b->dead)continue;                                        // $005F29BE..$005F29EA
    const int64_t p=b->plane,x=b->overlandx,y=b->overlandy;     // $005F29F0..$005F2A77
    if(Seaworthy(g,i))continue;                                 // $005F2A7D
    if(!IsNonlandTile(g,p,x,y))continue;                        // $005F2A93
    if(SeaworthyStack(g,p,x,y))continue;                        // $005F2AA9
    // For a unit of player 0 the drowning report ($005F2AB6..$005F2B29) is presentation only.
    g->drowned_site=0x005F2B36;
    UnitDies(g,i,1,-1,CAUSE_DROWNING);                          // $005F2B36
  }
}

// `SpellEffect`'s common tail ($005C84B5..$005C8A0B), which every arm joins with the cost
// `ThisSpellBaseCost` the prefix computed.
static void SpellEffect_common_tail(CasterEngineState *g,int64_t sp,int64_t w,
                                    int64_t ThisSpellBaseCost){
  // The eight `SetScriptNumVar` calls (SP, W and the six SPELLTARGET variables, $005C84C2..
  // $005C855E) and `RunScript(OverlandSpellEffectScript, True)` ($005C856C): CoM2's
  // `OLSpell.CAS` holds no statement, and the one script the port runs, `CreateUnit.CAS`, reads
  // none of the eight.
  if(ThisSpellBaseCost>=370){                                   // $005C8571
    if(wizard_record(g,w)->GlobalEnchantments[GE_SEISMIC_MASTERY-1]  // $005C859A
       &&sp!=SP_SEISMIC_MASTERY)                                // $005C85A4
      NOT_PORTED("SpellEffect's Seismic Mastery trigger ($005C85AA..$005C85B7)");
  }
  if(ThisSpellBaseCost>=301){                                   // $005C85BC
    for(int64_t i=0;i<=g->GD.Maxwizards;i++){                   // $005C85C9..$005C89E9
      if(i==w)continue;                                         // $005C85E8
      if(wizard_record(g,i)->GlobalEnchantments[GE_FAIRY_RING-1])  // $005C8611
        NOT_PORTED("SpellEffect's Fairy Ring summons ($005C8622..$005C89E4)");
    }
  }
  Checkfordrowning(g);                                          // $005C89F5
  // `RefreshUnitsOnMapStatus(True)` ($005C89FC) is not made: it rebuilds the tile unit lists and
  // owner grids, which no ported routine reads, and each live unit's `otherplanex`, which
  // `unitonoverlandtile` reads only in its other-plane clause, which no query before the click
  // takes: every one is on the unit's own plane.
  // `Recalculatevisibility` ($005C8A01) is not made: it writes the map's scouting and
  // visibility, the nodes' and the players' sight of each other, which no ported routine reads
  // (CLAUDE.md, *Rulings*: a curse's caster is taken to have been able to target it).
  // `ResetAllCityData` ($005C8A06) is not made: it writes -999 into `CityResCache`
  // (F827.evidence.md), which no ported routine reads.
}

// `@Spells@SpellEffect(sp, w)` ($005C47E4..$005C8E08) on the unit `Vars.SpellTargetUnit`: the
// cast's flag, its cost with the caster's `CurrentCasting` set to it, Power Link's gain, the
// dispatch to the spell's arm, and the common tail. The arms ported are the unit enchantments' of
// groups 1 and 15 (F250.2.overland-store.reconstruction.md, the store;
// F250.2.truesight-continuation.reconstruction.md, *Overland group-1 continuation*), with
// Destiny's body (F276-source.evidence.md) and Wraith Form's (F299.evidence.md), Chaos
// Channels' (F346.evidence.md) and Lycanthropy's; the dispatch halts where it reaches another.
// `cause` is the translation's: the cause of the store the arm makes, its request's. `drawn` is the
// enchantment the outcome of the arm's random draw stores, which the request states (CLAUDE.md,
// *Rulings*), 0 for a request that states none.
static void SpellEffect(CasterEngineState *g,int64_t sp,int64_t w,int32_t cause,int64_t drawn){
  ROUTINE();
  PUT(&g->Vars,SpellHadEffect,1,CAUSE_OVERLAND_CAST,0x005C480D);
  Rec_Wizards *caster=wizard_record(g,w);
  const int64_t j=caster->CurrentCasting;                       // $005C4835
  PUT(caster,CurrentCasting,sp,CAUSE_OVERLAND_CAST,0x005C4862);
  const int64_t ThisSpellBaseCost=OverlandBaseCost(g,w,sp);     // $005C486F, $005C4874
  PUT(caster,CurrentCasting,j,CAUSE_OVERLAND_CAST,0x005C489A);
  const int64_t k=-1;                                           // $005C48A1
  if(TimeStop(g)<0){                                            // $005C48A8..$005C48AE
    for(int64_t i=0;i<=g->GD.Maxwizards;i++){                   // $005C48B4..$005C4A99
      if(!wizard_record(g,i)->GlobalEnchantments[GE_POWER_LINK-1])continue;  // $005C48F0
      if(i==w)continue;                                         // $005C4901
      NOT_PORTED("SpellEffect's Power Link gain to PowerLinkGain ($005C490A..$005C4A8C)");
    }
  }
  if(k!=-1){SpellEffect_common_tail(g,sp,w,ThisSpellBaseCost);return;}  // $005C4A9F
  if(VAR_SPELLTABLE_SPELLGROUP[spell_index(sp)]==0&&sp!=43)    // $005C4AC8, $005C4AD3
    NOT_PORTED("SpellEffect's arm for a spell of group 0 ($005C4ADD..$005C4C70)");
  if(sp==43)NOT_PORTED("SpellEffect's arm for spell 43 ($005C4C7B..$005C4CF4)");  // $005C4C75
  const int64_t group=VAR_SPELLTABLE_SPELLGROUP[spell_index(sp)];  // $005C4D18
  if(group==1||group==15){                                      // $005C4D1C..$005C4D24
    const int64_t e=SpellIDToUnitEnchantment(sp);               // $005C4D2D, $005C4D32
    if(e<0){SpellEffect_common_tail(g,sp,w,ThisSpellBaseCost);return;}  // $005C4D35..$005C4D39
    const int64_t u=g->Vars.SpellTargetUnit;                    // $005C4D3F..$005C4D44
    if(e<1||e>100)                                              // $005C4D6D..$005C4D73
      HALT("SpellEffect: the enchantment is outside OverlandEnchantmentFlags' [1..100] ($005C4D73).");
    PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,e-1,1,cause,0x005C4D79);
    // A unit that founds outposts loses its overland orders when a player other than 0 casts.
    if(calc_unit(g,u)->createoutpost&&w!=0){                    // $005C4D81..$005C4DB7
      PUT(calc_unit(g,u),overlandcommand,0,cause,0x005C4DE9);
      PUT(calc_unit(g,u),settlertox,-1,cause,0x005C4E19);
      PUT(calc_unit(g,u),settlertoy,-1,cause,0x005C4E4C);
    }
    if(sp==SP_DESTINY){                                         // $005C4E57
      RemoveNormalUniteffects(g,u,cause);                       // $005C4E6B
      const Rec_BaseUnits *d=base_unit(g,u);
      RecalculateUnits(g,0,d->plane,d->overlandx,d->overlandy); // $005C4E70..$005C4F00
    }
    // Wraith Form's body (F299.evidence.md, A): it clears the combat layer of Web and Frozen on
    // the permanent record, which the recalculation's whole-record copy then carries.
    if(sp==SP_WRAITH_FORM){                                     // $005C4F05..$005C4F12
      PUT(base_unit(g,u),webleft,0,cause,0x005C4F3A);
      PUT_AT(base_unit(g,u),CombatEnchantmentFlags,ENC_WEB-1,0,cause,0x005C4F6A);
      PUT_AT(base_unit(g,u),CombatEnchantmentFlags,ENC_FROZEN-1,0,cause,0x005C4F9A);
    }
    const Rec_BaseUnits *b=base_unit(g,u);
    RecalculateUnits(g,0,b->plane,b->overlandx,b->overlandy);   // $005C4FA2..$005C5032
    SpellEffect_common_tail(g,sp,w,ThisSpellBaseCost);          // $005C5037
    return;
  }
  if(sp==SP_CHAOS_CHANNELS){                                    // $005C503C
    ChaosChannelsEffect(g,g->Vars.SpellTargetUnit,drawn,cause); // $005C5049
    RecalculateUnit(g,g->Vars.SpellTargetUnit);                 // $005C5055
    SpellEffect_common_tail(g,sp,w,ThisSpellBaseCost);          // $005C505A
    return;
  }
  if(sp==SP_LYCANTHROPY){                                       // $005C505F
    WereWolfEffect(g,g->Vars.SpellTargetUnit);                  // $005C506F
    RecalculateUnit(g,g->Vars.SpellTargetUnit);                 // $005C507B
    SpellEffect_common_tail(g,sp,w,ThisSpellBaseCost);          // $005C5080
    return;
  }
  NOT_PORTED("SpellEffect's arms after Lycanthropy's ($005C5085..$005C84B5)");
}
