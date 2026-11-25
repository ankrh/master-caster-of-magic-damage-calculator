// `@Combat@ApplyAttack` ($005B1970..$005B32BC, `Combat.ApplyAttack.pas`) up to its figure loop: the
// reads of the two units' records that fix one call's attack type, strength, To Hit, defense and
// riders, and the helpers it calls for them (`Combat.ResolutionHelpers.pas`,
// `Combat.AttackAndWallHelpers.pas`). Nothing of the click writes what these read: the calculated
// record is not recalculated within the click (`Combat.PerformAttacks.pas`: the closing
// `RecalculateUnits`, :123, :330). What the call then does with the rows, its figure loop and
// result, is ApplyAttack_outcomes (native/caster/frontier_steps.c).
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// The attack types and constants `Combat.ApplyAttack.pas` names (its const section), the element
// indices of `EnchantmentFlags` beside native/caster/recalculate.c's, and the realms the resistance
// rolls name.
#define AT_RANGED 1
#define AT_MELEE 2
#define AT_FIREBREATH 3
#define AT_LIGHTNINGBREATH 4
#define AT_THROWN 5
#define AT_DOOMGAZE 6
#define AT_DEATHGAZE 7
#define AT_STONINGGAZE 8
#define ENC_ELEMENTAL_ARMOR 20
#define ENC_RESIST_MAGIC 23
#define ENC_SPELL_LOCK 26
#define ENC_BLESS 51
#define REALM_NATURE 1
#define REALM_CHAOS 3
#define REALM_LIFE 4
#define REALM_DEATH 5
// The ranged type `ApplyAttack`'s ranged arm takes as lightning ($005B1B9C..$005B1BD9).
#define RANGEDTYPE_LIGHTNING 30

// `AttackFlagsT` (`Combat.ApplyAttack.pas`, Typedec.pas), the members a call reads.
typedef struct {
  int doom,illusion,supernatural,armorpiercing,mysticsurge;
  int lifesteal,poison,destruction,stoningtouch,deathtouch,exorcise;
  int64_t lifestealvalue,poisonvalue,destructionvalue,stoningtouchvalue,deathtouchvalue,
    exorcisevalue;
} AttackFlags;
// A unit's `attackflags`, `meleeflags` or `rangedflags` member.
#define ATTACK_FLAGS(c,set) ((AttackFlags){ \
  (c)->set##_doom!=0,(c)->set##_illusion!=0,(c)->set##_supernatural!=0, \
  (c)->set##_armorpiercing!=0,(c)->set##_mysticsurge!=0,(c)->set##_lifesteal!=0, \
  (c)->set##_poison!=0,(c)->set##_destruction!=0,(c)->set##_stoningtouch!=0, \
  (c)->set##_deathtouch!=0,(c)->set##_exorcise!=0,(c)->set##_lifestealvalue, \
  (c)->set##_poisonvalue,(c)->set##_destructionvalue,(c)->set##_stoningtouchvalue, \
  (c)->set##_deathtouchvalue,(c)->set##_exorcisevalue})

// `@Combat@mergeflags(f, f2)` ($005B1630..$005B17FE): f2's flags joined into f; a rider f already
// has keeps the smaller value, except Poison, whose values add.
static void mergeflags(AttackFlags *f,const AttackFlags *f2){
  if(f2->doom)f->doom=1;                                        // $005B163C..$005B164A
  if(f2->illusion)f->illusion=1;                                // $005B164A..$005B165A
  if(f2->supernatural)f->supernatural=1;                        // $005B165A..$005B166A
  if(f2->armorpiercing)f->armorpiercing=1;                      // $005B166A..$005B167A
  if(f2->mysticsurge)f->mysticsurge=1;                          // $005B167A..$005B168A
  if(f2->lifesteal){                                            // $005B168D
    if(f->lifesteal)f->lifestealvalue=Min(f->lifestealvalue,f2->lifestealvalue);  // $005B16A8
    else{f->lifesteal=1;f->lifestealvalue=f2->lifestealvalue;}  // $005B16B8..$005B16C5
  }
  if(f2->deathtouch){                                           // $005B16CB
    if(f->deathtouch)f->deathtouchvalue=Min(f->deathtouchvalue,f2->deathtouchvalue);  // $005B16E6
    else{f->deathtouch=1;f->deathtouchvalue=f2->deathtouchvalue;}  // $005B16F6..$005B1703
  }
  if(f2->poison){                                               // $005B1709
    if(f->poison)f->poisonvalue=checked_add(f->poisonvalue,f2->poisonvalue,
      "mergeflags: the Poison values overflow ($005B1721).");
    else{f->poison=1;f->poisonvalue=f2->poisonvalue;}           // $005B1730..$005B173D
  }
  if(f2->destruction){                                          // $005B1743
    if(f->destruction)f->destructionvalue=Min(f->destructionvalue,f2->destructionvalue);  // $005B175E
    else{f->destruction=1;f->destructionvalue=f2->destructionvalue;}  // $005B176E..$005B177B
  }
  if(f2->stoningtouch){                                         // $005B1781
    if(f->stoningtouch)
      f->stoningtouchvalue=Min(f->stoningtouchvalue,f2->stoningtouchvalue);  // $005B179C
    else{f->stoningtouch=1;f->stoningtouchvalue=f2->stoningtouchvalue;}  // $005B17AC..$005B17B9
  }
  if(f2->exorcise){                                             // $005B17BF
    if(f->exorcise)f->exorcisevalue=Min(f->exorcisevalue,f2->exorcisevalue);  // $005B17DA
    else{f->exorcise=1;f->exorcisevalue=f2->exorcisevalue;}     // $005B17EA..$005B17F7
  }
}

