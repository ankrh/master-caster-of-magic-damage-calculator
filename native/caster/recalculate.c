// The unit-stat routines of Caster.exe's `Units` unit, ported on the engine state's records:
// `RecalculateUnits` (Reference docs/Caster binary/Units.RecalculateUnits.pas; its region a,
// $00599920..$0059A02C, Units.RecalculateUnits.R5.1a.evidence.md), and its callees
// `ApplyLevelBonus` (D21.evidence.md), `ApplyMagicWeapons` (D33.evidence.md), `Ismagicalranged`
// (Units.RecalculateUnits.pas) and `SetMaxMp` (Units.SetMaxMp.evidence.md). Every addition the
// routines make is Delphi's checked one and every narrowing assignment range-checked, so a value
// the game would raise `IntOver` or `BoundErr` on halts here.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// The `MASTER.CAS` and executable constants the routines read (Units.RecalculateUnits.pas, const
// section).
#define ENC_MAGIC 1
#define ENC_MITHRIL 2
#define ENC_ADAMANT 3
#define ENC_CONFUSION 12
#define ENC_RESIST_ELEMENTS 16
#define ENC_CC_BREATH 33
#define ENC_POSSESSION 52
#define ENC_CREATURE_BINDING 53
#define GE_KING_OF_UNDERWORLD 30
#define RC_CHAOS 18
#define UNIT_GOLEM 81

// A checked signed 32-bit addition (`add; jno`, else `@System@@IntOver`).
static int64_t checked_add(int64_t a,int64_t b,const char *overflow){
  int64_t sum=a+b;
  if(sum<INT32_MIN||sum>INT32_MAX)HALT(overflow);
  return sum;
}
// A checked Integer-to-SmallInt assignment (`+$8000; cmp $FFFF; jbe`, else `@System@@BoundErr`).
static int64_t checked_smallint(int64_t value,const char *range){
  if(value<-32768||value>32767)HALT(range);
  return value;
}
// Element `level` of a level-bonus table `array[1..20] of Integer` (`dec; cmp $13; jbe`).
static int64_t level_bonus(const int32_t *table,int64_t level,const char *range){
  if(level<1||level>20)HALT(range);
  return table[level-1];
}

// `@Units@Ismagicalranged(rt)` ($005963F4..$00596440): False below 1, else
// `Rangedtypedata[rt].Ismagic`, rt bounded 1..100 ($0059640D).
static int Ismagicalranged(int64_t rt){
  if(rt<1)return 0;
  if(rt>100)HALT("Ismagicalranged: rt reads past Rangedtypedata[1..100] ($0059640D).");
  return VAR_RANGEDTYPE_ISMAGIC[rt-1]!=0;
}

// `@Units@SetMaxMp(i)` ($00597F50..$005981F6): for a unit that is no hero with calculated MP,
// `Units[i].maxmp := LevelBonusNormalMP[level] + maxmp`.
static void SetMaxMp(CasterEngineState *g,int64_t i){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,i);
  Rec_Units *u=calc_unit(g,i);
  if(b->ishero)                                                 // $00597FB4
    NOT_PORTED("SetMaxMp's hero arm ($005980AD..$005981F2)");
  if(u->maxmp>0){                                               // $00597FE7
    int64_t bonus=level_bonus(VAR_LEVELBONUS_NORMAL_MP,u->level,
      "SetMaxMp: the level reads past LevelBonusNormalMP[1..20] ($0059801F).");
    int64_t mp=checked_add(bonus,u->maxmp,"SetMaxMp: the MP sum overflows ($00598060).");
    PUT(u,maxmp,checked_smallint(mp,"SetMaxMp: the MP fails its SmallInt range ($00598071)."),
      CAUSE_LEVEL_BONUS,0x005980A0);
  }
}

