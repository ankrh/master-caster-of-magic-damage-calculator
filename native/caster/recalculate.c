// The unit-stat routines of Caster.exe's `Units` unit, ported on the engine state's records:
// `RecalculateUnits` (Reference docs/Caster binary/Units.RecalculateUnits.pas; its regions a, c
// and e, Units.RecalculateUnits.R5.1a, R5.1b and R5.1c-a..c evidence), and its callees
// `ApplyLevelBonus` (D21.evidence.md), `ApplyMagicWeapons` (D33.evidence.md), `ApplyHeroBonus`
// (Units.ApplyHeroBonus.evidence.md), `applynodeaura` (F18.evidence.md), `BuildAuraTable` and
// `AddtoAuraTable` (R5.1c-c), `SetMaxMp` (Units.SetMaxMp.evidence.md) and the predicates they
// read (Units.RecalculateUnits.pas, Q31.evidence.md). Every addition the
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
#define ENC_WARP_ATTACK 6
#define ENC_WARP_DEFENSE 7
#define ENC_WARP_RESIST 8
#define ENC_STASIS_COMBAT 9
#define ENC_SHATTER 11
#define ENC_CONFUSION 12
#define ENC_WEAKNESS 13
#define ENC_MIND_STORM 14
#define ENC_HASTE 15
#define ENC_WEB 17
#define ENC_VERTIGO 25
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
#define ENC_BLACK_SLEEP 46
#define ENC_BLOOD_LUST 48
#define ENC_FOCUS_MAGIC 49
#define ENC_ANIMATED 50
#define ENC_POSSESSION 52
#define ENC_CREATURE_BINDING 53
#define ENC_SUPREME_LIGHT_REGEN 54
#define ENC_DISCIPLINE 56
#define ENC_DESTINY 57
#define ENC_MISFORTUNE 58
#define ENC_HOVERING 59
#define ENC_BURIED 60
#define ENC_FROZEN 61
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
#define RETORT_TACTICIAN 6
#define RETORT_GUARDIAN 8
// The combat-global sides and members (`CD.CombatEnchantments[side, k]`, MASTER.CAS's combat
// global enchantment ids).
#define CG_DEFENDER 1
#define CG_ATTACKER 2
#define CG_CALL_LIGHTNING 1
#define CG_ENTANGLE 2
#define CG_MASS_INVISIBILITY 4
#define CG_BLAZING_MARCH 6
#define CG_WARP_REALITY 7
#define CG_PRAYER 8
#define CG_SUPREME_LIGHT 9
#define CG_HIGH_PRAYER 10
#define CG_DARKNESS 11
#define CG_MANA_LEAK 12
#define CG_TERROR 13
#define CG_GATE_OF_HADES 14
#define CG_BLACK_PRAYER 15
#define CG_BREAKTHROUGH 16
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
// A checked Integer-to-ShortInt assignment (`+$80; cmp $FF; jbe`, else `BoundErr` $00406EE0),
// or a checked ShortInt addition (`add byte; jno`, else `IntOver` $00406EE8;
// `Reference docs/Caster binary/F273.1e.reconstruction.md`).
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
// `@Map@cityontile(p, x, y)` ($005D8F20..$005D8F4D, F459.1.evidence.md R4) and `@Map@nodeontile`
// ($005D8F80..$005D8FAD, F459.6.evidence.md T4): `CityOn[p, x, y]` and `NodeOn[p, x, y]`
// (city_on_tile, node_on_tile, native/caster/translate.c).
static int64_t cityontile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return city_on_tile(g,p,x,y);
}
static int64_t nodeontile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return node_on_tile(g,p,x,y);
}
// `@Map@IsNonlandTile(p, x, y)` ($005DAAF8..$005DAB3F, F459.1.evidence.md R14): the tile's
// `LandType` (F857.4.evidence.md, *Notation*) read as a Cardinal is below 4.
static int IsNonlandTile(const CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return (uint32_t)map_tile(g,p,x,y)->LandType<4;                 // $005DAB2C..$005DAB36
}
// `CD.CombatEnchantments[side, k]` (`array[1..2] of array[1..100] of Integer`,
// `Reference docs/Caster binary/F899.evidence.md`), each index range-checked.
static int64_t CombatEnchantment(const CasterEngineState *g,int64_t side,int64_t k){
  if(side<1||side>2)HALT("CD.CombatEnchantments: the side is outside its [1..2].");
  if(k<1||k>100)HALT("CD.CombatEnchantments: the member is outside its [1..100].");
  return g->CD.CombatEnchantments[(side-1)*100+k-1];
}
// `@Preparecombat@IsStrategic` ($005946BC..$005946F4, F459.1.evidence.md R9): neither side is
// player 0, or the byte GD+$AFB8410 is set.
static int IsStrategic(const CasterEngineState *g){
  int result=0;                                                 // $005946C0
  if(g->Vars.Attacker!=0&&g->Vars.Defender!=0)result=1;        // $005946CC, $005946D6, $005946D8
  if(g->GD.options[0]!=0)result=1;                              // $005946E8, $005946EA
  return result;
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

// A checked signed 32-bit product (`imul; jno`).
static int64_t checked_mul(int64_t a,int64_t b,const char *overflow){
  int64_t product=a*b;
  if(product<INT32_MIN||product>INT32_MAX)HALT(overflow);
  return product;
}
// `@Game@Min(i, j)` ($005FCF7C..$005FCFA5): i when it is smaller, else j.
static int64_t Min(int64_t i,int64_t j){
  return i<j?i:j;
}
// `@Units@HpPerFigure(u)` ($00595DB0..$00595E24): `Units[u].hp + bonushp`, checked.
static int64_t HpPerFigure(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return checked_add(c->hp,c->bonushp,"HpPerFigure: the sum overflows ($00595E11).");
}
// `@Units@TotalHpLeft(u)` ($00595354..$005953D8): `HpPerFigure(u) * Units[u].figures -
// BaseUnits[u].Totaldamage`, checked.
static int64_t TotalHpLeft(CasterEngineState *g,int64_t u){
  int64_t full=checked_mul(HpPerFigure(g,u),calc_unit(g,u)->figures,
    "TotalHpLeft: the product overflows ($0059538A).");
  return checked_add(full,-(int64_t)base_unit(g,u)->Totaldamage,
    "TotalHpLeft: the difference overflows ($005953C5).");
}
// `@Units@Immobile(t)` ($005951D4..$005952DB): webbed, or in combat Stasis, Black Sleep, buried
// or frozen.
static int Immobile(CasterEngineState *g,int64_t t){
  const Rec_Units *c=calc_unit(g,t);
  return c->webleft>0||c->EnchantmentFlags[ENC_STASIS_COMBAT-1]
    ||c->EnchantmentFlags[ENC_BLACK_SLEEP-1]||c->EnchantmentFlags[ENC_BURIED-1]
    ||c->EnchantmentFlags[ENC_FROZEN-1];
}
// `@Map@unitonoverlandtile(u, checkplane, checkx, checky)` ($005D8CA0..$005D8D07): a live unit on
// that square of its plane, or on its projection on the other plane.
static int unitonoverlandtile(CasterEngineState *g,int64_t u,int64_t checkplane,int64_t checkx,
                              int64_t checky){
  const Rec_BaseUnits *b=base_unit(g,u);
  if(b->dead)return 0;
  if(checkx==b->overlandx&&checky==b->overlandy&&checkplane==b->plane)return 1;
  if(checkx==b->otherplanex&&checky==b->otherplaney&&checkplane!=b->plane)return 1;
  return 0;
}

// `@Units@AddtoAuraTable(uid, at, val, ow)` ($005973A4..$005976C9): the entry of the kind `at`
// for the unit's square and owner, appended with `ow` as its owner if there is none, holding the
// larger of its value and `val`.
static void AddtoAuraTable(CasterEngineState *g,int64_t uid,int64_t at,int64_t val,int64_t ow){
  ROUTINE();
  int64_t i=1;                                                  // $005973B3
  for(;i<=g->Vars.AuraCount;i++){                               // $005973C7..$005974D7
    const Rec_Aura *a=aura_entry(g,i);
    if(!unitonoverlandtile(g,uid,a->plane,a->x,a->y))continue;  // $0059744A
    if(calc_unit(g,uid)->owner!=a->owner)continue;              // $005974A5
    if(a->kind!=at)continue;                                    // $005974D4
    break;
  }
  if(g->Vars.AuraCount<i){                                      // $005974E4
    PUT(&g->Vars,AuraCount,checked_add(g->Vars.AuraCount,1,
      "AddtoAuraTable: the count overflows ($005974F2)."),CAUSE_AURA_TABLE,0x005974F2);
    i=g->Vars.AuraCount;
    Rec_Aura *a=aura_entry(g,i);
    const Rec_BaseUnits *b=base_unit(g,uid);
    PUT(a,plane,b->plane,CAUSE_AURA_TABLE,0x00597553);
    PUT(a,x,b->overlandx,CAUSE_AURA_TABLE,0x005975A4);
    PUT(a,y,b->overlandy,CAUSE_AURA_TABLE,0x005975F5);
    PUT(a,kind,at,CAUSE_AURA_TABLE,0x0059761D);
    PUT(a,owner,ow,CAUSE_AURA_TABLE,0x00597645);
    PUT(a,value,val,CAUSE_AURA_TABLE,0x0059766D);
  }
  Rec_Aura *a=aura_entry(g,i);
  if(a->value<val)PUT(a,value,val,CAUSE_AURA_TABLE,0x005976BF);  // $00597696
}

// `@Units@BuildAuraTable` ($005976CC..$00597F4F): the aura table rebuilt from every live unit's
// Holy Bonus, Misfortune and resistance to all, each gated on the calculated record and valued
// from the persistent one, then a hero's abilities.
// The received auras (CLAUDE.md, *Rulings*) enter the table after its clear and before the
// provider scan: each card's stated strongest contribution of the off-card units of its original
// side on its unit's overland tile, as such a provider's `AddtoAuraTable` call enters it, under the
// Holy Bonus (1) and Prayermaster (3) kinds, with the card's side as the owner. A contribution
// that is not positive is none: the scan enters only positive ones ($0059774E, $0059784F).
static void BuildAuraTable(CasterEngineState *g){
  ROUTINE();
  PUT(&g->Vars,AuraCount,0,CAUSE_AURA_TABLE,0x005976D9);
  for(int64_t u=1;u<=2&&u<=g->GD.Maxunits;u++){
    static const int64_t kinds[2]={1,3};
    for(int r=0;r<2;r++){
      int64_t value=g->received[(u-1)*2+r];
      if(value>0)AddtoAuraTable(g,u,kinds[r],value,u-1);
    }
  }
  for(int64_t i=1;i<=g->GD.Maxunits;i++){                       // $005976DB..$00597F4B
    const Rec_BaseUnits *b=base_unit(g,i);
    const Rec_Units *u=calc_unit(g,i);
    if(b->dead)continue;                                        // $0059771C
    if(u->HolyBonus>0)AddtoAuraTable(g,i,1,b->HolyBonus,u->owner);  // $0059774E, $005977B9
    if(u->EnchantmentFlags[ENC_MISFORTUNE-1])                   // $005977E2
      AddtoAuraTable(g,i,10,1,u->owner);                        // $00597826
    if(u->ResistToAll>0)AddtoAuraTable(g,i,3,b->ResistToAll,u->owner);  // $0059784F, $005978BA
    if(!b->ishero)continue;
    NOT_PORTED("BuildAuraTable's hero abilities ($005978BF..$00597F3F)");
  }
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
// level, added to the calculated record; then `SetMaxMp`.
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
// 2 for Adamantium.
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
// record: region a ($00599920..$0059A02C), region c ($0059A02C..$005A65B2) and the first loop's
// tail ($005A65DC..$005A681C) for each unit, then the aura table and the second loop
// ($005A6822..$005A7A70).
static void RecalculateUnits(CasterEngineState *g,int com,int64_t tap,int64_t tax,int64_t tay){
  ROUTINE();
  PUT(&g->CD,DefenderSight,0,CAUSE_SIGHT_RESET,0x0059994D);
  PUT(&g->CD,AttackerSight,0,CAUSE_SIGHT_RESET,0x00599959);
  int64_t count=g->GD.Maxunits;                                 // $00599960..$00599973
  // `prevmaxmoves: array[1..Maxunitslots] of Integer`, Maxunitslots 39999
  // (`Units.RecalculateUnits.pas`), which the second loop reads; the engine state
  // holds units 1 and 2.
  int32_t prevmaxmoves[3]={0,0,0};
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
    // field at the same place holds, keeping its origin (record_put_copy).
    for(int32_t f=0;f<RECORD_FIELD_COUNT;f++){
      const RecordField *from=&RECORD_FIELDS[f];
      if(from->family!=RECORD_BaseUnits)continue;
      int32_t to=f+RECORD_FIELD(u,attack)-RECORD_FIELD(b,attack);
      if(to<0||to>=RECORD_FIELD_COUNT||RECORD_FIELDS[to].family!=RECORD_Units
         ||RECORD_FIELDS[to].offset!=from->offset||RECORD_FIELDS[to].count!=from->count)
        HALT("RecalculateUnits: the Units fields do not match the BaseUnits fields.");
      for(int32_t e=0;e<(from->count?from->count:1);e++)
        record_put_copy(&u->head,to,from->count?e:RECORD_NO_INDEX,&b->head,f,__func__,
          0x00599B2E,CAUSE_PERSISTENT_UNIT);
    }
    // The merge of every source layer into the aggregate flags, after the aggregate's own Magic
    // weapon flag is cleared; the chain stops at the first set source.
    PUT_AT(u,EnchantmentFlags,ENC_MAGIC-1,0,CAUSE_ENCHANTMENT_SOURCES,0x00599B54);
    for(int j=1;j<=100;j++){                                    // $00599C27
      int set=u->EnchantmentFlags[j-1]||u->ItemEnchantmentFlags[j-1]   // $00599BAB, $00599BC7,
        ||u->CombatEnchantmentFlags[j-1]||u->OverlandEnchantmentFlags[j-1];  // $00599BE3, $00599BFF
      PUT_AT(u,EnchantmentFlags,j-1,set,CAUSE_ENCHANTMENT_SOURCES,0x00599C19);
    }
    // The owner swaps: `Attacker + Defender - owner`, checked, then range-checked as a ShortInt.
    #define OWNER_SWAP(cause,address) PUT(u,owner,checked_shortint(checked_add(checked_add( \
      g->Vars.Attacker,g->Vars.Defender,"RecalculateUnits: the owner swap overflows (" #address \
      ")."),-(int64_t)u->owner,"RecalculateUnits: the owner swap overflows (" #address ")."), \
      "RecalculateUnits: the swapped owner fails its ShortInt range (" #address ")."),cause,address)
    if(u->EnchantmentFlags[ENC_POSSESSION-1]                    // $00599C59
       ||u->EnchantmentFlags[ENC_CREATURE_BINDING-1])           // $00599C87
      OWNER_SWAP(CAUSE_OWNER_SWAP,0x00599D12);
    if(!u->EnchantmentFlags[ENC_CONFUSION-1])                   // $00599D45
      PUT(u,confusioneffect,0,CAUSE_CONFUSION_ENDED,0x00599D6B);
    if(u->confusioneffect==2)                                   // $00599D9F
      OWNER_SWAP(CAUSE_CONFUSION_SWAP,0x00599E2A);
    #undef OWNER_SWAP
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
    if(VAR_UNITRECALCULATESCRIPTENABLED)UnitCalcPre_CAS(g,i);  // $0059A00A, $0059A027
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
    // attacks and hit points doubled and defense and resistance raised by 4. Warlord's
    // `spells.ini` names the spell Apotheosis, and its writes are named so.
    if(u->EnchantmentFlags[ENC_DESTINY-1]){                     // $0059A382
      const int32_t destinycause=BUILD==WARLORD?CAUSE_APOTHEOSIS:CAUSE_DESTINY;
      RC_FLAG(b,race,RC_LIFE,destinycause,0x0059A3B4);
      RC_FLAG(b,Fantastic,1,destinycause,0x0059A3E3);
      RC_FLAG(b,attackflags_supernatural,1,destinycause,0x0059A40F);
      RC_FLAG(b,experience,0,destinycause,0x0059A43B);
      RC_FLAG(b,level,1,destinycause,0x0059A469);
      #define RC_DOUBLE(field,address) RC_ADD(u,field,u->field,destinycause,address)
      RC_DOUBLE(attack,0x0059A49D);
      RC_DOUBLE(ranged,0x0059A4D7);
      RC_DOUBLE(hp,0x0059A511);
      RC_DOUBLE(firebreath,0x0059A54B);
      RC_DOUBLE(lightningbreath,0x0059A585);
      RC_DOUBLE(thrown,0x0059A5BF);
      #undef RC_DOUBLE
      RC_ADD(u,defense,4,destinycause,0x0059A5F1);
      RC_ADD(u,resistance,4,destinycause,0x0059A624);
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
      else if(b->OverlandEnchantmentFlags[ENC_HOVERING-1]){     // $0059DB49
        // On land Hovering ends in every layer that holds it; over water the unit walks on it in
        // combat and flies outside.
        if(!IsNonlandTile(g,b->plane,b->overlandx,b->overlandy)){  // $0059DBD0, $0059DBD7
          RC_ENC(b,OverlandEnchantmentFlags,ENC_HOVERING,0,CAUSE_HOVERING,0x0059DC01);
          RC_ENC(u,OverlandEnchantmentFlags,ENC_HOVERING,0,CAUSE_HOVERING,0x0059DC2D);
          RC_ENC(b,EnchantmentFlags,ENC_HOVERING,0,CAUSE_HOVERING,0x0059DC59);
          RC_ENC(u,EnchantmentFlags,ENC_HOVERING,0,CAUSE_HOVERING,0x0059DC85);
        }else if(Iscombat(g))RC_FLAG(u,Waterwalking,1,CAUSE_HOVERING,0x0059DCBC);  // $0059DC96
        else RC_FLAG(u,flying,1,CAUSE_HOVERING,0x0059DCEA);
      }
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
    // The defending city's or node's package, for a unit of the defender in combat: the combat
    // city's signed byte at CityT +$181 (`Enchantments[22]`) above -1, else a node on the combat
    // square whose byte at NodeT +$10 is set and whose owner at NodeT +$C is the defender.
    {
      int64_t j=nodeontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);  // $0059DF6D
      if(Iscombat(g)&&u->owner==g->Vars.Defender){              // $0059DF7C, $0059DFB6
        int qualifies=0;
        if(g->Vars.CombatCity>0                                 // $0059DFC4
           &&city_record(g,g->Vars.CombatCity)->Enchantments[22-1]>-1)  // $0059DFF6
          qualifies=1;
        if(!qualifies&&j>0)                                     // $0059DFFC
          SUPPORT_GAP("RecalculateUnits: the defenders' node package reads the combat square's "
            "node record, which no preparation states ($0059E002..$0059E05F).");
        if(qualifies){
          RC_ADD(u,defense,1,CAUSE_DEFENDED_CITY,0x0059E0B9);
          RC_ADD16(u,defensebonus,1,CAUSE_DEFENDED_CITY,0x0059E0EC);
          RC_ADD(u,resistance,1,CAUSE_DEFENDED_CITY,0x0059E120);
          RC_ADD16(u,resistancebonus,1,CAUSE_DEFENDED_CITY,0x0059E153);
          if(b->attack>0){                                      // $0059E18F
            RC_ADD(u,attack,1,CAUSE_DEFENDED_CITY,0x0059E1B9);
            RC_ADD16(u,attackbonus,1,CAUSE_DEFENDED_CITY,0x0059E239);
          }
          if(u->ranged>0){                                      // $0059E248
            RC_ADD(u,ranged,1,CAUSE_DEFENDED_CITY,0x0059E24D);
            RC_ADD16(u,rangedbonus,1,CAUSE_DEFENDED_CITY,0x0059E285);
          }
          RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_DEFENDED_CITY,0x0059E2B0);
          // The To Hit tail, for a unit with no weapon material, not Fantastic and no hero.
          if(!b->EnchantmentFlags[ENC_MAGIC-1]&&!b->EnchantmentFlags[ENC_MITHRIL-1]  // $0059E2E4
             &&!b->EnchantmentFlags[ENC_ADAMANT-1]&&!b->Fantastic&&!b->ishero){
            if(b->attack>0)RC_ADD(u,hitchancemelee,10,CAUSE_DEFENDED_CITY,0x0059E404);
            if(!Ismagicalranged(u->rangedtype))                 // $0059E43E
              RC_ADD(u,hitchanceranged,10,CAUSE_DEFENDED_CITY,0x0059E46B);
            RC_ADD(u,hitchancethrown,10,CAUSE_DEFENDED_CITY,0x0059E49E);
          }
        }
      }
    }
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
    // The No Heal conversion, credited to what set the flag: Mystic Surge's block above or Raise
    // Dead's persistent store, which the whole-record copy carries.
    if(u->CombatEnchantmentFlags[ENC_NO_HEAL-1]){               // $005A0444
      const int32_t noheal_cause=
        ORIGIN_CAUSE_AT(u,CombatEnchantmentFlags,ENC_NO_HEAL-1,CAUSE_NO_HEAL);
      RC_FLAG(u,race,RC_NO_HEAL,noheal_cause,0x005A0472);
      RC_FLAG(u,Fantastic,1,noheal_cause,0x005A04A1);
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
    {
      const int64_t aura=NodeAuraType(g,b->plane,b->overlandx,b->overlandy);  // $005A2671
      int applies=0;
      switch(aura){
        case 1:applies=u->race==RC_NATURE;break;                // $005A26DC
        case 2:applies=u->race==RC_SORCERY;break;               // $005A2714
        case 3:applies=IsChaosUnit(g,i);break;                  // $005A272B
        default:break;
      }
#if BUILD == WARLORD
      // On the Sorcery Node combat tile, a node's centre, whose aura is Sorcery, a stated aura that
      // is not Sorcery is refused where this test of the unit would apply the bonus otherwise under
      // the Sorcery aura (CLAUDE.md, *Rulings*: the Warlord terrain Ruling; aura_refusal, read by
      // casterPreparationInvalid, Calculator/caster_prepare.js).
      if(map_tile(g,b->plane,b->overlandx,b->overlandy)->LandType==CAS_LTSORCERYNODE&&aura!=2
         &&applies!=(u->race==RC_SORCERY))
        g->aura_refusal=1;
#endif
      if(applies)applynodeaura(g,i);                            // $005A26E9, $005A2721, $005A2737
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
    // The rest of region c runs for a unit in combat only ($005A2F32 -> $005A65B2): its side's
    // and the other side's combat enchantments, `ownCG` the defender's side for a unit the
    // defender owns.
    if(b->incombat){
      const int64_t ownCG=u->owner==g->Vars.Defender?CG_DEFENDER:CG_ATTACKER;  // $005A2F74
      const int64_t otherCG=3-ownCG;
      if(IsStrategic(g)&&g->GD.options[5]!=0){                  // $005A2F86, $005A2F9B
        RC_FLAG(u,flying,0,CAUSE_STRATEGIC_COMBAT,0x005A2FC1);
        RC_FLAG(u,invisible,0,CAUSE_STRATEGIC_COMBAT,0x005A2FED);
      }
      // High Prayer, else Prayer.
      if(CombatEnchantment(g,ownCG,CG_HIGH_PRAYER)>0){         // $005A3014
        RC_ADD(u,resistance,3,CAUSE_HIGH_PRAYER,0x005A3046);
        RC_ADD16(u,resistancebonus,3,CAUSE_HIGH_PRAYER,0x005A30C6);
        RC_ADD(u,defense,2,CAUSE_HIGH_PRAYER,0x005A30F2);
        RC_ADD16(u,defensebonus,2,CAUSE_HIGH_PRAYER,0x005A3172);
        RC_ADD(u,hitchance,10,CAUSE_HIGH_PRAYER,0x005A319E);
        RC_ADD(u,defendchance,10,CAUSE_HIGH_PRAYER,0x005A31D1);
        if(b->attack>0){
          RC_ADD(u,attack,2,CAUSE_HIGH_PRAYER,0x005A3236);
          RC_ADD16(u,attackbonus,2,CAUSE_HIGH_PRAYER,0x005A32B6);
        }
      }else if(CombatEnchantment(g,ownCG,CG_PRAYER)>0){
        RC_ADD(u,hitchance,10,CAUSE_PRAYER,0x005A3314);
        RC_ADD(u,defendchance,10,CAUSE_PRAYER,0x005A3347);
        RC_ADD(u,resistance,1,CAUSE_PRAYER,0x005A337A);
        RC_ADD16(u,resistancebonus,1,CAUSE_PRAYER,0x005A33FA);
      }
      if(CombatEnchantment(g,ownCG,CG_BLAZING_MARCH)>0){
        if(b->attack>0){
          RC_ADD(u,attack,VAR_BLAZINGMARCHATTACKBONUS,CAUSE_BLAZING_MARCH,0x005A348D);
          RC_ADD16(u,attackbonus,VAR_BLAZINGMARCHATTACKBONUS,CAUSE_BLAZING_MARCH,0x005A3511);
        }
        if(u->thrown>0)RC_ADD(u,thrown,VAR_BLAZINGMARCHTHROWNBONUS,CAUSE_BLAZING_MARCH,0x005A3573);
        if(u->firebreath>0)
          RC_ADD(u,firebreath,VAR_BLAZINGMARCHBREATHBONUS,CAUSE_BLAZING_MARCH,0x005A35DB);
        if(u->lightningbreath>0)
          RC_ADD(u,lightningbreath,VAR_BLAZINGMARCHBREATHBONUS,CAUSE_BLAZING_MARCH,0x005A3643);
        if(Ismissileranged(u->rangedtype)){                     // $005A367C
          RC_ADD(u,ranged,VAR_BLAZINGMARCHMISSILERANGEDBONUS,CAUSE_BLAZING_MARCH,0x005A36B5);
          RC_ADD16(u,rangedbonus,VAR_BLAZINGMARCHMISSILERANGEDBONUS,CAUSE_BLAZING_MARCH,
            0x005A3739);
        }
        RC_ENC(u,EnchantmentFlags,ENC_MAGIC,1,CAUSE_BLAZING_MARCH,0x005A3765);
      }
      // Breakthrough's three independent packages.
      if(CombatEnchantment(g,ownCG,CG_BREAKTHROUGH)>0){
        if((!(u->ranged>0&&u->ammo>0)||VAR_BREAKTHROUGHAFFECTRANGED>0)
           &&!u->combatsummoned&&!b->Fantastic){
          if(b->attack>0){
            RC_ADD(u,attack,VAR_BREAKTHROUGHATTACKBONUS,CAUSE_BREAKTHROUGH,0x005A38C6);
            RC_ADD16(u,attackbonus,VAR_BREAKTHROUGHATTACKBONUS,CAUSE_BREAKTHROUGH,0x005A394A);
          }
          RC_ADD(u,defense,VAR_BREAKTHROUGHDEFENSEBONUS,CAUSE_BREAKTHROUGH,0x005A397E);
          RC_ADD16(u,defensebonus,VAR_BREAKTHROUGHDEFENSEBONUS,CAUSE_BREAKTHROUGH,0x005A3A02);
          RC_FLAG(u,wallcrusher,1,CAUSE_BREAKTHROUGH,0x005A3A2E);
        }
        if(u->noncorporeal){
          if(b->attack>0){
            RC_ADD(u,attack,VAR_BREAKTHROUGHATTACKBONUS2,CAUSE_BREAKTHROUGH,0x005A3AC6);
            RC_ADD16(u,attackbonus,VAR_BREAKTHROUGHATTACKBONUS2,CAUSE_BREAKTHROUGH,0x005A3B4A);
          }
          RC_ADD(u,defense,VAR_BREAKTHROUGHDEFENSEBONUS2,CAUSE_BREAKTHROUGH,0x005A3B7E);
          RC_ADD16(u,defensebonus,VAR_BREAKTHROUGHDEFENSEBONUS2,CAUSE_BREAKTHROUGH,0x005A3C02);
        }
        if(u->combatsummoned){
          if(b->attack>0){
            RC_ADD(u,attack,VAR_BREAKTHROUGHATTACKBONUS3,CAUSE_BREAKTHROUGH,0x005A3C9A);
            RC_ADD16(u,attackbonus,VAR_BREAKTHROUGHATTACKBONUS3,CAUSE_BREAKTHROUGH,0x005A3D1E);
          }
          RC_ADD(u,defense,VAR_BREAKTHROUGHDEFENSEBONUS3,CAUSE_BREAKTHROUGH,0x005A3D52);
          RC_ADD16(u,defensebonus,VAR_BREAKTHROUGHDEFENSEBONUS3,CAUSE_BREAKTHROUGH,0x005A3DD6);
        }
      }
      if(CombatEnchantment(g,ownCG,CG_MASS_INVISIBILITY)>0)
        RC_FLAG(u,invisible,1,CAUSE_MASS_INVISIBILITY,0x005A3E2B);
      // Warp Reality on either side, for a unit that is not a Chaos unit.
      if((CombatEnchantment(g,ownCG,CG_WARP_REALITY)>0
          ||CombatEnchantment(g,otherCG,CG_WARP_REALITY)>0)&&!IsChaosUnit(g,i))  // $005A3E94
        RC_ADD(u,hitchance,-20,CAUSE_WARP_REALITY,0x005A3EC1);
      // The other side's Black Prayer, with no positivity gates.
      if(CombatEnchantment(g,otherCG,CG_BLACK_PRAYER)>0){
        RC_ADD(u,defense,-1,CAUSE_BLACK_PRAYER,0x005A3F2D);
        RC_ADD16(u,defensepenal,1,CAUSE_BLACK_PRAYER,0x005A3F60);
        RC_ADD(u,attack,-1,CAUSE_BLACK_PRAYER,0x005A3F94);
        RC_ADD16(u,attackpenal,1,CAUSE_BLACK_PRAYER,0x005A3FC7);
        RC_ADD(u,thrown,-1,CAUSE_BLACK_PRAYER,0x005A3FFB);
        RC_ADD(u,firebreath,-1,CAUSE_BLACK_PRAYER,0x005A402E);
        RC_ADD(u,lightningbreath,-1,CAUSE_BLACK_PRAYER,0x005A4061);
        RC_ADD(u,ranged,-1,CAUSE_BLACK_PRAYER,0x005A4094);
        RC_ADD16(u,rangedpenal,1,CAUSE_BLACK_PRAYER,0x005A40C7);
        RC_ADD(u,resistance,-2,CAUSE_BLACK_PRAYER,0x005A40FB);
        RC_ADD16(u,resistancepenal,2,CAUSE_BLACK_PRAYER,0x005A417B);
      }
      // Darkness on either side, or any wizard's Eternal Night, which also makes the Death units'
      // attack and defense package apply twice.
      {
        int64_t k=1;                                            // $005A4183
        for(int64_t n=0;n<=g->GD.Maxwizards;n++)                // $005A419B..$005A41D3
          if(wizard_record(g,n)->GlobalEnchantments[GE_ETERNAL_NIGHT-1])k=2;  // $005A41C2, $005A41CC
        if(CombatEnchantment(g,ownCG,CG_DARKNESS)>0||CombatEnchantment(g,otherCG,CG_DARKNESS)>0
           ||k==2){
          if(u->race==RC_LIFE){
            if(u->attack>0){
              RC_ADD(u,attack,-1,CAUSE_DARKNESS,0x005A42C7);
              RC_ADD16(u,attackpenal,1,CAUSE_DARKNESS,0x005A42FA);
            }
            if(u->ranged>0){
              RC_ADD(u,ranged,-1,CAUSE_DARKNESS,0x005A435C);
              RC_ADD16(u,rangedpenal,1,CAUSE_DARKNESS,0x005A438F);
            }
            if(u->thrown>0)RC_ADD(u,thrown,-1,CAUSE_DARKNESS,0x005A43F1);
            if(u->firebreath>0)RC_ADD(u,firebreath,-1,CAUSE_DARKNESS,0x005A4452);
            if(u->lightningbreath>0)RC_ADD(u,lightningbreath,-1,CAUSE_DARKNESS,0x005A44B3);
            if(u->defense>0){
              RC_ADD(u,defense,-1,CAUSE_DARKNESS,0x005A4514);
              RC_ADD16(u,defensepenal,1,CAUSE_DARKNESS,0x005A4547);
            }
            if(u->resistance>0){
              RC_ADD(u,resistance,-1,CAUSE_DARKNESS,0x005A45A9);
              RC_ADD16(u,resistancepenal,1,CAUSE_DARKNESS,0x005A45DC);
            }
          }
          if(IsDeathUnit(g,i)){                                 // $005A45EF
            for(int64_t j=1;j<=k;j++){                          // $005A460A..$005A48C5
              if(u->attack>0){
                RC_ADD(u,attack,1,CAUSE_DARKNESS,0x005A4663);
                RC_ADD16(u,attackbonus,1,CAUSE_DARKNESS,0x005A4696);
              }
              if(u->ranged>0){
                RC_ADD(u,ranged,1,CAUSE_DARKNESS,0x005A46F8);
                RC_ADD16(u,rangedbonus,1,CAUSE_DARKNESS,0x005A472B);
              }
              if(u->thrown>0)RC_ADD(u,thrown,1,CAUSE_DARKNESS,0x005A478D);
              if(u->firebreath>0)RC_ADD(u,firebreath,1,CAUSE_DARKNESS,0x005A47EE);
              if(u->lightningbreath>0)RC_ADD(u,lightningbreath,1,CAUSE_DARKNESS,0x005A484F);
              RC_ADD(u,defense,1,CAUSE_DARKNESS,0x005A4882);
              RC_ADD16(u,defensebonus,1,CAUSE_DARKNESS,0x005A48B5);
            }
            RC_ADD(u,resistance,1,CAUSE_DARKNESS,0x005A48F5);
            RC_ADD16(u,resistancebonus,1,CAUSE_DARKNESS,0x005A4928);
          }
        }
      }
      // Guardian: the defender, a wizard owning the unit, with a combat city.
      if(g->Vars.Defender!=NEUTRAL_PLAYER&&u->owner==g->Vars.Defender
         &&g->Vars.CombatCity>0
         &&wizard_record(g,g->Vars.Defender)->Retorts[RETORT_GUARDIAN-1]){  // $005A49B2
        RC_ADD(u,hitchance,10,CAUSE_GUARDIAN_RETORT,0x005A49E1);
        RC_ADD(u,defendchance,10,CAUSE_GUARDIAN_RETORT,0x005A4A14);
        RC_ADD(u,resistance,1,CAUSE_GUARDIAN_RETORT,0x005A4A47);
        RC_ADD16(u,resistancebonus,1,CAUSE_GUARDIAN_RETORT,0x005A4AC7);
      }
      // The other side's Entangle, which a Non-Corporeal unit ignores.
      if(CombatEnchantment(g,otherCG,CG_ENTANGLE)>0&&!u->noncorporeal){
        RC_ADD16(u,combatmaxmoves,-(int64_t)VAR_ENTANGLEMOVEPENALTY,CAUSE_ENTANGLE,0x005A4BB0);
        if(u->combatmaxmoves<0)RC_FLAG(u,combatmaxmoves,0,CAUSE_ENTANGLE,0x005A4C0B);
      }
      if(u->EnchantmentFlags[ENC_FLIGHT-1]&&u->combatmaxmoves<6)  // $005A4C39
        RC_FLAG(u,combatmaxmoves,6,CAUSE_FLIGHT,0x005A4C96);
      if(u->EnchantmentFlags[ENC_CC_FLIGHT-1]&&u->combatmaxmoves<4)  // $005A4CC4
        RC_FLAG(u,combatmaxmoves,4,CAUSE_CHAOS_CHANNELS_FLIGHT,0x005A4D21);
      if(u->EnchantmentFlags[ENC_HASTE-1])                      // $005A4D4F
        PUT(u,combatmaxmoves,checked_smallint(checked_mul(u->combatmaxmoves,2,"RecalculateUnits: "
          "Haste's movement overflows ($005A4DCA)."),"RecalculateUnits: Haste's movement fails "
          "its SmallInt range ($005A4DCA)."),CAUSE_HASTE,0x005A4DCA);
      if(u->EnchantmentFlags[ENC_VERTIGO-1]){                   // $005A4DF6
        RC_ADD(u,hitchance,-25,CAUSE_VERTIGO,0x005A4E24);
        RC_ADD(u,defendchance,-7,CAUSE_VERTIGO,0x005A4E57);
      }
      if(u->EnchantmentFlags[ENC_WEAKNESS-1]){                  // $005A4E8A
        RC_ADD(u,attack,-3,CAUSE_WEAKNESS,0x005A4EBC);
        RC_ADD16(u,attackpenal,3,CAUSE_WEAKNESS,0x005A4F3C);
        RC_ADD(u,ranged,-3,CAUSE_WEAKNESS,0x005A4F68);
        RC_ADD16(u,rangedpenal,3,CAUSE_WEAKNESS,0x005A4FE8);
        RC_ADD(u,thrown,-3,CAUSE_WEAKNESS,0x005A5014);
      }
      if(u->EnchantmentFlags[ENC_MIND_STORM-1]){                // $005A5047
        RC_ADD(u,attack,-3,CAUSE_MIND_STORM,0x005A5079);
        RC_ADD16(u,attackpenal,3,CAUSE_MIND_STORM,0x005A50F9);
        RC_ADD(u,ranged,-5,CAUSE_MIND_STORM,0x005A5125);
        RC_ADD16(u,rangedpenal,5,CAUSE_MIND_STORM,0x005A51A5);
        RC_ADD(u,thrown,-5,CAUSE_MIND_STORM,0x005A51D1);
        RC_ADD(u,defense,-5,CAUSE_MIND_STORM,0x005A5204);
        RC_ADD16(u,defensepenal,5,CAUSE_MIND_STORM,0x005A5284);
        RC_ADD(u,resistance,-5,CAUSE_MIND_STORM,0x005A52B0);
        RC_ADD16(u,resistancepenal,5,CAUSE_MIND_STORM,0x005A5330);
      }
      // The Warps: a penalty of the old value less its truncated quotient, then the quotient.
      #define WARP_DIV(field,d) delphi_div(u->field,(d),"RecalculateUnits: a Warp's quotient.")
      #define WARP_PENAL(penal,field,d,cause,address) PUT(u,penal,checked_smallint(checked_add( \
        u->field,-WARP_DIV(field,d),"RecalculateUnits: a Warp's penalty overflows."), \
        "RecalculateUnits: a Warp's penalty fails its SmallInt range."),cause,address)
      if(u->EnchantmentFlags[ENC_WARP_ATTACK-1]){               // $005A535C
        WARP_PENAL(attackpenal,attack,2,CAUSE_WARP_ATTACK,0x005A540C);
        RC_FLAG(u,attack,WARP_DIV(attack,2),CAUSE_WARP_ATTACK,0x005A544B);
        WARP_PENAL(rangedpenal,ranged,2,CAUSE_WARP_ATTACK,0x005A54EF);
        RC_FLAG(u,ranged,WARP_DIV(ranged,2),CAUSE_WARP_ATTACK,0x005A552E);
        RC_FLAG(u,thrown,WARP_DIV(thrown,2),CAUSE_WARP_ATTACK,0x005A5567);
        RC_FLAG(u,firebreath,WARP_DIV(firebreath,2),CAUSE_WARP_ATTACK,0x005A55A0);
        RC_FLAG(u,lightningbreath,WARP_DIV(lightningbreath,2),CAUSE_WARP_ATTACK,0x005A55D9);
      }
      if(u->EnchantmentFlags[ENC_WARP_DEFENSE-1]){              // $005A55FF
        WARP_PENAL(defensepenal,defense,3,CAUSE_WARP_DEFENSE,0x005A56B2);
        RC_FLAG(u,defense,WARP_DIV(defense,3),CAUSE_WARP_DEFENSE,0x005A56F1);
      }
      #undef WARP_PENAL
      #undef WARP_DIV
      if(u->EnchantmentFlags[ENC_WARP_RESIST-1]){               // $005A5717
        PUT(u,resistancepenal,checked_smallint(u->resistance,"RecalculateUnits: Warp Resist's "
          "penalty fails its SmallInt range ($005A578B)."),CAUSE_WARP_RESIST,0x005A578B);
        RC_FLAG(u,resistance,0,CAUSE_WARP_RESIST,0x005A57B9);
      }
      // Flying Fortress, for a unit of the defender: the combat city's signed byte at CityT +$174
      // (`Enchantments[9]`) above -1.
      if(u->owner==g->Vars.Defender&&g->Vars.CombatCity>0       // $005A57F4, $005A57FE
         &&city_record(g,g->Vars.CombatCity)->Enchantments[9-1]>-1)
        RC_FLAG(u,flying,1,CAUSE_FLYING_FORTRESS,0x005A5856);
      // Shatter: the penalties keep the earlier ones, then each positive attack is 1.
      if(u->EnchantmentFlags[ENC_SHATTER-1]){                   // $005A5882
        PUT(u,attackpenal,checked_smallint(checked_add(checked_add(u->attackpenal,u->attack,
          "RecalculateUnits: Shatter's penalty overflows ($005A5934)."),-1,"RecalculateUnits: "
          "Shatter's penalty overflows ($005A5934)."),"RecalculateUnits: Shatter's penalty fails "
          "its SmallInt range ($005A5934)."),CAUSE_SHATTER,0x005A5934);
        if(u->attack>0)RC_FLAG(u,attack,1,CAUSE_SHATTER,0x005A598E);
        PUT(u,rangedpenal,checked_smallint(checked_add(checked_add(u->rangedpenal,u->ranged,
          "RecalculateUnits: Shatter's penalty overflows ($005A5A3D)."),-1,"RecalculateUnits: "
          "Shatter's penalty overflows ($005A5A3D)."),"RecalculateUnits: Shatter's penalty fails "
          "its SmallInt range ($005A5A3D)."),CAUSE_SHATTER,0x005A5A3D);
        if(u->ranged>0)RC_FLAG(u,ranged,1,CAUSE_SHATTER,0x005A5A97);
        if(u->thrown>0)RC_FLAG(u,thrown,1,CAUSE_SHATTER,0x005A5AF4);
        if(u->firebreath>0)RC_FLAG(u,firebreath,1,CAUSE_SHATTER,0x005A5B51);
        if(u->lightningbreath>0)RC_FLAG(u,lightningbreath,1,CAUSE_SHATTER,0x005A5BAE);
      }
      if(u->EnchantmentFlags[ENC_WEB-1])RC_FLAG(u,flying,0,CAUSE_WEB,0x005A5C0B);  // $005A5BDD
      if(u->EnchantmentFlags[ENC_FROZEN-1])RC_FLAG(u,flying,0,CAUSE_FROZEN,0x005A5C65);  // $005A5C37
      if(u->EnchantmentFlags[ENC_BLACK_SLEEP-1])                 // $005A5C91
        RC_FLAG(u,flying,0,CAUSE_BLACK_SLEEP,0x005A5CBF);
      if(CombatEnchantment(g,otherCG,CG_TERROR)>0)
        RC_ADD(u,hitchance,-(int64_t)VAR_TERRORHITCHANCEPENALTY,CAUSE_TERROR,0x005A5D28);
      // The combat city's Spell Ward of the unit's realm: the signed bytes at CityT +$175..+$179
      // (`Enchantments[10..14]`, Nature, Sorcery, Chaos, Life, Death) above -1, tested in the
      // order Nature, Life, Death, Chaos, Sorcery.
      if(g->Vars.CombatCity>0){
        const Rec_Cities *c=city_record(g,g->Vars.CombatCity);
        if((u->race==RC_NATURE&&c->Enchantments[10-1]>-1)
           ||(u->race==RC_LIFE&&c->Enchantments[13-1]>-1)
           ||(IsDeathUnit(g,i)&&c->Enchantments[14-1]>-1)        // $005A5E0F
           ||(IsChaosUnit(g,i)&&c->Enchantments[12-1]>-1)        // $005A5E51
           ||(u->race==RC_SORCERY&&c->Enchantments[11-1]>-1)){
          RC_ADD(u,hitchance,-20,CAUSE_SPELL_WARD,0x005A5F18);
          RC_ADD(u,defense,-3,CAUSE_SPELL_WARD,0x005A5F4B);
          RC_ADD16(u,defensepenal,3,CAUSE_SPELL_WARD,0x005A5FCB);
          RC_ADD(u,resistance,-3,CAUSE_SPELL_WARD,0x005A5FF7);
          RC_ADD16(u,resistancepenal,3,CAUSE_SPELL_WARD,0x005A6077);
        }
      }
      // Illusion Immunity gives its side the combat sight of Illusions.
      if(u->illusionimmunity){                                  // $005A60AB
        if(u->owner==g->Vars.Defender)RC_FLAG(&g->CD,DefenderSight,1,CAUSE_ILLUSION_SIGHT,0x005A60EC);
        if(u->owner==g->Vars.Attacker)RC_FLAG(&g->CD,AttackerSight,1,CAUSE_ILLUSION_SIGHT,0x005A612E);
      }
      // Tactician: four +2 packages for a hero, +1 defense for any other unit.
      if(u->owner!=NEUTRAL_PLAYER&&OWNER_WIZARD()->Retorts[RETORT_TACTICIAN-1]){  // $005A61B0
        if(u->ishero){
          RC_ADD(u,defense,2,CAUSE_TACTICIAN_RETORT,0x005A6211);
          RC_ADD16(u,defensebonus,2,CAUSE_TACTICIAN_RETORT,0x005A6291);
          RC_ADD(u,resistance,2,CAUSE_TACTICIAN_RETORT,0x005A62BD);
          RC_ADD16(u,resistancebonus,2,CAUSE_TACTICIAN_RETORT,0x005A633D);
          if(b->attack>0){
            RC_ADD(u,attack,2,CAUSE_TACTICIAN_RETORT,0x005A639B);
            RC_ADD16(u,attackbonus,2,CAUSE_TACTICIAN_RETORT,0x005A641B);
          }
          if(u->ranged>0){
            RC_ADD(u,ranged,2,CAUSE_TACTICIAN_RETORT,0x005A6479);
            RC_ADD16(u,rangedbonus,2,CAUSE_TACTICIAN_RETORT,0x005A64F9);
          }
        }else{
          RC_ADD(u,defense,1,CAUSE_TACTICIAN_RETORT,0x005A652A);
          RC_ADD16(u,defensebonus,1,CAUSE_TACTICIAN_RETORT,0x005A65AA);
        }
      }
    }
    // The late script hook, `UnitCalc` with U = i ($005A65C9, $005A65D7), under
    // `UnitRecalculateScriptEnabled`.
    if(VAR_UNITRECALCULATESCRIPTENABLED)UnitCalc_CAS(g,i);    // $005A65D7
    // The limits: common To Hit within 10..100, each channel's To Hit with it within the same,
    // and no negative attack or defense value
    // (`Reference docs/Caster binary/Units.RecalculateUnits.R5.1c-a.evidence.md`).
    if(u->hitchance>100)RC_FLAG(u,hitchance,100,CAUSE_TO_HIT_LIMIT,0x005A6616);  // $005A660D
    if(u->hitchance<10)RC_FLAG(u,hitchance,10,CAUSE_TO_HIT_LIMIT,0x005A6629);    // $005A6620
    // A channel whose sum with the common To Hit passes the limit is set to the limit less it.
    #define TO_HIT_SUM(field) checked_add(u->field,u->hitchance, \
      "RecalculateUnits: a To Hit sum overflows.")
    #define TO_HIT_SET(field,limit,address) PUT(u,field,checked_add((limit),-u->hitchance, \
      "RecalculateUnits: a To Hit limit overflows."),CAUSE_TO_HIT_LIMIT,address)
    if(TO_HIT_SUM(hitchanceranged)>100)TO_HIT_SET(hitchanceranged,100,0x005A665D);  // $005A6643
    if(TO_HIT_SUM(hitchancemelee)>100)TO_HIT_SET(hitchancemelee,100,0x005A668D);    // $005A6673
    if(TO_HIT_SUM(hitchancethrown)>100)TO_HIT_SET(hitchancethrown,100,0x005A66BD);  // $005A66A3
    if(TO_HIT_SUM(hitchancebreath)>100)TO_HIT_SET(hitchancebreath,100,0x005A66ED);  // $005A66D3
    if(TO_HIT_SUM(hitchanceranged)<10)TO_HIT_SET(hitchanceranged,10,0x005A671D);    // $005A6703
    if(TO_HIT_SUM(hitchancemelee)<10)TO_HIT_SET(hitchancemelee,10,0x005A674D);      // $005A6733
    if(TO_HIT_SUM(hitchancethrown)<10)TO_HIT_SET(hitchancethrown,10,0x005A677D);    // $005A6763
    if(TO_HIT_SUM(hitchancebreath)<10)TO_HIT_SET(hitchancebreath,10,0x005A67AD);    // $005A6793
    #undef TO_HIT_SUM
    #undef TO_HIT_SET
    if(u->defense<0)RC_FLAG(u,defense,0,CAUSE_STAT_FLOOR,0x005A67BE);              // $005A67B3
    if(u->attack<0)RC_FLAG(u,attack,0,CAUSE_STAT_FLOOR,0x005A67CF);                // $005A67C4
    if(u->ranged<0)RC_FLAG(u,ranged,0,CAUSE_STAT_FLOOR,0x005A67E0);                // $005A67D5
    if(u->thrown<0)RC_FLAG(u,thrown,0,CAUSE_STAT_FLOOR,0x005A67F1);                // $005A67E6
    if(u->firebreath<0)RC_FLAG(u,firebreath,0,CAUSE_STAT_FLOOR,0x005A6802);        // $005A67F7
    if(u->lightningbreath<0)RC_FLAG(u,lightningbreath,0,CAUSE_STAT_FLOOR,0x005A6813);  // $005A6808
  }
  BuildAuraTable(g);                                            // $005A6822
  // The second loop: the first loop's filters, each aura of the unit's owner on its square, and
  // the reconciliation of mana, movement and damage
  // (`Reference docs/Caster binary/Units.RecalculateUnits.R5.1c-b.evidence.md`).
  for(int64_t i=1;i<=g->GD.Maxunits;i++){                       // $005A6827..$005A7A5D
    Rec_BaseUnits *b=base_unit(g,i);
    if(b->dead)continue;                                        // $005A6868
    if(com&&!b->incombat)continue;                              // $005A6876, $005A68A0
    if(tax!=-1){                                                // $005A68AE
      if(b->plane!=tap)continue;                                // $005A68E3
      if(b->overlandx!=tax)continue;                            // $005A6917
      if(b->overlandy!=tay)continue;                            // $005A694B
    }
    Rec_Units *u=calc_unit(g,i);
    for(int64_t j=1;j<=g->Vars.AuraCount;j++){                  // $005A6954..$005A6FD9
      const Rec_Aura *a=aura_entry(g,j);
      if(u->owner!=a->owner)continue;                           // $005A69C4
      if(!unitonoverlandtile(g,i,a->plane,a->x,a->y))continue;  // $005A69E2
      const int64_t v=a->value;
      switch(a->kind){                                          // $005A6A23, $005A6A2C
        case 1:                                                 // $005A6A5F, Holy Bonus
          RC_ADD(u,resistance,v,CAUSE_HOLY_BONUS_AURA,0x005A6A68);
          RC_ADD16(u,resistancebonus,v,CAUSE_HOLY_BONUS_AURA,0x005A6AA2);
          RC_ADD(u,defense,v,CAUSE_HOLY_BONUS_AURA,0x005A6AB2);
          RC_ADD16(u,defensebonus,v,CAUSE_HOLY_BONUS_AURA,0x005A6AEC);
          if(b->attack>0){                                      // $005A6B17
            RC_ADD(u,attack,v,CAUSE_HOLY_BONUS_AURA,0x005A6B2A);
            RC_ADD16(u,attackbonus,v,CAUSE_HOLY_BONUS_AURA,0x005A6B64);
          }
          if(b->ranged>0){                                      // $005A6B8F
            RC_ADD(u,ranged,v,CAUSE_HOLY_BONUS_AURA,0x005A6BA6);
            RC_ADD16(u,rangedbonus,v,CAUSE_HOLY_BONUS_AURA,0x005A6BE0);
          }
          break;
        case 2:                                                 // $005A6C3B, Guiding Beacon
          if(u->ranged>0){
            RC_ADD(u,ranged,v,CAUSE_GUIDING_BEACON_AURA,0x005A6C51);
            RC_ADD16(u,rangedbonus,v,CAUSE_GUIDING_BEACON_AURA,0x005A6C8B);
          }
          break;
        case 3:                                                 // $005A6BEC, Prayermaster
          RC_ADD(u,resistance,v,CAUSE_PRAYERMASTER_AURA,0x005A6BF5);
          RC_ADD16(u,resistancebonus,v,CAUSE_PRAYERMASTER_AURA,0x005A6C2F);
          break;
        case 4:                                                 // $005A6C97, Divine Barrier
          RC_ADD(u,defense,v,CAUSE_DIVINE_BARRIER_AURA,0x005A6CA0);
          RC_ADD16(u,defensebonus,v,CAUSE_DIVINE_BARRIER_AURA,0x005A6CDA);
          break;
        case 5:                                                 // $005A6CE6, Soul Linker
          if(u->Fantastic){
            RC_ADD(u,hitchance,v,CAUSE_SOUL_LINKER_AURA,0x005A6CFF);
            RC_ADD(u,defendchance,v,CAUSE_SOUL_LINKER_AURA,0x005A6D12);
          }
          break;
        case 6:                                                 // $005A6D25, Supply Commander
          if(u->maxammo>0)RC_ADD(u,maxammo,v,CAUSE_SUPPLY_COMMANDER_AURA,0x005A6D3B);
          break;
        case 7:                                                 // $005A6D4E, Logistics
          RC_ADD16(u,combatmaxmoves,v,CAUSE_LOGISTICS_AURA,0x005A6D7E);
          break;
        case 9:                                                 // $005A6ED9, Leadership
          if(!u->Fantastic){
            if(b->attack>0){                                    // $005A6F0D
              RC_ADD(u,attack,v,CAUSE_LEADERSHIP_AURA,0x005A6F20);
              RC_ADD16(u,attackbonus,v,CAUSE_LEADERSHIP_AURA,0x005A6F5A);
            }
            if(!Ismagicalranged(u->rangedtype)&&u->ranged>0){   // $005A6F67, $005A6F73
              RC_ADD(u,ranged,v/2,CAUSE_LEADERSHIP_AURA,0x005A6F89);
              RC_ADD16(u,rangedbonus,v/2,CAUSE_LEADERSHIP_AURA,0x005A6FCC);
            }
          }
          break;
        case 10:                                                // $005A6D8A, Misfortune
          if(!u->Fantastic){
            RC_ADD(u,attack,-1,CAUSE_MISFORTUNE_AURA,0x005A6D9D);
            RC_ADD16(u,attackpenal,1,CAUSE_MISFORTUNE_AURA,0x005A6DD5);
            RC_ADD(u,defense,-1,CAUSE_MISFORTUNE_AURA,0x005A6DDF);
            RC_ADD16(u,defensepenal,1,CAUSE_MISFORTUNE_AURA,0x005A6E17);
            RC_ADD(u,resistance,-1,CAUSE_MISFORTUNE_AURA,0x005A6E21);
            RC_ADD16(u,resistancepenal,1,CAUSE_MISFORTUNE_AURA,0x005A6E59);
            if(b->ranged>0){                                    // $005A6E84
              RC_ADD(u,ranged,-1,CAUSE_MISFORTUNE_AURA,0x005A6E95);
              RC_ADD16(u,rangedpenal,1,CAUSE_MISFORTUNE_AURA,0x005A6ECD);
            }
          }
          break;
        default:break;                                          // 0, 8 and above 10: $005A6FD3
      }
    }
    // Supreme Light, the unit's side's combat enchantment, for a unit with a magic ranged attack
    // on either record, of the Life race or with mana: +2 to a melee attack the persistent record
    // has and to a ranged attack, a third of its resistance to its defense, and its regeneration
    // flag.
    if(b->incombat){                                            // $005A700B
      const int64_t ownCG=u->owner==g->Vars.Defender?CG_DEFENDER:CG_ATTACKER;  // $005A7045
      if(CombatEnchantment(g,ownCG,CG_SUPREME_LIGHT)>0          // $005A707E
         &&(Ismagicalranged(u->rangedtype)||Ismagicalranged(b->rangedtype)  // $005A70AF, $005A70E7
            ||u->race==RC_LIFE||u->maxmp>0)){                   // $005A711C, $005A714B
        if(b->attack>0){                                        // $005A717D
          RC_ADD(u,attack,2,CAUSE_SUPREME_LIGHT,0x005A71A7);
          RC_ADD16(u,attackbonus,2,CAUSE_SUPREME_LIGHT,0x005A7227);
        }
        if(u->ranged>0){                                        // $005A725B
          RC_ADD(u,ranged,2,CAUSE_SUPREME_LIGHT,0x005A7285);
          RC_ADD16(u,rangedbonus,2,CAUSE_SUPREME_LIGHT,0x005A7305);
        }
        RC_ADD(u,defense,delphi_div(u->resistance,3,"RecalculateUnits: Supreme Light's third."),
          CAUSE_SUPREME_LIGHT,0x005A7365);
        RC_ADD16(u,defensebonus,delphi_div(u->resistance,3,"RecalculateUnits: Supreme Light's "
          "third."),CAUSE_SUPREME_LIGHT,0x005A7417);
        RC_ENC(u,EnchantmentFlags,ENC_SUPREME_LIGHT_REGEN,1,CAUSE_SUPREME_LIGHT,0x005A7443);
      }
    }
    if(u->mp>u->maxmp)RC_FLAG(u,mp,u->maxmp,CAUSE_MANA_LIMIT,0x005A74F7);  // $005A749C
    // A changed movement maximum changes the persistent movement left by the share of it the
    // unit's attacks done leave, halved toward zero.
    if(i>39999)HALT("RecalculateUnits: i reads past prevmaxmoves[1..39999] ($005A752F).");
    if(u->combatmaxmoves!=prevmaxmoves[i]&&!Immobile(g,i)){      // $005A753D, $005A754D
      int64_t j=checked_add(u->combatmaxmoves,-(int64_t)prevmaxmoves[i],
        "RecalculateUnits: the movement change overflows ($005A7598).");
      int64_t share=checked_add(2,-(int64_t)b->combatattacksdone,
        "RecalculateUnits: the attacks left overflow ($005A7607).");
      int64_t moved=share*j;
      if(moved<INT32_MIN||moved>INT32_MAX)
        HALT("RecalculateUnits: the movement share overflows ($005A7610).");
      RC_ADD16(b,combatmovesleft,moved/2,CAUSE_MOVES_LEFT,0x005A7666);
    }
    if(g->Vars.DebugInvis){                                     // $005A7673
      RC_FLAG(u,invisible,0,CAUSE_DEBUG_INVISIBILITY,0x005A769C);
      RC_FLAG(u,stealth,0,CAUSE_DEBUG_INVISIBILITY,0x005A76C8);
    }
    // Damage beyond the unit's hit points outside combat is held over, and restored while more
    // than one hit point is left; Overdamage reads the old Totaldamage.
    if(TotalHpLeft(g,i)<=0&&!b->dead&&!Iscombat(g)){            // $005A76D3, $005A7704, $005A7712
      int64_t full=checked_add(checked_mul(HpPerFigure(g,i),u->figures,"RecalculateUnits: the "
        "full hit points overflow ($005A774C)."),-1,"RecalculateUnits: the full hit points "
        "overflow ($005A775A).");
      PUT(b,Overdamage,checked_smallint(checked_add(checked_add(b->Overdamage,b->Totaldamage,
        "RecalculateUnits: the held damage overflows ($005A77BE)."),-full,"RecalculateUnits: "
        "the held damage overflows ($005A77C7)."),"RecalculateUnits: the held damage fails its "
        "SmallInt range ($005A77E9)."),CAUSE_HELD_DAMAGE,0x005A780D);
      full=checked_add(checked_mul(HpPerFigure(g,i),u->figures,"RecalculateUnits: the full hit "
        "points overflow ($005A7842)."),-1,"RecalculateUnits: the full hit points overflow "
        "($005A7850).");
      PUT(b,Totaldamage,checked_smallint(full,"RecalculateUnits: the damage fails its SmallInt "
        "range ($005A7870)."),CAUSE_HELD_DAMAGE,0x005A7895);
    }
    if(TotalHpLeft(g,i)>1&&!b->dead&&!Iscombat(g)&&b->Overdamage>0){  // $005A78A5, $005A78D0,
      int64_t k=Min(checked_add(TotalHpLeft(g,i),-1,              // $005A78DE, $005A790F
        "RecalculateUnits: the hit points left overflow ($005A7926)."),b->Overdamage);
      RC_ADD16(b,Totaldamage,k,CAUSE_HELD_DAMAGE,0x005A79D6);
      RC_ADD16(b,Overdamage,-k,CAUSE_HELD_DAMAGE,0x005A7A4F);
    }
  }
  #undef RC_ADD
  #undef RC_ADD16
  #undef RC_FLAG
  #undef RC_ENC
  #undef OWNER_WIZARD
}
