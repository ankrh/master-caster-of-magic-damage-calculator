// Spell effects of Caster.exe's `Spells` unit, ported on the engine state's records:
// `ChaosChannelsEffect` (Reference docs/Caster binary/F346.evidence.md), `RemoveNormalUniteffects`
// (F276-source.evidence.md) and `WereWolfEffect` (F854.4.evidence.md).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Spells@RemoveNormalUniteffects(u)` ($5C4328..$5C459C): twelve overland enchantments cleared,
// in the routine's order, then experience 0 and level 1, on BaseUnits[u]. Overland enchantment k
// is the byte at +$56C + k, the field's index k - 1. Its stores name `cause`, its caller's.
static void RemoveNormalUniteffects(CasterEngineState *g,int64_t u,int32_t cause){
  ROUTINE();
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,40-1,0,cause,0x005C4353);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,39-1,0,cause,0x005C437F);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,38-1,0,cause,0x005C43AB);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,31-1,0,cause,0x005C43D7);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,33-1,0,cause,0x005C4403);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,34-1,0,cause,0x005C442F);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,35-1,0,cause,0x005C445B);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,4-1,0,cause,0x005C4487);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,56-1,0,cause,0x005C44B3);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,2-1,0,cause,0x005C44DF);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,3-1,0,cause,0x005C450B);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,1-1,0,cause,0x005C4537);
  PUT(base_unit(g,u),experience,0,cause,0x005C4563);
  PUT(base_unit(g,u),level,1,cause,0x005C4591);
}

// `@Spells@WereWolfEffect(u)` ($005C459C..$005C47E4): BaseUnits[u] becomes template 168,
// Werewolves, whole ($005C46D1), but for its own overland enchantments, which are saved
// ($005C45DA) and restored ($005C4706) and then less `RemoveNormalUniteffects`'s, and its owner,
// plane and square, saved and restored after. `Units[u]` is not written.
static void WereWolfEffect(CasterEngineState *g,int64_t u){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,u);
  uint8_t ef[100];
  for(int k=0;k<100;k++)ef[k]=b->OverlandEnchantmentFlags[k];      // $005C45CB..$005C45DA
  int64_t o=b->owner;                                               // $005C4600
  int64_t p=b->plane;                                               // $005C462F
  int64_t x=b->overlandx;                                           // $005C465D
  int64_t y=b->overlandy;                                           // $005C468B
  // BaseUnits[u] := Unittable[168], 481 dwords: every member, the template's value or 0.
  for(int32_t f=0;f<RECORD_FIELD_COUNT;f++){
    const RecordField *field=&RECORD_FIELDS[f];
    if(field->family!=RECORD_BaseUnits)continue;
    for(int32_t e=0;e<(field->count?field->count:1);e++)
      record_put(&b->head,f,field->count?e:RECORD_NO_INDEX,template_value(g,168,f,e),__func__,
        0x005C46D1,0,CAUSE_LYCANTHROPY);
  }
  for(int k=0;k<100;k++)PUT_AT(b,OverlandEnchantmentFlags,k,ef[k],CAUSE_LYCANTHROPY,0x005C4706);
  RemoveNormalUniteffects(g,u,CAUSE_LYCANTHROPY);                   // $005C470B
  if(o<-128||o>127)HALT("WereWolfEffect: owner fails its shortint range check ($005C4745).");
  PUT(b,owner,o,CAUSE_LYCANTHROPY,0x005C474D);
  PUT(b,plane,p,CAUSE_LYCANTHROPY,0x005C477B);
  PUT(b,overlandx,x,CAUSE_LYCANTHROPY,0x005C47A9);
  PUT(b,overlandy,y,CAUSE_LYCANTHROPY,0x005C47D7);
}

