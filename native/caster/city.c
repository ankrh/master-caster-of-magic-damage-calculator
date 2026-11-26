// The routines of Caster.exe's `City` unit the preparation runs on the city that built the unit
// and on the combat city, ported on the engine state's records: `@City@refreshreplacedbuildings`
// (Reference docs/Caster binary/F938.evidence.md).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// `@City@refreshreplacedbuildings(c)` ($00534E60..$00535119): over `Buildings[1..Maxbuildings]`,
// every 2 becomes 1, then every -1 becomes 0, then, in increasing id, every building equal to 1
// whose `BuildingTable[i].Replaces` is nonzero marks the building it replaces 2. Pass 2's
// `debuglog` line ($00534F62..$00535033) writes no record and is not ported. Each `for` reads
// `Maxbuildings` once; `Buildings[i]` and `Buildings[Replaces]` are each checked against 1..100
// (BoundErr, which halts).
static void refreshreplacedbuildings(CasterEngineState *g,int64_t c){
  ROUTINE();
  Rec_Cities *city=city_record(g,c);
  const int64_t nb=VAR_MAXBUILDINGS;
  if(nb>100)HALT("refreshreplacedbuildings: Maxbuildings reads past Buildings[1..100].");
  for(int64_t i=1;i<=nb;i++)                                    // $00534EC5
    if(city->Buildings[i-1]==2)                                 // $00534EE3
      PUT_AT(city,Buildings,i-1,1,CAUSE_REPLACED_BUILDINGS,0x00534EFF);
  for(int64_t i=1;i<=nb;i++)                                    // $00534F18
    if(city->Buildings[i-1]==-1)                                // $00534F3A
      PUT_AT(city,Buildings,i-1,0,CAUSE_REPLACED_BUILDINGS,0x00534F5A);
  for(int64_t i=1;i<=nb;i++)                                    // $0053504D
    if(city->Buildings[i-1]==1){                                // $0053506F
      const int64_t r=VAR_BUILDINGTABLE_REPLACES[i-1];          // $00535098
      if(r!=0){
        if(r<1||r>100)
          HALT("refreshreplacedbuildings: Replaces fails its 1..100 check ($005350C3).");
        PUT_AT(city,Buildings,r-1,2,CAUSE_REPLACED_BUILDINGS,0x005350D1);
      }
    }
}
