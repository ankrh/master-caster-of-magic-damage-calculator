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
// ($00595AF5..$00595BCA) is not ported: no hero is offered (CLAUDE.md, *Purpose and scope*).
static int64_t GetEffectiveResistance(CasterEngineState *g,int64_t i,int64_t realm,int isroll){
  const Rec_Units *c=calc_unit(g,i);
  int64_t result=c->resistance;                                 // $00595AEB..$00595AF2
  if(isroll&&c->ishero)NOT_PORTED("GetEffectiveResistance's hero Charmed read ($00595AF5..$00595BCA)");
  if(c->magicimmunity&&realm!=0)result=100;                     // $00595BEF..$00595C05
  if(realm==REALM_NATURE&&c->EnchantmentFlags[ENC_RESIST_ELEMENTS-1])  // $00595C0C..$00595C47
    result=checked_add(result,VAR_RESISTELEMENTSRESISTBONUS,
      "GetEffectiveResistance: Resist Elements overflows ($00595C47).");
  if((realm==REALM_CHAOS||realm==REALM_DEATH)&&c->EnchantmentFlags[ENC_BLESS-1])  // $00595C51..$00595C93
    result=checked_add(result,VAR_BLESSRESISTBONUS,
      "GetEffectiveResistance: Bless overflows ($00595C93).");
  if(realm!=0&&c->EnchantmentFlags[ENC_RESIST_MAGIC-1])        // $00595C9D..$00595CD8
    result=checked_add(result,VAR_RESISTMAGICBONUS,
      "GetEffectiveResistance: Resist Magic overflows ($00595CD8).");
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

// `@Units@EffectiveDefense(u, flags, ismagic, extradef, spellid, ismissile, isbreath, islightning,
// isfire, isranged, ismagic2)` ($005965C8..$00596848), on its own copy of the flags. ApplyAttack's
// spell ID is 0, whose `SpellTable` tags it reads unguarded (`Combat.ResolutionHelpers.R5.2e.evidence.md`).
static int64_t EffectiveDefense(CasterEngineState *g,int64_t u,AttackFlags flags,int ismagic,
  int64_t extradef,int64_t spellid,int ismissile,int isbreath,int islightning,int isfire,
  int isranged,int ismagic2){
  const Rec_Units *c=calc_unit(g,u);
  if(spellid!=0)NOT_PORTED("EffectiveDefense for a spell ID other than ApplyAttack's 0");
  int64_t result=checked_add(c->defense,extradef,
    "EffectiveDefense: the defense overflows ($00596622).");    // $00596612..$00596622
  if(flags.illusion&&c->illusionimmunity)flags.illusion=0;      // $00596625..$00596637
  if(flags.illusion)return 0;                                   // $0059663B..$00596646
  if(isranged&&c->LargeShield)                                  // $0059664B..$00596664
    result=checked_add(result,VAR_LARGESHIELDBONUS,"EffectiveDefense: Large Shield overflows.");
  if(c->EnchantmentFlags[ENC_RESIST_ELEMENTS-1]&&(ismagic2||isbreath))  // $0059666E..$00596689
    result=checked_add(result,VAR_RESISTELEMENTSDEFENSEBONUS,
      "EffectiveDefense: Resist Elements overflows.");
  if(c->EnchantmentFlags[ENC_ELEMENTAL_ARMOR-1]&&(ismagic2||isbreath))  // $00596693..$005966AE
    result=checked_add(result,VAR_ELEMENTALARMORDEFENSEBONUS,
      "EffectiveDefense: Elemental Armor overflows.");
  // Bless's block ($005966B8..$00596700) tests `spellid > 0`, which spell ID 0 fails.
  if(c->lightningresist&&islightning)flags.armorpiercing=0;     // $0059670A..$00596718
  if(flags.armorpiercing)result=delphi_div(result,2,
    "EffectiveDefense: Armor Piercing's division.");            // $00596722..$0059672D
  if(c->Fireimmunity&&VAR_SPELLTABLE0_FIRE)result=100;          // $00596730..$00596762
  if(c->Fireimmunity&&isfire)result=100;                        // $00596769..$00596777
  if(c->coldimmunity&&VAR_SPELLTABLE0_COLD)result=100;          // $0059677E..$005967B0
  if(c->poisonimmunity&&VAR_SPELLTABLE0_POISON)result=100;      // $005967B7..$005967E9
  if(c->magicimmunity&&ismagic2)result=100;                     // $005967F0..$005967FE
  if(c->missileImmunity&&ismissile)result=100;                  // $00596805..$00596813
  if(!ismagic&&c->weaponimmunity)                               // $0059681A..$00596833
    result=checked_add(result,VAR_WEAPONIMMUNITYDEFENSEBONUS,
      "EffectiveDefense: Weapon Immunity overflows.");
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
      call->fear_save=ResistanceRoll_threshold(g,au,REALM_DEATH,-3);  // $005B1D73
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
    call->death_gaze_save=ResistanceRoll_threshold(g,du,REALM_DEATH,a->deathgaze);  // $005B2624
  }
  if(at==AT_STONINGGAZE&&!d->stoningimmunity&&!d->magicimmunity){  // $005B267C
    call->stoning_gaze=1;
    call->stoning_gaze_save=ResistanceRoll_threshold(g,du,REALM_NATURE,a->stoninggaze);  // $005B2738
  }
  if(d->EnchantmentFlags[ENC_BLACK_SLEEP-1]){fulldoom=1;aflags.doom=1;}  // false target $005B279A
  if(tohit<10)tohit=10;                                         // false target $005B27A7
  int64_t def=0;
  if(combat->wall){                                             // $005B27A7
    def=VAR_CITYWALLDEFBONUS;                                   // $005B283E
    if(combat->wall_state==2)def=VAR_CITYWALLBROKENDEFBONUS;    // $005B284E
    if(a->teleporting&&simul&&at!=AT_RANGED)def=VAR_CITYWALLBROKENDEFBONUS;  // $005B286F..$005B2891
    if(a->merging&&simul&&at!=AT_RANGED)def=VAR_CITYWALLBROKENDEFBONUS;      // $005B28AF..$005B28D1
  }
  def=EffectiveDefense(g,du,aflags,a->EnchantmentFlags[ENC_MAGIC-1]||magicranged,def,0,
    missileranged,isbreath,islightning,isfire,at==AT_RANGED,magicranged);  // $005B292A
  int64_t todef=d->defendchance;                                // $005B2956
  if(aflags.mysticsurge)todef=checked_add(todef,-VAR_MYSTICSURGETODEFPENALTY,
    "ApplyAttack: the Mystic Surge penalty overflows.");        // $005B2967..$005B297A
  int gaze=at==AT_DOOMGAZE||at==AT_DEATHGAZE||at==AT_STONINGGAZE;  // $005B2994..$005B299D
  if(!gaze){
    if(aflags.exorcise&&!d->magicimmunity&&!d->EnchantmentFlags[ENC_SPELL_LOCK-1]&&d->Fantastic){
      int64_t i=aflags.exorcisevalue;
      if(d->EnchantmentFlags[ENC_UNDEAD-1])i-=3;                // false target $005B2A85
      call->exorcise=1;
      call->exorcise_save=ResistanceRoll_threshold(g,du,REALM_LIFE,i);  // $005B2ABF
    }
    if(aflags.stoningtouch&&!d->magicimmunity&&!d->stoningimmunity){
      call->stoningtouch=1;
      call->stoningtouch_save=ResistanceRoll_threshold(g,du,REALM_NATURE,
        aflags.stoningtouchvalue);                              // $005B2B86
    }
    if(aflags.deathtouch&&!d->magicimmunity&&!d->deathimmunity){
      call->deathtouch=1;
      call->deathtouch_save=ResistanceRoll_threshold(g,du,REALM_DEATH,aflags.deathtouchvalue);  // $005B2C4D
    }
    if(aflags.lifesteal&&!d->magicimmunity&&!d->deathimmunity){
      call->lifesteal=1;
      call->lifesteal_save=ResistanceRoll_threshold(g,du,REALM_DEATH,aflags.lifestealvalue);  // $005B2D15
    }
    if(aflags.destruction&&!d->magicimmunity){
      call->destruction=1;
      call->destruction_save=ResistanceRoll_threshold(g,du,REALM_CHAOS,aflags.destructionvalue);  // $005B2DB6
    }
    if(aflags.poison&&!d->poisonimmunity&&aflags.poisonvalue>0){  // $005B2DF9..$005B2E0B
      call->poison_rolls=aflags.poisonvalue;
      call->poison_save=ResistanceRoll_threshold(g,du,0,VAR_POISONSAVEPENALTY);  // $005B2E53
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
