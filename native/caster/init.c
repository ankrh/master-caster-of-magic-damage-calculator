// The `UNITS.INI` loader of Caster.exe's `Init` unit, `@Init@LoadUnitsINI` ($00628D34..$0062A1D7)
// with its nested `booleanload` ($00628C74..$00628D09), ported on the engine state's records
// (Reference docs/Caster binary/F273.1e.reconstruction.md). The loader's loop builds one
// `@Vars@Unittable` row per section; the rows of the shipped `UNITS.INI` are the build product of
// the game's own run of it (COM2_UNIT_TYPES, CASTER_NATIVE_UNIT_TEMPLATES), and the port runs the
// iteration of the one row the card's own section states (Calculator/caster_translate.js,
// conventions), into `Unittable`. Every byte of the row the loader does not write holds 0, as
// every row of the game's own run does. The INI object's integer read returns the section's value
// where it states the key and the loader's default where it does not; `booleanload` reads the key
// as `Yes` or not (CasterUnitsSection, Calculator/caster_abi.js). The loader's two file effects,
// its `Foodupkeep` write-back to the INI file ($00629F89) and its rewrite of `Units.dat`
// ($0062A162..$0062A19D), write no record and are not ported.
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// The INI object's integer read of a key the section states (`stated`) as `value`, or else the
// default the loader pushes.
static int64_t ini_integer(int stated,int32_t value,int64_t fallback){
  return stated?value:fallback;
}

// The loader's checked narrowings (`Signed16`, `Signed8`, `Unsigned16`, `Unsigned8`): a value
// outside the range reaches `BoundErr` ($00406EE0), which halts.
static int64_t checked_range(int64_t v,int64_t lo,int64_t hi,const char *message){
  if(v<lo||v>hi)HALT(message);
  return v;
}
#define SIGNED16(v,site) checked_range((v),-32768,32767,"LoadUnitsINI: a value fails its " \
  "smallint range check (BoundErr, " site ").")
#define SIGNED8(v,site) checked_range((v),-128,127,"LoadUnitsINI: a value fails its " \
  "shortint range check (BoundErr, " site ").")
#define UNSIGNED16(v,site) checked_range((v),0,65535,"LoadUnitsINI: a value fails its " \
  "word range check (BoundErr, " site ").")
#define UNSIGNED8(v,site) checked_range((v),0,255,"LoadUnitsINI: a value fails its " \
  "byte range check (BoundErr, " site ").")

// `booleanload(dest, key)` ($00628C74..$00628D09): the destination byte 0 ($00628CA2), then 1
// where the key reads `Yes` ($00628CDF).
static void booleanload(Rec_Unittable *p,int32_t field,int yes){
  ROUTINE();
  record_put(&p->head,field,RECORD_NO_INDEX,0,__func__,0x00628CA2,0,CAUSE_UNITS_INI);
  if(yes)record_put(&p->head,field,RECORD_NO_INDEX,1,__func__,0x00628CDF,0,CAUSE_UNITS_INI);
}

// The value field `field` of `p` holds, as the loader's fresh reads of the row read it.
#define ROW(p,field) ((int64_t)(p)->field)