// `@Units@ApplyLevelBonus(i)` ($005981F8..$00598D86): the level tables' values for the calculated
// level, added to the calculated record; then `SetMaxMp`. Its caller, region c, is not ported.
static void ApplyLevelBonus(CasterEngineState *g,int64_t i){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,i);
  Rec_Units *u=calc_unit(g,i);
  if(b->ishero)                                                 // $0059822B
    NOT_PORTED("ApplyLevelBonus's hero arm ($00598231..$00598754)");
  // Each `Inc(Units[i].<field>, table[Units[i].level])`, checked.
  #define LEVEL_ADD(field,table,address) PUT(u,field,checked_add(u->field, \
    level_bonus(table,u->level,"ApplyLevelBonus: the level reads past a level table [1..20]."), \
    "ApplyLevelBonus: an addition overflows."),CAUSE_LEVEL_BONUS,(address))
  if(b->attack>0)LEVEL_ADD(attack,VAR_LEVELBONUS_NORMAL_ATTACK,0x005987E9);    // $00598780
  if(b->rangedtype>0){                                          // $00598823
    if(Ismagicalranged(b->rangedtype))                          // $00598854
      LEVEL_ADD(ranged,VAR_LEVELBONUS_NORMAL_MAGICRANGED,0x005988C4);
    else LEVEL_ADD(ranged,VAR_LEVELBONUS_NORMAL_MISSILERANGED,0x0059893B);
  }
  LEVEL_ADD(defense,VAR_LEVELBONUS_NORMAL_DEFENSE,0x005989B0);
  LEVEL_ADD(resistance,VAR_LEVELBONUS_NORMAL_RESIST,0x00598A25);
  if(b->thrown>0)LEVEL_ADD(thrown,VAR_LEVELBONUS_NORMAL_THROWN,0x00598AC8);    // $00598A5F
  if(b->firebreath>0)                                           // $00598B02
    LEVEL_ADD(firebreath,VAR_LEVELBONUS_NORMAL_BREATH,0x00598B6B);
  if(b->lightningbreath>0)                                      // $00598BA5
    LEVEL_ADD(lightningbreath,VAR_LEVELBONUS_NORMAL_BREATH,0x00598C0E);
  LEVEL_ADD(hp,VAR_LEVELBONUS_NORMAL_HP,0x00598C83);
  LEVEL_ADD(hitchance,VAR_LEVELBONUS_NORMAL_HIT,0x00598CF8);
  // The table the loader fills from [Hero] ToDefend ($00630D7B..$00630DAD), D21.evidence.md.
  LEVEL_ADD(defendchance,VAR_LEVELBONUS_NORMAL_TODEF,0x00598D6D);
  #undef LEVEL_ADD
  SetMaxMp(g,i);                                                // $00598D7E
}