// The draw of `ChaosChannelsEffect`'s `Random(3)` whose store ($005C4288..$005C431A) sets the
// overland enchantment `drawn`: 0 for `EncCCArmor`, 1 for `EncCCFlight`, 2 for `EncCCBreath`, -1
// for any other, which no draw stores.
static int64_t ChaosChannelsDrawOf(int64_t drawn){
  if(drawn==ENC_CC_ARMOR)return 0;
  if(drawn==ENC_CC_FLIGHT)return 1;
  if(drawn==ENC_CC_BREATH)return 2;
  return -1;
}

// `ChaosChannelsEffect`'s test of the draw `i` on unit `u` (its loop body, $005C4120..$005C427E):
// the address of the last test that clears `b`, so that the loop draws again, or 0 where the draw
// stands. Draw 0 is Armor, 1 Flight and 2 Breath; any other draw stands and stores nothing.
static int64_t ChaosChannelsDrawRefusal(CasterEngineState *g,int64_t u,int64_t i){
  const Rec_BaseUnits *b=base_unit(g,u);
  int64_t site=0;
  switch(i){                                                        // $005C4120
    case 0:
      if(b->OverlandEnchantmentFlags[ENC_CC_ARMOR-1])site=0x005C415A;   // $005C415A
      break;
    case 1:
      if(b->OverlandEnchantmentFlags[ENC_CC_FLIGHT-1])site=0x005C4195;  // $005C4195
      if(b->flying)site=0x005C41C7;                                     // $005C41C7
      break;
    case 2:
      if(b->OverlandEnchantmentFlags[ENC_CC_BREATH-1])site=0x005C4202;  // $005C4202
      if(b->firebreath>0)site=0x005C4234;                               // $005C4234
      if(b->ranged>0&&VAR_CCRANGEDFBALLOWED==0)site=0x005C4275;         // $005C4266, $005C4275
      break;
  }
  return site;
}

// `@Spells@ChaosChannelsEffect(u)` ($005C4070..$005C4326): nothing where the unit's persistent
// overland layer holds a Chaos Channels outcome; else one outcome, drawn by `Random(3)` until the
// draw's test stands, stored on that layer. The draw is the one that stores `drawn`, the outcome
// the request states (CLAUDE.md, *Rulings*: the outcome is assumed drawn), whose test the request
// runner has found standing (native/caster/requests.c); the outcome stores name `cause`.
static void ChaosChannelsEffect(CasterEngineState *g,int64_t u,int64_t drawn,int32_t cause){
  ROUTINE();
  Rec_BaseUnits *b=base_unit(g,u);
  // The entry tests, which the admission's C19 ($0053E408) refuses before a cast reaches them:
  // `RecalculateUnits` merges the overland layer into the calculated flags it reads.
  if(b->OverlandEnchantmentFlags[ENC_CC_ARMOR-1]                    // $005C409D
     ||b->OverlandEnchantmentFlags[ENC_CC_FLIGHT-1]                 // $005C40CF
     ||b->OverlandEnchantmentFlags[ENC_CC_BREATH-1])                // $005C4101
    HALT("ChaosChannelsEffect: the unit holds an outcome, so no draw is made for the request's.");
  const int64_t i=ChaosChannelsDrawOf(drawn);                       // $005C4118
  if(i<0)HALT("ChaosChannelsEffect: the request states no outcome a draw of Random(3) stores.");
  if(ChaosChannelsDrawRefusal(g,u,i))                               // $005C427E
    HALT("ChaosChannelsEffect: no draw stands for the request's outcome, which its runner "
      "refuses.");
  switch(i){                                                        // $005C4288
    case 0:PUT_AT(b,OverlandEnchantmentFlags,ENC_CC_ARMOR-1,1,cause,0x005C42BE);break;
    case 1:PUT_AT(b,OverlandEnchantmentFlags,ENC_CC_FLIGHT-1,1,cause,0x005C42EC);break;
    case 2:PUT_AT(b,OverlandEnchantmentFlags,ENC_CC_BREATH-1,1,cause,0x005C431A);break;
  }
}
