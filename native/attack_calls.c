// Attack calls: BU_AttackTarget for the admitted click, its BU_ProcessAttack calls, its Fear and
// Wall of Fire continuations and the record tests it makes, each ported up to its rolls: each
// call states what its rolls are made with, and the plan (native/plan.c) takes their exact
// distributions. The functions here carry the routines' names. The structs the calls
// are stated in (ResistanceRoll, SpellCall, AttackCall, CauseFear, AttackSide, AttackTarget) and
// their early returns (ATTACK_EXIT_*, SPELL_EXIT_*) are declared in Calculator/dos_abi.js
// (DOS_NATIVE_CLICK_STRUCTS); Calculator/dos_card.js decodes the card's (dosNativeCardClick).
// Part of the engine module; included by native/engine.c, not compiled alone.

// Battle_Unit_Attack_Magic_Realm (combat.c:2950; 131:0x9A7A9..0x9A848). Key 0 is the melee
// channel, which takes the realm from the race. CoM 1 makes Ice Bolt Sorcery.
static int Battle_Unit_Attack_Magic_Realm(int type,int race){
  ROUTINE();
  if(type==RAT_MELEE_CHANNEL)return race<RACE_FIRST_FANTASTIC?sbr_NONE
    :race==RACE_FIRST_FANTASTIC?sbr_Arcane:race-RACE_REALM_BIAS;
  switch(type){
    case RAT_ROCK:case RAT_CANNON:case RAT_BOW:case RAT_SLING:case RAT_UNKNOWN:case RAT_THROWN:
      return sbr_NONE;
    case RAT_LIGHTNING:case RAT_FIREBALL:case RAT_DEATH_BOLT:case RAT_DROW:case RAT_FIRE_BREATH:
    case RAT_LIGHTNING_BREATH:case RAT_MULTIPLE_GAZE:return sbr_Chaos;
    case RAT_SORCERY:return sbr_Sorcery;
#if BUILD == COM1
    // CoM 1's Ice Bolt stub jumps to Sorcery's (com1:0x9A82F..0x9A830).
    case RAT_ICE_BOLT:return sbr_Sorcery;
    case RAT_PRIEST_SHAMAN:case RAT_SPRITE:case RAT_NATURE_BOLT:
    case RAT_STONING_GAZE:return sbr_Nature;
#else
    case RAT_ICE_BOLT:case RAT_PRIEST_SHAMAN:case RAT_SPRITE:case RAT_NATURE_BOLT:
    case RAT_STONING_GAZE:return sbr_Nature;
#endif
    case RAT_DEATH_GAZE:return sbr_Death;
    default:return sbr_NONE;
  }
}
// Battle_Unit_Attack_Immunities (combat.c:2661; 131:0x99157..0x9928B).
static int Battle_Unit_Attack_Immunities(const NativeUnit *attacker,int mode){
  ROUTINE();
  int type=attacker->battle.ranged_type,immunities=0;
  if(attacker->battle.attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
  if(mode>am_Melee){
    if(attacker->battle.ranged_attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
    if(RAT_CLASS(type)==RAT_CLASS_MISSILE)immunities|=USA_IMMUNITY_MISSILES;
    if(type==RAT_FIRE_BREATH)immunities|=USA_IMMUNITY_FIRE;
    if(RAT_CLASS(type)==RAT_CLASS_MAGIC)immunities|=USA_IMMUNITY_MAGIC;
#if BUILD == MOM131
    // 1.31 divides the type by ten again, so RAT_CLASS(type)==RAT_THROWN never holds
    // (131:0x99218, 0x99235).
    int weapon_class=RAT_CLASS(type)<RAT_CLASS_MAGIC||RAT_CLASS(type)==RAT_THROWN;
#elif BUILD == CP160 || BUILD == COM1
    // CP 1.60 and CoM 1 test the type itself for Thrown (160:0x9922C..0x99235  com1:=).
    int weapon_class=RAT_CLASS(type)<RAT_CLASS_MAGIC||type==RAT_THROWN;
#endif
    if(weapon_class&&attacker->battle.Weapon_Plus1==0)immunities|=USA_IMMUNITY_WEAPON;
  }else{
    if(attacker->battle.Weapon_Plus1==0)immunities|=USA_IMMUNITY_WEAPON;
    if(attacker->battle.melee_attack_attributes&ATT_ILLUSIONARY)immunities|=USA_IMMUNITY_ILLUSION;
  }
  return immunities;
}
// The cause of Battle_Unit_Defense_Special's full override for the immunity bits `matched` its mask
// test matched. Battle_Unit_Attack_Immunities sets at most one of Missiles, Fire and Magic for one
// attack type (131:0x9919A..0x991F6), beside Weapon; Weapon alone is overridden by Weapon
// Immunity's own branch.
static int immunity_cause(int matched){
  switch(matched&~USA_IMMUNITY_WEAPON){
    case 0:return CAUSE_WEAPON_IMMUNITY_FLOOR;
    case USA_IMMUNITY_MISSILES:return CAUSE_MISSILE_IMMUNITY_DEFENSE;
    case USA_IMMUNITY_FIRE:return CAUSE_FIRE_IMMUNITY_DEFENSE;
    case USA_IMMUNITY_MAGIC:return CAUSE_MAGIC_IMMUNITY_DEFENSE;
    default:HALT("Battle_Unit_Defense_Special: the immunity mask matched no one known immunity.");
  }
}
// Battle_Unit_Defense_Special (combat.c:3084; 131:0x9A592..0x9A79D). Each value its `defense`
// local takes after the stored one is traced as a term with its cause (TRACE_TERM). The routine
// sets its override selector in several branches, the last one taken deciding; `special_cause`
// carries the cause of the branch that set it, for the value the override returns.
static int Battle_Unit_Defense_Special(const NativeUnit *defender,int type,int immunities,
                                       int flags,int realm){
  ROUTINE();
  int attribs=defender->battle.Attribs_1;
  uint32_t ench=merged_enchantments(defender);
  int defense=defender->battle.defense,special=DEF_SPECIAL_NONE,special_cause=0;
  TRACE_VALUE("defense",defense,0x9A5F2);
  if(immunities&attribs&USA_IMMUNITY_ILLUSION)immunities^=USA_IMMUNITY_ILLUSION;
  if(immunities&USA_IMMUNITY_ILLUSION){
    TRACE_TERM("defense",0,CAUSE_ILLUSION_DEFENSE,0x9A62F);
    return 0;
  }
  if((defender->battle.Abilities&UA_LARGE_SHIELD)&&type!=RAT_MELEE_CHANNEL){
#if BUILD == COM1
    defense+=COM1_LARGE_SHIELD_DEFENSE;
#else
    defense+=MOM_LARGE_SHIELD_DEFENSE;
#endif
    TRACE_TERM("defense",defense,CAUSE_LARGE_SHIELD,0x9A64F);
  }
#if BUILD == MOM131
  // 1.31 tests the whole mask word first and Weapon Immunity second, which then wins.
  if((attribs&immunities)&&type!=RAT_MELEE_CHANNEL){                           // 131:0x9A652..0x9A66C
    special=DEF_SPECIAL_FULL;                                                  // 131:0x9A66E
    special_cause=immunity_cause(attribs&immunities);
  }
  if(immunities&attribs&USA_IMMUNITY_WEAPON){
    special=DEF_SPECIAL_WEAPON_IMMUNITY;                                       // 131:0x9A68C
    special_cause=CAUSE_WEAPON_IMMUNITY_FLOOR;
  }
#elif BUILD == CP160 || BUILD == COM1
  // CP 1.60 and CoM 1 test Weapon Immunity first and the mask second, as a byte, which puts
  // Weapon Immunity (0x0100) out of its reach (160:0x9A65F..0x9A68C  com1:=).
  if(immunities&attribs&USA_IMMUNITY_WEAPON){
    special=DEF_SPECIAL_WEAPON_IMMUNITY;                                       // 160:0x9A66B
    special_cause=CAUSE_WEAPON_IMMUNITY_FLOOR;
  }
  if((uint8_t)(attribs&immunities)&&type!=RAT_MELEE_CHANNEL){                  // 160:0x9A67D..0x9A68A
    special=DEF_SPECIAL_FULL;                                                  // 160:0x9A68C
    special_cause=immunity_cause(attribs&immunities);
  }
#endif
#if BUILD == COM1
  // CoM 1's Magic Immunity also spares the two breaths (com1:0x9A6A5..0x9A6AF).
  int magic_override=type!=RAT_LIGHTNING_BREATH&&type!=RAT_FIRE_BREATH;
#else
  int magic_override=1;
#endif
  if((attribs&USA_IMMUNITY_MAGIC)&&realm>sbr_NONE&&type!=RAT_MELEE_CHANNEL&&magic_override){
    special=DEF_SPECIAL_FULL;                                                  // 131:0x9A6B2
    special_cause=CAUSE_MAGIC_IMMUNITY_DEFENSE;
  }
  if(realm==sbr_Chaos||realm==sbr_Death){
#if BUILD == COM1
    // CoM 1's Bless needs a ranged type above 39, which excludes melee and every missile and
    // magic ranged type (com1:0x9A6D3..0x9A6D7); its Righteousness block is a NOP field
    // (com1:0x9A6DC..0x9A732).
    if((ench&UE_BLESS)&&type>RAT_MAGIC_LAST_EXCL-1){
      defense+=COM1_BLESS_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_BLESS,0x9A6D9);
    }
#else
    if(ench&UE_BLESS){
      defense+=MOM_BLESS_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_BLESS,0x9A6D3);
    }
#endif
#if BUILD == MOM131
    // 1.31 reads the persistent and the battle record's enchantments (131:0x9A6D6..0x9A720).
    uint32_t righteousness=defender->unit.enchantments|defender->battle.enchantments;
#elif BUILD == CP160
    // CP 1.60 tests the merged set, item enchantments included (160:0x9A6D6..0x9A6DE).
    uint32_t righteousness=ench;
#endif
#if BUILD == MOM131 || BUILD == CP160
    if(righteousness&UE_RIGHTEOUSNESS){
      if(type!=RAT_MELEE_CHANNEL){
        special=DEF_SPECIAL_FULL;                                              // 131:0x9A728
        special_cause=CAUSE_RIGHTEOUSNESS_DEFENSE;
      }
    }
#endif
  }
#if BUILD == COM1
  // CoM 1 makes Elemental Armor and Resist Elements independent, for every type other than Thrown
  // from 30 up, whatever the realm (com1:0x9A733..0x9A766).
  if(type!=RAT_THROWN&&type>=RAT_MAGIC_FIRST){                                 // com1:0x9A733..0x9A73D
    if(ench&UE_ELEMENTAL_ARMOR){
      defense+=COM1_ELEMENTAL_ARMOR_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_ELEMENTAL_ARMOR,0x9A750);
    }
    if(ench&UE_RESIST_ELEMENTS){
      defense+=COM1_RESIST_ELEMENTS_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_RESIST_ELEMENTS,0x9A766);
    }
  }
