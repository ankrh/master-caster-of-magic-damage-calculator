// Overland casts: the overland unit-enchantment cast's target screen, picker and writer (MoM 1.31,
// CP 1.60 and CoM 1),
// the routines of `Reference docs/DOS reconstructed/overland.c`: the F404 section (the class-1/15
// case of the overland cast routine 0xB29D4, the helper 0x986BD and the Chaos Channels routine
// 0xA4EEE), the F404b section (the picker 0x50200) and the F250.3 writer splice (0xB36D9..0xB3766);
// and the record tests and stores of the two conversions that make a unit in place, from the F778
// sections of `combat.c` (the post-combat routine's Zombie Mastery branch) and `overland.c`
// (Lycanthropy).
// Conventions are native/unitcalc.c's: each function is the routine of its name, with its
// arguments, control flow, call order and the reconstruction's address for each store, made through
// the recorder.
//
// The cast is a request made before the combat loads (CLAUDE.md, *Architecture*; *Rulings*: a
// spell that can also be cast overland is modelled as an overland cast), and it is admitted through
// the human player's screen with the caster's side as the screen's player (CLAUDE.md, *Rulings*:
// the target screen): the routine's tests of whether its player argument is the human
// (`[bp+6] == 0`, 131:0xB3041, 0xB367B; 0xA4EF9, 0xA4FC4) take the human branch, and the picker's
// `g_BD8C` is the caster's player. The later reads of the caster's player (the common exit's
// scan, 0xB4832) use the side the card states. CoM 1's writer makes one more such test, of the
// player argument's low byte (com1:0xB3731), whose branch for another player stores
// `_UNITS[].Status` 0 for a unit type with `Abilities` bit 0x0020 (com1:0xB3737..0xB374A): it
// takes the human branch, which stores nothing.
//
// Not ported, and why nothing modelled depends on it:
//   - the routine's prologue and three pre-screen loops ([0xB29D4,0xB2C82), F404, *Context*).
//     They cancel the cast when another wizard's roll against its Suppress Magic, Tranquility or
//     Life Force succeeds; the overland-cast Ruling states the cast as stored on the persistent
//     record, and no card control states another wizard's overland enchantment;
//   - the picker's input loop and its redraws (F404b): the square the player clicks holds the
//     request's target, as the combat screen's does (Combat_Spell_Target_Screen);
//   - the screen's message and redraw calls on a refusal and after a pick (0x4A5D0, 0xB16B3,
//     0xB1A03, 0xB1D29, 0xB1D9F, 0xCF636, 0x08C3F, 0x06637, 0x065FE, 0x07CC2, 0x07CF0), whose
//     behaviour F404 does not reconstruct and which no ported routine reads back;
//   - the common exit's three clears of the caster's wizard words `0x9F18`, `0x9F1A`, `0x9F1C`
//     (131:0xB4886..0xB48B0), which F398 does not collate and no ported routine reads, and CoM 1's
//     call after them (com1:0xB48B1, 0x6DA79), whose behaviour F250.3 does not reconstruct;
//   - CoM 1's one pre-screen loop (com1:0xB2A3E..0xB2AE9; F404, *CoM 1*, *Context*): for another
//     player whose `Globals[5]` (DS 0xA351) is positive it cancels a Drain Power or Spell Blast
//     cast, or adds to that player's word DS 0xA20E; no card control states another player's
//     `Globals[5]`, and no request casts Drain Power or Spell Blast.
// A refusal re-picks (F404, *The class-1/15 human loop*); the player picks the request's target
// again or cancels, so a refused request writes nothing, and its outcome names the refusing site.
// Part of the engine module; included by native/engine.c, not compiled alone.

// --- unit_not_fantastic_or_undead_986BD(unit_idx) -- overland.c, section F404 ---
// CP 1.60 tests the mutations first, against every Chaos Channels outcome and Undead, and then
// the type row (F404.target-screen.evidence.md, *CP 1.60*); CoM 1's bytes are CP 1.60's (*CoM 1*).
static int64_t unit_not_fantastic_or_undead_986BD(EngineState *g,int64_t unit_idx){
  ROUTINE();
  int64_t result=1;                                                            // 131:0x986C5
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
#if BUILD == MOM131
  int not_normal=(type.Abilities&UA_FANTASTIC)                                 // 131:0x986E1
    ||(unit->mutations&UM_UNDEAD);                                             // 131:0x986F5
#elif BUILD == CP160 || BUILD == COM1
  int not_normal=(unit->mutations&DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS)        // 160:0x986D4..0x986DC
    ||(type.Abilities&UA_FANTASTIC);                                           // 160:0x986E7..0x986FA
#endif
  if(not_normal)result=0;                                                      // 131:0x986FC
  return result;                                                               // 131:0x986FE
}

// What the picker and the screens return: the status, the unit picked, and the address of the site
// that refused the pick (JavaScript's `<build>:<address>`), 0 where none did.
typedef struct{int64_t status;int64_t unit;int64_t refused;}OverlandPick;

