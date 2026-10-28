// Spell effects of Caster.exe's `Spells` unit, ported on the engine state's records:
// `RemoveNormalUniteffects` (Reference docs/Caster binary/F276-source.evidence.md) and
// `WereWolfEffect` (F854.4.evidence.md).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@Spells@RemoveNormalUniteffects(u)` ($5C4328..$5C459C): twelve overland enchantments cleared,
// in the routine's order, then experience 0 and level 1, on BaseUnits[u]. Overland enchantment k
// is the byte at +$56C + k, the field's index k - 1.
static void RemoveNormalUniteffects(CasterEngineState *g,int64_t u){
  ROUTINE();
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,40-1,0,CAUSE_LYCANTHROPY,0x005C4353);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,39-1,0,CAUSE_LYCANTHROPY,0x005C437F);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,38-1,0,CAUSE_LYCANTHROPY,0x005C43AB);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,31-1,0,CAUSE_LYCANTHROPY,0x005C43D7);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,33-1,0,CAUSE_LYCANTHROPY,0x005C4403);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,34-1,0,CAUSE_LYCANTHROPY,0x005C442F);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,35-1,0,CAUSE_LYCANTHROPY,0x005C445B);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,4-1,0,CAUSE_LYCANTHROPY,0x005C4487);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,56-1,0,CAUSE_LYCANTHROPY,0x005C44B3);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,2-1,0,CAUSE_LYCANTHROPY,0x005C44DF);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,3-1,0,CAUSE_LYCANTHROPY,0x005C450B);
  PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,1-1,0,CAUSE_LYCANTHROPY,0x005C4537);
  PUT(base_unit(g,u),experience,0,CAUSE_LYCANTHROPY,0x005C4563);
  PUT(base_unit(g,u),level,1,CAUSE_LYCANTHROPY,0x005C4591);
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
  RemoveNormalUniteffects(g,u);                                     // $005C470B
  if(o<-128||o>127)HALT("WereWolfEffect: owner fails its shortint range check ($005C4745).");
  PUT(b,owner,o,CAUSE_LYCANTHROPY,0x005C474D);
  PUT(b,plane,p,CAUSE_LYCANTHROPY,0x005C477B);
  PUT(b,overlandx,x,CAUSE_LYCANTHROPY,0x005C47A9);
  PUT(b,overlandy,y,CAUSE_LYCANTHROPY,0x005C47D7);
}