#else
  if((realm==sbr_Chaos||realm==sbr_Nature)&&type!=RAT_MELEE_CHANNEL){
    if(ench&UE_ELEMENTAL_ARMOR){
      defense+=MOM_ELEMENTAL_ARMOR_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_ELEMENTAL_ARMOR,0x9A750);
    }else if(ench&UE_RESIST_ELEMENTS){
      defense+=MOM_RESIST_ELEMENTS_DEFENSE;
      TRACE_TERM("defense",defense,CAUSE_RESIST_ELEMENTS,0x9A766);
    }
  }
#endif
  if(flags&ATT_ARMOR_PIERCING){
    defense/=2;
    TRACE_TERM("defense",defense,CAUSE_ARMOR_PIERCING,0x9A770);
  }
#if BUILD == COM1
  // CoM 1's Weapon Immunity adds 8 (com1:0x9A77F..0x9A783), and its full override is 100
  // (com1:0x9A78D).
  if(special==DEF_SPECIAL_WEAPON_IMMUNITY){
    defense+=COM1_WEAPON_IMMUNITY_BONUS;
    TRACE_TERM("defense",defense,CAUSE_WEAPON_IMMUNITY_DEFENSE,0x9A77F);
  }
  if(special==DEF_SPECIAL_FULL){
    TRACE_TERM("defense",COM1_DEFENSE_SPECIAL_VALUE,special_cause,0x9A78D);
    return COM1_DEFENSE_SPECIAL_VALUE;
  }