// `@Units@canattackflier(u)` ($005953D8..$00595544): whether the unit has a thrown or breath
// attack, flies, or has a gaze.
static int canattackflier(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->thrown>0||c->firebreath>0||c->lightningbreath>0||c->flying||  // $00595405..$0059549B
    c->stoninggaze!=100||c->deathgaze!=100||c->doomgaze!=0;               // $005954CD..$00595529
}

// `@Units@GetEffectiveResistance(i, realm, isroll)` ($00595AB8..$00595CE9). A hero's Charmed read
// ($00595AF5..$00595BCA) is not ported: no hero is offered (CLAUDE.md, *Purpose and scope*). It
// traces the realm it is asked, the stored resistance, and each change as a term with its cause
// (TRACE_TERM), from which the card reads an effective-resistance chain (casterClickChains,
// Calculator/caster_card.js).
static int64_t GetEffectiveResistance(CasterEngineState *g,int64_t i,int64_t realm,int isroll){
  ROUTINE();
  const Rec_Units *c=calc_unit(g,i);
  TRACE_VALUE("realm",realm,0x00595AB8);
  int64_t result=c->resistance;                                 // $00595AEB..$00595AF2
  TRACE_VALUE("resistance",result,0x00595AEB);
  if(isroll&&c->ishero)NOT_PORTED("GetEffectiveResistance's hero Charmed read ($00595AF5..$00595BCA)");
  if(c->magicimmunity&&realm!=0){                               // $00595BEF..$00595C05
    result=100;
    TRACE_TERM("resistance",result,CAUSE_MAGIC_IMMUNITY_RESISTANCE,0x00595BEF);
  }
  if(realm==REALM_NATURE&&c->EnchantmentFlags[ENC_RESIST_ELEMENTS-1]){  // $00595C0C..$00595C47
    result=checked_add(result,VAR_RESISTELEMENTSRESISTBONUS,
      "GetEffectiveResistance: Resist Elements overflows ($00595C47).");
    TRACE_TERM("resistance",result,CAUSE_RESIST_ELEMENTS,0x00595C0C);
  }
  if((realm==REALM_CHAOS||realm==REALM_DEATH)&&c->EnchantmentFlags[ENC_BLESS-1]){  // $00595C51..$00595C93
    result=checked_add(result,VAR_BLESSRESISTBONUS,
      "GetEffectiveResistance: Bless overflows ($00595C93).");
    TRACE_TERM("resistance",result,CAUSE_BLESS,0x00595C51);
  }
  if(realm!=0&&c->EnchantmentFlags[ENC_RESIST_MAGIC-1]){       // $00595C9D..$00595CD8
    result=checked_add(result,VAR_RESISTMAGICBONUS,
      "GetEffectiveResistance: Resist Magic overflows ($00595CD8).");
    TRACE_TERM("resistance",result,CAUSE_RESIST_MAGIC,0x00595C9D);
  }
  return result;
}

// The threshold of `@Units@ResistanceRoll(u, realm, save, False, w)` ($00595CEC..$00595DAD): the
// effective resistance plus the save, `i`, which `Random(10) + 1` must exceed for the roll to
// return its margin ($00595D03..$00595D48). Every call of ApplyAttack passes `fate` False, so Fate
// Mastery's reroll ($00595D4B..$00595DA1) is not reached.
static int64_t ResistanceRoll_threshold(CasterEngineState *g,int64_t u,int64_t realm,int64_t save){
  return checked_add(GetEffectiveResistance(g,u,realm,1),save,
    "ResistanceRoll: the threshold overflows ($00595D08).");
}

// ResistanceRoll_threshold for an `ApplyAttack` call, tracing after the effective resistance the
// save it adds ($00595D08): `save` less `part` for the cause `cause`, then `part` for
// `part_cause`, each nonzero part as the running save (TRACE_TERM "save"). The card ends the call's
// effective-resistance chain on the threshold (casterClickChains, Calculator/caster_card.js).
static int64_t ResistanceRoll(CasterEngineState *g,int64_t u,int64_t realm,int64_t save,
                              int32_t cause,int64_t part,int32_t part_cause){
  ROUTINE();
  const int64_t threshold=ResistanceRoll_threshold(g,u,realm,save);
  if(save!=part)TRACE_TERM("save",save-part,cause,0x00595D08);
  if(part)TRACE_TERM("save",save,part_cause,0x00595D08);
  return threshold;
}

