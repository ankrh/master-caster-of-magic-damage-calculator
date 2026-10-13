// Overland casts: the overland unit-enchantment cast's target screen, picker and writer (MoM 1.31),
// the routines of `Reference docs/DOS reconstructed/overland.c`: the F404 section (the class-1/15
// case of the overland cast routine 0xB29D4, the helper 0x986BD and the Chaos Channels routine
// 0xA4EEE), the F404b section (the picker 0x50200) and the F250.3 writer splice (0xB36D9..0xB3766);
// and the stores of the two conversions that make a unit in place, from the F778 sections of
// `combat.c` (the post-combat routine's Zombie Mastery branch) and `overland.c` (Lycanthropy).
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
// scan, 0xB4832) use the side the card states.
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
//     (131:0xB4886..0xB48B0), which F398 does not collate and no ported routine reads.
// A refusal re-picks (F404, *The class-1/15 human loop*); the player picks the request's target
// again or cancels, so a refused request writes nothing, and its outcome names the refusing site.
// Part of the engine module; included by native/engine.c, not compiled alone.

// --- unit_not_fantastic_or_undead_986BD(unit_idx) -- overland.c, section F404 ---
static int64_t unit_not_fantastic_or_undead_986BD(EngineState *g,int64_t unit_idx){
  ROUTINE();
  int64_t result=1;                                                            // 131:0x986C5
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  Rec_unit_types type;
  engine_unit_type(g,unit->type,&type);
  if((type.Abilities&UA_FANTASTIC)                                             // 131:0x986E1
      ||(unit->mutations&UM_UNDEAD)){                                          // 131:0x986F5
    result=0;                                                                  // 131:0x986FC
  }
  return result;                                                               // 131:0x986FE
}

// What the picker and the screens return: the status, the unit picked, and the address of the site
// that refused the pick (JavaScript's `131:<address>`), 0 where none did.
typedef struct{int64_t status;int64_t unit;int64_t refused;}OverlandPick;

// --- Overland_Target_Picker(mode, ...) -- overland.c, section F404b ---
// Mode DOS_PICK_OWN_UNIT_STACK, the one both screen callers pass (131:0xB3074, 0xA4F56). The
// picker returns 1 with the clicked unit only when its `owner_idx` equals `g_BD8C`
// (131:0x50404..0x50430); a click on any other unit admits nothing, and the player cancels
// (131:0x50314). `screen_player` is `g_BD8C` (the target-screen Ruling).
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
// persistent enchantment it reads, and the refusing site. Enchantment bit 0x20 is Wraith Form; its
// message names Magic Immunity (a game bug, kept).
static const struct{int32_t spell;uint32_t enchantment;int32_t site;}F404_SCREEN_TESTS[]={
  {SPELL_STONE_SKIN,UE_IRON_SKIN,0xB311D},
  {SPELL_RESIST_ELEMENTS,UE_ELEMENTAL_ARMOR,0xB317A},
  {SPELL_RESIST_MAGIC,UE_WRAITH_FORM,0xB31D7},
};
// The screen's tests of the unit type's ability words (F404_SCREEN_TYPE_TESTS): the record, the
// word, the bit and the refusing site.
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