#else
  if(special==DEF_SPECIAL_WEAPON_IMMUNITY&&defense<MOM_WEAPON_IMMUNITY_FLOOR){
    defense=MOM_WEAPON_IMMUNITY_FLOOR;
    TRACE_TERM("defense",defense,special_cause,0x9A784);
  }
  if(special==DEF_SPECIAL_FULL){
    TRACE_TERM("defense",MOM_DEFENSE_SPECIAL_VALUE,special_cause,0x9A78D);
    return MOM_DEFENSE_SPECIAL_VALUE;
  }
#endif
  return defense;
}
// One resistance roll a call reaches: its save modifier, the realm it asks, the target's
// effective resistance, and the damage kind a failure books.
static ResistanceRoll resistance_roll(const NativeUnit *target,int modifier,int realm,int kind){
  return (ResistanceRoll){.reached=1,.save_modifier=modifier,.magic_realm=realm,
    .resistance=(int)Combat_Effective_Resistance_Record(&target->battle,&target->unit,
      &target->hero,realm),.damage_kind=kind};
}

// The riders whose histograms each resistance roll's outcome is booked in (CARD_RIDER_* bits), by
// roll (ATTACK_ROLL_*): each in its own, Life Steal's drain with the healing it gives its source
// (card_rider_heal, native/card_sink.c). The roll's trace tag (attack_roll), the call's riders
// (plan_phase, native/plan.c), the strike builds' captures (native/frontier_steps.c) and the
// card's tallies (native/card_sink.c) read it.
static const uint32_t ATTACK_ROLL_RIDERS[ATTACK_ROLL_COUNT]={
  [ATTACK_ROLL_STONING_GAZE]=1u<<CARD_RIDER_STONING_GAZE,
  [ATTACK_ROLL_DEATH_GAZE]=1u<<CARD_RIDER_DEATH_GAZE,
  [ATTACK_ROLL_DISPEL_EVIL]=1u<<CARD_RIDER_DISPEL_EVIL,
  [ATTACK_ROLL_STONING_TOUCH]=1u<<CARD_RIDER_STONING_TOUCH,
  [ATTACK_ROLL_DEATH_TOUCH]=1u<<CARD_RIDER_DEATH_TOUCH,
  [ATTACK_ROLL_LIFE_STEAL]=1u<<CARD_RIDER_LIFE_STEAL|1u<<CARD_RIDER_LIFE_STEAL_HEAL,
  [ATTACK_ROLL_DESTRUCTION]=1u<<CARD_RIDER_DESTRUCTION,
  [ATTACK_ROLL_POISON]=1u<<CARD_RIDER_POISON,
};
// The rider a roll booked in one rider is captured as (CARD_RIDER_*); halts on any other roll.
static int attack_roll_rider(int roll){
  uint32_t riders=ATTACK_ROLL_RIDERS[roll];
  if(riders==0||(riders&(riders-1)))HALT("attack_roll_rider: the roll is not booked in exactly one rider.");
  return __builtin_ctz(riders);
}

// A resistance roll BU_ProcessAttack makes, its query tagged in the trace (TRACE_ROLL) with the
// roll, ATTACK_ROLL_*, and its riders (ATTACK_ROLL_RIDERS). The card attributes the query's chain
// from the tag (dosNativeClickChains, Calculator/dos_card.js). BU_ProcessAttack traces each part of
// a nonzero save modifier, as the running modifier, before the query (TRACE_TERM "save_modifier").
static ResistanceRoll attack_roll(const NativeUnit *target,int modifier,int realm,int kind,
                                  int roll){
  trace_tag(TRACE_ROLL,roll,ATTACK_ROLL_RIDERS[roll]);
  return resistance_roll(target,modifier,realm,kind);
}