// A `@Vars@SpellTable` entry's members that `DamageSpell` and `EffectiveDefense` read
// (`Spells.DamageSpells.pas`, `SpellTableT`; `Combat.ResolutionHelpers.pas`, `Realm`), the table's
// VAR_SPELLTABLE_<MEMBER>[sp]. The click's calls name Wall of Fire (87), which `FirewallEffect`
// deals, Immolation (99), which `ApplyAttack` adds ($005B2527), and `ApplyAttack`'s 0.
typedef struct {
  int64_t id,realm,attack,hitchance;
  int illusion,doom,piercing,lightning,area,poison,fire,cold,missile,stoning,death,nonmagic,
    corporeal,irrecoverable,undeaddamage;
} SpellEntry;
#define S_WALL_OF_FIRE 87
#define S_IMMOLATION 99
// `@Vars@SpellTable[sp]`, `array[0..400]`.
static SpellEntry spell_entry(int64_t sp){
  if(sp<0||sp>400)HALT("@Vars@SpellTable: the spell is outside its [0..400].");
  return (SpellEntry){sp,VAR_SPELLTABLE_REALM[sp],VAR_SPELLTABLE_ATTACK[sp],
    VAR_SPELLTABLE_HITCHANCE[sp],VAR_SPELLTABLE_ILLUSION[sp],VAR_SPELLTABLE_DOOM[sp],
    VAR_SPELLTABLE_PIERCING[sp],VAR_SPELLTABLE_LIGHTNING[sp],VAR_SPELLTABLE_AREA[sp],
    VAR_SPELLTABLE_POISON[sp],VAR_SPELLTABLE_FIRE[sp],VAR_SPELLTABLE_COLD[sp],
    VAR_SPELLTABLE_MISSILE[sp],VAR_SPELLTABLE_STONING[sp],VAR_SPELLTABLE_DEATH[sp],
    VAR_SPELLTABLE_NONMAGIC[sp],VAR_SPELLTABLE_CORPOREAL[sp],VAR_SPELLTABLE_IRRECOVERABLE[sp],
    VAR_SPELLTABLE_UNDEADDAMAGE[sp]};
}

// `@Units@EffectiveDefense(u, flags, ismagic, extradef, spellid, ismissile, isbreath, islightning,
// isfire, isranged, ismagic2)` ($005965C8..$00596848), on its own copy of the flags. It reads the
// `SpellTable` tags of `spellid` unguarded, ApplyAttack's 0 among them
// (`Combat.ResolutionHelpers.R5.2e.evidence.md`). It traces the stored defense and each change as
// a term with its cause (TRACE_TERM), `extradef`'s as `extradef_cause`, from which the card reads
// an effective-defense chain (casterClickChains, Calculator/caster_card.js).
static int64_t EffectiveDefense(CasterEngineState *g,int64_t u,AttackFlags flags,int ismagic,
  int64_t extradef,int32_t extradef_cause,int64_t spellid,int ismissile,int isbreath,
  int islightning,int isfire,int isranged,int ismagic2){
  ROUTINE();
  const Rec_Units *c=calc_unit(g,u);
  const SpellEntry spell=spell_entry(spellid);
  TRACE_VALUE("defense",c->defense,0x00596612);
  int64_t result=checked_add(c->defense,extradef,
    "EffectiveDefense: the defense overflows ($00596622).");    // $00596612..$00596622
  if(extradef)TRACE_TERM("defense",result,extradef_cause,0x00596622);
  if(flags.illusion&&c->illusionimmunity)flags.illusion=0;      // $00596625..$00596637
  if(flags.illusion){                                           // $0059663B..$00596646
    TRACE_TERM("defense",0,CAUSE_ILLUSION_ATTACK,0x0059663B);
    return 0;
  }
  if(isranged&&c->LargeShield){                                 // $0059664B..$00596664
    result=checked_add(result,VAR_LARGESHIELDBONUS,"EffectiveDefense: Large Shield overflows.");
    TRACE_TERM("defense",result,CAUSE_LARGE_SHIELD,0x0059664B);
  }
  if(c->EnchantmentFlags[ENC_RESIST_ELEMENTS-1]&&(ismagic2||isbreath)){  // $0059666E..$00596689
    result=checked_add(result,VAR_RESISTELEMENTSDEFENSEBONUS,
      "EffectiveDefense: Resist Elements overflows.");
    TRACE_TERM("defense",result,CAUSE_RESIST_ELEMENTS,0x0059666E);
  }
  if(c->EnchantmentFlags[ENC_ELEMENTAL_ARMOR-1]&&(ismagic2||isbreath)){  // $00596693..$005966AE
    result=checked_add(result,VAR_ELEMENTALARMORDEFENSEBONUS,
      "EffectiveDefense: Elemental Armor overflows.");
    TRACE_TERM("defense",result,CAUSE_ELEMENTAL_ARMOR,0x00596693);
  }
  if(c->EnchantmentFlags[ENC_BLESS-1]&&ismagic2&&spellid>0&&
     (spell.realm==REALM_CHAOS||spell.realm==REALM_DEATH)){   // $005966B8..$00596700
    result=checked_add(result,VAR_BLESSDEFENSEBONUS,"EffectiveDefense: Bless overflows.");
    TRACE_TERM("defense",result,CAUSE_BLESS,0x005966B8);
  }
  if(c->lightningresist&&islightning)flags.armorpiercing=0;     // $0059670A..$00596718
  if(flags.armorpiercing){                                      // $00596722..$0059672D
    result=delphi_div(result,2,"EffectiveDefense: Armor Piercing's division.");
    TRACE_TERM("defense",result,CAUSE_ARMOR_PIERCING,0x00596722);
  }
  if(c->Fireimmunity&&spell.fire){                              // $00596730..$00596762
    result=100;
    TRACE_TERM("defense",result,CAUSE_FIRE_IMMUNITY,0x00596730);
  }
  if(c->Fireimmunity&&isfire){                                  // $00596769..$00596777
    result=100;
    TRACE_TERM("defense",result,CAUSE_FIRE_IMMUNITY,0x00596769);
  }
  if(c->coldimmunity&&spell.cold){                              // $0059677E..$005967B0
    result=100;
    TRACE_TERM("defense",result,CAUSE_COLD_IMMUNITY,0x0059677E);
  }
  if(c->poisonimmunity&&spell.poison){                          // $005967B7..$005967E9
    result=100;
    TRACE_TERM("defense",result,CAUSE_POISON_IMMUNITY,0x005967B7);
  }
  if(c->magicimmunity&&ismagic2){                               // $005967F0..$005967FE
    result=100;
    TRACE_TERM("defense",result,CAUSE_MAGIC_IMMUNITY_DEFENSE,0x005967F0);
  }
  if(c->missileImmunity&&ismissile){                            // $00596805..$00596813
    result=100;
    TRACE_TERM("defense",result,CAUSE_MISSILE_IMMUNITY,0x00596805);
  }
  if(!ismagic&&c->weaponimmunity){                              // $0059681A..$00596833
    result=checked_add(result,VAR_WEAPONIMMUNITYDEFENSEBONUS,
      "EffectiveDefense: Weapon Immunity overflows.");
    TRACE_TERM("defense",result,CAUSE_WEAPON_IMMUNITY,0x0059681A);
  }
  return result;
}

