// Attack calls: BU_AttackTarget for the admitted click, its BU_ProcessAttack calls, its Fear and
// Wall of Fire continuations and the record tests it makes, each ported up to its rolls: each
// call states what its rolls are made with, and the plan (native/plan.c) takes their exact
// distributions. The functions here carry the routines' names. The structs the calls
// are stated in (ResistanceRoll, SpellCall, AttackCall, CauseFear, AttackSide, AttackTarget) and
// their early returns (ATTACK_EXIT_*, SPELL_EXIT_*) are declared in Calculator/dos_native.js
// (DOS_NATIVE_CLICK_STRUCTS), which decodes the card's (dosNativeCardClick).
// Part of the engine module; included by native/engine.c, not compiled alone.

// Battle_Unit_Attack_Magic_Realm (combat.c:2714; 131:0x9A7A9..0x9A848). Key 0 is the melee
// channel, which takes the realm from the race.
static int Battle_Unit_Attack_Magic_Realm(int type,int race){
  if(type==RAT_MELEE_CHANNEL)return race<RACE_FIRST_FANTASTIC?sbr_NONE
    :race==RACE_FIRST_FANTASTIC?sbr_Arcane:race-RACE_REALM_BIAS;
  switch(type){
    case RAT_ROCK:case RAT_CANNON:case RAT_BOW:case RAT_SLING:case RAT_UNKNOWN:case RAT_THROWN:
      return sbr_NONE;
    case RAT_LIGHTNING:case RAT_FIREBALL:case RAT_DEATH_BOLT:case RAT_DROW:case RAT_FIRE_BREATH:
    case RAT_LIGHTNING_BREATH:case RAT_MULTIPLE_GAZE:return sbr_Chaos;
    case RAT_SORCERY:return sbr_Sorcery;
    case RAT_ICE_BOLT:case RAT_PRIEST_SHAMAN:case RAT_SPRITE:case RAT_NATURE_BOLT:
    case RAT_STONING_GAZE:return sbr_Nature;
    case RAT_DEATH_GAZE:return sbr_Death;
    default:return sbr_NONE;
  }
}
// Battle_Unit_Attack_Immunities (combat.c:2661; 131:0x99157..0x9928B).
static int Battle_Unit_Attack_Immunities(const NativeUnit *attacker,int mode){
  int type=attacker->battle.ranged_type,immunities=0;
  if(attacker->battle.attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
  if(mode>am_Melee){
    if(attacker->battle.ranged_attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
    if(RAT_CLASS(type)==RAT_CLASS_MISSILE)immunities|=USA_IMMUNITY_MISSILES;
    if(type==RAT_FIRE_BREATH)immunities|=USA_IMMUNITY_FIRE;
    if(RAT_CLASS(type)==RAT_CLASS_MAGIC)immunities|=USA_IMMUNITY_MAGIC;
    // 1.31 divides the type by ten again, so RAT_CLASS(type)==RAT_THROWN never holds
    // (131:0x99218, 0x99235).
    if((RAT_CLASS(type)<RAT_CLASS_MAGIC||RAT_CLASS(type)==RAT_THROWN)
       &&attacker->battle.Weapon_Plus1==0)immunities|=USA_IMMUNITY_WEAPON;
  }else{
    if(attacker->battle.Weapon_Plus1==0)immunities|=USA_IMMUNITY_WEAPON;
    if(attacker->battle.melee_attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
  }
  return immunities;
}
// Battle_Unit_Defense_Special (combat.c:2841; 131:0x9A592..0x9A79D). Each value its `defense`
// local takes is traced.
static int Battle_Unit_Defense_Special(const NativeUnit *defender,int type,int immunities,
                                       int flags,int realm,Trace *trace){
  int attribs=defender->battle.Attribs_1;
  uint32_t ench=merged_enchantments(defender);
  int defense=defender->battle.defense,special=DEF_SPECIAL_NONE;
  trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A5F2);
  if(immunities&attribs&USA_IMMUNITY_ILLUSION)immunities^=USA_IMMUNITY_ILLUSION;
  if(immunities&USA_IMMUNITY_ILLUSION){
    trace_value(trace,QUANTITY_DEFENSE,0,PORT_SITE_Battle_Unit_Defense_Special_0x9A62F);
    return 0;
  }
  if((defender->battle.Abilities&UA_LARGE_SHIELD)&&type!=RAT_MELEE_CHANNEL){
    defense+=MOM_LARGE_SHIELD_DEFENSE;
    trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A64F);
  }
  if((attribs&immunities)&&type!=RAT_MELEE_CHANNEL)special=DEF_SPECIAL_FULL;
  if(immunities&attribs&USA_IMMUNITY_WEAPON)special=DEF_SPECIAL_WEAPON_IMMUNITY;
  if((attribs&USA_IMMUNITY_MAGIC)&&realm>sbr_NONE&&type!=RAT_MELEE_CHANNEL)special=DEF_SPECIAL_FULL;
  if(realm==sbr_Chaos||realm==sbr_Death){
    if(ench&UE_BLESS){
      defense+=MOM_BLESS_DEFENSE;
      trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A6D3);
    }
    if((defender->unit.enchantments|defender->battle.enchantments)&UE_RIGHTEOUSNESS){
      if(type!=RAT_MELEE_CHANNEL)special=DEF_SPECIAL_FULL;
    }
  }
  if((realm==sbr_Chaos||realm==sbr_Nature)&&type!=RAT_MELEE_CHANNEL){
    if(ench&UE_ELEMENTAL_ARMOR){
      defense+=MOM_ELEMENTAL_ARMOR_DEFENSE;
      trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A750);
    }else if(ench&UE_RESIST_ELEMENTS){
      defense+=MOM_RESIST_ELEMENTS_DEFENSE;
      trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A766);
    }
  }
  if(flags&ATT_ARMOR_PIERCING){
    defense/=2;
    trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A770);
  }
  if(special==DEF_SPECIAL_WEAPON_IMMUNITY&&defense<MOM_WEAPON_IMMUNITY_FLOOR){
    defense=MOM_WEAPON_IMMUNITY_FLOOR;
    trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_Battle_Unit_Defense_Special_0x9A784);
  }
  if(special==DEF_SPECIAL_FULL){
    trace_value(trace,QUANTITY_DEFENSE,MOM_DEFENSE_SPECIAL_VALUE,
      PORT_SITE_Battle_Unit_Defense_Special_0x9A78D);
    return MOM_DEFENSE_SPECIAL_VALUE;
  }
  return defense;
}
// One resistance roll a call reaches: its save modifier, the realm it asks, the target's
// effective resistance, and the damage kind a failure books.
static ResistanceRoll resistance_roll(const NativeUnit *target,int modifier,int realm,int kind,
                                      Trace *trace){
  uint32_t ench=merged_enchantments(target);
  return (ResistanceRoll){.reached=1,.save_modifier=modifier,.magic_realm=realm,
    .resistance=ROUTINE_CALL(trace,Combat_Effective_Resistance,target->battle.resist,
      target->battle.Attribs_1,ench,target->hero_charmed,realm,trace),.damage_kind=kind};
}