// Apply_Battle_Unit_Damage_From_Spell (combat.c:3167) casting Fireball (its SPELLDAT record,
// SPELL_FIREBALL), with the caller's strength override; 0 keeps the record's strength. Up to its
// rolls: its early return, and otherwise its strength, flags, the defense and To Block of the
// target's rolls, whether its damage is automatic, and Invulnerability's 2 after each defense
// roll. Its damage is booked as regular damage (131:0x8737B..0x87381).
static SpellCall Apply_Battle_Unit_Damage_From_Spell(const NativeUnit *target,
                                                     int strength_override){
  ROUTINE();
  SpellCall call={.called=1,.damage_kind=DMG_REGULAR};
  int realm=spell_field(SPELL_FIREBALL,SPELL_FIELD_MAGIC_REALM);
  uint32_t ench=merged_enchantments(target);
  if((ench&UE_RIGHTEOUSNESS)&&(realm==sbr_Chaos||realm==sbr_Death)){         // 131:0x870D4..0x870FE
    call.exit=SPELL_EXIT_RIGHTEOUSNESS;return call;
  }
  if(target->battle.Attribs_1&USA_IMMUNITY_MAGIC){                            // 131:0x87113
    call.exit=SPELL_EXIT_MAGIC_IMMUNITY;return call;
  }
  int flags=spell_field(SPELL_FIREBALL,SPELL_FIELD_ATTRIBUTES);
  call.to_block=target->battle.toblock;                                       // 131:0x87144..0x87156
  if(flags&ATT_ELDRITCH_WEAPON)call.to_block--;                                // 131:0x8715E
  call.attack_strength=strength_override>0?strength_override
    :spell_field(SPELL_FIREBALL,SPELL_FIELD_STRENGTH);                        // 131:0x8717E
#if BUILD == COM1
  const int spell_type=SPELL_DAMAGE_RANGED_TYPE_COM1;                          // com1:0x871B6
#else
  const int spell_type=SPELL_DAMAGE_RANGED_TYPE_MOM;
#endif
  call.defense=Battle_Unit_Defense_Special(target,spell_type,
    spell_field(SPELL_FIREBALL,SPELL_FIELD_IMMUNITIES),flags,realm);           // 131:0x871BB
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
static AttackCall BU_ProcessAttack(const ClickBattle *bt,const NativeUnit *attacker,
                                   const NativeUnit *defender,int mode,int counter,
                                   Square at,Square to){
  ROUTINE();
  AttackCall call={.attack_mode=mode,.counterattack_flag=counter};
#if BUILD == COM1
  // CoM 1's marker of a call whose automatic damage is full strength (com1:0x999EC).
  int marker=0;
#endif
  if(attacker->battle.Cur_Figures<=0){call.exit=ATTACK_EXIT_FIGURES;return call;} // 131:0x99A89
  int type=attacker->battle.ranged_type,flags=attacker->battle.attack_attributes;
  int channel,strength,realm;
  int tohit=attacker->battle.tohit,block=defender->battle.toblock;
  int immunities=Battle_Unit_Attack_Immunities(attacker,mode);
  // Every call other than melee merges the ranged channel's attributes into its flags, a gaze
  // call's included (131:0x99ACA..0x99AE7).
  // PROVENANCE[phaseGazeRangedFlags]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:07ba7e21f174e7e6ad95ee8b
  // ENGINE-CLAIM[phaseGazeRangedFlags]
  if(mode>am_Melee){                                                           // 131:0x99ACA
    channel=attacker->battle.ranged_attack_attributes;flags|=channel;
    strength=attacker->battle.ranged;
    realm=Battle_Unit_Attack_Magic_Realm(type,attacker->battle.race);
    if(type==RAT_LIGHTNING_BREATH)flags|=ATT_ARMOR_PIERCING;
    if(type==RAT_MULTIPLE_GAZE){
      flags|=ATT_DOOM_DAMAGE;
#if BUILD == COM1
      marker|=COM1_ATTACK_MARKER_FULL;                                         // com1:0x99B37
#endif
    }
#if BUILD == CP160 || BUILD == COM1
    // CP 1.60 and CoM 1 add the ranged To Hit bonus on every call other than melee
    // (160:0x99B71..0x99B76, com1:0x99B49..0x99B4E).
    tohit+=attacker->battle.ranged_tohit;
#endif
#if BUILD == COM1
    // A hero skips the mode gate and the distance penalty (com1:0x99B64..0x99B77).
    int ranged_gate=attacker->unit.Hero_Slot<=HERO_SLOT_NONE;
#else
    int ranged_gate=1;
#endif
    if(ranged_gate&&mode==am_Ranged){
      if(!Battle_Unit_Has_Ranged_Attack(type))strength=0;                      // 131:0x99BE1
      else{
#if BUILD == MOM131
        // 1.31 adds it on a ranged call alone (131:0x99B82..0x99B87).
        tohit+=attacker->battle.ranged_tohit;
#endif
        if(RAT_CLASS(type)!=RAT_CLASS_MAGIC){
#if BUILD == COM1
          int penalty=Range_To_Battle_Unit(at,to)/COM1_RANGED_DISTANCE_DIVISOR;   // com1:0x99BB0
#else
          int penalty=Range_To_Battle_Unit(at,to)/MOM_RANGED_DISTANCE_DIVISOR;
#endif
          if((attacker->battle.Abilities&UA_LONG_RANGE)&&penalty>0)
            penalty=LONG_RANGE_DISTANCE_PENALTY;
          tohit-=penalty;
        }
      }
    }
  }else{
    channel=attacker->battle.melee_attack_attributes;flags|=channel;
#if BUILD == COM1
    // The near helper com1:0x9AC1B gives a hero mana on a call with SpFx; no CoM 1 hero is
    // prepared (DOS_SUPPORT_TABLES, Calculator/dos_translate.js).
    if(attacker->unit.Hero_Slot>HERO_SLOT_NONE&&attacker->unit.owner_idx>PLAYER_NONE)
      NOT_PORTED("BU_ProcessAttack's CoM 1 hero mana helper (com1:0x9AC1B..0x9AC8E)");
#endif
    strength=attacker->battle.melee;
#if BUILD == MOM131
    tohit+=attacker->battle.melee_tohit-block;                                 // 131:0x99C21..0x99C41
#elif BUILD == CP160
    // CP 1.60 loads the defender's To Block and discards it (160:0x99C34..0x99C3B).
    tohit+=attacker->battle.melee_tohit;
#elif BUILD == COM1
    tohit+=attacker->battle.melee_tohit;                                       // com1:0x99C0A..0x99C11
    // Blood Lust, on the battle or the persistent record, doubles the melee strength against a
    // defender whose race is below the first Fantastic race (com1:0x99C28..0x99C55).
    if(((attacker->battle.enchantments&UE_BLOOD_LUST)||(attacker->unit.enchantments&UE_BLOOD_LUST))
        &&defender->battle.race<RACE_FIRST_FANTASTIC)strength<<=1;            // com1:0x99C55
#endif
    realm=Battle_Unit_Attack_Magic_Realm(RAT_MELEE_CHANNEL,
      attacker->battle.race);
    type=RAT_MELEE_CHANNEL;                                                    // 131:0x99C66
  }
  uint32_t dench=merged_enchantments(defender);
#if BUILD == MOM131 || BUILD == CP160
  if(((dench&UE_INVISIBILITY)||(defender->battle.Abilities&UA_INVISIBILITY))
      &&!(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION))tohit--;          // 131:0x99CC4
#endif
  // CoM 1's Invisibility To Hit penalty is a NOP field (com1:0x99C89..0x99CC6).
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
#if BUILD == MOM131
  int immolates=1;
  const int immolation_strength=MOM_IMMOLATION_STRENGTH;
#elif BUILD == CP160
  // CP 1.60 makes the Immolation call on a melee call alone (160:0x99D3D..0x99D41).
  int immolates=mode<=am_Melee;
  const int immolation_strength=MOM_IMMOLATION_STRENGTH;
#elif BUILD == COM1
  // CoM 1 makes it on a melee call alone, at strength 10 (com1:0x99D43..0x99D56); on any other
  // call its one Supernatural test is dead (com1:0x99D58..0x99D5D).
  int immolates=mode<=am_Melee;
  const int immolation_strength=COM1_IMMOLATION_STRENGTH;
#endif
  if(!(da&USA_IMMUNITY_MAGIC)){                                                // 131:0x99D3F..0x99D47
    if(immolates&&(attacker->battle.Attribs_2&USA2_IMMOLATION))
      call.immolation=Apply_Battle_Unit_Damage_From_Spell(defender,
        immolation_strength);                                                  // 131:0x99D5E..0x99D70
    if((type==RAT_STONING_GAZE||type==RAT_MULTIPLE_GAZE)&&!(da&USA_IMMUNITY_STONING)){
      TRACE_TERM("save_modifier",-spec,CAUSE_SPECIAL_VALUE,0x99D9E);
      call.stoning_gaze=attack_roll(defender,-spec,sbr_Nature,DMG_IRREVERSIBLE,
        ATTACK_ROLL_STONING_GAZE);
    }
    if((type==RAT_MULTIPLE_GAZE||type==RAT_DEATH_GAZE)&&!(da&USA_IMMUNITY_DEATH)){
      TRACE_TERM("save_modifier",-spec,CAUSE_SPECIAL_VALUE,0x99E3C);
      call.death_gaze=attack_roll(defender,-spec,sbr_Death,DMG_REGULAR,ATTACK_ROLL_DEATH_GAZE);
    }
  }
  // The call's automatic-damage flag holds the attacker's stored Doom flag, Multiple Gaze's Doom
  // addition (131:0x99B55..0x99B61) and the target's Black Sleep (131:0x99EBD..0x99ECB).
  // Automatic damage bypasses the conventional rolls.
  // PROVENANCE[resolveDoom]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:24:46869aaa74c5681bd5b16068 | Reference docs/DOS reconstructed/combat.c@span:8:36444bb08a835ae8f530a9dd | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
  // ENGINE-CLAIM[resolveDoom]
  if(defender->battle.Combat_Effects&BUE_BLACK_SLEEP){
    flags|=ATT_DOOM_DAMAGE;                                                    // 131:0x99EBD..0x99ECB
#if BUILD == COM1
    marker|=COM1_ATTACK_MARKER_FULL;                                           // com1:0x99EC9
#endif
  }
  call.attack_flags=flags;
  // A call that aborts on its strength reaches none of the touch rolls below.
  // PROVENANCE[resolveRangedTouchAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5 | Reference docs/DOS reconstructed/combat.c@span:23:6cf4a91992e0810411cb9510
  // ENGINE-CLAIM[resolveRangedTouchAdmission]
#if BUILD == MOM131
  if(strength<=0){call.exit=ATTACK_EXIT_STRENGTH;return call;}                 // 131:0x99ED4
#endif
  // CP 1.60 and CoM 1 jump over the abort (160:0x99ED2  com1:=), so a call of no strength goes
  // on to its rolls.
  int defense=Battle_Unit_Defense_Special(defender,type,immunities,flags,
    realm);
  TRACE_VALUE("defense",defense,0x99EEC);
  if(flags&ATT_ELDRITCH_WEAPON)call.defender_to_block--;                       // 131:0x99EF6
#if BUILD == MOM131
  if(Battle_Unit_In_City_Wall_Box(to)
      &&!Battle_Unit_In_City_Wall_Box(at)
      &&bt->battlefield->walled){                                              // 131:0x99EFA..0x99F1A
    if(Combat_Grid_Cell_Has_City_Wall(bt->battlefield,to)){
      defense+=3;
      TRACE_TERM("defense",defense,CAUSE_CITY_WALLS,0x99F49);
    }else{
      defense+=1;
      TRACE_TERM("defense",defense,CAUSE_CITY_WALLS_NO_INTACT_SEGMENT,0x99F4F);
    }
  }
#elif BUILD == CP160 || BUILD == COM1
  // CP 1.60 and CoM 1 test `walled` against 1, and give a defender on one of the inner four
  // squares' corners, as on an intact wall, +3 (160:0x99F14..0x99F8E  com1:=).
  if(Battle_Unit_In_City_Wall_Box(to)
      &&!Battle_Unit_In_City_Wall_Box(at)
      &&bt->battlefield->walled==1){                                           // 160:0x99F14..0x99F1A
    if(((to.cgx==WALL_PATCH_X_FIRST||to.cgx==WALL_PATCH_X_LAST)
        &&(to.cgy==WALL_PATCH_Y_FIRST||to.cgy==WALL_PATCH_Y_LAST))
       ||Combat_Grid_Cell_Has_City_Wall(bt->battlefield,to)){                  // 160:0x99F7C..0x99F8E, 0x99F3D
      defense+=3;
      TRACE_TERM("defense",defense,CAUSE_CITY_WALLS,0x99F48);
    }else{
      defense+=1;
      TRACE_TERM("defense",defense,CAUSE_CITY_WALLS_NO_INTACT_SEGMENT,0x99F4E);
    }
  }
#endif
  call.defense_special=defense;
  if(!(da&USA_IMMUNITY_MAGIC)){                                                // 131:0x99F67..0x99F6D
#if BUILD == COM1
    // CoM 1's Dispel Evil: a defender of a Fantastic race, save -3 and -3 more for Undead, and no
    // roll where the persistent record has Spell Lock (com1:0x99F96..0x99FC7). The save is stored
    // before the Spell Lock test; its terms are traced only where the roll they modify is made.
    if((flags&ATT_DISPEL_EVIL)&&defender->battle.race>=RACE_FIRST_FANTASTIC){  // com1:0x99F96..0x99F9B
      int save=COM1_DISPEL_EVIL_SAVE;                                          // com1:0x99FA4
      int undead=!!(defender->unit.mutations&UM_UNDEAD);                       // com1:0x99FB7
      if(undead)save+=COM1_DISPEL_EVIL_UNDEAD_SAVE;                            // com1:0x99FBE
      if(!(defender->unit.enchantments&UE_SPELL_LOCK)){                        // com1:0x99FC2..0x99FC7
        TRACE_TERM("save_modifier",COM1_DISPEL_EVIL_SAVE,CAUSE_DISPEL_EVIL,0x99FA4);
        if(undead)TRACE_TERM("save_modifier",save,CAUSE_UNDEAD,0x99FBE);
        call.dispel_evil=attack_roll(defender,save,sbr_Life,DMG_IRREVERSIBLE,
          ATTACK_ROLL_DISPEL_EVIL);
      }
    }
#else
    if((flags&ATT_DISPEL_EVIL)&&(defender->battle.race==rt_Chaos||defender->battle.race==rt_Death)){
      int save=-4;
      TRACE_TERM("save_modifier",save,CAUSE_DISPEL_EVIL,0x99FA4);
      if(defender->unit.mutations&UM_UNDEAD){
        save-=5;
        TRACE_TERM("save_modifier",save,CAUSE_UNDEAD,0x99FCB);
      }
      call.dispel_evil=attack_roll(defender,save,sbr_Life,DMG_IRREVERSIBLE,
        ATTACK_ROLL_DISPEL_EVIL);
    }
#endif
    if((flags&ATT_STONING_TOUCH)&&!(da&USA_IMMUNITY_STONING)){
      int save=-spec;
      TRACE_TERM("save_modifier",save,CAUSE_SPECIAL_VALUE,0x9A045);
      if(channel&ATT_STONING_TOUCH){
        save--;
        TRACE_TERM("save_modifier",save,CAUSE_ITEM_POWER_STONING,0x9A051);
      }
      call.stoning_touch=attack_roll(defender,save,sbr_Nature,DMG_IRREVERSIBLE,
        ATTACK_ROLL_STONING_TOUCH);
    }
    if((flags&ATT_DEATH_TOUCH)&&!(da&USA_IMMUNITY_DEATH)){
      int save=-spec;
      TRACE_TERM("save_modifier",save,CAUSE_SPECIAL_VALUE,0x9A0C6);
      if(channel&ATT_DEATH_TOUCH){
        save-=3;
        TRACE_TERM("save_modifier",save,CAUSE_ITEM_POWER_DEATH,0x9A0D8);
      }
      call.death_touch=attack_roll(defender,save,sbr_Death,DMG_REGULAR,ATTACK_ROLL_DEATH_TOUCH);
    }
    // The margin Combat_Resistance_Check returns is undeath damage (131:0x9A188..0x9A196).
    if((flags&ATT_LIFE_STEAL)&&!(da&USA_IMMUNITY_DEATH)){
      int save=-spec;
      TRACE_TERM("save_modifier",save,CAUSE_SPECIAL_VALUE,0x9A14C);
#if BUILD == COM1
      // CoM 1 takes 2 more off where the channel has bit 0x40 (com1:0x9A154..0x9A15B).
      if(channel&ATT_ILLUSIONARY){
        save+=COM1_LIFE_STEAL_CHANNEL_SAVE;
        TRACE_TERM("save_modifier",save,CAUSE_LIFE_STEAL_CHANNEL,0x9A15A);
      }
#endif
      call.life_steal=attack_roll(defender,save,sbr_Death,DMG_UNDEATH,ATTACK_ROLL_LIFE_STEAL);
    }
    // CoM 1's failed save adds 100 irreversible damage rather than the target's hits
    // (com1:0x9A1E0..0x9A1E3; plan_phase, native/plan.c).
    if(flags&ATT_DESTRUCTION)
      call.destruction=attack_roll(defender,0,sbr_Chaos,DMG_IRREVERSIBLE,ATTACK_ROLL_DESTRUCTION);
  }
#if BUILD == MOM131
  int undead_block=USA_CREATE_UNDEAD_BLOCK_131;                                // 131:0x9A35D
#elif BUILD == CP160 || BUILD == COM1
  int undead_block=USA_CREATE_UNDEAD_BLOCK_LATER;                              // 160:0x9A35D  com1:=
#endif
  call.conventional_kind=((attacker->battle.Abilities&UA_CREATE_UNDEAD)
    &&!(da&undead_block))?DMG_UNDEATH:DMG_REGULAR;
  // Automatic damage supplies the attack strength, halved where the channel's own flag is set,
  // per Figs iteration, and skips the attack and defense rolls (131:0x9A1E6): attack_build
  // (native/frontier_steps.c) books it without rolling.
  // PROVENANCE[specialDoomDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34
  // ENGINE-CLAIM[specialDoomDamage]
#if BUILD == COM1
  // CoM 1 halves it unless the call's marker is set: a Multiple Gaze call, or a target in Black
  // Sleep (com1:0x9A1ED..0x9A201).
  call.automatic_damage=(flags&ATT_AUTOMATIC_DAMAGE)
    ?((marker&COM1_ATTACK_MARKER_FULL)?strength:strength/2):-1;               // com1:0x9A1ED..0x9A201
#else
  call.automatic_damage=(flags&ATT_AUTOMATIC_DAMAGE)
    ?((channel&ATT_AUTOMATIC_DAMAGE)?strength/2:strength):-1;                  // 131:0x9A1E6..0x9A1FE
#endif
  call.invulnerability=!!(dench&UE_INVULNERABILITY);
  // Blur (131:0x9A223..0x9A284): the defender's side slot of the combat enchantments. The side
  // test reads the defender's controller_idx (131:0x9A223, es:[bx+0x35]).
  int controller=defender->battle.controller_idx;
  const int8_t *CE=bt->combat_enchantments.CE;
#if BUILD == COM1
  // CoM 1 (com1:0x9A216..0x9A292): after the attack roll each hit is removed where Random(100) is
  // at most the chance, 20 for the defender's Invisibility, 20 for its side's Blur and 30 for
  // both, unless the attacker has Illusions Immunity. `blur` states the chance.
  int chance=0;
  if((dench&UE_INVISIBILITY)||(defender->battle.Abilities&UA_INVISIBILITY))    // com1:0x9A21D..0x9A229
    chance+=COM1_INVISIBILITY_CHANCE;
  int blur=controller==bt->DGROUP._combat_attacker_player?CE[BLUR_ATTKR]>0
    :CE[BLUR_DFNDR]>0;                                                         // com1:0x9A22E..0x9A24B
  if(blur)chance=chance?COM1_STACKED_BLUR_CHANCE:chance+COM1_BLUR_CHANCE;      // com1:0x9A24D..0x9A262
  call.blur=(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION)?0:chance;       // com1:0x9A26A..0x9A274
#else
  int blur=(controller==bt->DGROUP._combat_attacker_player&&CE[BLUR_ATTKR]>0)
    ||(controller==bt->DGROUP._combat_defender_player&&CE[BLUR_DFNDR]>0);
#endif
#if BUILD == MOM131
  // 1.31 exempts a defender with Illusions Immunity (131:0x9A239..0x9A24C).
  call.blur=blur&&!(da&USA_IMMUNITY_ILLUSION);
#elif BUILD == CP160
  // CP 1.60 exempts an attacker with it (160:0x9A239..0x9A24C, 0x9A271..0x9A284).
  call.blur=blur&&!(attacker->battle.Attribs_1&USA_IMMUNITY_ILLUSION);
#endif
  if((attacker->battle.attack_attributes&ATT_POISON)&&!(da&USA_IMMUNITY_POISON)){ // 131:0x9A2D8..0x9A303
#if BUILD == COM1
    // CoM 1 passes -1 as the modifier as well as the realm (com1:0x9A30F..0x9A315).
    TRACE_TERM("save_modifier",COM1_POISON_SAVE,CAUSE_POISON_SAVE,0x9A30F);
    call.poison=attack_roll(defender,COM1_POISON_SAVE,sbr_NONE,call.conventional_kind,
      ATTACK_ROLL_POISON);
#else
    call.poison=attack_roll(defender,0,sbr_NONE,call.conventional_kind,ATTACK_ROLL_POISON);
#endif
    call.poison_strength=attacker->battle.Poison_Strength;
  }
  return call;
}

// BU_CauseFear (combat.c:3036; 131:0x9BB63..0x9BC0E) up to its per-figure roll, which books no
// damage kind. CoM 1 rolls it with save -3 (com1:0x9BBF0).
static CauseFear BU_CauseFear(const NativeUnit *source,const NativeUnit *target){
  ROUTINE();
  CauseFear fear={.made=1};
  fear.fears=!!((source->battle.Attribs_2&USA2_CAUSE_FEAR)
    ||(merged_enchantments(source)&UE_CLOAK_OF_FEAR));
  if(fear.fears&&!(target->battle.Attribs_1&USA_IMMUNITY_DEATH)){
#if BUILD == COM1
    TRACE_TERM("save_modifier",COM1_CAUSE_FEAR_SAVE,CAUSE_CAUSE_FEAR_SAVE,0x9BBF0);
    fear.roll=resistance_roll(target,COM1_CAUSE_FEAR_SAVE,sbr_Death,0);
#else
    fear.roll=resistance_roll(target,0,sbr_Death,0);
#endif
  }
  return fear;
}

// Check_Wall_Of_Fire_Attack (combat.c:3395; 131:0x9EDB1..0x9EE6C) of the attacker on `from`
// targeting `target`: its Fireball call, or none where the routine returns first. CoM 1 never
// burns a unit of the combat's defending player, tests the box after the target's square, and
// burns at strength 10 (combat.c, its COM1 branches).
static SpellCall Check_Wall_Of_Fire_Attack(const ClickBattle *bt,const NativeUnit *attacker,
                                           Square from,Square target){
  ROUTINE();
  if(bt->battlefield->wall_of_fire<=0)return (SpellCall){0};
#if BUILD == COM1
  if((int8_t)attacker->battle.controller_idx==(int8_t)bt->DGROUP._combat_defender_player)
    return (SpellCall){0};                                                     // com1:0x9EE29..0x9EE31
#endif
  if(attacker->battle.Move_Flags&(MV_FLYING|MV_TELEPORT|MV_MERGING))return (SpellCall){0};
#if BUILD == MOM131 || BUILD == CP160
  if(Battle_Unit_In_City_Wall_Box(from))return (SpellCall){0};                 // 131:0x9EE08
#endif
  if(target.cgx<CITY_WALL_BOX_CGX_FIRST||target.cgx>CITY_WALL_BOX_CGX_LAST
     ||target.cgy<CITY_WALL_BOX_CGY_FIRST||target.cgy>CITY_WALL_BOX_CGY_LAST)
    return (SpellCall){0};                                                     // 131:0x9EE10..0x9EE5E
#if BUILD == COM1
  if(Battle_Unit_In_City_Wall_Box(from))return (SpellCall){0};                 // com1:0x9EE58
  const int wall_strength=COM1_WALL_OF_FIRE_STRENGTH;
#else
  const int wall_strength=MOM_WALL_OF_FIRE_STRENGTH;
#endif
  // Past its square and movement gates, the routine's Fireball call (131:0x9EE6C), which its
  // BU_ApplyDamage applies at once (plan_run, native/plan.c).
  // PROVENANCE[resolveWallOfFire]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:37:ff5177e395c761172603e836
  // ENGINE-CLAIM[resolveWallOfFire]
  return Apply_Battle_Unit_Damage_From_Spell(attacker,
    wall_strength);                                                            // 131:0x9EE6C
}

// BU_AttackTarget's Haste repeat gate on a ranged exchange (combat.c:4536-4605): whether the
// second BU_ProcessAttack call (131:0x9944B) is made. In MoM 1.31 (131:0x9935C..0x993F3) the
// magic test reads battle unit 3's ranged_type, the index the damage loop leaves (131:0x9936C),
// which is taken as not magic (CLAUDE.md, Rulings), so the attacker's Caster bits choose the mana
// branch (131:0x99389) and the rest the ammunition branch. CP 1.60 (160:0x99380..0x993F3) takes
// the mana branch for an attacker of a magic ranged type that is a hero or has a Caster bit, and
// the ammunition branch for the rest. The first volley's call reads neither field, so the gate
// reads the records as the click finds them. CoM 1 takes the ammunition branch always
// (com1:0x9939C). Its stores, mana -= 3 (131:0x993BF..0x993D4) and --ammo (131:0x99405..0x9941A),
// are not made: nothing in the click reads either field again.
// PROVENANCE[runRangedHasteGate]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:ead97363c25b6d39330c2697 | Reference docs/DOS reconstructed/combat.c@span:15:4b623766b55c680f54ba5c36
// ENGINE-CLAIM[runRangedHasteGate]
static int haste_ranged_repeat(const NativeUnit *unit){
#if BUILD == MOM131
  return (unit->battle.Attribs_1&USA_CASTER_MASK)?((unit->battle.mana&255)>MOM_HASTE_MANA_FLOOR)
    :(unit->battle.ammo>1);
#elif BUILD == CP160
  int type=unit->battle.ranged_type&255;
  return type>=RAT_MAGIC_FIRST&&type<RAT_MAGIC_LAST_EXCL
      &&(unit->unit.Hero_Slot>=0||(unit->battle.Attribs_1&USA_CASTER_MASK))
    ?((unit->battle.mana&255)>=MOM_HASTE_MANA_FLOOR):(unit->battle.ammo>1);
#elif BUILD == COM1
  return unit->battle.ammo>1;                                                  // com1:0x993F1
#endif
}
// One side's record words at the click (record_word) and the tests BU_AttackTarget makes on it:
// First Strike (131:0x9969A), Negate
// First Strike (131:0x996B3), Haste (131:0x9935C, 0x9996C), Black Sleep (131:0x9975E) and the
// ranged Haste repeat's gate.
static AttackSide attack_side(const NativeUnit *unit,int ranged_attacker){
  AttackSide side={0};
  for(int i=0;i<REC_WORDS;i++)side.record[i]=(int32_t)record_word(&unit->battle,i);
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
// checks by source, FEAR_A (A's on B) and FEAR_B (B's on A): 1.31 calls BU_CauseFear(attacker,
// defender) at each of its sites (131:0x996CA, 0x997FB, 0x998D6); CP 1.60 and CoM 1 call
// BU_CauseFear(defender, attacker) in the First Strike and ordinary melee blocks (160:0x996CA,
// 0x998D6  com1:=) and BU_CauseFear(attacker, defender) in the counterattack block
// (160:0x997FB  com1:=).
enum { FEAR_A=0, FEAR_B=1 };
static void attack_target_call(const ClickBattle *bt,const Square square[2],AttackTarget *t,
                               int slot){
  int s=ATTACK_SLOTS[slot].source;
  t->made[slot]=1;
  trace_tag(TRACE_SLOT,slot,0);
  t->call[slot]=BU_ProcessAttack(bt,bt->unit[s],bt->unit[1-s],
    ATTACK_SLOTS[slot].mode,ATTACK_SLOTS[slot].counterattack,square[s],square[1-s]);
}
// BU_AttackTarget (combat.c:4454) for the admitted click in the battle `bt` of card A's unit on
// card B's, its calls traced where the run is traced (plan_pair). Its tests on the click are
// published in the admission's query flags. Returns 1 where its ranged gate refuses the attack,
// else 0 with the calls stated. It opens no routine frame of its own: the click's trace lists its
// calls at the top level, each call of BU_ProcessAttack after the tag of its slot.
static int BU_AttackTarget(const ClickBattle *bt,ClickAdmission *admission,AttackTarget *t){
  *t=(AttackTarget){0};
  const NativeUnit *a=bt->unit[CELL_ATTACKER],*b=bt->unit[CELL_DEFENDER];
  CombatClick *click=&admission->click;
  // BU_AttackTarget asks Check_Attack_Ranged on every call (131:0x992CF), and tests it on a
  // ranged exchange alone.
  // PROVENANCE[runRangedVisibilityQuery]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:26:72717cca0c3846faba62d5b3
  // ENGINE-CLAIM[runRangedVisibilityQuery]
  int ranged_check=Check_Attack_Ranged(bt,a,b,admission->square[0],
    admission->square[1]);                                                     // 131:0x992CF
  // The ranged arm makes its am_Ranged call and returns before the melee and counterattack
  // dispatch (131:0x99329, 0x9944B, 0x9946E).
  // PROVENANCE[resolveRangedDispatch]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:ace0fbea26a904a3f39c8312 | Reference docs/DOS reconstructed/combat.c@span:14:dba9c213a1a9a62685dcf36b
  // ENGINE-CLAIM[resolveRangedDispatch]
  if(click->ranged){                                                           // 131:0x992D9
#if BUILD == MOM131
    int shoots=a->battle.ranged>0;                                             // 131:0x992EF
#elif BUILD == CP160 || BUILD == COM1
    int shoots=a->battle.ranged_type>0;                                        // 160:0x992EF  com1:=
#endif
    if(!shoots||ranged_check!=CHECK_RANGED_VISIBLE){                           // 131:0x992F9
      click->query_flags|=QUERY_RANGED_GATE;return 1;
    }
    attack_target_call(bt,admission->square,t,SLOT_A_RANGED);
  }else{
    if(a->battle.ranged_type>=RAT_THROWN)                                      // 131:0x99499
      attack_target_call(bt,admission->square,t,SLOT_A_SHARED);
    if(!(b->battle.Combat_Effects&BUE_BLACK_SLEEP)
       &&b->battle.ranged_type>=RAT_STONING_GAZE)                              // 131:0x99574..0x99592
      attack_target_call(bt,admission->square,t,SLOT_B_SHARED);
    t->wall_of_fire=Check_Wall_Of_Fire_Attack(bt,a,admission->square[0],
      click->target);                                                          // 131:0x99670
    if(t->wall_of_fire.called)click->query_flags|=QUERY_WALL_OF_FIRE;
    // Ordinary melee is dispatched without a melee-strength gate; the counterattack block is gated
    // on the defender's Black Sleep, and each call on its own figures (131:0x99A89).
    // BU_ProcessAttack's strength abort ends only that call.
    // PROVENANCE[resolveMeleeAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8 | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
    // ENGINE-CLAIM[resolveMeleeAdmission]
    attack_target_call(bt,admission->square,t,SLOT_A_MELEE);
    // The counterattack block runs only for a defender not in Black Sleep (combat.c:4755).
    // The target's Black Sleep also adds Doom to each call on it (BU_ProcessAttack, 131:0x99EBD).
    // PROVENANCE[resolveBlackSleep]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:33:70537511081d651941a315d0
    // ENGINE-CLAIM[resolveBlackSleep]
    if(!(b->battle.Combat_Effects&BUE_BLACK_SLEEP))                            // 131:0x9975E
      attack_target_call(bt,admission->square,t,SLOT_B_MELEE);
#if BUILD == MOM131
    // The First Strike, ordinary melee and counterattack each call BU_CauseFear(attacker,
    // defender): the failed defender figures reduce the attacker's melee count too, so the
    // attacker's Death Immunity cannot prevent that self-fear, and the defender is never the
    // source of Fear.
    // PROVENANCE[resolveFearDirections]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071 | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8
    // ENGINE-CLAIM[resolveFearDirections]
    t->fear[FEAR_A]=BU_CauseFear(a,b);
#elif BUILD == CP160 || BUILD == COM1
    // The counterattack block's check, A's on B, is made where that block runs; the First Strike
    // or ordinary melee block's, B's on A, on every melee click.
    if(!(b->battle.Combat_Effects&BUE_BLACK_SLEEP))                            // 160:0x9975E
      t->fear[FEAR_A]=BU_CauseFear(a,b);                                       // 160:0x997FB
    t->fear[FEAR_B]=BU_CauseFear(b,a);                                         // 160:0x996CA, 0x998D6
#endif
  }
  for(int side=0;side<2;side++)
    t->side[side]=attack_side(bt->unit[side],side==0&&click->ranged);
  return 0;
}