// --- Overland_Target_Picker(mode, ...) -- overland.c, section F404b ---
// Mode DOS_PICK_OWN_UNIT_STACK, the one both screen callers pass (131:0xB3074, 0xA4F56). The
// picker returns 1 with the clicked unit only when its `owner_idx` equals `g_BD8C`
// (131:0x50404..0x50430); a click on any other unit admits nothing, and the player cancels
// (131:0x50314). `screen_player` is `g_BD8C` (the target-screen Ruling). CoM 1's picker is 1.31's
// for this mode (F404b.target-picker.evidence.md, *CoM 1*).
static OverlandPick Overland_Target_Picker(EngineState *g,int64_t mode,int64_t selected,
                                           int64_t screen_player){
  ROUTINE();
  if(mode!=DOS_PICK_OWN_UNIT_STACK)
    NOT_PORTED_VALUE("the overland picker's mode %d (131:0x5041B..0x50AA4)",mode);
  if(engine_unit(g,selected)->owner_idx!=screen_player){                       // 131:0x50404, 0x50419
    return (OverlandPick){.status=DOS_PICK_RESULT_CANCEL,.unit=-1,.refused=0x50419};
  }
  return (OverlandPick){.status=F404_STATUS_CHOSEN,.unit=selected,.refused=0}; // 131:0x50430
}

// The class-1/15 screen's tests after the own-mask test, in the routine's order (`Reference
// docs/DOS reconstructed/F404.target-screen.evidence.md`, *Tests per record*): the record, the
// persistent enchantment it reads, and the refusing site. In 1.31 Resist Magic's enchantment bit
// is 0x20, Wraith Form, and its message names Magic Immunity (a game bug, kept); CP 1.60 and CoM 1
// mask Magic Immunity's own bit (160:0xB31D7, com1:0xB31D7; *CP 1.60*, *CoM 1*). CoM 1 never
// refuses Resist Elements: its compare's branch is a jump past the test (com1:0xB3163). Each test
// names its record by 1.31's index, which CoM 1 compares too; CoM 1's record 7 is Fairy Dust, of
// class 4, which never reaches this case.
static const struct{int32_t spell;uint32_t enchantment;int32_t site;}F404_SCREEN_TESTS[]={
  {SPELL_STONE_SKIN,UE_IRON_SKIN,0xB311D},
#if BUILD == MOM131 || BUILD == CP160
  {SPELL_RESIST_ELEMENTS,UE_ELEMENTAL_ARMOR,0xB317A},
#endif
#if BUILD == MOM131
  {SPELL_RESIST_MAGIC,UE_WRAITH_FORM,0xB31D7},
#elif BUILD == CP160 || BUILD == COM1
  {SPELL_RESIST_MAGIC,UE_MAGIC_IMMUNITY,0xB31D7},
#endif
};
// The screen's tests of the unit type's ability words (F404_SCREEN_TYPE_TESTS): the record, the
// word, the bit and the refusing site. CoM 1 compares the same records by 1.31's index, at the
// same sites: its record 0x8A is Sanctify, which the Plane Shift test refuses, and its record 0xB5
// Terror, of class 10, which never reaches this case (*CoM 1*).
enum{TYPE_WORD_ATTRIBS_1,TYPE_WORD_ATTRIBS_2,TYPE_WORD_ABILITIES};
static const struct{int32_t spell;int32_t word;uint32_t bit;int32_t site;}F404_SCREEN_TYPE_TESTS[]={
  {SPELL_IMMOLATION,TYPE_WORD_ATTRIBS_2,USA2_IMMOLATION,0xB32A4},
  {SPELL_CLOAK_OF_FEAR,TYPE_WORD_ATTRIBS_2,USA2_CAUSE_FEAR,0xB3303},
  {SPELL_TRUE_SIGHT,TYPE_WORD_ATTRIBS_1,USA_IMMUNITY_ILLUSION,0xB3362},
  {SPELL_MAGIC_IMMUNITY,TYPE_WORD_ATTRIBS_1,USA_IMMUNITY_MAGIC,0xB33C1},
  {SPELL_PLANAR_TRAVEL,TYPE_WORD_ABILITIES,UA_PLANE_SHIFT,0xB3421},
  {SPELL_INVISIBILITY,TYPE_WORD_ABILITIES,UA_INVISIBILITY,0xB3480},
  {SPELL_WRAITH_FORM,TYPE_WORD_ABILITIES,UA_NONCORPOREAL,0xB34E0},
  {SPELL_WIND_WALKING,TYPE_WORD_ABILITIES,UA_WIND_WALKING,0xB353F},
  {SPELL_REGENERATION,TYPE_WORD_ABILITIES,UA_REGENERATION,0xB359E},
};
// The word `word` (TYPE_WORD_*) of the unit type `row`.
static uint32_t type_word(const Rec_unit_types *row,int32_t word){
  switch(word){
    case TYPE_WORD_ATTRIBS_1:return row->Attribs_1;
    case TYPE_WORD_ATTRIBS_2:return row->Attribs_2;
    case TYPE_WORD_ABILITIES:return row->Abilities;
  }
  HALT("The overland screen's type test names no word of the unit type.");
}