// `@Init@LoadUnitsINI`'s loop iteration for row `i` ($00628DA2..$0062A149), from the section `s`,
// into the engine state's `Unittable`, whose instance is the row.
static void LoadUnitsINI(CasterEngineState *g,int64_t i,const CasterUnitsSection *s){
  ROUTINE();
  if(i<0||i>400)HALT("LoadUnitsINI: the row index fails its 0..400 check ($00628DAC).");
  Rec_Unittable *P=&g->Unittable;
  RECORD_INIT(P,(int32_t)i);
  PUT(P,unittype,SIGNED16(i,"$00628DD9"),CAUSE_UNITS_INI,0x00628DE6);
  // `Name` ($00628DED..$00628E38) is a string, which the records do not hold.
  PUT(P,attack,ini_integer(s->Attack_stated,s->Attack,0),CAUSE_UNITS_INI,0x00628E63);
  PUT(P,ranged,ini_integer(s->Ranged_stated,s->Ranged,0),CAUSE_UNITS_INI,0x00628E8C);
  PUT(P,rangedtype,ini_integer(s->RangedType_stated,s->RangedType,-1),CAUSE_UNITS_INI,0x00628EB5);
  PUT(P,thrown,ini_integer(s->Thrown_stated,s->Thrown,0),CAUSE_UNITS_INI,0x00628EDE);
  PUT(P,firebreath,ini_integer(s->Firebreath_stated,s->Firebreath,0),CAUSE_UNITS_INI,0x00628F07);
  PUT(P,lightningbreath,ini_integer(s->LightningBreath_stated,s->LightningBreath,0),
    CAUSE_UNITS_INI,0x00628F30);
  PUT(P,stoninggaze,ini_integer(s->StoningGaze_stated,s->StoningGaze,100),CAUSE_UNITS_INI,
    0x00628F59);
  PUT(P,deathgaze,ini_integer(s->DeathGaze_stated,s->DeathGaze,100),CAUSE_UNITS_INI,0x00628F82);
  PUT(P,doomgaze,ini_integer(s->DoomGaze_stated,s->DoomGaze,0),CAUSE_UNITS_INI,0x00628FAB);
  PUT(P,maxammo,ini_integer(s->Ammo_stated,s->Ammo,0),CAUSE_UNITS_INI,0x00628FD4);
  PUT(P,ammo,ROW(P,maxammo),CAUSE_UNITS_INI,0x00628FE0);
  PUT(P,hitchance,ini_integer(s->Hit_stated,s->Hit,30),CAUSE_UNITS_INI,0x00629009);
  PUT(P,hitchancethrown,0,CAUSE_UNITS_INI,0x00629011);
  PUT(P,hitchancebreath,0,CAUSE_UNITS_INI,0x00629019);
  PUT(P,hitchancemelee,0,CAUSE_UNITS_INI,0x00629021);
  PUT(P,hitchanceranged,0,CAUSE_UNITS_INI,0x00629029);
  PUT(P,defendchance,ini_integer(s->ToDefend_stated,s->ToDefend,30),CAUSE_UNITS_INI,0x00629052);
  PUT(P,defense,ini_integer(s->Defense_stated,s->Defense,0),CAUSE_UNITS_INI,0x0062907B);
  PUT(P,resistance,ini_integer(s->Resistance_stated,s->Resistance,-1),CAUSE_UNITS_INI,0x006290A4);
  PUT(P,overlandmaxmoves,ini_integer(s->Moves_stated,s->Moves,0),CAUSE_UNITS_INI,0x006290CD);
  PUT(P,combatmaxmoves,SIGNED16(ROW(P,overlandmaxmoves),"$006290E8"),CAUSE_UNITS_INI,0x006290F5);
  PUT(P,overlandmovesleft,ROW(P,overlandmaxmoves),CAUSE_UNITS_INI,0x00629108);
  PUT(P,combatmovesleft,SIGNED16(ROW(P,overlandmaxmoves),"$00629123"),CAUSE_UNITS_INI,0x00629130);
  PUT(P,productioncost,ini_integer(s->Cost_stated,s->Cost,0),CAUSE_UNITS_INI,0x0062915D);
  PUT(P,aigroupingpriority,ROW(P,productioncost),CAUSE_UNITS_INI,0x0062916F);
  {
    // trunc(Cost / 32) + 1: `sar 5` after adding 31 to a negative cost ($00629185), then the
    // checked add ($00629188, IntOver at $0062918D).
    int64_t cost=ROW(P,productioncost);
    int64_t v=(cost<0?cost+31:cost)>>5;
    if(v+1>INT32_MAX)HALT("LoadUnitsINI: trunc(Cost / 32) + 1 overflows (IntOver, $0062918D).");
    PUT(P,expvalue,v+1,CAUSE_UNITS_INI,0x00629195);
  }
  PUT(P,laircost,ini_integer(s->LairCost_stated,s->LairCost,0),CAUSE_UNITS_INI,0x006291BE);
  PUT(P,race,ini_integer(s->Race_stated,s->Race,14),CAUSE_UNITS_INI,0x006291EA);
  PUT_AT(P,rqbuilding,0,ini_integer(s->Building1_stated,s->Building1,0),CAUSE_UNITS_INI,0x00629213);
  PUT_AT(P,rqbuilding,1,ini_integer(s->Building2_stated,s->Building2,0),CAUSE_UNITS_INI,0x0062923F);
  PUT_AT(P,rqbuilding,2,ini_integer(s->Building3_stated,s->Building3,0),CAUSE_UNITS_INI,0x0062926B);
  PUT(P,hp,ini_integer(s->HP_stated,s->HP,0),CAUSE_UNITS_INI,0x00629297);
  PUT(P,scouting,ini_integer(s->Scouting_stated,s->Scouting,0),CAUSE_UNITS_INI,0x006292C3);
  PUT(P,transport,0,CAUSE_UNITS_INI,0x006292CC);
  if(ini_integer(s->Transport_stated,s->Transport,0)>0)                  // $006292F3
    PUT(P,transport,1,CAUSE_UNITS_INI,0x006292FD);
  PUT(P,figures,ini_integer(s->Figures_stated,s->Figures,0),CAUSE_UNITS_INI,0x0062932A);
  PUT(P,roadbuilding,ini_integer(s->Roadbuilding_stated,s->Roadbuilding,0),CAUSE_UNITS_INI,
    0x00629356);
  PUT(P,aiproductionpriority,ini_integer(s->AIProduction_stated,s->AIProduction,0),
    CAUSE_UNITS_INI,0x00629382);
  PUT(P,famerequirement,ROW(P,aiproductionpriority),CAUSE_UNITS_INI,0x00629394);
  PUT(P,aigarrisonpriority,ini_integer(s->AIgarrsion_stated,s->AIgarrsion,0),CAUSE_UNITS_INI,
    0x006293C0);
  PUT(P,ainotdone,0,CAUSE_UNITS_INI,0x006293C9);
  PUT(P,sound,UNSIGNED16(ini_integer(s->Sound_stated,s->Sound,0),"$006293FA"),CAUSE_UNITS_INI,
    0x00629402);
  PUT(P,maxmp,SIGNED16(ini_integer(s->Caster_stated,s->Caster,0),"$00629438"),CAUSE_UNITS_INI,
    0x00629445);
  PUT(P,mp,ROW(P,maxmp),CAUSE_UNITS_INI,0x00629459);
  PUT(P,ResistToAll,SIGNED8(ini_integer(s->Resistance_To_All_stated,s->Resistance_To_All,0),
    "$0062948F"),CAUSE_UNITS_INI,0x0062949A);
  PUT(P,HolyBonus,SIGNED8(ini_integer(s->HolyBonus_stated,s->HolyBonus,0),"$006294CF"),
    CAUSE_UNITS_INI,0x006294DA);
  PUT(P,regeneration,SIGNED8(ini_integer(s->Regeneration_stated,s->Regeneration,-1),"$0062950F"),
    CAUSE_UNITS_INI,0x0062951A);
  PUT(P,createpower,UNSIGNED8(ini_integer(s->Createpower_stated,s->Createpower,0),"$0062954A"),
    CAUSE_UNITS_INI,0x00629552);
  PUT(P,ignorepact,UNSIGNED8(ini_integer(s->Ignorepact_stated,s->Ignorepact,0),"$00629582"),
    CAUSE_UNITS_INI,0x0062958A);
  // The six `-99` rows: each numeric store, then its flag from a fresh read, 0 where the value
  // is -99, else 1 ($006295BF..$0062975D).
  PUT(P,attackflags_poisonvalue,ini_integer(s->Poison_stated,s->Poison,-99),
    CAUSE_UNITS_INI,0x006295B6);
  if(ROW(P,attackflags_poisonvalue)==-99)
    PUT(P,attackflags_poison,0,CAUSE_UNITS_INI,0x006295CB);
  else PUT(P,attackflags_poison,1,CAUSE_UNITS_INI,0x006295D7);
  PUT(P,attackflags_lifestealvalue,ini_integer(s->Life_Steal_stated,s->Life_Steal,-99),
    CAUSE_UNITS_INI,0x00629604);
  if(ROW(P,attackflags_lifestealvalue)==-99)
    PUT(P,attackflags_lifesteal,0,CAUSE_UNITS_INI,0x00629619);
  else PUT(P,attackflags_lifesteal,1,CAUSE_UNITS_INI,0x00629625);
  PUT(P,attackflags_destructionvalue,ini_integer(s->Destruction_stated,s->Destruction,-99),
    CAUSE_UNITS_INI,0x00629652);
  if(ROW(P,attackflags_destructionvalue)==-99)
    PUT(P,attackflags_destruction,0,CAUSE_UNITS_INI,0x00629667);
  else PUT(P,attackflags_destruction,1,CAUSE_UNITS_INI,0x00629673);
  PUT(P,attackflags_stoningtouchvalue,ini_integer(s->StoningTouch_stated,s->StoningTouch,-99),
    CAUSE_UNITS_INI,0x006296A0);
  if(ROW(P,attackflags_stoningtouchvalue)==-99)
    PUT(P,attackflags_stoningtouch,0,CAUSE_UNITS_INI,0x006296B5);
  else PUT(P,attackflags_stoningtouch,1,CAUSE_UNITS_INI,0x006296C1);
  PUT(P,attackflags_deathtouchvalue,ini_integer(s->DeathTouch_stated,s->DeathTouch,-99),
    CAUSE_UNITS_INI,0x006296EE);
  if(ROW(P,attackflags_deathtouchvalue)==-99)
    PUT(P,attackflags_deathtouch,0,CAUSE_UNITS_INI,0x00629703);
  else PUT(P,attackflags_deathtouch,1,CAUSE_UNITS_INI,0x0062970F);
  PUT(P,attackflags_exorcisevalue,ini_integer(s->Exorcise_stated,s->Exorcise,-99),
    CAUSE_UNITS_INI,0x0062973C);
  if(ROW(P,attackflags_exorcisevalue)==-99)
    PUT(P,attackflags_exorcise,0,CAUSE_UNITS_INI,0x00629751);
  else PUT(P,attackflags_exorcise,1,CAUSE_UNITS_INI,0x0062975D);
  // The first Boolean group ($00629764..$00629958), each key into its byte.
  booleanload(P,RECORD_FIELD(P,Sailing),s->Sailing);
  booleanload(P,RECORD_FIELD(P,Waterwalking),s->Waterwalking);
  booleanload(P,RECORD_FIELD(P,flying),s->Flying);
  booleanload(P,RECORD_FIELD(P,teleporting),s->Teleporting);
  booleanload(P,RECORD_FIELD(P,forester),s->Forester);
  booleanload(P,RECORD_FIELD(P,mountaineer),s->Mountainwalk);
  booleanload(P,RECORD_FIELD(P,merging),s->Merging);
  booleanload(P,RECORD_FIELD(P,lightningresist),s->LightningResist);
  booleanload(P,RECORD_FIELD(P,bloodsucker),s->Bloodsucker);
  booleanload(P,RECORD_FIELD(P,healingaura),s->HealingAura);
  booleanload(P,RECORD_FIELD(P,Fireimmunity),s->FireImmunity);
  booleanload(P,RECORD_FIELD(P,stoningimmunity),s->StoningImmunity);
  booleanload(P,RECORD_FIELD(P,missileImmunity),s->MissileImmunity);
  booleanload(P,RECORD_FIELD(P,illusionimmunity),s->IllusionImmunity);
  booleanload(P,RECORD_FIELD(P,coldimmunity),s->ColdImmunity);
  booleanload(P,RECORD_FIELD(P,magicimmunity),s->MagicImmunity);
  booleanload(P,RECORD_FIELD(P,deathimmunity),s->DeathImmunity);
  booleanload(P,RECORD_FIELD(P,poisonimmunity),s->PoisonImmunity);
  booleanload(P,RECORD_FIELD(P,weaponimmunity),s->WeaponImmunity);
  booleanload(P,RECORD_FIELD(P,multihead),s->MultipleHeads);
  booleanload(P,RECORD_FIELD(P,Lucky),s->Lucky);
  booleanload(P,RECORD_FIELD(P,Displayrace),s->DisplayRace);
  booleanload(P,RECORD_FIELD(P,lairinvalid),s->LairInvalid);
  booleanload(P,RECORD_FIELD(P,rampageinvalid),s->RampageInvalid);
  booleanload(P,RECORD_FIELD(P,counterimmunity),s->CounterImmunity);
  // `Custom1`..`Custom20` ($00629958..$006299C9).
  for(int j=1;j<=20;j++)
    PUT_AT(P,custom,j-1,ini_integer(s->Custom_stated[j-1],s->Custom[j-1],0),CAUSE_UNITS_INI,
      0x006299BB);
  PUT(P,Spellability,0,CAUSE_UNITS_INI,0x006299CE);
  PUT(P,maxcharges,0,CAUSE_UNITS_INI,0x006299DA);
  PUT(P,overlandcommand,0,CAUSE_UNITS_INI,0x006299E4);
  PUT(P,settlertox,-1,CAUSE_UNITS_INI,0x006299EE);
  PUT(P,settlertoy,-1,CAUSE_UNITS_INI,0x006299FB);
  PUT(P,level,1,CAUSE_UNITS_INI,0x00629A08);
  PUT(P,experience,0,CAUSE_UNITS_INI,0x00629A12);
  PUT(P,otherplanex,-1,CAUSE_UNITS_INI,0x00629A1E);
  PUT(P,Totaldamage,0,CAUSE_UNITS_INI,0x00629A2B);
  PUT(P,Irrecoverabledamage,0,CAUSE_UNITS_INI,0x00629A37);
  PUT(P,Undeaddamage,0,CAUSE_UNITS_INI,0x00629A43);
  PUT(P,foughtalready,0,CAUSE_UNITS_INI,0x00629A4F);
  // The four enchantment layers, element by element, interleaved ($00629A56..$00629ACC).
  for(int j=1;j<=100;j++){
    PUT_AT(P,EnchantmentFlags,j-1,0,CAUSE_UNITS_INI,0x00629A6F);
    PUT_AT(P,OverlandEnchantmentFlags,j-1,0,CAUSE_UNITS_INI,0x00629A89);
    PUT_AT(P,CombatEnchantmentFlags,j-1,0,CAUSE_UNITS_INI,0x00629AA3);
    PUT_AT(P,ItemEnchantmentFlags,j-1,0,CAUSE_UNITS_INI,0x00629ABD);
  }
  PUT(P,owner,-1,CAUSE_UNITS_INI,0x00629AD1);
  PUT(P,combatattacksdone,0,CAUSE_UNITS_INI,0x00629ADB);
  PUT(P,dead,0,CAUSE_UNITS_INI,0x00629AE5);
  PUT(P,fleeing,0,CAUSE_UNITS_INI,0x00629AEF);
  PUT(P,undeaded,0,CAUSE_UNITS_INI,0x00629AF9);
  PUT(P,irrecoverable,0,CAUSE_UNITS_INI,0x00629B03);
  PUT(P,bonushp,0,CAUSE_UNITS_INI,0x00629B0D);
  PUT(P,goldhp,0,CAUSE_UNITS_INI,0x00629B19);
  PUT(P,suppression,0,CAUSE_UNITS_INI,0x00629B25);
  PUT(P,combatsummoned,0,CAUSE_UNITS_INI,0x00629B31);
  PUT(P,laircontent,0,CAUSE_UNITS_INI,0x00629B3B);
  PUT(P,Overdamage,0,CAUSE_UNITS_INI,0x00629B45);
  // The suffix ($00629B4E..$0062A143).
  PUT(P,herotype,SIGNED16(ini_integer(s->Herotype_stated,s->Herotype,0),"$00629B7D"),
    CAUSE_UNITS_INI,0x00629B8A);
  if(ROW(P,herotype)>0)PUT(P,ishero,1,CAUSE_UNITS_INI,0x00629BA1);       // $00629B94
  else PUT(P,ishero,0,CAUSE_UNITS_INI,0x00629BAD);
  PUT(P,overlandx,1,CAUSE_UNITS_INI,0x00629BB7);
  PUT(P,overlandy,1,CAUSE_UNITS_INI,0x00629BC4);
  PUT(P,plane,1,CAUSE_UNITS_INI,0x00629BD1);
  PUT(P,cox,12,CAUSE_UNITS_INI,0x00629BDE);
  PUT(P,coy,12,CAUSE_UNITS_INI,0x00629BEB);
  PUT(P,Spellability,SIGNED16(ini_integer(s->SpellAbility_stated,s->SpellAbility,0),"$00629C24"),
    CAUSE_UNITS_INI,0x00629C31);
  PUT(P,maxcharges,SIGNED8(ini_integer(s->SpellCharges_stated,s->SpellCharges,0),"$00629C67"),
    CAUSE_UNITS_INI,0x00629C72);
  PUT(P,chargesleft,ROW(P,maxcharges),CAUSE_UNITS_INI,0x00629C84);
  // The second Boolean group ($00629C8A..$00629EA6).
  booleanload(P,RECORD_FIELD(P,immolation),s->Immolation);
  booleanload(P,RECORD_FIELD(P,fear),s->Fear);
  booleanload(P,RECORD_FIELD(P,Fantastic),s->Fantastic);
  booleanload(P,RECORD_FIELD(P,LargeShield),s->LargeShield);
  booleanload(P,RECORD_FIELD(P,Planeshifting),s->PlaneShifting);
  booleanload(P,RECORD_FIELD(P,wallcrusher),s->WallCrusher);
  booleanload(P,RECORD_FIELD(P,healer),s->Healer);
  booleanload(P,RECORD_FIELD(P,createoutpost),s->CreateOutpost);
  booleanload(P,RECORD_FIELD(P,invisible),s->Invisibility);
  booleanload(P,RECORD_FIELD(P,createundead),s->CreateUndead);
  booleanload(P,RECORD_FIELD(P,longrange),s->LongRange);
  booleanload(P,RECORD_FIELD(P,quickcasting),s->QuickCasting);
  booleanload(P,RECORD_FIELD(P,meld),s->Meld);
  booleanload(P,RECORD_FIELD(P,noncorporeal),s->Noncorporeal);
  booleanload(P,RECORD_FIELD(P,windwalking),s->Windwalking);
  booleanload(P,RECORD_FIELD(P,purify),s->Purify);
  booleanload(P,RECORD_FIELD(P,negatefirststrike),s->NegateFirstStrike);
  booleanload(P,RECORD_FIELD(P,egoism),s->Egoism);
  booleanload(P,RECORD_FIELD(P,stealth),s->Stealth);
  booleanload(P,RECORD_FIELD(P,darkforce),s->DarkForce);
  booleanload(P,RECORD_FIELD(P,amplifier),s->Amplifier);
  booleanload(P,RECORD_FIELD(P,attackflags_armorpiercing),s->ArmorPiercing);
  booleanload(P,RECORD_FIELD(P,firststrike),s->FirstStrike);
  booleanload(P,RECORD_FIELD(P,attackflags_doom),s->Doom);
  booleanload(P,RECORD_FIELD(P,attackflags_illusion),s->Illusion);
  booleanload(P,RECORD_FIELD(P,attackflags_supernatural),s->Supernatural);
  booleanload(P,RECORD_FIELD(P,nohealing),s->NoHealing);
  {
    // `Upkeep` into the mana upkeep for a Fantastic row or row 34 ($00629ECF, $00629ED8), else
    // into the gold upkeep: only one of the two is written.
    int64_t upkeep=ini_integer(s->Upkeep_stated,s->Upkeep,0);
    if(ROW(P,Fantastic)!=0||i==0x22)PUT(P,manaupkeep,upkeep,CAUSE_UNITS_INI,0x00629EE4);
    else PUT(P,goldupkeep,upkeep,CAUSE_UNITS_INI,0x00629EEF);
  }
  {
    // `Foodupkeep`, whose read of -1 the loader replaces from the row ($00629F18).
    int64_t food=ini_integer(s->Foodupkeep_stated,s->Foodupkeep,-1);
    if(food==-1){
      if(ROW(P,Fantastic)!=0)PUT(P,foodupkeep,0,CAUSE_UNITS_INI,0x00629F2F);  // $00629F21
      else PUT(P,foodupkeep,1,CAUSE_UNITS_INI,0x00629F37);
      if(ROW(P,herotype)!=0)PUT(P,foodupkeep,0,CAUSE_UNITS_INI,0x00629F50);   // $00629F41
      if(ROW(P,race)==14)PUT(P,foodupkeep,0,CAUSE_UNITS_INI,0x00629F61);      // $00629F56
    }else PUT(P,foodupkeep,food,CAUSE_UNITS_INI,0x00629F94);
  }
  PUT(P,equip_1_it,-1,CAUSE_UNITS_INI,0x00629FBA);
  PUT(P,equip_2_it,-1,CAUSE_UNITS_INI,0x00629FBA);
  PUT(P,equip_3_it,-1,CAUSE_UNITS_INI,0x00629FBA);
  PUT(P,attackbonus,0,CAUSE_UNITS_INI,0x00629FCE);
  PUT(P,defensebonus,0,CAUSE_UNITS_INI,0x00629FDA);
  PUT(P,resistancebonus,0,CAUSE_UNITS_INI,0x00629FE6);
  PUT(P,rangedbonus,0,CAUSE_UNITS_INI,0x00629FF2);
  PUT(P,attackpenal,0,CAUSE_UNITS_INI,0x00629FFE);
  PUT(P,defensepenal,0,CAUSE_UNITS_INI,0x0062A00A);
  PUT(P,resistancepenal,0,CAUSE_UNITS_INI,0x0062A016);
  PUT(P,rangedpenal,0,CAUSE_UNITS_INI,0x0062A022);
  PUT(P,attackflags_mysticsurge,0,CAUSE_UNITS_INI,0x0062A02E);
  // The two interior-pointer regions, the melee and the ranged attack flags, in the loader's
  // store order ($0062A035..$0062A143).
  PUT(P,meleeflags_doom,0,CAUSE_UNITS_INI,0x0062A043);
  PUT(P,meleeflags_supernatural,0,CAUSE_UNITS_INI,0x0062A049);
  PUT(P,meleeflags_illusion,0,CAUSE_UNITS_INI,0x0062A050);
  PUT(P,meleeflags_armorpiercing,0,CAUSE_UNITS_INI,0x0062A057);
  PUT(P,meleeflags_mysticsurge,0,CAUSE_UNITS_INI,0x0062A05E);
  PUT(P,meleeflags_lifesteal,0,CAUSE_UNITS_INI,0x0062A065);
  PUT(P,meleeflags_poison,0,CAUSE_UNITS_INI,0x0062A06C);
  PUT(P,meleeflags_destruction,0,CAUSE_UNITS_INI,0x0062A073);
  PUT(P,meleeflags_stoningtouch,0,CAUSE_UNITS_INI,0x0062A07A);
  PUT(P,meleeflags_deathtouch,0,CAUSE_UNITS_INI,0x0062A081);
  PUT(P,meleeflags_exorcise,0,CAUSE_UNITS_INI,0x0062A088);
  PUT(P,meleeflags_lifestealvalue,0,CAUSE_UNITS_INI,0x0062A091);
  PUT(P,meleeflags_poisonvalue,0,CAUSE_UNITS_INI,0x0062A099);
  PUT(P,meleeflags_destructionvalue,0,CAUSE_UNITS_INI,0x0062A0A1);
  PUT(P,meleeflags_stoningtouchvalue,0,CAUSE_UNITS_INI,0x0062A0A9);
  PUT(P,meleeflags_deathtouchvalue,0,CAUSE_UNITS_INI,0x0062A0B1);
  PUT(P,meleeflags_exorcisevalue,0,CAUSE_UNITS_INI,0x0062A0B9);
  PUT(P,rangedflags_doom,0,CAUSE_UNITS_INI,0x0062A0CA);
  PUT(P,rangedflags_supernatural,0,CAUSE_UNITS_INI,0x0062A0D0);
  PUT(P,rangedflags_illusion,0,CAUSE_UNITS_INI,0x0062A0D7);
  PUT(P,rangedflags_armorpiercing,0,CAUSE_UNITS_INI,0x0062A0DE);
  PUT(P,rangedflags_mysticsurge,0,CAUSE_UNITS_INI,0x0062A0E5);
  PUT(P,rangedflags_lifesteal,0,CAUSE_UNITS_INI,0x0062A0EC);
  PUT(P,rangedflags_poison,0,CAUSE_UNITS_INI,0x0062A0F3);
  PUT(P,rangedflags_destruction,0,CAUSE_UNITS_INI,0x0062A0FA);
  PUT(P,rangedflags_stoningtouch,0,CAUSE_UNITS_INI,0x0062A101);
  PUT(P,rangedflags_deathtouch,0,CAUSE_UNITS_INI,0x0062A108);
  PUT(P,rangedflags_exorcise,0,CAUSE_UNITS_INI,0x0062A10F);
  PUT(P,rangedflags_lifestealvalue,0,CAUSE_UNITS_INI,0x0062A118);
  PUT(P,rangedflags_poisonvalue,0,CAUSE_UNITS_INI,0x0062A120);
  PUT(P,rangedflags_destructionvalue,0,CAUSE_UNITS_INI,0x0062A128);
  PUT(P,rangedflags_stoningtouchvalue,0,CAUSE_UNITS_INI,0x0062A130);
  PUT(P,rangedflags_deathtouchvalue,0,CAUSE_UNITS_INI,0x0062A138);
  PUT(P,rangedflags_exorcisevalue,0,CAUSE_UNITS_INI,0x0062A140);
}