// What an `ApplyAttack` call reads of the combat beside the two units' records, which the call
// steps state: `RangedPenalty(au, du)` ($005B1B23), read for a ranged call; whether the city-wall
// block is entered, `HasWall and Insidewalls(du) and not Insidewalls(au)` ($005B27A7..$005B27FD),
// and where it is, `GetWallState(BaseUnits[du].cox, BaseUnits[du].coy)` ($005B2828); and the Blur
// entry of the side `CGADEnemy` names, `CombatGlobals[CGADEnemy][CGBlur]` ($005B2F26..$005B2F55).
typedef struct {
  int64_t ranged_penalty;
  int wall;
  int64_t wall_state;
  int64_t blur;
} ApplyAttackCombat;

// One `ApplyAttack(au, du, at, figs, counter, simul)` call as its records fix it, before its
// figure loop: everything the loop and its result read except the rows and `figs`. Each roll is
// held as what decides its chance: a resistance roll's threshold (ResistanceRoll_threshold), and a
// `Random(100)` die's bound. A rider whose gate fails is off.
typedef struct {
  int64_t at;
  int simul;
  int exits;                // the call goes to its result with nothing booked: the attacker's
                            // Black Sleep ($005B19C4..$005B19D6) or the flier gate ($005B248E..$005B24D8)
  int fear;                 // Melee Fear's loop ($005B1CEA..$005B1D8D), at threshold fear_save
  int64_t fear_save;
  int immolation;           // Immolation's `DamageSpell` ($005B24FC..$005B2535)
  int death_gaze,stoning_gaze;  // the gaze kill loops ($005B2615..$005B2648, $005B2729..$005B275B)
  int64_t death_gaze_save,stoning_gaze_save;
  // The riders of each figure ($005B2994..$005B2E6D), off for a gaze call.
  int exorcise,stoningtouch,deathtouch,lifesteal,destruction;
  int64_t exorcise_save,stoningtouch_save,deathtouch_save,lifesteal_save,destruction_save;
  int64_t poison_rolls,poison_save;   // Poison's loop; 0 rolls when its gate fails
  // The strike of each figure ($005B2E6F..$005B3145).
  int doom;                 // aflags.doom: the Doom arm
  int64_t doom_damage;      // the Doom arm's damage per figure
  int64_t atk,tohit,def,todef;
  int64_t redper;           // Blur and Invisibility's bound, 0 where their loop does not run
  int64_t invulnerability;  // Invulnerability's reduction, 0 without it
  int supernatural;         // aflags.supernatural and def < 80 ($005B3075..$005B308E)
  int createundead;         // the loop's damage goes to undead ($005B316A..$005B31FA)
  int bloodsucker;          // Blood Sucker's damage and heal ($005B3216..$005B3295)
} ApplyAttackCall;

// The resistance rolls of an `ApplyAttack` call, each query tagged in the trace (TRACE_ROLL) with
// its roll and the card riders it decides (CARD_RIDER_*; none for Melee Fear, whose roll is the
// attacker's), from which the card attributes the query's chain (casterClickChains,
// Calculator/caster_card.js).
enum { CALL_ROLL_FEAR, CALL_ROLL_DEATH_GAZE, CALL_ROLL_STONING_GAZE, CALL_ROLL_EXORCISE,
  CALL_ROLL_STONING_TOUCH, CALL_ROLL_DEATH_TOUCH, CALL_ROLL_LIFE_STEAL, CALL_ROLL_DESTRUCTION,
  CALL_ROLL_POISON };