// The riders whose histograms each resistance roll's outcome is booked in (CARD_RIDER_* bits), by
// roll (ATTACK_ROLL_*): Death Gaze's kills in the base roll's, and Life Steal's drain in its own
// with the healing it gives its source (card_rider_heal, native/card_sink.c). The roll's trace tag
// (attack_roll), the call's riders (plan_phase, native/plan.c), the strike builds' captures
// (native/frontier_steps.c) and the card's tallies (native/card_sink.c) read it.
static const uint32_t ATTACK_ROLL_RIDERS[ATTACK_ROLL_COUNT]={
  [ATTACK_ROLL_STONING_GAZE]=1u<<CARD_RIDER_STONING_GAZE,
  [ATTACK_ROLL_DEATH_GAZE]=1u<<CARD_RIDER_MELEE,
  [ATTACK_ROLL_DISPEL_EVIL]=1u<<CARD_RIDER_DISPEL_EVIL,
  [ATTACK_ROLL_STONING_TOUCH]=1u<<CARD_RIDER_STONING_TOUCH,
  [ATTACK_ROLL_DEATH_TOUCH]=1u<<CARD_RIDER_DEATH_TOUCH,
  [ATTACK_ROLL_LIFE_STEAL]=1u<<CARD_RIDER_LIFE_STEAL|1u<<CARD_RIDER_LIFE_STEAL_HEAL,
  [ATTACK_ROLL_DESTRUCTION]=1u<<CARD_RIDER_DESTRUCTION,
  [ATTACK_ROLL_POISON]=1u<<CARD_RIDER_POISON,
};
// The rider a roll booked in one rider is captured as (CARD_RIDER_*); traps on any other roll.
static int attack_roll_rider(int roll){
  uint32_t riders=ATTACK_ROLL_RIDERS[roll];
  if(riders==0||(riders&(riders-1)))__builtin_trap();
  return __builtin_ctz(riders);
}