// --- OverlandCast_B29D4(player_idx) -- overland.c, section F404, and its common exit ---
// The class-1/15 case and the class-5 case's Chaos Channels call, for a request: `spell_idx` is
// the player word the routine loads (131:0xB2A03), `selected` the unit the player clicks, and
// `draw` the Chaos Channels face (Apply_Chaos_Channels), and `cause` the cast's, its request's
// control (NativeRequest), which the writer's mask store states.
static OverlandCast OverlandCast_B29D4(EngineState *g,int64_t spell_idx,int64_t selected,
                                       int64_t player_idx,int64_t draw,int32_t cause){
  ROUTINE();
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
      // Every test runs; the first that fails names the refusal.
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
      if((type==SPELL_CLASS_UNKNOWN_0F                                         // 131:0xB3226
          ||spell_idx==SPELL_CHAOS_CHANNELS)                                   // 131:0xB322D
          &&unit_not_fantastic_or_undead_986BD(g,u)==0){                       // 131:0xB3235
        FAIL(0xB323B);
      }
      for(int i=0;i<(int)(sizeof F404_SCREEN_TYPE_TESTS/sizeof F404_SCREEN_TYPE_TESTS[0]);i++){
        if(spell_idx!=F404_SCREEN_TYPE_TESTS[i].spell)continue;
        Rec_unit_types row;
        engine_unit_type(g,unit->type,&row);
        if(type_word(&row,F404_SCREEN_TYPE_TESTS[i].word)&F404_SCREEN_TYPE_TESTS[i].bit)
          FAIL(F404_SCREEN_TYPE_TESTS[i].site);
      }
      if(spell_idx==SPELL_BLACK_CHANNELS                                       // 131:0xB35DE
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
  if(refused)return (OverlandCast){.stored=0,.refused=refused};
  return (OverlandCast){.stored=stored,.refused=0};
}

// --- ChaosChannels_A4EEE(player_idx) -- overland.c, section F404 ---
// The screen for record 93 (131:0xA4EEE): a pick is refused, and re-picked, when the unit's type
// is Fantastic or its `mutations` carry a Chaos Channels outcome or Undead (0x3C). Returns the
// status, and the refusing site when the pick is refused or the stated draw cannot be stored.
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
static void overland_writer_splice(EngineState *g,int64_t spell_idx,int64_t unit_idx,
                                   int32_t cause){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  uint32_t lo=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_LO);
  uint32_t hi=(uint32_t)spell_field(spell_idx,SPELL_FIELD_EFFECT_HI);
  uint32_t mask=lo|(hi<<16);                                                   // 131:0xB36FE..0xB3710
  PUT(unit,enchantments,(int64_t)(unit->enchantments|mask),cause,0xB3718);
  if(spell_idx==SPELL_HEROISM){                                                // 131:0xB371C
    // The call's AX, stored as its low byte (131:0xB3725, 0xB3738).
    PUT(unit,Level,Calc_Unit_Level(g,unit_idx),CAUSE_HEROISM,0xB3738);
  }
  if(spell_idx==SPELL_BLACK_CHANNELS){                                         // 131:0xB373C
    PUT(unit,mutations,unit->mutations|UM_UNDEAD,CAUSE_BLACK_CHANNELS,0xB3762);
  }
}

// --- The conversions that make a unit in place (`Reference docs/DOS reconstructed/
// F778.in-place-conversions.evidence.md`) ---
//
// A roster card of a row the game also makes from a normal unit in place states that unit as
// converted from High Men Spearmen (CLAUDE.md, *Rulings*; `in_place_conversion`,
// native/prepare.c). Each routine below ports the stores of its conversion that the persistent
// unit keeps. Not ported, and why nothing modelled depends on it:
//   - the admission tests (Zombie Mastery 131:0x9C3A2..0x9C3FF; Lycanthropy's player-0 tests
//     0xAD8A2, 0xAD8F4, 0xAD939 and the computer's target filter 0xE1708): the Ruling states that
//     the conversion admitted the unit;
//   - Lycanthropy's picker, message and display calls (0xAD847, 0xAD850, 0xAD883, 0xAD8A9..0xAD968,
//     0xAD991, 0xAD9DF..0xADA3F, 0xADA87), whose effects are not reconstructed and which no ported
//     routine reads back;
//   - Zombie Mastery's stores of the earlier combat's state: `owner_idx` (0x9C464) and
//     `wx`/`wy`/`wp` (0x9C4C7..0x9C50A), which the translation states as the card's side and the
//     combat square, the battle record's `Cur_Figures`, `Max_Figures`, `front_figure_damage` and
//     `status` (0x9C51E..0x9C555), a record of that combat which the combat that loads the unit
//     replaces, and the routine's own counters (0x9C41F, 0x9C423, 0x9C55A).

// --- Post_Combat_Zombie_Mastery_Branch -- combat.c, section F778 ---
// The branch of the post-combat routine 0x9BCE0 that makes a dead unit Zombies: the row over the
// unit's type, XP 0 and Level 0, with the conversion's `cause`.
static void Post_Combat_Zombie_Mastery_Branch(EngineState *g,int64_t unit_idx,int32_t cause){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  PUT(unit,type,UT_ZOMBIES,cause,0x9C441);
  PUT(unit,XP,0,cause,0x9C483);
  PUT(unit,Level,0,cause,0x9C4A4);
}

// --- Cast_Lycanthropy -- overland.c, section F778 ---
// The Lycanthropy routine 0xAD83C's stores on its target: the low byte of SPELLDAT record 173's
// word +0x20 over the unit's type (read at 131:0xADA48), XP 0 and Level 0, with the conversion's
// `cause`.
static void Cast_Lycanthropy(EngineState *g,int64_t unit_idx,int32_t cause){
  ROUTINE();
  Rec__UNITS *unit=engine_unit(g,unit_idx);
  uint8_t type=(uint8_t)spell_field(SPELL_LYCANTHROPY,SPELL_FIELD_EFFECT_LO);
  PUT(unit,type,type,cause,0xADA5A);
  PUT(unit,XP,0,cause,0xADA6B);
  PUT(unit,Level,0,cause,0xADA7E);
}