static int64_t call_roll(CasterEngineState *g,int roll,uint32_t riders,int64_t u,int64_t realm,
  int64_t save,int32_t cause,int64_t part,int32_t part_cause){
  trace_tag(TRACE_ROLL,roll,riders);
  return ResistanceRoll(g,u,realm,save,cause,part,part_cause);
}

// `ApplyAttack(au, du, at, figs, counter, simul)` ($005B1970..$005B2994) up to its figure loop, from
// the records of `au` and `du` and the combat state `combat`, into `call`.
static void ApplyAttack_call(CasterEngineState *g,int64_t au,int64_t du,int64_t at,int counter,
  int simul,const ApplyAttackCombat *combat,ApplyAttackCall *call){
  const Rec_Units *a=calc_unit(g,au),*d=calc_unit(g,du);
  const Rec_BaseUnits *ab=base_unit(g,au),*db=base_unit(g,du);
  *call=(ApplyAttackCall){.at=at,.simul=simul!=0};
  if(a->EnchantmentFlags[ENC_BLACK_SLEEP-1]){call->exits=1;return;}  // $005B19C4..$005B19D6
  AttackFlags aflags=ATTACK_FLAGS(a,attackflags),aflags2;      // $005B19E3..$005B1A1B
  int fulldoom=0,magicranged=0,missileranged=0,isfire=0,islightning=0,isbreath=0;
  int64_t atk=0,tohit=0;
  switch(at){                                                   // $005B1A22..$005B1A25
  case AT_RANGED:                                               // $005B1A56
    atk=a->ranged;
    tohit=checked_add(a->hitchanceranged,a->hitchance,"ApplyAttack: the ranged To Hit overflows.");
    aflags2=ATTACK_FLAGS(a,rangedflags);
    tohit=checked_add(tohit,-combat->ranged_penalty,"ApplyAttack: the ranged penalty overflows.");
    magicranged=Ismagicalranged(a->rangedtype);                 // $005B1B5D
    missileranged=Ismissileranged(a->rangedtype);               // $005B1B90
    islightning=aflags2.armorpiercing||a->rangedtype==RANGEDTYPE_LIGHTNING;  // $005B1B9C..$005B1BD9
    break;
  case AT_MELEE:                                                // $005B1BE5
    atk=a->attack;
    tohit=checked_add(a->hitchancemelee,a->hitchance,"ApplyAttack: the melee To Hit overflows.");
    aflags2=ATTACK_FLAGS(a,meleeflags);
    // The Death Immunity read is BaseUnits' ($005B1D1C).
    if(d->fear&&!ab->deathimmunity){                            // $005B1CEA, $005B1D1C
      call->fear=1;
      call->fear_save=call_roll(g,CALL_ROLL_FEAR,0,au,REALM_DEATH,-3,CAUSE_CAUSE_FEAR_SAVE,0,0);  // $005B1D73
    }
    break;
  case AT_FIREBREATH:
  case AT_LIGHTNINGBREATH:                                      // $005B1D9A
    tohit=checked_add(a->hitchancebreath,a->hitchance,"ApplyAttack: the breath To Hit overflows.");
    aflags2=ATTACK_FLAGS(a,attackflags);
    if(at==AT_LIGHTNINGBREATH){aflags2.armorpiercing=1;atk=a->lightningbreath;}
    else atk=a->firebreath;                                     // $005B1E70
    magicranged=1;
    isfire=at==AT_FIREBREATH;
    islightning=at==AT_LIGHTNINGBREATH;
    isbreath=1;
    break;
  case AT_THROWN:                                               // $005B1EBF
    atk=a->thrown;
    tohit=checked_add(a->hitchancethrown,a->hitchance,"ApplyAttack: the thrown To Hit overflows.");
    aflags2=ATTACK_FLAGS(a,meleeflags);
    break;
  case AT_DOOMGAZE:                                             // $005B1F9F
    atk=a->doomgaze;
    tohit=100;
    aflags2=ATTACK_FLAGS(a,attackflags);
    aflags2.doom=1;
    fulldoom=1;
    magicranged=1;
    break;
  case AT_DEATHGAZE:
  case AT_STONINGGAZE:                                          // $005B2030
    atk=0;
    tohit=a->hitchance;
    aflags2=ATTACK_FLAGS(a,attackflags);
    magicranged=1;
    break;
  default:                                                      // $005B20B4
    HALT("ApplyAttack: Undefined attack type! ($005B2138)");
  }
  mergeflags(&aflags,&aflags2);                                 // $005B2149
  if((at==AT_MELEE||at==AT_THROWN)&&a->EnchantmentFlags[ENC_BLOOD_LUST-1]&&!d->Fantastic)
    atk=checked_mul(atk,2,"ApplyAttack: Blood Lust's doubling overflows.");  // $005B214E..$005B21C4
  if(!simul&&a->ishero&&a->maxmp!=0&&(at==AT_MELEE||at==AT_THROWN||at==AT_FIREBREATH||
     at==AT_LIGHTNINGBREATH))
    NOT_PORTED("ApplyAttack's Battlemage block ($005B21F2..$005B2440)");
  if(counter)tohit=checked_add(tohit,-(int64_t)db->suppression*5,
    "ApplyAttack: the suppression penalty overflows.");         // $005B2448..$005B248E
  if(!counter&&d->flying&&!canattackflier(g,au)&&at==AT_MELEE){call->exits=1;return;}  // $005B248E..$005B24D8
  call->immolation=a->immolation&&at==AT_MELEE;                 // $005B24FC
  if(at==AT_DEATHGAZE&&!d->deathimmunity&&!d->magicimmunity){   // $005B2568..$005B259A
    call->death_gaze=1;
    call->death_gaze_save=call_roll(g,CALL_ROLL_DEATH_GAZE,1u<<CARD_RIDER_DEATH_GAZE,du,
      REALM_DEATH,a->deathgaze,CAUSE_DEATH_GAZE,0,0);           // $005B2624
  }
  if(at==AT_STONINGGAZE&&!d->stoningimmunity&&!d->magicimmunity){  // $005B267C
    call->stoning_gaze=1;
    call->stoning_gaze_save=call_roll(g,CALL_ROLL_STONING_GAZE,1u<<CARD_RIDER_STONING_GAZE,du,
      REALM_NATURE,a->stoninggaze,CAUSE_STONING_GAZE,0,0);      // $005B2738
  }
  if(d->EnchantmentFlags[ENC_BLACK_SLEEP-1]){fulldoom=1;aflags.doom=1;}  // false target $005B279A
  if(tohit<10)tohit=10;                                         // false target $005B27A7
  int64_t def=0;
  int32_t wall_cause=CAUSE_CITY_WALL;
  if(combat->wall){                                             // $005B27A7
    def=VAR_CITYWALLDEFBONUS;                                   // $005B283E
    if(combat->wall_state==2){def=VAR_CITYWALLBROKENDEFBONUS;wall_cause=CAUSE_CITY_WALL_DAMAGED;}  // $005B284E
    if(a->teleporting&&simul&&at!=AT_RANGED){def=VAR_CITYWALLBROKENDEFBONUS;wall_cause=CAUSE_CITY_WALL_DAMAGED;}  // $005B286F..$005B2891
    if(a->merging&&simul&&at!=AT_RANGED){def=VAR_CITYWALLBROKENDEFBONUS;wall_cause=CAUSE_CITY_WALL_DAMAGED;}      // $005B28AF..$005B28D1
  }
  def=EffectiveDefense(g,du,aflags,a->EnchantmentFlags[ENC_MAGIC-1]||magicranged,def,wall_cause,0,
    missileranged,isbreath,islightning,isfire,at==AT_RANGED,magicranged);  // $005B292A
  int64_t todef=d->defendchance;                                // $005B2956
  if(aflags.mysticsurge)todef=checked_add(todef,-VAR_MYSTICSURGETODEFPENALTY,
    "ApplyAttack: the Mystic Surge penalty overflows.");        // $005B2967..$005B297A
  int gaze=at==AT_DOOMGAZE||at==AT_DEATHGAZE||at==AT_STONINGGAZE;  // $005B2994..$005B299D
  if(!gaze){
    if(aflags.exorcise&&!d->magicimmunity&&!d->EnchantmentFlags[ENC_SPELL_LOCK-1]&&d->Fantastic){
      int64_t i=aflags.exorcisevalue,undead=0;
      if(d->EnchantmentFlags[ENC_UNDEAD-1]){i-=3;undead=-3;}    // false target $005B2A85
      call->exorcise=1;
      call->exorcise_save=call_roll(g,CALL_ROLL_EXORCISE,1u<<CARD_RIDER_EXORCISE,du,REALM_LIFE,
        i,CAUSE_EXORCISE,undead,CAUSE_UNDEAD);                  // $005B2ABF
    }
    if(aflags.stoningtouch&&!d->magicimmunity&&!d->stoningimmunity){
      call->stoningtouch=1;
      call->stoningtouch_save=call_roll(g,CALL_ROLL_STONING_TOUCH,1u<<CARD_RIDER_STONING_TOUCH,du,
        REALM_NATURE,aflags.stoningtouchvalue,CAUSE_STONING_TOUCH,0,0);  // $005B2B86
    }
    if(aflags.deathtouch&&!d->magicimmunity&&!d->deathimmunity){
      call->deathtouch=1;
      call->deathtouch_save=call_roll(g,CALL_ROLL_DEATH_TOUCH,1u<<CARD_RIDER_DEATH_TOUCH,du,
        REALM_DEATH,aflags.deathtouchvalue,CAUSE_DEATH_TOUCH,0,0);  // $005B2C4D
    }
    if(aflags.lifesteal&&!d->magicimmunity&&!d->deathimmunity){
      call->lifesteal=1;
      call->lifesteal_save=call_roll(g,CALL_ROLL_LIFE_STEAL,
        1u<<CARD_RIDER_LIFE_STEAL|1u<<CARD_RIDER_LIFE_STEAL_HEAL,du,REALM_DEATH,
        aflags.lifestealvalue,CAUSE_LIFE_STEAL,0,0);            // $005B2D15
    }
    if(aflags.destruction&&!d->magicimmunity){
      call->destruction=1;
      call->destruction_save=call_roll(g,CALL_ROLL_DESTRUCTION,1u<<CARD_RIDER_DESTRUCTION,du,
        REALM_CHAOS,aflags.destructionvalue,CAUSE_DESTRUCTION,0,0);  // $005B2DB6
    }
    if(aflags.poison&&!d->poisonimmunity&&aflags.poisonvalue>0){  // $005B2DF9..$005B2E0B
      call->poison_rolls=aflags.poisonvalue;
      call->poison_save=call_roll(g,CALL_ROLL_POISON,1u<<CARD_RIDER_POISON,du,0,
        VAR_POISONSAVEPENALTY,CAUSE_POISON_SAVE,0,0);           // $005B2E53
    }
  }
  call->doom=aflags.doom;
  call->doom_damage=fulldoom?atk:delphi_div(checked_mul(VAR_DOOMDAMAGEPERCENTAGE,atk,
    "ApplyAttack: the Doom damage overflows."),100,"ApplyAttack: Doom's division.");  // $005B2E83..$005B2EAF
  call->atk=atk;call->tohit=tohit;call->def=def;call->todef=todef;
  int64_t redper=0;
  if(combat->blur>0)redper=VAR_BLURDAMAGEREDUCTION;             // $005B2F55..$005B2F61
  if(d->invisible)                                              // $005B2F85
    redper=redper==0?VAR_INVISIBILITYDAMAGEREDUCTION:VAR_BLURINVISIBILITYTOTALREDUCTION;  // $005B2F95, $005B2FA1
  call->redper=redper>0&&!a->illusionimmunity?redper:0;         // $005B2FAB, $005B2FCF
  call->invulnerability=d->EnchantmentFlags[ENC_INVULNERABILITY-1]?
    VAR_INVULNERABILITYDAMAGEREDUCTION:0;                       // $005B3055, $005B3114
  call->supernatural=aflags.supernatural&&def<80;               // false targets $005B308E
  call->createundead=a->createundead&&!d->magicimmunity&&!d->deathimmunity;  // $005B318E
  call->bloodsucker=a->bloodsucker!=0;                          // $005B325D
}