// A resistance roll BU_ProcessAttack makes, its query tagged in the trace (TRACE_ROLL) with the
// roll, ATTACK_ROLL_*, and its riders (ATTACK_ROLL_RIDERS). The card attributes the query's chain
// from the tag (dosNativeClickChains, Calculator/dos_native.js).
static ResistanceRoll attack_roll(const NativeUnit *target,int modifier,int realm,int kind,
                                  int roll,Trace *trace){
  trace_entry(trace,TRACE_ROLL,roll,ATTACK_ROLL_RIDERS[roll],-1);
  return resistance_roll(target,modifier,realm,kind,trace);
}

// Apply_Battle_Unit_Damage_From_Spell (combat.c:3167) casting Fireball (SPELL_FIREBALL_*, its
// SPELLDAT record), with the caller's strength override; 0 keeps the record's strength. Up to its
// rolls: its early return, and otherwise its strength, flags, the defense and To Block of the
// target's rolls, whether its damage is automatic, and Invulnerability's 2 after each defense
// roll. Its damage is booked as regular damage (131:0x8737B..0x87381).
static SpellCall Apply_Battle_Unit_Damage_From_Spell(const NativeUnit *target,
                                                     int strength_override,Trace *trace){
  SpellCall call={.called=1,.damage_kind=DMG_REGULAR};
  int realm=SPELL_FIREBALL_MAGIC_REALM;
  uint32_t ench=merged_enchantments(target);
  if((ench&UE_RIGHTEOUSNESS)&&(realm==sbr_Chaos||realm==sbr_Death)){         // 131:0x870D4..0x870FE
    call.exit=SPELL_EXIT_RIGHTEOUSNESS;return call;
  }
  if(target->battle.Attribs_1&USA_IMMUNITY_MAGIC){                            // 131:0x87113
    call.exit=SPELL_EXIT_MAGIC_IMMUNITY;return call;
  }
  int flags=SPELL_FIREBALL_ATTRIBUTES;
  call.to_block=target->battle.toblock;                                       // 131:0x87144..0x87156
  if(flags&ATT_ELDRITCH_WEAPON)call.to_block--;                                // 131:0x8715E
  call.attack_strength=strength_override>0?strength_override:SPELL_FIREBALL_STRENGTH; // 131:0x8717E
  call.defense=ROUTINE_CALL(trace,Battle_Unit_Defense_Special,target,
    SPELL_DAMAGE_RANGED_TYPE_MOM,SPELL_FIREBALL_IMMUNITIES,flags,realm,trace); // 131:0x871BB
  if(flags&ATT_AREA)flags|=ATT_DAMAGE_LIMIT;                                   // 131:0x871E2
  if(target->battle.Combat_Effects&BUE_BLACK_SLEEP)flags|=ATT_AUTOMATIC_DAMAGE; // 131:0x87214
  call.attack_flags=flags;
  call.automatic=!!(flags&ATT_AUTOMATIC_DAMAGE);
  call.invulnerability=!!(ench&UE_INVULNERABILITY);
  return call;
}