// `@Units@ApplyMagicWeapons(i)` ($00598D88..$005992CC): for a unit whose persistent record has a
// magic weapon of any material, the calculated magic-weapon flag unless a rival player holds King
// of the Underworld, the To Hit bonus, and the material's strength: 0 for Magic, 1 for Mithril and
// 2 for Adamantium. Its caller, region c, is not ported.
static void ApplyMagicWeapons(CasterEngineState *g,int64_t i){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,i);
  Rec_Units *u=calc_unit(g,i);
  if(!(b->EnchantmentFlags[ENC_MAGIC-1]||b->EnchantmentFlags[ENC_MITHRIL-1]  // $00598DBD,
       ||b->EnchantmentFlags[ENC_ADAMANT-1]))return;            // $00598DEB, $00598E19
  int flag=1;                                                   // $00598E1F
  for(int64_t j=0;j<=g->GD.Maxwizards;j++){                     // $00598E23..$00598EA0
    if(j>13)HALT("ApplyMagicWeapons: the player reads past Wizards[0..13].");
    if(u->owner!=j&&wizard_record(g,j)->GlobalEnchantments[GE_KING_OF_UNDERWORLD-1])
      flag=0;                                                   // $00598E6A, $00598E94, $00598E96
  }
  int64_t material=0;                                           // $00598EA2
  if(flag)PUT_AT(u,EnchantmentFlags,ENC_MAGIC-1,1,CAUSE_MAGIC_WEAPON,0x00598ED1);
  if(b->EnchantmentFlags[ENC_MITHRIL-1])material=1;             // $00598F05, $00598F07
  if(b->EnchantmentFlags[ENC_ADAMANT-1])material=2;             // $00598F3A, $00598F3C
  const int64_t hit=VAR_MAGICWEAPONBONUSHIT;
  if(b->attack>0){                                              // $00598F6F
    PUT(u,hitchancemelee,checked_add(u->hitchancemelee,hit,
      "ApplyMagicWeapons: the melee To Hit overflows."),CAUSE_MAGIC_WEAPON,0x00598FA1);
    PUT(u,attack,checked_add(u->attack,material,"ApplyMagicWeapons: the attack overflows."),
      CAUSE_WEAPON_MATERIAL,0x00598FD6);
    PUT(u,attackbonus,checked_smallint(u->attackbonus+material,
      "ApplyMagicWeapons: the attack bonus fails its SmallInt range."),CAUSE_WEAPON_MATERIAL,
      0x00599055);
  }
  PUT(u,defense,checked_add(u->defense,material,"ApplyMagicWeapons: the defense overflows."),
    CAUSE_WEAPON_MATERIAL,0x00599084);
  PUT(u,defensebonus,checked_smallint(u->defensebonus+material,
    "ApplyMagicWeapons: the defense bonus fails its SmallInt range."),CAUSE_WEAPON_MATERIAL,
    0x00599103);
  if(!Ismagicalranged(u->rangedtype)){                          // $00599136, $0059913D
    PUT(u,ranged,checked_add(u->ranged,material,"ApplyMagicWeapons: the ranged overflows."),
      CAUSE_WEAPON_MATERIAL,0x0059916A);
    PUT(u,rangedbonus,checked_smallint(u->rangedbonus+material,
      "ApplyMagicWeapons: the ranged bonus fails its SmallInt range."),CAUSE_WEAPON_MATERIAL,
      0x005991E9);
    PUT(u,hitchanceranged,checked_add(u->hitchanceranged,hit,
      "ApplyMagicWeapons: the ranged To Hit overflows."),CAUSE_MAGIC_WEAPON,0x0059921D);
  }
  if(u->thrown>0){                                              // $00599257
    PUT(u,hitchancethrown,checked_add(u->hitchancethrown,hit,
      "ApplyMagicWeapons: the thrown To Hit overflows."),CAUSE_MAGIC_WEAPON,0x00599285);
    PUT(u,thrown,checked_add(u->thrown,material,"ApplyMagicWeapons: the thrown overflows."),
      CAUSE_WEAPON_MATERIAL,0x005992BA);
  }
}