static void overland_writer_splice(EngineState *g,int64_t spell_idx,int64_t unit_idx,
                                   int32_t cause);
static OverlandPick ChaosChannels_A4EEE(EngineState *g,int64_t player_idx,int64_t selected,
                                        int64_t draw);

// What the overland cast returns: whether it stored, or the address of the site that refused it,
// 0 where none did.
typedef struct{int stored;int64_t refused;}OverlandCast;

#if BUILD == COM1
// --- OverlandCast_Cost_B2AEC(spell_idx) -- CoM 1's spell-load helper 0xB2AEC ---
// CoM 1's cast routine loads its spell through a near helper (com1:0xB2A03), which also stores
// in the frame word [bp-0x32] the record's casting cost (+0x1A), times 5, or 3 for records 0xBF,
// 0xB2 and 0x57, when its eligibility byte is 0, 2 or 3, and the cost itself otherwise
// (F404.target-screen.evidence.md, *CoM 1*, *Context*; the reading is in
// F457.1.com1-overland-requests.evidence.md); the common exit compares the word with its
// thresholds. Returns the word, the signed 16-bit low half of the product (`imul cx`,
// com1:0xB2B2D).
static int64_t OverlandCast_Cost_B2AEC(int64_t spell_idx){
  int64_t cost=spell_field(spell_idx,SPELL_FIELD_CASTING_COST);                // com1:0xB2AFD
  int64_t multiplier=COM1_COST_MULTIPLIER;                                     // com1:0xB2B01
  if(spell_idx==COM1_COST_TRIPLE_RECORD_BF||spell_idx==COM1_COST_TRIPLE_RECORD_B2
      ||spell_idx==COM1_COST_TRIPLE_RECORD_57)                                 // com1:0xB2B04..0xB2B13
    multiplier=COM1_COST_MULTIPLIER_TRIPLE;                                    // com1:0xB2B15
  int64_t eligibility=spell_field(spell_idx,SPELL_FIELD_ELIGIBILITY);
  if(eligibility==COM1_COST_ELIGIBILITY_0||eligibility==COM1_COST_ELIGIBILITY_2
      ||eligibility==COM1_COST_ELIGIBILITY_3)                                  // com1:0xB2B18..0xB2B2B
    cost=(int16_t)(uint16_t)(cost*multiplier);                                 // com1:0xB2B2D
  return cost;                                                                 // com1:0xB2B2F
}
#endif