// BU_ProcessAttack (combat.c:4870) of `attacker` on `defender` from `at` to `to`, up to its
// rolls. On an early return only what the routine made before it is stated. Each value its
// `defense_special` local takes is traced.
static AttackCall BU_ProcessAttack(const NativeContext *ctx,const NativeUnit *attacker,
                                   const NativeUnit *defender,int mode,int counter,
                                   Square at,Square to,Trace *trace){
  AttackCall call={.attack_mode=mode,.counterattack_flag=counter};
  if(attacker->battle.Cur_Figures<=0){call.exit=ATTACK_EXIT_FIGURES;return call;} // 131:0x99A89
  int type=attacker->battle.ranged_type,flags=attacker->battle.attack_attributes;
  int channel,strength,realm;
  int tohit=attacker->battle.tohit,block=defender->battle.toblock;
  int immunities=ROUTINE_CALL(trace,Battle_Unit_Attack_Immunities,attacker,mode);
  // Every call other than melee merges the ranged channel's attributes into its flags, a gaze
  // call's included (131:0x99ACA..0x99AE7).
  // PROVENANCE[phaseGazeRangedFlags]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:07ba7e21f174e7e6ad95ee8b
  // ENGINE-CLAIM[phaseGazeRangedFlags]
  if(mode>am_Melee){                                                           // 131:0x99ACA
    channel=attacker->battle.ranged_attack_attributes;flags|=channel;
    strength=attacker->battle.ranged;
    realm=ROUTINE_CALL(trace,Battle_Unit_Attack_Magic_Realm,type,attacker->battle.race);
    if(type==RAT_LIGHTNING_BREATH)flags|=ATT_ARMOR_PIERCING;
    if(type==RAT_MULTIPLE_GAZE)flags|=ATT_DOOM_DAMAGE;
    if(mode==am_Ranged){
      if(!ROUTINE_CALL(trace,Battle_Unit_Has_Ranged_Attack,type))strength=0;  // 131:0x99BE1
      else{
        tohit+=attacker->battle.ranged_tohit;
        if(RAT_CLASS(type)!=RAT_CLASS_MAGIC){
          int penalty=ROUTINE_CALL(trace,Range_To_Battle_Unit,at,to)/MOM_RANGED_DISTANCE_DIVISOR;
          if((attacker->battle.Abilities&UA_LONG_RANGE)&&penalty>0)
            penalty=LONG_RANGE_DISTANCE_PENALTY;
          tohit-=penalty;
        }
      }
    }
  }else{
    channel=attacker->battle.melee_attack_attributes;flags|=channel;
    strength=attacker->battle.melee;
    tohit+=attacker->battle.melee_tohit-block;
    realm=ROUTINE_CALL(trace,Battle_Unit_Attack_Magic_Realm,RAT_MELEE_CHANNEL,
      attacker->battle.race);
    type=RAT_MELEE_CHANNEL;                                                    // 131:0x99C66
  }
  uint32_t dench=merged_enchantments(defender);
  if(((dench&UE_INVISIBILITY)||(defender->battle.Abilities&UA_INVISIBILITY))
      &&!(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION))tohit--;          // 131:0x99CC4
  if(counter)tohit-=attacker->battle.Suppression/2;
  if((defender->battle.Move_Flags&MV_FLYING)&&mode==am_Melee
      &&!(attacker->battle.Move_Flags&MV_FLYING)&&!counter
      &&attacker->battle.ranged_type<RAT_THROWN){
    call.exit=ATTACK_EXIT_FLYING_DEFENDER;return call;                         // 131:0x99D2F
  }
  call.attack_ranged_type=type;call.attack_strength=strength;call.to_hit=tohit;
  call.defender_to_block=block;call.attack_magic_realm=realm;call.attack_immunities=immunities;
  call.channel_attack_flags=channel;
  int da=defender->battle.Attribs_1;
  int spec=attacker->battle.Spec_Att_Attrib;if(spec<0)spec=-spec;
  // Before the strength abort (131:0x99ED4) the call makes its Immolation Fireball call, gated by
  // the source's Immolation and the target's Magic Immunity.
  // PROVENANCE[resolveImmolation]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveImmolation]
  // A ranged call reaches that gate as the other calls do (131:0x99D57..0x99D70).
  // PROVENANCE[resolveRangedImmolation]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveRangedImmolation]
  // The Stoning and Death gaze loops also run before the strength abort (131:0x99D73..0x99ED4),
  // each behind its own type and immunity gate.
  // PROVENANCE[resolveGazeBeforeStrength]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveGazeBeforeStrength]
  if(!(da&USA_IMMUNITY_MAGIC)){                                                // 131:0x99D3F..0x99D47
    if(attacker->battle.Attribs_2&USA2_IMMOLATION)
      call.immolation=ROUTINE_CALL(trace,Apply_Battle_Unit_Damage_From_Spell,defender,
        MOM_IMMOLATION_STRENGTH,trace);                                        // 131:0x99D5E..0x99D70
    if((type==RAT_STONING_GAZE||type==RAT_MULTIPLE_GAZE)&&!(da&USA_IMMUNITY_STONING))
      call.stoning_gaze=attack_roll(defender,-spec,sbr_Nature,DMG_IRREVERSIBLE,
        ATTACK_ROLL_STONING_GAZE,trace);
    if((type==RAT_MULTIPLE_GAZE||type==RAT_DEATH_GAZE)&&!(da&USA_IMMUNITY_DEATH))
      call.death_gaze=attack_roll(defender,-spec,sbr_Death,DMG_REGULAR,ATTACK_ROLL_DEATH_GAZE,
        trace);
  }
  // The call's automatic-damage flag holds the attacker's stored Doom flag, Multiple Gaze's Doom
  // addition (131:0x99B55..0x99B61) and the target's Black Sleep (131:0x99EBD..0x99ECB).
  // Automatic damage bypasses the conventional rolls.
  // PROVENANCE[resolveDoom]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:24:46869aaa74c5681bd5b16068 | Reference docs/DOS reconstructed/combat.c@span:8:36444bb08a835ae8f530a9dd | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
  // ENGINE-CLAIM[resolveDoom]
  if(defender->battle.Combat_Effects&BUE_BLACK_SLEEP)flags|=ATT_DOOM_DAMAGE;   // 131:0x99EBD..0x99ECB
  call.attack_flags=flags;
  // A call that aborts on its strength reaches none of the touch rolls below.
  // PROVENANCE[resolveRangedTouchAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5 | Reference docs/DOS reconstructed/combat.c@span:23:6cf4a91992e0810411cb9510
  // ENGINE-CLAIM[resolveRangedTouchAdmission]
  if(strength<=0){call.exit=ATTACK_EXIT_STRENGTH;return call;}                 // 131:0x99ED4
  int defense=ROUTINE_CALL(trace,Battle_Unit_Defense_Special,defender,type,immunities,flags,
    realm,trace);
  trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_BU_ProcessAttack_0x99EEC);
  if(flags&ATT_ELDRITCH_WEAPON)call.defender_to_block--;                       // 131:0x99EF6
  if(ROUTINE_CALL(trace,Battle_Unit_In_City_Wall_Box,to)
      &&!ROUTINE_CALL(trace,Battle_Unit_In_City_Wall_Box,at)
      &&defender->battlefield.walled){                                         // 131:0x99EFA..0x99F1A
    if(click_cell_has_city_wall(ctx,defender,to,trace)){
      defense+=3;
      trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_BU_ProcessAttack_0x99F49);
    }else{
      defense+=1;
      trace_value(trace,QUANTITY_DEFENSE,defense,PORT_SITE_BU_ProcessAttack_0x99F4F);
    }
  }
  call.defense_special=defense;
  if(!(da&USA_IMMUNITY_MAGIC)){                                                // 131:0x99F67..0x99F6D
    if((flags&ATT_DISPEL_EVIL)&&(defender->battle.race==rt_Chaos||defender->battle.race==rt_Death))
      call.dispel_evil=attack_roll(defender,
        -4-((defender->unit.mutations&UM_UNDEAD)?5:0),sbr_Life,DMG_IRREVERSIBLE,
        ATTACK_ROLL_DISPEL_EVIL,trace);
    if((flags&ATT_STONING_TOUCH)&&!(da&USA_IMMUNITY_STONING))
      call.stoning_touch=attack_roll(defender,
        -spec-((channel&ATT_STONING_TOUCH)?1:0),sbr_Nature,DMG_IRREVERSIBLE,
        ATTACK_ROLL_STONING_TOUCH,trace);
    if((flags&ATT_DEATH_TOUCH)&&!(da&USA_IMMUNITY_DEATH))
      call.death_touch=attack_roll(defender,-spec-((channel&ATT_DEATH_TOUCH)?3:0),sbr_Death,
        DMG_REGULAR,ATTACK_ROLL_DEATH_TOUCH,trace);
    // The margin Combat_Resistance_Check returns is undeath damage (131:0x9A188..0x9A196).
    if((flags&ATT_LIFE_STEAL)&&!(da&USA_IMMUNITY_DEATH))
      call.life_steal=attack_roll(defender,-spec,sbr_Death,DMG_UNDEATH,ATTACK_ROLL_LIFE_STEAL,
        trace);
    if(flags&ATT_DESTRUCTION)
      call.destruction=attack_roll(defender,0,sbr_Chaos,DMG_IRREVERSIBLE,ATTACK_ROLL_DESTRUCTION,
        trace);
  }
  call.conventional_kind=((attacker->battle.Abilities&UA_CREATE_UNDEAD)
    &&!(da&USA_CREATE_UNDEAD_BLOCK_131))?DMG_UNDEATH:DMG_REGULAR;
  // Automatic damage supplies the attack strength, halved where the channel's own flag is set,
  // per Figs iteration, and skips the attack and defense rolls (131:0x9A1E6): attack_build
  // (native/frontier_steps.c) books it without rolling.
  // PROVENANCE[specialDoomDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34
  // ENGINE-CLAIM[specialDoomDamage]
  call.automatic_damage=(flags&ATT_AUTOMATIC_DAMAGE)
    ?((channel&ATT_AUTOMATIC_DAMAGE)?strength/2:strength):-1;                  // 131:0x9A1E6..0x9A1FE
  call.invulnerability=!!(dench&UE_INVULNERABILITY);
  // Blur (131:0x9A223..0x9A284): the defender's side slot of the combat enchantments. The side
  // test reads the defender's controller_idx (131:0x9A223, es:[bx+0x35]).
  int controller=defender->battle.controller_idx;
  int blur=(controller==defender->dgroup._combat_attacker_player
      &&defender->combat_enchantments.CE[0x1C]>0)
    ||(controller==defender->dgroup._combat_defender_player
      &&defender->combat_enchantments.CE[0x1D]>0);
  call.blur=blur&&!(da&USA_IMMUNITY_ILLUSION);
  if((attacker->battle.attack_attributes&ATT_POISON)&&!(da&USA_IMMUNITY_POISON)){ // 131:0x9A2D8..0x9A303
    call.poison=attack_roll(defender,0,sbr_NONE,call.conventional_kind,ATTACK_ROLL_POISON,trace);
    call.poison_strength=attacker->battle.Poison_Strength;
  }
  return call;
}