// `@Units@RecalculateUnits(com, tap, tax, tay)` ($00599920): each live unit, in combat only when
// `com`, and on the square (tap, tax, tay) unless tax is -1, recalculated from its persistent
// record. Region a ($00599920..$0059A02C) is ported; region c, which follows it for each unit, is
// not.
static void RecalculateUnits(CasterEngineState *g,int com,int64_t tap,int64_t tax,int64_t tay){
  ROUTINE();
  PUT(&g->CD,DefenderSight,0,CAUSE_SIGHT_RESET,0x0059994D);
  PUT(&g->CD,AttackerSight,0,CAUSE_SIGHT_RESET,0x00599959);
  int64_t count=g->GD.Maxunits;                                 // $00599960..$00599973
  if(count<=0)                                                  // $0059996D
    NOT_PORTED("RecalculateUnits region e ($005A6822..$005A7A70)");
  // `prevmaxmoves: array[1..39999] of Integer`, which region e reads; the engine state holds
  // units 1 and 2.
  int32_t prevmaxmoves[3];
  for(int64_t i=1;i<=count;i++){
    Rec_BaseUnits *b=base_unit(g,i);
    if(b->dead)continue;                                        // $005999A9
    if(com&&!b->incombat)continue;                              // $005999B3, $005999E1
    if(tax!=-1){                                                // $005999EB
      if(b->plane!=tap)continue;                                // $00599A1F
      if(b->overlandx!=tax)continue;                            // $00599A53
      if(b->overlandy!=tay)continue;                            // $00599A87
    }
    Rec_Units *u=calc_unit(g,i);
    if(i>39999)HALT("RecalculateUnits: i reads past prevmaxmoves[1..39999] ($00599ABD).");
    prevmaxmoves[i]=u->combatmaxmoves;                          // $00599ACB
    // Units[i] := BaseUnits[i], the whole record ($00599B2E): each Units field the BaseUnits
    // field at the same place holds.
    for(int32_t f=0;f<RECORD_FIELD_COUNT;f++){
      const RecordField *from=&RECORD_FIELDS[f];
      if(from->family!=RECORD_BaseUnits)continue;
      int32_t to=f+RECORD_FIELD(u,attack)-RECORD_FIELD(b,attack);
      if(to<0||to>=RECORD_FIELD_COUNT||RECORD_FIELDS[to].family!=RECORD_Units
         ||RECORD_FIELDS[to].offset!=from->offset||RECORD_FIELDS[to].count!=from->count)
        HALT("RecalculateUnits: the Units fields do not match the BaseUnits fields.");
      for(int32_t e=0;e<(from->count?from->count:1);e++)
        record_put(&u->head,to,from->count?e:RECORD_NO_INDEX,
          record_load((const unsigned char *)b+from->offset+e*from->bytes,from),__func__,
          0x00599B2E,0,CAUSE_PERSISTENT_UNIT);
    }
    // The merge of every source layer into the aggregate flags, after the aggregate's own Magic
    // weapon flag is cleared; the chain stops at the first set source.
    PUT_AT(u,EnchantmentFlags,ENC_MAGIC-1,0,CAUSE_ENCHANTMENT_SOURCES,0x00599B54);
    for(int j=1;j<=100;j++){                                    // $00599C27
      int set=u->EnchantmentFlags[j-1]||u->ItemEnchantmentFlags[j-1]   // $00599BAB, $00599BC7,
        ||u->CombatEnchantmentFlags[j-1]||u->OverlandEnchantmentFlags[j-1];  // $00599BE3, $00599BFF
      PUT_AT(u,EnchantmentFlags,j-1,set,CAUSE_ENCHANTMENT_SOURCES,0x00599C19);
    }
    // The owner swaps read `@Vars@Attacker` and `@Vars@Defender`, the sides of the combat, which
    // the translation does not state outside combat.
    if(u->EnchantmentFlags[ENC_POSSESSION-1]                    // $00599C59
       ||u->EnchantmentFlags[ENC_CREATURE_BINDING-1])           // $00599C87
      SUPPORT_GAP("RecalculateUnits: Possession's and Creature Binding's owner swap reads the "
        "combat sides, which no preparation states ($00599C8D..$00599D12).");
    if(!u->EnchantmentFlags[ENC_CONFUSION-1])                   // $00599D45
      PUT(u,confusioneffect,0,CAUSE_CONFUSION_ENDED,0x00599D6B);
    if(u->confusioneffect==2)                                   // $00599D9F
      SUPPORT_GAP("RecalculateUnits: Confusion's owner swap reads the combat sides, which no "
        "preparation states ($00599DA5..$00599E2A).");
    if(b->unittype==UNIT_GOLEM)                                 // $00599E5E
      PUT_AT(u,ItemEnchantmentFlags,ENC_RESIST_ELEMENTS-1,1,CAUSE_GOLEM_RESIST_ELEMENTS,
        0x00599E84);
    if(!b->incombat)                                            // $00599EB8
      PUT(b,PandoraBoxBudget,0,CAUSE_PANDORA_BOX_REFILL,0x00599EDE);
    if(u->EnchantmentFlags[ENC_CC_BREATH-1]){                   // $00599F14
      PUT(u,firebreath,checked_add(u->firebreath,4,
        "RecalculateUnits: Chaos Channels' Fire Breath overflows ($00599F3E)."),
        CAUSE_CHAOS_CHANNELS_BREATH,0x00599F3E);
      PUT(u,race,RC_CHAOS,CAUSE_CHAOS_CHANNELS_BREATH,0x00599F71);
      PUT(u,Fantastic,1,CAUSE_CHAOS_CHANNELS_BREATH,0x00599FA0);
    }
    if(u->combatsummoned)PUT(u,Fantastic,1,CAUSE_COMBAT_SUMMONED,0x00599FFA);  // $00599FD4
    // The early script hook, `UnitCalcPre` with U = i ($0059A019, $0059A027), under
    // `UnitRecalculateScriptEnabled` ($0059A00A).
    if(VAR_UNITRECALCULATESCRIPTENABLED)
      NOT_PORTED("RecalculateUnits' UnitCalcPre hook ($0059A019..$0059A027)");
    (void)prevmaxmoves;
    NOT_PORTED("RecalculateUnits region c ($0059A02C..$005A65B2)");
  }
  NOT_PORTED("RecalculateUnits region e ($005A6822..$005A7A70)");
}