// `@Combat@CombatDistance(x, y, x2, y2)` ($005BB1CC..$005BB232, `Combat.CallClosureHelpers.pas`),
// the Chebyshev distance of two squares, and `@Combat@CombatDistanceUnit(u, u2)` ($005BB234..$005BB2FE,
// `Combat.ResolutionHelpers.pas`) of the units' persistent squares.
static int64_t CombatDistanceUnit(CasterEngineState *g,int64_t u,int64_t u2){
  const Rec_BaseUnits *a=base_unit(g,u),*b=base_unit(g,u2);
  int64_t dx=a->cox-b->cox,dy=a->coy-b->coy;
  if(dx<0)dx=-dx;
  if(dy<0)dy=-dy;
  return dx>dy?dx:dy;
}

// `@Combat@RangedPenalty(au, du)` ($005B1800..$005B1927, `Combat.ResolutionHelpers.pas`): the To
// Hit a ranged attack loses to distance.
static int64_t RangedPenalty(CasterEngineState *g,int64_t au,int64_t du){
  const Rec_Units *a=calc_unit(g,au);
  int64_t result=0;
  int64_t dist=CombatDistanceUnit(g,au,du);                     // $005B1817
  if(a->ishero&&!VAR_HERONORANGEPENALTY)dist=0;                 // $005B183D..$005B1859
  if(Ismagicalranged(a->rangedtype)&&!VAR_MAGICNORANGEPENALTY)dist=0;  // $005B185C..$005B189C
  if(dist>=VAR_RANGEDPENALTYSTARTS){                            // $005B189F
    dist-=VAR_RANGEDPENALTYSTARTS;                              // $005B18B2
    if(a->longrange)dist=0;                                     // $005B18DA..$005B18EC
    result=checked_add(checked_mul(delphi_div(dist,VAR_RANGEDPENALTYGAP,
      "RangedPenalty: the gap's division."),VAR_RANGEDPENALTYGROWTH,
      "RangedPenalty: the growth overflows."),VAR_RANGEDPENALTYBASE,
      "RangedPenalty: the penalty overflows.");                 // $005B18EF..$005B191D
  }
  return result;
}