// BU_CauseFear (combat.c:2800; 131:0x9BB63..0x9BC0E) up to its per-figure roll, which books no
// damage kind.
static CauseFear BU_CauseFear(const NativeUnit *source,const NativeUnit *target,Trace *trace){
  CauseFear fear={0};
  fear.fears=!!((source->battle.Attribs_2&USA2_CAUSE_FEAR)
    ||(merged_enchantments(source)&UE_CLOAK_OF_FEAR));
  if(fear.fears&&!(target->battle.Attribs_1&USA_IMMUNITY_DEATH))
    fear.roll=resistance_roll(target,0,sbr_Death,0,trace);
  return fear;
}

// Check_Wall_Of_Fire_Attack (combat.c:3198; 131:0x9EDB1..0x9EE6C) of the attacker on `from`
// targeting `target`: its Fireball call, or none where the routine returns first.
static SpellCall Check_Wall_Of_Fire_Attack(const NativeUnit *attacker,Square from,
                                           Square target,Trace *trace){
  if(attacker->battlefield.wall_of_fire<=0)return (SpellCall){0};
  if(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT|MV_MERGING))return (SpellCall){0};
  if(ROUTINE_CALL(trace,Battle_Unit_In_City_Wall_Box,from))return (SpellCall){0}; // 131:0x9EE08
  if(target.cgx<CITY_WALL_BOX_CGX_FIRST||target.cgx>CITY_WALL_BOX_CGX_LAST
     ||target.cgy<CITY_WALL_BOX_CGY_FIRST||target.cgy>CITY_WALL_BOX_CGY_LAST)
    return (SpellCall){0};                                                     // 131:0x9EE10..0x9EE5E
  // Past its square and movement gates, the routine's Fireball call (131:0x9EE6C), which its
  // BU_ApplyDamage applies at once (plan_run, native/plan.c).
  // PROVENANCE[resolveWallOfFire]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:37:ff5177e395c761172603e836
  // ENGINE-CLAIM[resolveWallOfFire]
  return ROUTINE_CALL(trace,Apply_Battle_Unit_Damage_From_Spell,attacker,
    MOM_WALL_OF_FIRE_STRENGTH,trace);                                          // 131:0x9EE6C
}

