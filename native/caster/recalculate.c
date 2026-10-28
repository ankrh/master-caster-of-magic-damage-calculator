// The unit-stat routines of Caster.exe's `Units` unit, ported on the engine state's records:
// `RecalculateUnits` (Reference docs/Caster binary/Units.RecalculateUnits.pas; its region a,
// $00599920..$0059A02C, Units.RecalculateUnits.R5.1a.evidence.md), and its callees
// `ApplyLevelBonus` (D21.evidence.md), `ApplyMagicWeapons` (D33.evidence.md), `Ismagicalranged`
// (Units.RecalculateUnits.pas) and `SetMaxMp` (Units.SetMaxMp.evidence.md). Every addition the
// routines make is Delphi's checked one and every narrowing assignment range-checked, so a value
// the game would raise `IntOver` or `BoundErr` on halts here.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// The `MASTER.CAS` and executable constants the routines read (Units.RecalculateUnits.pas, const
// section; region c's are the element indices of its flag displacements, `$509 + id` for
// `EnchantmentFlags`, and the literals it compares with).
#define ENC_MAGIC 1
#define ENC_MITHRIL 2
#define ENC_ADAMANT 3
#define ENC_ORIHALCON 4
#define ENC_UNDEAD 5
#define ENC_CONFUSION 12
#define ENC_RESIST_ELEMENTS 16
#define ENC_WATER_WALKING 18
#define ENC_LAND_LINK 19
#define ENC_IRON_SKIN 21
#define ENC_REGENERATION 22
#define ENC_GUARDIAN_WIND 24
#define ENC_FLIGHT 27
#define ENC_INVISIBILITY 28
#define ENC_WIND_WALKING 29
#define ENC_MAGIC_IMMUNITY 30
#define ENC_FLAME_BLADE 31
#define ENC_MYSTIC_SURGE 32
#define ENC_CC_BREATH 33
#define ENC_CC_FLIGHT 34
#define ENC_CC_ARMOR 35
#define ENC_IMMOLATION 36
#define ENC_ENDURANCE 37
#define ENC_HOLY_ARMOR 38
#define ENC_HOLY_WEAPON 39
#define ENC_HEROISM 40
#define ENC_TRUE_SIGHT 41
#define ENC_SANCTIFY 42
#define ENC_LIONHEART 43
#define ENC_INVULNERABILITY 44
#define ENC_CLOAK_OF_FEAR 45
#define ENC_WRAITH_FORM 47
#define ENC_BLOOD_LUST 48
#define ENC_FOCUS_MAGIC 49
#define ENC_ANIMATED 50
#define ENC_POSSESSION 52
#define ENC_CREATURE_BINDING 53
#define ENC_DISCIPLINE 56
#define ENC_DESTINY 57
#define ENC_HOVERING 59
#define ENC_NO_HEAL 62
#define GE_ETERNAL_NIGHT 1
#define GE_CHAOS_SURGE 11
#define GE_CRUSADE 18
#define GE_HOLY_ARMS 20
#define GE_CHARM_OF_LIFE 22
#define GE_SURVIVAL_INSTINCT 24
#define GE_CLAIRVOYANCE 26
#define GE_WIND_MASTERY 27
#define GE_REINFORCE_MAGIC 29
#define GE_KING_OF_UNDERWORLD 30
#define GE_BLAZING_EYES 32
#define GE_INNER_POWER 33
#define RETORT_WARLORD 4
#define RC_NATURE 16
#define RC_SORCERY 17
#define RC_CHAOS 18
#define RC_LIFE 19
#define RC_DEATH 20
#define RC_NO_HEAL 21
#define UNIT_GOLEM 81
#define NEUTRAL_PLAYER 15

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
// A checked Integer-to-ShortInt assignment (`+$80; cmp $FF; jbe`), or a checked ShortInt
// addition (`add byte; jno`).
static int64_t checked_shortint(int64_t value,const char *range){
  if(value<-128||value>127)HALT(range);
  return value;
}
// `@Game@Max(i, j)` ($005FCFA8): the larger of the two.
static int64_t Max(int64_t i,int64_t j){
  return i>j?i:j;
}
// Delphi's signed `div` (`cdq; idiv`), truncating toward zero; a zero divisor is `#DE`.
static int64_t delphi_div(int64_t a,int64_t b,const char *zero){
  if(b==0)HALT(zero);
  int64_t q=a/b;
  if(q<INT32_MIN||q>INT32_MAX)HALT(zero);
  return q;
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

// `@Units@Ismissileranged(rt)` ($00596440..$0059648C): False below 1, else
// `Rangedtypedata[rt].IsMissile`, rt bounded 1..100 (`CoM2 binary - map and city.md`).
static int Ismissileranged(int64_t rt){
  if(rt<1)return 0;
  if(rt>100)HALT("Ismissileranged: rt reads past Rangedtypedata[1..100].");
  return VAR_RANGEDTYPE_ISMISSILE[rt-1]!=0;
}

// `@Units@ChaosChannel(u)` ($005950B4), `@Units@IsChaosUnit(u)` ($00594FE4) and
// `@Units@IsDeathUnit(u)` ($0059504C), Q31.evidence.md: the realm test by race, or a Chaos
// Channels outcome on an Undead unit, Armor, Flight and Breath tested in that order.
static int ChaosChannel(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->EnchantmentFlags[ENC_CC_ARMOR-1]||c->EnchantmentFlags[ENC_CC_FLIGHT-1]
    ||c->EnchantmentFlags[ENC_CC_BREATH-1];
}
static int IsChaosUnit(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->race==RC_CHAOS||(ChaosChannel(g,u)&&c->EnchantmentFlags[ENC_UNDEAD-1]);
}
static int IsDeathUnit(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->race==RC_DEATH||(ChaosChannel(g,u)&&c->EnchantmentFlags[ENC_UNDEAD-1]);
}

// `@Map@NodeAuraType(p, x, y)` ($005D94CC..$005D94F9, F459.1.evidence.md R11):
// `NodeAuraOn[p, x, y]`.
static int64_t NodeAuraType(CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return node_aura_on(g,p,x,y)->value;
}

// `@Units@ApplyHeroBonus(i)` ($005992CC..$0059991F; Units.ApplyHeroBonus.evidence.md): for a unit
// whose persistent record is no hero, nothing ($00599330 -> $0059991B).
static void ApplyHeroBonus(CasterEngineState *g,int64_t i){
  if(base_unit(g,i)->ishero)                                    // $00599328
    NOT_PORTED("ApplyHeroBonus's hero arm ($00599336..$0059991B)");
}

// `@Units@applynodeaura(i)` ($0059718C..$005973A3, F18.evidence.md): the node aura's +2 to the
// unit's attacks, defense and resistance; the melee gate reads the persistent record.
static void applynodeaura(CasterEngineState *g,int64_t i){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,i);
  Rec_Units *u=calc_unit(g,i);
  #define NODE_ADD(field,address) PUT(u,field,checked_add(u->field,2, \
    "applynodeaura: an addition overflows."),CAUSE_NODE_AURA,(address))
  #define NODE_ADD16(field,address) PUT(u,field,checked_smallint(u->field+2, \
    "applynodeaura: a bonus fails its SmallInt range."),CAUSE_NODE_AURA,(address))
  if(b->attack>0){NODE_ADD(attack,0x005971F4);NODE_ADD16(attackbonus,0x0059722C);}  // $005971E7
  if(u->ranged>0){NODE_ADD(ranged,0x00597264);NODE_ADD16(rangedbonus,0x0059729C);}  // $00597257
  if(u->firebreath>0)NODE_ADD(firebreath,0x005972D4);                            // $005972C7
  if(u->lightningbreath>0)NODE_ADD(lightningbreath,0x00597310);                  // $00597303
  NODE_ADD(defense,0x0059731E);
  NODE_ADD16(defensebonus,0x00597356);
  NODE_ADD(resistance,0x00597360);
  NODE_ADD16(resistancebonus,0x00597398);
  #undef NODE_ADD
  #undef NODE_ADD16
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
    // Region c ($0059A02C..$005A65B2, Units.RecalculateUnits.R5.1b.evidence.md): each store at
    // its instruction, every addition checked.
    #define RC_ADD(rec,field,delta,cause,address) PUT(rec,field,checked_add((rec)->field,(delta), \
      "RecalculateUnits: an addition overflows (" #address ")."),cause,address)
    #define RC_ADD16(rec,field,delta,cause,address) PUT(rec,field,checked_smallint( \
      checked_add((rec)->field,(delta),"RecalculateUnits: an addition overflows (" #address ")."), \
      "RecalculateUnits: a SmallInt fails its range (" #address ")."),cause,address)
    #define RC_FLAG(rec,field,value,cause,address) PUT(rec,field,(value),cause,address)
    #define RC_ENC(rec,layer,id,value,cause,address) PUT_AT(rec,layer,(id)-1,(value),cause,address)
    // `Wizards[U.owner]`, the owner range-checked 0..13 ($0059A202).
    #define OWNER_WIZARD() wizard_record(g,u->owner)
    // Heroism raises the level to 4 and ends once the persistent level has reached it; without
    // it a Fantastic unit is level 1.
    if(u->EnchantmentFlags[ENC_HEROISM-1]){                     // $0059A050
      if(u->level<=3)RC_FLAG(u,level,4,CAUSE_HEROISM,0x0059A0B0);  // $0059A082
      if(b->level>=4)                                           // $0059A0DC
        RC_ENC(b,OverlandEnchantmentFlags,ENC_HEROISM,0,CAUSE_HEROISM,0x0059A10E);
    }else if(b->Fantastic)RC_FLAG(u,level,1,CAUSE_FANTASTIC_LEVEL,0x0059A16A);  // $0059A13C
    if(!b->Fantastic&&u->owner!=NEUTRAL_PLAYER){                 // $0059A196, $0059A1C8
      if(OWNER_WIZARD()->GlobalEnchantments[GE_CRUSADE-1])      // $0059A21F
        PUT(u,level,checked_shortint(u->level+1,"RecalculateUnits: Crusade's level overflows "
          "($0059A24D)."),CAUSE_CRUSADE,0x0059A24D);
      if(OWNER_WIZARD()->Retorts[RETORT_WARLORD-1])             // $0059A2A5
        PUT(u,level,checked_shortint(u->level+1,"RecalculateUnits: Warlord's level overflows "
          "($0059A2D0)."),CAUSE_WARLORD_RETORT,0x0059A2D0);
      if(u->level>VAR_ABSOLUTEMAXLEVEL)                         // $0059A311
        PUT(u,level,checked_shortint(VAR_ABSOLUTEMAXLEVEL,"RecalculateUnits: AbsoluteMaxLevel "
          "fails its ShortInt range ($0059A347)."),CAUSE_LEVEL_CAP,0x0059A357);
    }
    // Destiny: the persistent record made a Life creature at level 1, then the calculated
    // attacks and hit points doubled and defense and resistance raised by 4.
    if(u->EnchantmentFlags[ENC_DESTINY-1]){                     // $0059A382
      RC_FLAG(b,race,RC_LIFE,CAUSE_DESTINY,0x0059A3B4);
      RC_FLAG(b,Fantastic,1,CAUSE_DESTINY,0x0059A3E3);
      RC_FLAG(b,attackflags_supernatural,1,CAUSE_DESTINY,0x0059A40F);
      RC_FLAG(b,experience,0,CAUSE_DESTINY,0x0059A43B);
      RC_FLAG(b,level,1,CAUSE_DESTINY,0x0059A469);
      #define RC_DOUBLE(field,address) RC_ADD(u,field,u->field,CAUSE_DESTINY,address)
      RC_DOUBLE(attack,0x0059A49D);
      RC_DOUBLE(ranged,0x0059A4D7);
      RC_DOUBLE(hp,0x0059A511);
      RC_DOUBLE(firebreath,0x0059A54B);
      RC_DOUBLE(lightningbreath,0x0059A585);
      RC_DOUBLE(thrown,0x0059A5BF);
      #undef RC_DOUBLE
      RC_ADD(u,defense,4,CAUSE_DESTINY,0x0059A5F1);
      RC_ADD(u,resistance,4,CAUSE_DESTINY,0x0059A624);
    }
    ApplyLevelBonus(g,i);                                       // $0059A636
    // Focus Magic: +3 to existing Doom Gaze and breaths, one of four ranged conversions gated on
    // the persistent ranged attack, and +15 casting skill.
    if(u->EnchantmentFlags[ENC_FOCUS_MAGIC-1]){                 // $0059A65F
      if(u->doomgaze>0)RC_ADD(u,doomgaze,3,CAUSE_FOCUS_MAGIC,0x0059A6BF);
      if(u->firebreath>0)RC_ADD(u,firebreath,3,CAUSE_FOCUS_MAGIC,0x0059A720);
      if(u->lightningbreath>0)RC_ADD(u,lightningbreath,3,CAUSE_FOCUS_MAGIC,0x0059A781);
      if(u->thrown>0&&b->ranged==0){                            // $0059A7B4, $0059A7E6
        RC_FLAG(u,ranged,u->thrown,CAUSE_FOCUS_MAGIC,0x0059A844);
        PUT(u,rangedbonus,checked_smallint(u->thrown,"RecalculateUnits: Focus Magic's ranged "
          "bonus fails its SmallInt range ($0059A876)."),CAUSE_FOCUS_MAGIC,0x0059A8B1);
        RC_FLAG(u,thrown,0,CAUSE_FOCUS_MAGIC,0x0059A8DF);
        RC_FLAG(u,rangedtype,34,CAUSE_FOCUS_MAGIC,0x0059A90A);
        RC_FLAG(u,maxammo,4,CAUSE_FOCUS_MAGIC,0x0059A939);
      }else if(b->ranged==0){                                   // $0059A96D
        RC_FLAG(u,ranged,3,CAUSE_FOCUS_MAGIC,0x0059A99F);
        RC_FLAG(u,rangedbonus,3,CAUSE_FOCUS_MAGIC,0x0059A9CE);
        RC_FLAG(u,rangedtype,34,CAUSE_FOCUS_MAGIC,0x0059A9FC);
        RC_FLAG(u,maxammo,4,CAUSE_FOCUS_MAGIC,0x0059AA2B);
      }else if(!Ismagicalranged(b->rangedtype)){                // $0059AA66
        RC_FLAG(u,rangedtype,34,CAUSE_FOCUS_MAGIC,0x0059AA93);
      }else{
        RC_ADD(u,ranged,3,CAUSE_FOCUS_MAGIC,0x0059AAC7);
        RC_ADD16(u,rangedbonus,3,CAUSE_FOCUS_MAGIC,0x0059AB47);
      }
      if(u->maxmp>0)RC_ADD16(u,maxmp,15,CAUSE_FOCUS_MAGIC,0x0059ABEF);  // $0059AB73
    }
    if(b->ammo<=0&&Iscombat(g))                                 // $0059AC1B, $0059AC25
      RC_FLAG(u,rangedtype,-1,CAUSE_AMMUNITION_SPENT,0x0059AC52);
    if(b->ishero)                                               // $0059AC81
      NOT_PORTED("RecalculateUnits' hero magic-weapon marker ($0059AC8B..$0059ACB7)");
    ApplyHeroBonus(g,i);                                        // $0059ACBA
    if(b->ishero)                                               // $0059ACE3
      NOT_PORTED("RecalculateUnits' equipment loop ($0059ACF1..$0059DA67)");
    // Wind Mastery makes persistent Hovering; without it, Hovering resolves against the terrain.
    if(u->owner!=NEUTRAL_PLAYER){                               // $0059DA8B
      if(OWNER_WIZARD()->GlobalEnchantments[GE_WIND_MASTERY-1])  // $0059DAE2
        RC_ENC(b,OverlandEnchantmentFlags,ENC_HOVERING,1,CAUSE_WIND_MASTERY,0x0059DB10);
      else if(b->OverlandEnchantmentFlags[ENC_HOVERING-1])      // $0059DB41
        SUPPORT_GAP("RecalculateUnits: Hovering's @Map@IsNonlandTile reads the land type of the "
          "unit's tile, which the translation does not state ($0059DBD0).");
    }
    // The aggregate flags rebuilt from every layer, the aggregate itself first.
    for(int j=1;j<=100;j++){                                    // $0059DCF2..$0059DDBD
      int set=u->EnchantmentFlags[j-1]||u->ItemEnchantmentFlags[j-1]   // $0059DD39, $0059DD55,
        ||u->CombatEnchantmentFlags[j-1]||u->OverlandEnchantmentFlags[j-1];  // $0059DD71, $0059DD8D
      PUT_AT(u,EnchantmentFlags,j-1,set,CAUSE_ENCHANTMENT_SOURCES,0x0059DDAF);
    }
    if(u->Lucky){                                               // $0059DDE7
      RC_ADD(u,hitchance,10,CAUSE_LUCKY,0x0059DE19);
      RC_ADD(u,defendchance,10,CAUSE_LUCKY,0x0059DE4C);
      RC_ADD(u,resistance,1,CAUSE_LUCKY,0x0059DE7F);
      RC_ADD16(u,resistancebonus,1,CAUSE_LUCKY,0x0059DEB2);
    }
    if(u->darkforce){                                           // $0059DEE6
      RC_ADD(u,hitchance,10,CAUSE_DARK_FORCE,0x0059DF14);
      RC_ADD(u,defendchance,10,CAUSE_DARK_FORCE,0x0059DF47);
    }
    // The defending city's or node's package: `@Map@nodeontile` of the combat square
    // ($0059DF6D), a read whose result only the combat branch below uses.
    if(Iscombat(g))                                             // $0059DF75
      SUPPORT_GAP("RecalculateUnits: the defenders' city and node package reads the combat's "
        "defender, city and node, which no preparation states ($0059DFA6..$0059E4AD).");
    ApplyMagicWeapons(g,i);                                     // $0059E4B0
    if(u->OverlandEnchantmentFlags[ENC_REGENERATION-1])         // $0059E4D9
      PUT(u,regeneration,checked_shortint(Max(u->regeneration,2),"RecalculateUnits: "
        "Regeneration fails its ShortInt range ($0059E519)."),CAUSE_REGENERATION,0x0059E552);
    if(u->CombatEnchantmentFlags[ENC_REGENERATION-1])           // $0059E57D
      PUT(u,regeneration,checked_shortint(Max(u->regeneration,2),"RecalculateUnits: "
        "Regeneration fails its ShortInt range ($0059E5BD)."),CAUSE_REGENERATION,0x0059E5F6);
    if(u->ItemEnchantmentFlags[ENC_REGENERATION-1])             // $0059E621
      PUT(u,regeneration,checked_shortint(Max(u->regeneration,1),"RecalculateUnits: "
        "Regeneration fails its ShortInt range ($0059E661)."),CAUSE_REGENERATION,0x0059E69A);
    if(u->EnchantmentFlags[ENC_WATER_WALKING-1])                // $0059E6C5
      RC_FLAG(u,Waterwalking,1,CAUSE_WATER_WALKING,0x0059E6F3);
    if(u->EnchantmentFlags[ENC_WIND_WALKING-1]){                // $0059E71F
      RC_FLAG(u,windwalking,1,CAUSE_WIND_WALKING,0x0059E751);
      if(u->overlandmaxmoves<12)RC_FLAG(u,overlandmaxmoves,12,CAUSE_WIND_WALKING,0x0059E7AB);
    }
    if(u->EnchantmentFlags[ENC_INVISIBILITY-1])                 // $0059E7DA
      RC_FLAG(u,invisible,1,CAUSE_INVISIBILITY,0x0059E808);
    if(u->EnchantmentFlags[ENC_TRUE_SIGHT-1])                   // $0059E834
      RC_FLAG(u,illusionimmunity,1,CAUSE_TRUE_SIGHT,0x0059E862);
    if(u->EnchantmentFlags[ENC_INVULNERABILITY-1])              // $0059E88E
      RC_FLAG(u,weaponimmunity,1,CAUSE_INVULNERABILITY,0x0059E8BC);
    if(u->EnchantmentFlags[ENC_FLIGHT-1]){                      // $0059E8E8
      RC_FLAG(u,flying,1,CAUSE_FLIGHT,0x0059E91A);
      if(u->overlandmaxmoves<6)RC_FLAG(u,overlandmaxmoves,6,CAUSE_FLIGHT,0x0059E974);
      if(u->combatmaxmoves<6)RC_FLAG(u,combatmaxmoves,6,CAUSE_FLIGHT,0x0059E9D2);
      if(u->scouting<2)RC_FLAG(u,scouting,2,CAUSE_FLIGHT,0x0059EA2E);
    }
    if(u->EnchantmentFlags[ENC_CLOAK_OF_FEAR-1])                // $0059EA5D
      RC_FLAG(u,fear,1,CAUSE_CLOAK_OF_FEAR,0x0059EA8B);
    if(u->owner!=NEUTRAL_PLAYER&&Iscombat(g)                    // $0059EAB7, $0059EAC5
       &&OWNER_WIZARD()->GlobalEnchantments[GE_KING_OF_UNDERWORLD-1])  // $0059EB17
      RC_ENC(u,EnchantmentFlags,ENC_WRAITH_FORM,1,CAUSE_KING_OF_UNDERWORLD,0x0059EB45);
    if(u->EnchantmentFlags[ENC_WRAITH_FORM-1]){                 // $0059EB71
      RC_FLAG(u,weaponimmunity,1,CAUSE_WRAITH_FORM,0x0059EBA3);
      RC_FLAG(u,noncorporeal,1,CAUSE_WRAITH_FORM,0x0059EBCF);
      RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_WRAITH_FORM,0x0059EBFB);
    }
    // Endurance: a movement point each, a road-building step, and EnduranceHpBonus spread over
    // the figures, at least 1, read twice.
    if(u->EnchantmentFlags[ENC_ENDURANCE-1]){                   // $0059EC27
      RC_ADD(u,overlandmaxmoves,2,CAUSE_ENDURANCE,0x0059EC59);
      RC_ADD16(u,combatmaxmoves,2,CAUSE_ENDURANCE,0x0059ECD9);
      if(u->roadbuilding>0)RC_ADD(u,roadbuilding,1,CAUSE_ENDURANCE,0x0059ED33);  // $0059ED05
      RC_ADD16(u,goldhp,Max(1,delphi_div(VAR_ENDURANCEHPBONUS,u->figures,"RecalculateUnits: "
        "Endurance divides by the figures (#DE, $0059ED78).")),CAUSE_ENDURANCE,0x0059EDF7);
      RC_ADD(u,hp,Max(1,delphi_div(VAR_ENDURANCEHPBONUS,u->figures,"RecalculateUnits: "
        "Endurance divides by the figures (#DE, $0059EE35).")),CAUSE_ENDURANCE,0x0059EE68);
    }
    // Discipline: defense by level, then melee and non-magical ranged at level 3; the overland
    // layer's level-4 tier is movement and the combat layer's Negate First Strike.
    if(u->EnchantmentFlags[ENC_DISCIPLINE-1]){                  // $0059EE9A
      RC_ADD(u,defense,1,CAUSE_DISCIPLINE,0x0059EECC);
      RC_ADD16(u,defensebonus,1,CAUSE_DISCIPLINE,0x0059EEFF);
      if(u->level>=2){                                          // $0059EF33
        RC_ADD(u,defense,1,CAUSE_DISCIPLINE,0x0059EF61);
        RC_ADD16(u,defensebonus,1,CAUSE_DISCIPLINE,0x0059EF94);
      }
      if(u->level>=3){                                          // $0059EFC8
        if(b->attack>0){                                        // $0059EFFA
          RC_ADD(u,attack,1,CAUSE_DISCIPLINE,0x0059F02C);
          RC_ADD16(u,attackbonus,1,CAUSE_DISCIPLINE,0x0059F0AC);
        }
        if(!Ismagicalranged(u->rangedtype)){                    // $0059F0DF
          RC_ADD(u,ranged,1,CAUSE_DISCIPLINE,0x0059F110);
          RC_ADD16(u,rangedbonus,1,CAUSE_DISCIPLINE,0x0059F190);
        }
      }
    }
    if(u->OverlandEnchantmentFlags[ENC_DISCIPLINE-1]&&u->level>=4){  // $0059F1BC, $0059F1EE
      RC_ADD(u,overlandmaxmoves,2,CAUSE_DISCIPLINE,0x0059F220);
      RC_ADD16(u,combatmaxmoves,2,CAUSE_DISCIPLINE,0x0059F2A0);
    }
    if(u->CombatEnchantmentFlags[ENC_DISCIPLINE-1]&&u->level>=4)  // $0059F2CC, $0059F2FA
      RC_FLAG(u,negatefirststrike,1,CAUSE_DISCIPLINE,0x0059F328);
    if(u->EnchantmentFlags[ENC_CC_FLIGHT-1]){                   // $0059F354
      RC_FLAG(u,flying,1,CAUSE_CHAOS_CHANNELS_FLIGHT,0x0059F386);
      RC_FLAG(u,race,RC_CHAOS,CAUSE_CHAOS_CHANNELS_FLIGHT,0x0059F3B2);
      RC_FLAG(u,Fantastic,1,CAUSE_CHAOS_CHANNELS_FLIGHT,0x0059F3E1);
      if(u->overlandmaxmoves<4)RC_FLAG(u,overlandmaxmoves,4,CAUSE_CHAOS_CHANNELS_FLIGHT,0x0059F43B);
      if(u->combatmaxmoves<4)RC_FLAG(u,combatmaxmoves,4,CAUSE_CHAOS_CHANNELS_FLIGHT,0x0059F499);
    }
    if(u->EnchantmentFlags[ENC_CC_ARMOR-1]){                    // $0059F4C7
      RC_ADD(u,defense,3,CAUSE_CHAOS_CHANNELS_ARMOR,0x0059F4F9);
      RC_ADD16(u,defensebonus,3,CAUSE_CHAOS_CHANNELS_ARMOR,0x0059F579);
      RC_FLAG(u,race,RC_CHAOS,CAUSE_CHAOS_CHANNELS_ARMOR,0x0059F5A5);
      RC_FLAG(u,Fantastic,1,CAUSE_CHAOS_CHANNELS_ARMOR,0x0059F5D4);
    }
    if(u->EnchantmentFlags[ENC_BLOOD_LUST-1]){                  // $0059F600
      RC_ENC(b,EnchantmentFlags,ENC_UNDEAD,1,CAUSE_BLOOD_LUST,0x0059F632);
      RC_ENC(u,EnchantmentFlags,ENC_UNDEAD,1,CAUSE_BLOOD_LUST,0x0059F65E);
      RC_FLAG(u,race,RC_DEATH,CAUSE_BLOOD_LUST,0x0059F68A);
      RC_FLAG(u,Fantastic,1,CAUSE_BLOOD_LUST,0x0059F6B9);
      RC_FLAG(u,foodupkeep,0,CAUSE_BLOOD_LUST,0x0059F6E7);
      RC_FLAG(u,goldupkeep,0,CAUSE_BLOOD_LUST,0x0059F714);
      RC_FLAG(u,nohealing,1,CAUSE_BLOOD_LUST,0x0059F73F);
    }
    if(b->unittype==VAR_UNITCHOSEN){                            // $0059F779
      RC_FLAG(u,race,RC_LIFE,CAUSE_CHOSEN_UNIT,0x0059F7A1);
      RC_FLAG(u,Fantastic,1,CAUSE_CHOSEN_UNIT,0x0059F7D0);
    }
    if(u->EnchantmentFlags[ENC_ANIMATED-1]){                    // $0059F7FC
      RC_ENC(b,EnchantmentFlags,ENC_UNDEAD,1,CAUSE_ANIMATED,0x0059F82E);
      RC_FLAG(u,race,RC_DEATH,CAUSE_ANIMATED,0x0059F85A);
      RC_FLAG(u,Fantastic,1,CAUSE_ANIMATED,0x0059F889);
      RC_ENC(u,EnchantmentFlags,ENC_UNDEAD,1,CAUSE_ANIMATED,0x0059F8B5);
      if(b->attack>0){                                          // $0059F8E1
        RC_ADD(u,attack,1,CAUSE_ANIMATED,0x0059F90F);
        RC_ADD16(u,attackbonus,1,CAUSE_ANIMATED,0x0059F942);
      }
      if(u->firebreath>0)RC_ADD(u,firebreath,1,CAUSE_ANIMATED,0x0059F9A4);
      if(u->lightningbreath>0)RC_ADD(u,lightningbreath,1,CAUSE_ANIMATED,0x0059FA05);
      if(u->thrown>0)RC_ADD(u,thrown,1,CAUSE_ANIMATED,0x0059FA66);
      if(u->rangedtype>0){                                      // $0059FA99
        RC_ADD(u,ranged,1,CAUSE_ANIMATED,0x0059FAC7);
        RC_ADD16(u,rangedbonus,1,CAUSE_ANIMATED,0x0059FAFA);
      }
      RC_ADD(u,defense,1,CAUSE_ANIMATED,0x0059FB2E);
      RC_ADD16(u,defensebonus,1,CAUSE_ANIMATED,0x0059FB61);
      RC_ADD(u,hitchance,10,CAUSE_ANIMATED,0x0059FB95);
      RC_FLAG(u,weaponimmunity,1,CAUSE_ANIMATED,0x0059FBC8);
    }
    if(u->EnchantmentFlags[ENC_UNDEAD-1]){                      // $0059FBF4
      RC_FLAG(u,race,RC_DEATH,CAUSE_UNDEAD,0x0059FC26);
      RC_FLAG(u,Fantastic,1,CAUSE_UNDEAD,0x0059FC55);
      RC_FLAG(u,illusionimmunity,1,CAUSE_UNDEAD,0x0059FC81);
      RC_FLAG(u,deathimmunity,1,CAUSE_UNDEAD,0x0059FCAD);
      RC_FLAG(u,coldimmunity,1,CAUSE_UNDEAD,0x0059FCD9);
      RC_FLAG(u,foodupkeep,0,CAUSE_UNDEAD,0x0059FD07);
      RC_FLAG(u,goldupkeep,0,CAUSE_UNDEAD,0x0059FD34);
      RC_FLAG(u,createoutpost,0,CAUSE_UNDEAD,0x0059FD5F);
      RC_FLAG(u,nohealing,1,CAUSE_UNDEAD,0x0059FD8B);
    }
    if(u->EnchantmentFlags[ENC_GUARDIAN_WIND-1])                // $0059FDB7
      RC_FLAG(u,missileImmunity,1,CAUSE_GUARDIAN_WIND,0x0059FDE5);
    if(u->EnchantmentFlags[ENC_MAGIC_IMMUNITY-1])               // $0059FE11
      RC_FLAG(u,magicimmunity,1,CAUSE_MAGIC_IMMUNITY,0x0059FE3F);
    // Flame Blade: the configured magnitudes, melee and Thrown gated on the persistent record,
    // missile ranged on the calculated type.
    if(u->EnchantmentFlags[ENC_FLAME_BLADE-1]){                 // $0059FE6B
      if(b->attack>0){                                          // $0059FE9D
        RC_ADD(u,attack,VAR_FLAMEBLADEATTACKBONUS,CAUSE_FLAME_BLADE,0x0059FED7);
        RC_ADD16(u,attackbonus,VAR_FLAMEBLADEATTACKBONUS,CAUSE_FLAME_BLADE,0x0059FF5B);
      }
      if(b->thrown>0)                                           // $0059FF87
        RC_ADD(u,thrown,VAR_FLAMEBLADETHROWNBONUS,CAUSE_FLAME_BLADE,0x0059FFBD);
      if(Ismissileranged(u->rangedtype)){                       // $0059FFF6
        RC_ADD(u,ranged,VAR_FLAMEBLADEMISSILERANGEDBONUS,CAUSE_FLAME_BLADE,0x005A002F);
        RC_ADD16(u,rangedbonus,VAR_FLAMEBLADEMISSILERANGEDBONUS,CAUSE_FLAME_BLADE,0x005A00B3);
      }
      RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_FLAME_BLADE,0x005A00DF);
    }
    if(u->EnchantmentFlags[ENC_IMMOLATION-1]){                  // $005A010B
      RC_FLAG(u,immolation,1,CAUSE_IMMOLATION,0x005A0139);
      RC_FLAG(u,coldimmunity,1,CAUSE_IMMOLATION,0x005A0165);
    }
    if(u->EnchantmentFlags[ENC_MYSTIC_SURGE-1]){                // $005A0191
      RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_MYSTIC_SURGE,0x005A01C3);
      RC_ENC(u,CombatEnchantmentFlags,ENC_NO_HEAL,1,CAUSE_MYSTIC_SURGE,0x005A01EF);
      RC_ADD16(u,combatmaxmoves,6,CAUSE_MYSTIC_SURGE,0x005A0268);
      RC_ADD(u,defense,2,CAUSE_MYSTIC_SURGE,0x005A0294);
      RC_ADD16(u,defensebonus,2,CAUSE_MYSTIC_SURGE,0x005A0314);
      RC_ADD(u,resistance,-2,CAUSE_MYSTIC_SURGE,0x005A0340);
      RC_ADD16(u,resistancepenal,2,CAUSE_MYSTIC_SURGE,0x005A03C0);
      RC_FLAG(u,Displayrace,0,CAUSE_MYSTIC_SURGE,0x005A03EC);
      RC_FLAG(u,attackflags_mysticsurge,1,CAUSE_MYSTIC_SURGE,0x005A0418);
    }
    if(u->CombatEnchantmentFlags[ENC_NO_HEAL-1]){               // $005A0444
      RC_FLAG(u,race,RC_NO_HEAL,CAUSE_NO_HEAL,0x005A0472);
      RC_FLAG(u,Fantastic,1,CAUSE_NO_HEAL,0x005A04A1);
    }
    // Lionheart: +3 melee, non-magical ranged and resistance, and LionheartHpBonus spread over
    // the figures with no minimum, read twice, then LionheartoldHPBonus.
    if(u->EnchantmentFlags[ENC_LIONHEART-1]){                   // $005A04CD
      if(b->attack>0){                                          // $005A04FF
        RC_ADD(u,attack,3,CAUSE_LIONHEART,0x005A0531);
        RC_ADD16(u,attackbonus,3,CAUSE_LIONHEART,0x005A05B1);
      }
      if(!Ismagicalranged(u->rangedtype)){                      // $005A05E4
        RC_ADD(u,ranged,3,CAUSE_LIONHEART,0x005A0615);
        RC_ADD16(u,rangedbonus,3,CAUSE_LIONHEART,0x005A0695);
      }
      RC_ADD(u,resistance,3,CAUSE_LIONHEART,0x005A06C1);
      RC_ADD16(u,resistancebonus,3,CAUSE_LIONHEART,0x005A0741);
      RC_ADD16(u,goldhp,delphi_div(VAR_LIONHEARTHPBONUS,u->figures,"RecalculateUnits: Lionheart "
        "divides by the figures (#DE, $005A077F)."),CAUSE_LIONHEART,0x005A07F2);
      RC_ADD(u,hp,delphi_div(VAR_LIONHEARTHPBONUS,u->figures,"RecalculateUnits: Lionheart "
        "divides by the figures (#DE, $005A0830)."),CAUSE_LIONHEART,0x005A0857);
      RC_ADD16(u,goldhp,VAR_LIONHEARTOLDHPBONUS,CAUSE_LIONHEART,0x005A08DB);
      RC_ADD(u,hp,VAR_LIONHEARTOLDHPBONUS,CAUSE_LIONHEART,0x005A090F);
    }
    if(u->EnchantmentFlags[ENC_IRON_SKIN-1]){                   // $005A0941
      RC_ADD(u,defense,5,CAUSE_IRON_SKIN,0x005A0973);
      RC_ADD16(u,defensebonus,5,CAUSE_IRON_SKIN,0x005A09F3);
    }
    if(u->EnchantmentFlags[ENC_LAND_LINK-1]){                   // $005A0A1F
      RC_FLAG(u,forester,1,CAUSE_LAND_LINK,0x005A0A51);
      RC_FLAG(u,mountaineer,1,CAUSE_LAND_LINK,0x005A0A7D);
      if(u->Fantastic){                                         // $005A0AA9
        RC_ADD(u,defense,2,CAUSE_LAND_LINK,0x005A0ADB);
        RC_ADD16(u,defensebonus,2,CAUSE_LAND_LINK,0x005A0B5B);
        if(b->attack>0){                                        // $005A0B87
          RC_ADD(u,attack,2,CAUSE_LAND_LINK,0x005A0BB9);
          RC_ADD16(u,attackbonus,2,CAUSE_LAND_LINK,0x005A0C39);
        }
        if(u->firebreath>0)RC_ADD(u,firebreath,2,CAUSE_LAND_LINK,0x005A0C93);
        if(u->lightningbreath>0)RC_ADD(u,lightningbreath,2,CAUSE_LAND_LINK,0x005A0CF4);
      }
    }
    if(u->EnchantmentFlags[ENC_HOLY_ARMOR-1]){                  // $005A0D27
      if(u->defense>5)RC_ADD(u,defendchance,10,CAUSE_HOLY_ARMOR,0x005A0D87);  // $005A0D59
      else{
        RC_ADD(u,defense,2,CAUSE_HOLY_ARMOR,0x005A0DC3);
        RC_ADD16(u,defensebonus,2,CAUSE_HOLY_ARMOR,0x005A0E43);
      }
    }
    if(u->EnchantmentFlags[ENC_ORIHALCON-1]){                   // $005A0E6F
      if(Ismagicalranged(u->rangedtype)){                       // $005A0EA8
        RC_ADD(u,ranged,2,CAUSE_ORIHALCON,0x005A0ED9);
        RC_ADD16(u,rangedbonus,2,CAUSE_ORIHALCON,0x005A0F59);
      }
      RC_ADD(u,resistance,1,CAUSE_ORIHALCON,0x005A0F85);
      RC_ADD16(u,resistancebonus,1,CAUSE_ORIHALCON,0x005A1005);
    }
    if(u->owner!=NEUTRAL_PLAYER                                 // $005A1031
       &&OWNER_WIZARD()->GlobalEnchantments[GE_HOLY_ARMS-1]&&!b->Fantastic)  // $005A1088, $005A10B6
      RC_ENC(u,EnchantmentFlags,ENC_HOLY_WEAPON,1,CAUSE_HOLY_ARMS,0x005A10E4);
    if(u->EnchantmentFlags[ENC_HOLY_WEAPON-1]){                 // $005A1110
      RC_ADD(u,hitchancemelee,10,CAUSE_HOLY_WEAPON,0x005A1142);
      RC_ADD(u,hitchancethrown,10,CAUSE_HOLY_WEAPON,0x005A1175);
      if(!Ismagicalranged(u->rangedtype))                       // $005A11AF
        RC_ADD(u,hitchanceranged,10,CAUSE_HOLY_WEAPON,0x005A11DC);
      RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_HOLY_WEAPON,0x005A120F);
    }
    if(u->Fantastic)                                            // $005A123B
      RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_FANTASTIC_MAGIC_WEAPON,0x005A1269);
    // Chaos Surge: k, the count of every player's copy, plus one, to a Chaos unit's ranged,
    // breaths and resistance, and k + 1 to its melee.
    if(IsChaosUnit(g,i)){                                       // $005A1274
      int64_t k=0;
      for(int64_t j=0;j<=g->GD.Maxwizards;j++)                  // $005A1286..$005A12D9
        if(wizard_record(g,j)->GlobalEnchantments[GE_CHAOS_SURGE-1])k++;  // $005A12BE
      if(k>0){                                                  // $005A12DB
        k++;                                                    // $005A12E5
        if(u->rangedtype>0){                                    // $005A1314
          RC_ADD(u,ranged,k,CAUSE_CHAOS_SURGE,0x005A1349);
          RC_ADD16(u,rangedbonus,k,CAUSE_CHAOS_SURGE,0x005A13C8);
        }
        if(u->firebreath>0)RC_ADD(u,firebreath,k,CAUSE_CHAOS_SURGE,0x005A1425);
        if(u->lightningbreath>0)RC_ADD(u,lightningbreath,k,CAUSE_CHAOS_SURGE,0x005A1488);
        if(b->attack>0){                                        // $005A14BA
          RC_ADD(u,attack,checked_add(k,1,"RecalculateUnits: Chaos Surge's melee overflows "
            "($005A14FD)."),CAUSE_CHAOS_SURGE,0x005A152C);
          RC_ADD16(u,attackbonus,checked_add(k,1,"RecalculateUnits: Chaos Surge's melee "
            "overflows ($005A1569)."),CAUSE_CHAOS_SURGE,0x005A15AE);
        }
        RC_ADD(u,resistance,k,CAUSE_CHAOS_SURGE,0x005A15DD);
        RC_ADD16(u,resistancebonus,k,CAUSE_CHAOS_SURGE,0x005A165C);
      }
    }
    if(u->Fantastic&&u->owner!=NEUTRAL_PLAYER                   // $005A1688, $005A16BA
       &&OWNER_WIZARD()->GlobalEnchantments[GE_SURVIVAL_INSTINCT-1]){  // $005A1711
      RC_ADD(u,resistance,2,CAUSE_SURVIVAL_INSTINCT,0x005A1743);
      RC_ADD16(u,resistancebonus,2,CAUSE_SURVIVAL_INSTINCT,0x005A17C3);
      RC_ADD(u,defense,1,CAUSE_SURVIVAL_INSTINCT,0x005A17EF);
      RC_ADD16(u,defensebonus,1,CAUSE_SURVIVAL_INSTINCT,0x005A186F);
      RC_ADD(u,hitchance,10,CAUSE_SURVIVAL_INSTINCT,0x005A189B);
    }
    if(u->owner!=NEUTRAL_PLAYER                                 // $005A18CE
       &&OWNER_WIZARD()->GlobalEnchantments[GE_CLAIRVOYANCE-1])  // $005A1921
      RC_FLAG(u,forester,1,CAUSE_CLAIRVOYANCE,0x005A194F);
    if(u->owner!=NEUTRAL_PLAYER&&(u->Fireimmunity||u->lightningresist)  // $005A197B, $005A19AD,
       &&OWNER_WIZARD()->GlobalEnchantments[GE_INNER_POWER-1]){  // $005A19DB, $005A1A32
      RC_ADD(u,resistance,2,CAUSE_INNER_POWER,0x005A1A64);
      RC_ADD16(u,resistancebonus,2,CAUSE_INNER_POWER,0x005A1AE4);
      RC_ADD(u,defense,2,CAUSE_INNER_POWER,0x005A1B10);
      RC_ADD16(u,defensebonus,2,CAUSE_INNER_POWER,0x005A1B90);
      if(b->attack>0){                                          // $005A1BBC
        RC_ADD(u,attack,3,CAUSE_INNER_POWER,0x005A1BEE);
        RC_ADD16(u,attackbonus,3,CAUSE_INNER_POWER,0x005A1C6E);
      }
      if(u->ranged>0){                                          // $005A1C9A
        RC_ADD(u,ranged,3,CAUSE_INNER_POWER,0x005A1CCC);
        RC_ADD16(u,rangedbonus,3,CAUSE_INNER_POWER,0x005A1D4C);
      }
      if(u->firebreath>0)RC_ADD(u,firebreath,3,CAUSE_INNER_POWER,0x005A1DA6);
      if(u->lightningbreath>0)RC_ADD(u,lightningbreath,3,CAUSE_INNER_POWER,0x005A1E07);
    }
    // Blazing Eyes: each player's copy, in player order, makes a Chaos unit's Doom Gaze 3 or
    // adds 1 to it.
    if(IsChaosUnit(g,i))                                        // $005A1E19
      for(int64_t j=0;j<=g->GD.Maxwizards;j++)                  // $005A1E26..$005A1F0C
        if(wizard_record(g,j)->GlobalEnchantments[GE_BLAZING_EYES-1]){  // $005A1E62
          if(u->doomgaze==0)RC_ADD(u,doomgaze,3,CAUSE_BLAZING_EYES,0x005A1EC2);  // $005A1E94
          else RC_ADD(u,doomgaze,1,CAUSE_BLAZING_EYES,0x005A1EF7);
        }
    if(u->owner!=NEUTRAL_PLAYER                                 // $005A1F36
       &&OWNER_WIZARD()->GlobalEnchantments[GE_REINFORCE_MAGIC-1]){  // $005A1F8D
      RC_ADD(u,resistance,2,CAUSE_REINFORCE_MAGIC,0x005A1FBF);
      RC_ADD16(u,resistancebonus,2,CAUSE_REINFORCE_MAGIC,0x005A203F);
      if(Ismagicalranged(u->rangedtype)){                       // $005A2072
        RC_ADD(u,ranged,2,CAUSE_REINFORCE_MAGIC,0x005A20A3);
        RC_ADD16(u,rangedbonus,2,CAUSE_REINFORCE_MAGIC,0x005A2123);
      }
    }
    if(u->owner!=NEUTRAL_PLAYER                                 // $005A214F
       &&OWNER_WIZARD()->GlobalEnchantments[GE_WIND_MASTERY-1]){  // $005A21A6
      RC_FLAG(u,flying,1,CAUSE_WIND_MASTERY,0x005A21D8);
      RC_ADD(u,overlandmaxmoves,2,CAUSE_WIND_MASTERY,0x005A2204);
      RC_ADD16(u,combatmaxmoves,2,CAUSE_WIND_MASTERY,0x005A2284);
    }
    // Eternal Night: each other player's copy lowers a non-Death unit's resistance by 1.
    for(int64_t j=0;j<=g->GD.Maxwizards;j++)                    // $005A228C..$005A2384
      if(wizard_record(g,j)->GlobalEnchantments[GE_ETERNAL_NIGHT-1]  // $005A22C8
         &&!IsDeathUnit(g,i)&&u->owner!=j){                     // $005A22D9, $005A2312
        RC_ADD(u,resistance,-1,CAUSE_ETERNAL_NIGHT,0x005A233B);
        RC_ADD16(u,resistancepenal,1,CAUSE_ETERNAL_NIGHT,0x005A236E);
      }
    // Charm of Life: a quarter of the hit points, at least 1.
    if(u->owner!=NEUTRAL_PLAYER                                 // $005A23AE
       &&OWNER_WIZARD()->GlobalEnchantments[GE_CHARM_OF_LIFE-1]){  // $005A2405
      int64_t k=Max(delphi_div(u->hp,4,"RecalculateUnits: Charm of Life's quarter ($005A2445)."),
        1);                                                     // $005A2437..$005A2451
      RC_ADD16(u,goldhp,k,CAUSE_CHARM_OF_LIFE,0x005A24C9);
      RC_ADD(u,hp,k,CAUSE_CHARM_OF_LIFE,0x005A24F8);
    }
    if(u->EnchantmentFlags[ENC_SANCTIFY-1])                     // $005A252A
      RC_FLAG(u,goldupkeep,0,CAUSE_SANCTIFY,0x005A255A);
    if(u->flying)                                               // $005A2585
      RC_FLAG(u,scouting,Max(2,u->scouting),CAUSE_FLYING_SCOUTING,0x005A25E9);
    // The node aura of the unit's own overland square.
    switch(NodeAuraType(g,b->plane,b->overlandx,b->overlandy)){  // $005A2671
      case 1:if(u->race==RC_NATURE)applynodeaura(g,i);break;   // $005A26DC, $005A26E9
      case 2:if(u->race==RC_SORCERY)applynodeaura(g,i);break;  // $005A2714, $005A2721
      case 3:if(IsChaosUnit(g,i))applynodeaura(g,i);break;      // $005A272B, $005A2737
      default:break;
    }
    // The random events: Bad Moon, Good Moon and Nature Conjunction (`GD.Events[5]`, `[4]` and
    // `[3]`, `CoM2 binary - unit recalculation.md`, *Global enchantments*).
    if(g->GD.Events_5_startturn!=0&&b->incombat&&!b->Fantastic){  // $005A2741, $005A2772, $005A27A4
      RC_ADD(u,resistance,-3,CAUSE_BAD_MOON,0x005A27D6);
      RC_ADD16(u,resistancepenal,3,CAUSE_BAD_MOON,0x005A2856);
    }
    if(g->GD.Events_4_startturn!=0&&!b->Fantastic){             // $005A2863, $005A2894
      RC_ADD(u,defense,1,CAUSE_GOOD_MOON,0x005A28C6);
      RC_ADD16(u,defensebonus,1,CAUSE_GOOD_MOON,0x005A2946);
      if(u->attack>0){                                          // $005A2972
        RC_ADD(u,attack,1,CAUSE_GOOD_MOON,0x005A29A4);
        RC_ADD16(u,attackbonus,1,CAUSE_GOOD_MOON,0x005A2A24);
      }
      if(u->ranged>0){                                          // $005A2A50
        RC_ADD(u,ranged,1,CAUSE_GOOD_MOON,0x005A2A82);
        RC_ADD16(u,rangedbonus,1,CAUSE_GOOD_MOON,0x005A2B02);
      }
      RC_ADD16(u,combatmaxmoves,2,CAUSE_GOOD_MOON,0x005A2B7B);
      RC_ADD(u,overlandmaxmoves,2,CAUSE_GOOD_MOON,0x005A2BA7);
    }
    if(g->GD.Events_3_startturn!=0&&b->Fantastic){              // $005A2BBB, $005A2BEC
      RC_ADD(u,resistance,2,CAUSE_NATURE_CONJUNCTION,0x005A2C1E);
      RC_ADD16(u,resistancebonus,2,CAUSE_NATURE_CONJUNCTION,0x005A2C9E);
      RC_ADD(u,defense,2,CAUSE_NATURE_CONJUNCTION,0x005A2CCA);
      RC_ADD16(u,defensebonus,2,CAUSE_NATURE_CONJUNCTION,0x005A2D4A);
      if(u->attack>0){                                          // $005A2D76
        RC_ADD(u,attack,2,CAUSE_NATURE_CONJUNCTION,0x005A2DA8);
        RC_ADD16(u,attackbonus,2,CAUSE_NATURE_CONJUNCTION,0x005A2E28);
      }
      if(u->ranged>0){                                          // $005A2E54
        RC_ADD(u,ranged,2,CAUSE_NATURE_CONJUNCTION,0x005A2E86);
        RC_ADD16(u,rangedbonus,2,CAUSE_NATURE_CONJUNCTION,0x005A2F06);
      }
    }
    // The rest of region c runs for a unit in combat only ($005A2F32 -> $005A65B2).
    if(b->incombat)
      NOT_PORTED("RecalculateUnits region c's combat tail ($005A2F40..$005A65B2)");
    #undef RC_ADD
    #undef RC_ADD16
    #undef RC_FLAG
    #undef RC_ENC
    #undef OWNER_WIZARD
    // The late script hook, `UnitCalc` with U = i ($005A65C9, $005A65D7), under
    // `UnitRecalculateScriptEnabled`.
    if(VAR_UNITRECALCULATESCRIPTENABLED)
      NOT_PORTED("RecalculateUnits' UnitCalc hook ($005A65C9..$005A65D7)");
    (void)prevmaxmoves;
    NOT_PORTED("RecalculateUnits region e ($005A65DC..$005A7A70)");
  }
  NOT_PORTED("RecalculateUnits region e ($005A6822..$005A7A70)");
}