// One `DamageSpell(u, sp, stroverride)` call ($005C10E8..$005C1954, `Spells.DamageSpells.pas`) as
// the records fix it: everything its result reads but the target's row, whose living figures are
// an area spell's attack count and whose front figure's damage a spell of one attack spills past
// (DamageSpell_outcomes, native/caster/frontier_steps.c).
typedef struct {
  int64_t sp;
  int immune;               // Magic Immunity's exit with the zero record ($005C12E5..$005C133D)
  int area;                 // `SpellTable[sp].Area` ($005C1209..$005C1233)
  int doom;                 // the Doom flag, the spell's or Black Sleep's ($005C1629..$005C165B)
  int64_t str,hitchance,def,todef,invulnerability;
  int kind;                 // the result's one category, DAMAGE_* ($005C18B6..$005C1926)
} DamageSpellCall;

// Chaos Conjunction's scaled spells (`SChaosConjunctionScaled`, $005C1930..$005C1948).
static int chaos_conjunction_scaled(int64_t sp){
  static const int64_t scaled[]={7,13,42,50,83,91,96,99,104,122,177};
  for(int k=0;k<(int)(sizeof scaled/sizeof scaled[0]);k++)if(scaled[k]==sp)return 1;
  return 0;
}

// `DamageSpell(u, sp, stroverride)` ($005C10E8..$005C1954) up to its attacks, from unit `u`'s
// records, into `call`. Chaos Conjunction is `GD.Events[2].startturn` (`CoM2 binary - unit
// recalculation.md`, *Global enchantments*). Its `Trunc(str * 1.34)` multiplies by the 80-bit
// constant at $005C1948, whose mantissa $AB851EB851EB851F is the nearest above 1.34, so for a
// strength of Integer range the product rounds to no value below str * 134 / 100, and its
// truncation is that quotient's toward zero. Warp Lightning (sp 101) is not ported. It traces each
// immunity that holds the defense, after EffectiveDefense's chain, as a term with its cause
// (TRACE_TERM).
static void DamageSpell(CasterEngineState *g,int64_t u,int64_t sp,int64_t stroverride,
                        DamageSpellCall *call){
  ROUTINE();
  const Rec_Units *c=calc_unit(g,u);
  const SpellEntry entry=spell_entry(sp),*spell=&entry;
  *call=(DamageSpellCall){.sp=sp};
  int64_t str=spell->attack;                                    // $005C110F..$005C1132
  if(stroverride!=0)str=stroverride;                            // $005C1135..$005C113E
  if(g->GD.Events_2_startturn>0&&sp<=183&&chaos_conjunction_scaled(sp)){  // $005C1141..$005C118D
    int64_t magnitude=checked_mul(str<0?-str:str,134,"DamageSpell: Chaos Conjunction's product.")/100;
    str=str<0?-magnitude:magnitude;
  }
  AttackFlags flags={0};                                        // $005C11AF..$005C11DF
  if(spell->illusion)flags.illusion=1;                          // $005C11DF..$005C1209
  call->area=spell->area;                                       // $005C1209..$005C1233
  if(spell->doom)flags.doom=1;                                  // $005C1233..$005C125D
  if(spell->piercing)flags.armorpiercing=1;                     // $005C125D..$005C1287
  if(spell->lightning)flags.armorpiercing=!c->lightningresist;  // $005C1287..$005C12E5
  if(c->magicimmunity&&!spell->nonmagic){call->immune=1;return;}  // $005C12E5..$005C133D
  if(sp==101)NOT_PORTED("DamageSpell's Warp Lightning ($005C1190..$005C11AF, $005C1355..$005C1361)");
  int64_t def=EffectiveDefense(g,u,flags,1,0,0,sp,0,0,0,0,1,!spell->nonmagic);  // $005C1361..$005C13A9
  if(spell->cold&&c->coldimmunity){                             // $005C13AC..$005C1407
    def=100;
    TRACE_TERM("defense",def,CAUSE_COLD_IMMUNITY,0x005C13AC);
  }
  if(spell->fire&&c->Fireimmunity){                             // $005C1407..$005C1462
    def=100;
    TRACE_TERM("defense",def,CAUSE_FIRE_IMMUNITY,0x005C1407);
  }
  if(spell->missile&&c->missileImmunity){                       // $005C1462..$005C14BD
    def=100;
    TRACE_TERM("defense",def,CAUSE_MISSILE_IMMUNITY,0x005C1462);
  }
  if(spell->poison&&c->poisonimmunity){                         // $005C14BD..$005C1518
    def=100;
    TRACE_TERM("defense",def,CAUSE_POISON_IMMUNITY,0x005C14BD);
  }
  if(spell->death&&c->deathimmunity){                           // $005C1518..$005C1573
    def=100;
    TRACE_TERM("defense",def,CAUSE_DEATH_IMMUNITY,0x005C1518);
  }
  if(spell->stoning&&c->stoningimmunity){                       // $005C1573..$005C15CE
    def=100;
    TRACE_TERM("defense",def,CAUSE_STONING_IMMUNITY,0x005C1573);
  }
  if(spell->corporeal&&c->noncorporeal){                        // $005C15CE..$005C1629
    def=100;
    TRACE_TERM("defense",def,CAUSE_NON_CORPOREAL,0x005C15CE);
  }
  if(c->EnchantmentFlags[ENC_BLACK_SLEEP-1])flags.doom=1;       // $005C1629..$005C165B
  call->doom=flags.doom;
  call->str=str;call->hitchance=spell->hitchance;call->def=def;call->todef=c->defendchance;
  call->invulnerability=c->EnchantmentFlags[ENC_INVULNERABILITY-1]?
    VAR_INVULNERABILITYDAMAGEREDUCTION:0;                       // $005C1702..$005C1741
  call->kind=spell->irrecoverable?DAMAGE_irrecoverable:spell->undeaddamage?DAMAGE_undead:
    DAMAGE_normal;                                              // $005C18B6..$005C1926
}