// BU_AttackTarget's MoM 1.31 Haste repeat gate on a ranged exchange (combat.c:4309-4333,
// 131:0x9935C..0x993F3): whether the second BU_ProcessAttack call (131:0x9944B) is made. The magic
// test reads battle unit 3's ranged_type, the index the damage loop leaves (131:0x9936C), which is
// taken as not magic (CLAUDE.md, Rulings), so the attacker's Caster bits choose the mana branch
// (131:0x99389) and the rest the ammunition branch. The first volley's call reads neither field,
// so the gate reads the records as the click finds them. Its stores, mana -= 3
// (131:0x993BF..0x993D4) and --ammo (131:0x99405..0x9941A), are not made: nothing in the click
// reads either field again.
// PROVENANCE[runRangedHasteGate]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:33:ead97363c25b6d39330c2697 | Reference docs/DOS reconstructed/combat.c@span:15:4b623766b55c680f54ba5c36
// ENGINE-CLAIM[runRangedHasteGate]
static int haste_ranged_repeat(const NativeUnit *unit){
  return (unit->battle.Attribs_1&USA_CASTER_MASK)?((unit->battle.mana&255)>MOM_HASTE_MANA_FLOOR)
    :(unit->battle.ammo>1);
}
// One side's record at the click (REC_WORDS) and the tests BU_AttackTarget makes on it:
// First Strike (131:0x9969A), Negate
// First Strike (131:0x996B3), Haste (131:0x9935C, 0x9996C), Black Sleep (131:0x9975E) and the
// ranged Haste repeat's gate.
static AttackSide attack_side(const NativeUnit *unit,int ranged_attacker){
  AttackSide side={.record={
    [REC_DAMAGE+DMG_REGULAR]=unit->battle.damage[DMG_REGULAR],
    [REC_DAMAGE+DMG_UNDEATH]=unit->battle.damage[DMG_UNDEATH],
    [REC_DAMAGE+DMG_IRREVERSIBLE]=unit->battle.damage[DMG_IRREVERSIBLE],
    [REC_FRONT_FIGURE_DAMAGE]=unit->battle.front_figure_damage,
    [REC_CUR_FIGURES]=unit->battle.Cur_Figures,[REC_EXTRA_HITS]=unit->battle.Extra_Hits,
    [REC_HITS]=unit->battle.hits}};
  side.max_figures=unit->battle.Max_Figures;
  side.first_strike=!!(unit->battle.attack_attributes&ATT_FIRST_STRIKE);
  side.negate_first_strike=!!(unit->battle.Abilities&UA_NEGATE_FIRST_STRIKE);
  side.haste=!!(unit->battle.Combat_Effects&BUE_HASTE);
  side.black_sleep=!!(unit->battle.Combat_Effects&BUE_BLACK_SLEEP);
  side.haste_ranged_repeat=ranged_attacker&&side.haste&&haste_ranged_repeat(unit);
  return side;
}