// --- OverlandCast_B29D4(player_idx) -- overland.c, section F404, and its common exit ---
// The class-1/15 case and the class-5 case's Chaos Channels call, for a request: `spell_idx` is
// the player word the routine loads (131:0xB2A03), `selected` the unit the player clicks, and
// `draw` the Chaos Channels face (Apply_Chaos_Channels), and `cause` the cast's, its request's
// control (NativeRequest), which the writer's mask store states.
static OverlandCast OverlandCast_B29D4(EngineState *g,int64_t spell_idx,int64_t selected,
                                       int64_t player_idx,int64_t draw,int32_t cause){
  ROUTINE();
#if BUILD == COM1
  int64_t cost=OverlandCast_Cost_B2AEC(spell_idx);                             // com1:0xB2A03
#endif
  int64_t type=spell_field(spell_idx,SPELL_FIELD_TYPE);                        // 131:0xB2C82..0xB2CA0
  int64_t status;
  int64_t refused=0;
  int stored=0;
  if(type==SPELL_CLASS_UNIT_ENCHANTMENT||type==SPELL_CLASS_UNKNOWN_0F){        // 131:0xB3041
    OverlandPick pick=Overland_Target_Picker(g,DOS_PICK_OWN_UNIT_STACK,selected,
      player_idx);                                                             // 131:0xB3077
    status=pick.status;                                                        // 131:0xB307F
    if(status!=F404_STATUS_CHOSEN){
      refused=pick.refused;
    }else{                                                                     // 131:0xB3082
      int64_t u=pick.unit;
      Rec__UNITS *unit=engine_unit(g,u);
      // Every test runs; the first that fails names the refusal. CoM 1's class-15 refusal skips
      // the tests after it (com1:0xB3243), none of which a class-15 record fails.
      int64_t failed=0;
      #define FAIL(site) do{if(!failed)failed=(site);}while(0)
      int64_t lo=spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
      int64_t hi=spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
      if((unit->enchantments&lo)|((unit->enchantments>>16)&hi)){
        FAIL(0xB30B5);                                                         // 131:0xB30B0, 0xB30B5
      }
      for(int i=0;i<(int)(sizeof F404_SCREEN_TESTS/sizeof F404_SCREEN_TESTS[0]);i++){
        if(spell_idx==F404_SCREEN_TESTS[i].spell
            &&(unit->enchantments&F404_SCREEN_TESTS[i].enchantment))FAIL(F404_SCREEN_TESTS[i].site);
      }
#if BUILD == COM1
      // CoM 1 tests the class alone, and then the unit's type against the normal/fantastic cut,
      // unsigned (com1:0xB3226, 0xB323A); the test reads no mutation.
      if(type==SPELL_CLASS_UNKNOWN_0F                                          // com1:0xB3226
          &&(uint8_t)unit->type>=COM1_UNITTYPE_NORMAL_CEILING){                // com1:0xB323A
        FAIL(0xB323A);
      }
#else
      if((type==SPELL_CLASS_UNKNOWN_0F                                         // 131:0xB3226
          ||spell_idx==SPELL_CHAOS_CHANNELS)                                   // 131:0xB322D
          &&unit_not_fantastic_or_undead_986BD(g,u)==0){                       // 131:0xB3235
        FAIL(0xB323B);
      }
#endif
      for(int i=0;i<(int)(sizeof F404_SCREEN_TYPE_TESTS/sizeof F404_SCREEN_TYPE_TESTS[0]);i++){
        if(spell_idx!=F404_SCREEN_TYPE_TESTS[i].spell)continue;
        Rec_unit_types row;
        engine_unit_type(g,unit->type,&row);
        if(type_word(&row,F404_SCREEN_TYPE_TESTS[i].word)&F404_SCREEN_TYPE_TESTS[i].bit)
          FAIL(F404_SCREEN_TYPE_TESTS[i].site);
      }
      // Black Channels' block; CoM 1's names record 0x5D, Chaos Channels, whose class 5 never
      // reaches this case (com1:0xB35DE).
#if BUILD == COM1
      if(spell_idx==SPELL_CHAOS_CHANNELS                                       // com1:0xB35DE
#else
      if(spell_idx==SPELL_BLACK_CHANNELS                                       // 131:0xB35DE
#endif
          &&unit_not_fantastic_or_undead_986BD(g,u)==0                         // 131:0xB35E7
          &&!(unit->mutations&UM_UNDEAD)){                                     // 131:0xB35FE
        FAIL(0xB35FE);
      }
      #undef FAIL
      if(failed){
        // 131:0xB364B..0xB3651: every failing test re-picks.
        refused=failed;
        status=DOS_PICK_RESULT_CANCEL;
      }else{
        // 131:0xB3681..0xB36D4: the human post-pick calls, then the writer.
        overland_writer_splice(g,spell_idx,u,cause);
        stored=1;
      }
    }
  }else if(type==SPELL_CLASS_UNKNOWN_05&&spell_idx==SPELL_CHAOS_CHANNELS){     // 131:0xB4057
    OverlandPick cast=ChaosChannels_A4EEE(g,player_idx,selected,draw);         // 131:0xB405F
    status=cast.status;                                                        // 131:0xB4065
    refused=cast.refused;
    stored=!refused;
  }else{
    halt_values(HALT_NOT_PORTED,
      "the overland cast routine's class %d case for record %d (131:0xB2CA0)",type,spell_idx);
  }
#if BUILD == COM1
  // CoM 1's common exit (com1:0xB480C..0xB487F) and its continuation (com1:0xB20C6..0xB20E8),
  // with the status 1 (F250.3.overland.evidence.md, *CoM 1 check*): for a cost word of at least
  // COM1_EXIT_SCAN_COST_FLOOR, each player but the caster whose `Globals[7]` (DS 0xA353) is
  // positive is given a unit (0xA6BD1, Create_Unit and 0x979A2, com1:0xB4838..0xB4872), the loop's
  // first pass running before its count test; then, for a cost word of at least
  // COM1_EXIT_RECAST_COST_FLOOR, a caster whose `Globals[8]` (DS 0xA354) is nonzero casts record
  // 0x1A, unless the spell is record 0x22, by a jump back into the routine (com1:0xB20DA..0xB20E5).
  // Neither is ported.
  if(status==F404_STATUS_CHOSEN){                                              // com1:0xB480C
    if(cost>=COM1_EXIT_SCAN_COST_FLOOR){                                       // com1:0xB481B
      int64_t p=0;                                                             // com1:0xB4823
      do{
        if(engine_player(g,p)->Globals[OE_UNKNOWN_07]>0                         // com1:0xB482C
            &&p!=player_idx){                                                  // com1:0xB4833
          NOT_PORTED("the overland cast exit's unit for another player (com1:0xB4838..0xB4872)");
        }
        p++;                                                                   // com1:0xB4878
      }while(p<g->DGROUP.num_players);                                         // com1:0xB4879
    }
    if(cost>=COM1_EXIT_RECAST_COST_FLOOR                                       // com1:0xB20C6
        &&engine_player(g,player_idx)->Globals[OE_NATURES_WRATH]!=0            // com1:0xB20CE
        &&spell_idx!=COM1_EXIT_EXCLUDED_SPELL){                                // com1:0xB20D5
      NOT_PORTED("the overland cast exit's recast of record 0x1A (com1:0xB20DA..0xB20E5)");
    }
  }
#else
  // The common exit (131:0xB480C..0xB4885): with the status 1, a player other than the caster
  // whose Nature's Wrath byte (`Globals[8]`, DS 0xA354) is positive, and a Chaos or Death spell
  // (+0x17 2 or 4), the exit calls 0xA6061, which is not reconstructed.
  if(status==F404_STATUS_CHOSEN){                                              // 131:0xB480C
    int64_t candidate=-1;
    for(int64_t p=0;p<g->DGROUP.num_players;p++){                              // 131:0xB4840..0xB4847
      if(engine_player(g,p)->Globals[OE_NATURES_WRATH]>0                       // 131:0xB481E..0xB483A
          &&p!=player_idx){                                                    // 131:0xB4832
        candidate=p;
      }
    }
    if(candidate>=0){                                                          // 131:0xB4849..0xB484D
      int64_t realm=spell_field(spell_idx,SPELL_FIELD_MAGIC_REALM);
      if(realm==sbr_Chaos||realm==sbr_Death){                                  // 131:0xB484F..0xB4875
        NOT_PORTED("the overland cast exit's Nature's Wrath call 0xA6061 (131:0xB4880)");
      }
    }
  }
#endif
  if(refused)return (OverlandCast){.stored=0,.refused=refused};
  return (OverlandCast){.stored=stored,.refused=0};
}

// --- ChaosChannels_A4EEE(player_idx) -- overland.c, section F404 ---
// The screen for record 93 (131:0xA4EEE): a pick is refused, and re-picked, when the unit's type
// is Fantastic or its `mutations` carry a Chaos Channels outcome or Undead (0x3C). Returns the
// status, and the refusing site when the pick is refused or the stated draw cannot be stored.
// CoM 1's routine and its call [0xB4057,0xB4068) are 1.31's bytes (F404, *CoM 1*).
static OverlandPick ChaosChannels_A4EEE(EngineState *g,int64_t player_idx,int64_t selected,
                                        int64_t draw){
  ROUTINE();
  OverlandPick pick=Overland_Target_Picker(g,DOS_PICK_OWN_UNIT_STACK,selected,
    player_idx);                                                               // 131:0xA4F59
  if(pick.status!=F404_STATUS_CHOSEN)return pick;
  Rec__UNITS *unit=engine_unit(g,pick.unit);
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
  if(type.Abilities&UA_FANTASTIC){                                             // 131:0xA4F82
    return (OverlandPick){.status=DOS_PICK_RESULT_CANCEL,.unit=-1,.refused=0xA4F82};
  }
  if(unit->mutations&DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS){                    // 131:0xA4F9A
    return (OverlandPick){.status=DOS_PICK_RESULT_CANCEL,.unit=-1,.refused=0xA4F9A};
  }
  // 131:0xA4FC8..0xA503A: the human post-pick calls.
  int64_t refused=Apply_Chaos_Channels(g,pick.unit,draw);                      // 131:0xA5040, 0xA5044
  return (OverlandPick){.status=F404_STATUS_CHOSEN,.unit=pick.unit,.refused=refused}; // 131:0xA5048
}

// --- overland_writer_splice -- overland.c, section F250.3 ---
// The permanent writer (131:0xB36D9..0xB3766): the record's mask words ORed into the unit's
// `enchantments` for the cast's `cause`, Heroism's level call, and Black Channels' Undead mutation.
// CoM 1's writer (com1:0xB36D9..0xB3766; F250.3.overland.evidence.md, *CoM 1 check*) has the same
// mask store and Heroism call, stores the level through the unit pointer it saved across the call
// (com1:0xB372D), has no Undead store, and then tests whether the caster is the human
// (com1:0xB3731): the human branch, which the cast takes (see the top of this file), stores
// nothing more.
static void overland_writer_splice(EngineState *g,int64_t spell_idx,int64_t unit_idx,
                                   int32_t cause){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  uint32_t lo=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
  uint32_t hi=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
  uint32_t mask=lo|(hi<<16);                                                   // 131:0xB36FE..0xB3710
  PUT(unit,enchantments,(int64_t)(unit->enchantments|mask),cause,0xB3718);
  if(spell_idx==SPELL_HEROISM){                                                // 131:0xB371C
#if BUILD == COM1
    // The call's AX, stored as its low byte (com1:0xB3726, 0xB372D).
    PUT(unit,Level,Calc_Unit_Level(g,unit_idx),CAUSE_HEROISM,0xB372D);
#else
    // The call's AX, stored as its low byte (131:0xB3725, 0xB3738).
    PUT(unit,Level,Calc_Unit_Level(g,unit_idx),CAUSE_HEROISM,0xB3738);
#endif
  }
#if BUILD == MOM131 || BUILD == CP160
  if(spell_idx==SPELL_BLACK_CHANNELS){                                         // 131:0xB373C
    PUT(unit,mutations,unit->mutations|UM_UNDEAD,CAUSE_BLACK_CHANNELS,0xB3762);
  }
#endif
}

// --- The conversions that make a unit in place (`Reference docs/DOS reconstructed/
// F778.in-place-conversions.evidence.md`) ---
//
// A roster card of a row the game also makes from a normal unit in place states that unit as
// converted from High Men Spearmen (CLAUDE.md, *Rulings*; `in_place_conversion`,
// native/prepare.c). Each routine below ports its conversion's tests of the unit's own records,
// in the routine's order, and the stores the persistent unit keeps. Not ported, and why nothing
// modelled depends on it:
//   - Lycanthropy's message and display calls (0xAD847, 0xAD850, 0xAD8A9..0xAD968,
//     0xAD9DF..0xADA3F, 0xADA87), whose effects are not reconstructed and which no ported
//     routine reads back;
//   - Zombie Mastery's tests and stores of the earlier combat's state: the tests are taken as
//     passed (Post_Combat_Zombie_Mastery_Branch); its stores of `owner_idx` (131:0x9C464,
//     160:0x9C477) and `wx`/`wy`/`wp` (131:0x9C4C7..0x9C50A, 160:0x9C4BF..0x9C502), which the
//     translation states as the card's side and the combat square, the battle record's
//     `Cur_Figures`, `Max_Figures`, `front_figure_damage` and `status` (131:0x9C51E..0x9C555,
//     160:0x9C516..0x9C53B) and CP 1.60's `race` and `controller_idx` (160:0x9C437, 0x9C531), a
//     record of that combat which the combat that loads the unit replaces, and the routine's own
//     counters and frame words (131:0x9C41F, 0x9C423, 0x9C55A; 160:0x9C41F, 0x9C423, 0x9C427,
//     0x9C540).

// The race a combat that loads the unit `unit` gives its battle record: Load_Battle_Unit copies
// its type row's (131:0x8EAEA), and BU_Apply_Specials overwrites it with Death for the Undead
// mutation (0x8F3E4) and for Black Channels (0x8F4A1), then with Chaos for a Chaos Channels
// outcome (0x8F6FE, 0x8F71B, 0x8F738), in that order (native/unitcalc.c). No other ported routine
// stores it. A hero's item enchantments, which BU_Construct adds to the enchantments it passes
// (0x8F005), carry no Black Channels bit the port states.
static int64_t loaded_battle_race(EngineState *g,const Rec__UNITS *unit){
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  int64_t race=row.race;
#if BUILD == COM1
  // CoM 1's BU_Apply_Specials stores the race in this order: Chaos for the Wings and Breath
  // outcomes (com1:0x8F46F, 0x8F48C), Death for Blood Lust, Undead and Animate Dead (0x8F49A,
  // 0x8F4BC, 0x8F50B), Chaos for the Armor outcome (0x8F757), and Fantastic of no realm for
  // Mystic Surge (0x8F79E) (native/unitcalc.c, its COM1 arms).
  if(unit->mutations&(UM_CHAOS_CHANNELS_WINGS|UM_CHAOS_CHANNELS_BREATH))race=rt_Chaos;
  if(unit->enchantments&(UE_BLOOD_LUST|UE_ANIMATED))race=rt_Death;
  if(unit->mutations&UM_UNDEAD)race=rt_Death;
  if(unit->mutations&UM_CHAOS_CHANNELS_ARMOR)race=rt_Chaos;
  if(unit->enchantments&UE_MYSTIC_SURGE)race=rt_Fantastic_No_Realm;
#else
  if(unit->mutations&UM_UNDEAD)race=rt_Death;
  if(unit->enchantments&UE_BLACK_CHANNELS)race=rt_Death;
  if(unit->mutations&(UM_CHAOS_CHANNELS_ARMOR|UM_CHAOS_CHANNELS_WINGS|UM_CHAOS_CHANNELS_BREATH))
    race=rt_Chaos;
#endif
  return race;
}

#if BUILD == COM1
// The Magic and Death Immunity bits of the battle record a combat that loads the unit `unit` gives
// it in CoM 1: the type row's Attribs_1, Death Immunity for Blood Lust, Undead and Animate Dead
// (com1:0x8F4C6, 0x8F515) and Magic Immunity for the enchantment (0x8F552); CoM 1 gives the Death
// race no immunity of its own (native/unitcalc.c, its COM1 arms).
static uint32_t loaded_battle_magic_death_immunity(EngineState *g,const Rec__UNITS *unit){
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  uint32_t attribs=row.Attribs_1;
  if(unit->enchantments&UE_MAGIC_IMMUNITY)attribs|=USA_IMMUNITY_MAGIC;
  if((unit->enchantments&(UE_BLOOD_LUST|UE_ANIMATED))||(unit->mutations&UM_UNDEAD))
    attribs|=USA_IMMUNITY_DEATH;
  return attribs&(USA_IMMUNITY_MAGIC|USA_IMMUNITY_DEATH);
}
#elif BUILD == CP160
// The Magic and Death Immunity bits of the battle record a combat that loads the unit `unit` gives
// it: Load_Battle_Unit copies its type row's Attribs_1 and BU_Construct copies the row's low byte
// again (160:0x8EEEF); BU_Apply_Specials adds Magic Immunity for the enchantment (0x8F564) and
// Death Immunity for the Death race (160:0x8F817), the race loaded_battle_race states
// (native/unitcalc.c). No other ported routine stores either bit. A hero's item enchantments, which
// BU_Construct adds to the enchantments it passes (0x8F005), carry no Magic Immunity bit the port
// states.
static uint32_t loaded_battle_magic_death_immunity(EngineState *g,const Rec__UNITS *unit){
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  uint32_t attribs=row.Attribs_1;
  if(unit->enchantments&UE_MAGIC_IMMUNITY)attribs|=USA_IMMUNITY_MAGIC;
  if(loaded_battle_race(g,unit)==rt_Death)attribs|=USA_IMMUNITY_DEATH;
  return attribs&(USA_IMMUNITY_MAGIC|USA_IMMUNITY_DEATH);
}
#endif

#if BUILD == COM1
// --- End_Of_Combat -- combat.c, section D37 ---
// CoM 1's post-combat routine, whose Zombie Mastery branch is D37's (F778, *CoM 1*): only that
// branch's stores on the persistent record `unit` are ported, in its order (com1:0x9C45B..0x9C49C),
// for the conversion's `cause`; its stores of `owner_idx` and `wx`/`wy`/`wp` are the translation's
// statements (see the notes above).
static void End_Of_Combat(EngineState *g,Rec__UNITS *unit,int32_t cause){
  ROUTINE();
  (void)g;
  PUT(unit,Sight_Range,COM1_ZOMBIES_SIGHT_RANGE,cause,0x9C45B);
  PUT(unit,type,UT_ZOMBIES,cause,0x9C460);
  PUT(unit,Finished,F778_UNITS_FINISHED_SET,cause,0x9C465);
  PUT(unit,moves2,F778_UNITS_MOVES2_CLEAR,cause,0x9C46A);
  PUT(unit,Status,F778_UNITS_STATUS_UNKNOWN_0,cause,0x9C46F);
  PUT(unit,XP,0,cause,0x9C47B);
  PUT(unit,Level,0,cause,0x9C49C);
}
#endif

// --- Post_Combat_Zombie_Mastery_Branch -- combat.c, section F778 ---
// The branch of the post-combat routine 0x9BCE0 that makes a dead unit Zombies, on the unit
// `unit_idx`, with the conversion's `cause`. Its tests, in order: the winning player's
// `Globals[2]`, Zombie Mastery, positive (131:0x9C3A2); the battle record's status 4 (0x9C3B9);
// in CP 1.60 only, the low byte of the battle record's Attribs_1 carrying neither Magic nor Death
// Immunity (160:0x9C3C9); its signed race below 0x0F (0x9C3D0); the unit's `Hero_Slot` 0xFF
// (0x9C3F5); and the winner's count of units below 9 (0x9C3FF). The first, second and last read
// the state of the combat the unit died in, which the calculator does not hold, and are taken as
// passed: the Ruling states that the conversion admitted the unit (CLAUDE.md, *Rulings*: a card
// that states an already-converted unit). The immunity bits and the race are the ones that
// combat's battle record held, loaded from the unit's records (loaded_battle_magic_death_immunity,
// loaded_battle_race): for the Ruling's High Men Spearmen, a record built from its type row, which
// carries neither immunity. A failing test writes
// nothing and returns its address; an admitted unit gets the row over its type, in CP 1.60 also
// `Finished` 1, `moves2` 0 and `Status` 0, then XP 0 and Level 0, and the branch returns 0. CoM 1's
// branch is D37's (`combat.c`, the CoM 1 `End_Of_Combat`; F778, *CoM 1*): CP 1.60's tests without
// the count cap, and CP 1.60's stores with `Sight_Range` 1 before the type; its battle-record
// stores (race Death, hits 3, com1:0x9C42A, 0x9C43C) are that combat's record.
static int64_t Post_Combat_Zombie_Mastery_Branch(EngineState *g,int64_t unit_idx,int32_t cause){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
#if BUILD == CP160 || BUILD == COM1
  if(loaded_battle_magic_death_immunity(g,unit)&F778_BU_ATTRIBS1_REFUSE_LOW_BYTE)
    return 0x9C3C9;                                                            // 160:0x9C3C9  com1:=
#endif
  if(!((int8_t)loaded_battle_race(g,unit)<F778_BU_RACE_UNKNOWN_0F))return 0x9C3D0; // 131:0x9C3D0
  if(unit->Hero_Slot!=F778_UNITS_HERO_SLOT_UNKNOWN_FF)return 0x9C3F5;          // 131:0x9C3F5
#if BUILD == MOM131
  PUT(unit,type,UT_ZOMBIES,cause,0x9C441);
  PUT(unit,XP,0,cause,0x9C483);
  PUT(unit,Level,0,cause,0x9C4A4);
#elif BUILD == CP160
  PUT(unit,type,UT_ZOMBIES,cause,0x9C460);
  PUT(unit,Finished,F778_UNITS_FINISHED_SET,cause,0x9C465);
  PUT(unit,moves2,F778_UNITS_MOVES2_CLEAR,cause,0x9C46A);
  PUT(unit,Status,F778_UNITS_STATUS_UNKNOWN_0,cause,0x9C46F);
  PUT(unit,XP,0,cause,0x9C47B);
  PUT(unit,Level,0,cause,0x9C49C);
#elif BUILD == COM1
  End_Of_Combat(g,unit,cause);
#endif
  return 0;
}

// --- Cast_Lycanthropy -- overland.c, section F778 ---
// The Lycanthropy routine 0xAD83C cast by the player `player_idx` on the unit `selected`, with the
// conversion's `cause`. Its test of whether the player is the human (131:0xAD856) takes the human
// branch, as the overland cast's tests do (OverlandCast_B29D4; CLAUDE.md, *Rulings*: the target
// screen). The computer's branch (0xAD991) and its target filter (0xE1708) restrict only the
// computer's choice of target and are not applied (CLAUDE.md, *Rulings*: the rounds before the
// click). On the human branch the picker (0xAD883) returns the clicked unit when the player owns
// it, and three tests then refuse it: an unsigned type below 0x23 (0xAD8A2), a type row with
// `Abilities` bit 0x0001 (0xAD8F4), and `mutations` carrying any of 0x3C (0xAD939). A refusal
// re-picks (0xAD8D7, 0xAD92A, 0xAD96E): the player picks the same unit again or cancels, so a
// refused cast writes nothing and returns the refusing site's address. An admitted pick
// (0xAD970) gets the low byte of SPELLDAT record 173's word +0x20 over its type (read at
// 0xADA48), XP 0 and Level 0, and the routine returns 0. CoM 1's tests are 1.31's at 1.31's
// addresses; between XP and Level it also clears five enchantments and the weapon quality
// (F778.in-place-conversions.evidence.md, *CoM 1*). Its pop with no push (com1:0xADA8C) leaves the
// return intact.
static int64_t Cast_Lycanthropy(EngineState *g,int64_t player_idx,int64_t selected,
                                int32_t cause){
  ROUTINE();
  OverlandPick pick=Overland_Target_Picker(g,DOS_PICK_OWN_UNIT_STACK,selected,
    player_idx);                                                               // 131:0xAD883
  if(pick.status!=F404_STATUS_CHOSEN)return pick.refused;                      // 131:0xAD88D
  Rec__UNITS *unit=engine_unit(g,pick.unit);
  if(unit->type<F778_UNITS_TYPE_UNKNOWN_23)return 0xAD8A2;                     // 131:0xAD8A2
  Rec_unit_types row;
  engine_unit_type(g,unit->type,&row);
  if(row.Abilities&F778_UA_UNKNOWN_0001)return 0xAD8F4;                        // 131:0xAD8F4
  if(unit->mutations&F778_LYCANTHROPY_REFUSED_MUTATIONS)return 0xAD939;        // 131:0xAD939
  uint8_t type=(uint8_t)spell_field(SPELL_LYCANTHROPY,SPELL_FIELD_EFFECT_LO);
  PUT(unit,type,type,cause,0xADA5A);
  PUT(unit,XP,0,cause,0xADA6B);
#if BUILD == COM1
  // Through the same unit pointer: the enchantments' high word ANDed with
  // COM1_LYCANTHROPY_KEPT_ENCHANTMENTS_HI, which clears Flame Blade, Holy Weapon, Heroism, Orihalcon
  // and Holy Armor, and the weapon-quality bits of `mutations` (com1:0xADA71, 0xADA77).
  PUT(unit,enchantments,unit->enchantments&COM1_LYCANTHROPY_KEPT_ENCHANTMENTS,cause,0xADA71);
  PUT(unit,mutations,unit->mutations&~(uint32_t)UM_WEAPON_QUALITY_MASK,cause,0xADA77);
#endif
  PUT(unit,Level,0,cause,0xADA7E);
  return 0;
}