// BU_AttackTarget's distinct BU_ProcessAttack calls, in its order (SLOT_*, DOS_NATIVE_ATTACK_SLOTS):
// the calling side, the attack mode and the counterattack flag. A Haste repeat or First Strike
// call repeats its slot's call.
static const struct { int source,mode,counterattack; } ATTACK_SLOTS[ATTACK_SLOT_COUNT]={
  {0,am_Ranged,0},              // 131:0x99329, Haste 0x9944B
  {0,am_ThrownOrBreath,0},      // 131:0x994CA, Haste 0x99540
  {1,am_ThrownOrBreath,1},      // 131:0x99635
  {0,am_Melee,0},               // First Strike 131:0x9972A, 0x99939, Haste 0x9999D
  {1,am_Melee,1},               // 131:0x99823, Haste 0x99876
};
// AttackTarget holds each side, the calls made by slot, the Wall of Fire call and the Cause Fear
// check: 1.31 calls BU_CauseFear(attacker, defender) at each of its sites (131:0x996CA, 0x997FB,
// 0x998D6).
static void attack_target_call(const NativeContext *ctx,const NativeUnit *const unit[2],
                               const Square square[2],AttackTarget *t,int slot,Trace *trace){
  int s=ATTACK_SLOTS[slot].source;
  t->made[slot]=1;
  trace_entry(trace,TRACE_SLOT,slot,0,-1);
  t->call[slot]=ROUTINE_CALL(trace,BU_ProcessAttack,ctx,unit[s],unit[1-s],
    ATTACK_SLOTS[slot].mode,ATTACK_SLOTS[slot].counterattack,square[s],square[1-s],trace);
}
// BU_AttackTarget (combat.c:4454) for the admitted click of `a` on `b`, its calls traced into
// `trace`. Its tests on the click are published in the admission's query flags. Returns 1 where
// its ranged gate refuses the attack, else 0 with the calls stated.
static int BU_AttackTarget(const NativeContext *ctx,const NativeUnit *a,const NativeUnit *b,
                           ClickAdmission *admission,AttackTarget *t,Trace *trace){
  *t=(AttackTarget){0};
  const NativeUnit *const unit[2]={a,b};
  CombatClick *click=&admission->click;
  // BU_AttackTarget asks Check_Attack_Ranged on every call (131:0x992CF), and tests it on a
  // ranged exchange alone.
  // PROVENANCE[runRangedVisibilityQuery]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:26:72717cca0c3846faba62d5b3
  // ENGINE-CLAIM[runRangedVisibilityQuery]
  int ranged_check=ROUTINE_CALL(trace,Check_Attack_Ranged,a,b,admission->square[0],
    admission->square[1],trace);                                               // 131:0x992CF
  // The ranged arm makes its am_Ranged call and returns before the melee and counterattack
  // dispatch (131:0x99329, 0x9944B, 0x9946E).
  // PROVENANCE[resolveRangedDispatch]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:ace0fbea26a904a3f39c8312 | Reference docs/DOS reconstructed/combat.c@span:14:dba9c213a1a9a62685dcf36b
  // ENGINE-CLAIM[resolveRangedDispatch]
  if(click->ranged){                                                           // 131:0x992D9
    if(a->battle.ranged<=0||ranged_check!=CHECK_RANGED_VISIBLE){               // 131:0x992EF, 0x992F9
      click->query_flags|=QUERY_RANGED_GATE;return 1;
    }
    attack_target_call(ctx,unit,admission->square,t,SLOT_A_RANGED,trace);
  }else{
    if(a->battle.ranged_type>=RAT_THROWN)                                      // 131:0x99499
      attack_target_call(ctx,unit,admission->square,t,SLOT_A_SHARED,trace);
    if(!(b->battle.Combat_Effects&BUE_BLACK_SLEEP)
       &&b->battle.ranged_type>=RAT_STONING_GAZE)                              // 131:0x99574..0x99592
      attack_target_call(ctx,unit,admission->square,t,SLOT_B_SHARED,trace);
    t->wall_of_fire=ROUTINE_CALL(trace,Check_Wall_Of_Fire_Attack,a,admission->square[0],
      click->target,trace);                                                    // 131:0x99670
    if(t->wall_of_fire.called)click->query_flags|=QUERY_WALL_OF_FIRE;
    // Ordinary melee is dispatched without a melee-strength gate; the counterattack block is gated
    // on the defender's Black Sleep, and each call on its own figures (131:0x99A89).
    // BU_ProcessAttack's strength abort ends only that call.
    // PROVENANCE[resolveMeleeAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
    // ENGINE-CLAIM[resolveMeleeAdmission]
    attack_target_call(ctx,unit,admission->square,t,SLOT_A_MELEE,trace);
    // The counterattack block runs only for a defender not in Black Sleep (combat.c:4755).
    // The target's Black Sleep also adds Doom to each call on it (BU_ProcessAttack, 131:0x99EBD).
    // PROVENANCE[resolveBlackSleep]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0
    // ENGINE-CLAIM[resolveBlackSleep]
    if(!(b->battle.Combat_Effects&BUE_BLACK_SLEEP))                            // 131:0x9975E
      attack_target_call(ctx,unit,admission->square,t,SLOT_B_MELEE,trace);
    // The First Strike, ordinary melee and counterattack each call BU_CauseFear(attacker,
    // defender): the failed defender figures reduce the attacker's melee count too, so the
    // attacker's Death Immunity cannot prevent that self-fear, and the defender is never the
    // source of Fear.
    // PROVENANCE[resolveFearDirections]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071 | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8
    // ENGINE-CLAIM[resolveFearDirections]
    t->fear=ROUTINE_CALL(trace,BU_CauseFear,a,b,trace);
  }
  for(int side=0;side<2;side++)
    t->side[side]=attack_side(unit[side],side==0&&click->ranged);
  return 0;
}
