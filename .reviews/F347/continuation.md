# F347 continuation evidence (answers to both agents' evidence requests)

Same frozen `Caster.exe` as `packet.md`. Reproduce with `python .reviews/F347/extract_continuation.py`. Supplied identically to both derivation agents.

Not supplied (remain opaque boundaries): the IniFile virtual reader behind `call [ebx+4]`, the body of `$409DE8`, and the cached `Spells.dat` path. `$409DE8` is TD32 `@System@@UStrEqual`; `$421D14` is TD32 `?`.

## Global names

- `[$70969C]` -> `$16BAA7E0` `@Vars@CD` (the operand holds the address of the variable; `Immunitycheck` reads `[that address + $4594]`).
- `[$709188]` -> `$0BB78248` `@Vars@GD`; `Immunitycheck` reads the byte at that address `+ $AFB8417`.

### Census of other code using the same displacements (reconnaissance)

Byte scan of `$401000..$680000` for each 4-byte displacement, grouped by enclosing TD32 procedure. A hit is a byte match, not a decoded operand; the base register is not checked.

- `$00004594`: {'@Spelltargeting@Immunitycheck': 1, '@Combat@CombatEndTurn': 3, '@Combat@Normalcombat': 1, '@Spells@DispelMagic': 3, '@Castercore@SetAutoMode': 1, '@Castercore@GetAutoMode': 1, '@Castercore@HandleAutoTurn': 2}
- `$AFB8417` (= `$AFB840F + 8`) — the `Immunitycheck` byte: {'@Spelltargeting@Immunitycheck': 1}
- `$AFB840F` (= `$AFB840F + 0`): {'@Scripts@EvaluateExpression': 1, '@Castercore@ScoreModifier': 1, '@Castercore@SetScoreModifier': 1}
- `$AFB8410` (= `$AFB840F + 1`): {'?': 1, '@Preparecombat@IsStrategic': 1, '@Automaticcombat@StrategicCombatProcess': 1}
- `$AFB8416` (= `$AFB840F + 7`): {'@Game@RandomEvents': 1, '@Neutrals@GenerateRaiders': 1, '@Neutrals@Generatemonsters': 1}
- `$AFB8418` (= `$AFB840F + 9`): {'@Newgame@GenerateNewGame': 1}
- `$AFB8474` (= `$AFB840F + 101`): {'?': 1, '@Newgame@GenerateNewGame': 1, '@Init@ClearGameVariables': 1, '@Castercore@LastOverlandPage': 1, '@Castercore@SetLastOverlandPage': 1}
- `$AFB8478` (= `$AFB840F + 105`): {'?': 1, '@Newgame@GenerateNewGame': 1, '@Diplomacy@AIAudienceDeciderMAIN': 1, '@Map@ScoutInRange': 1, '@Game@Endturn': 2, '@Ai@ProcessAITurn': 1, '@Castercore@FinalWar': 1}

## @Spells@SpellIDToUnitEnchantment, complete routine (TD32 length $7D): `[$5C2F24,$5C2FA1)` — 37 instructions; SHA256 `19177440ba9ab86e33949cbb6559001f665d7176c3459b03c1204a60aa8c2b44`

Enclosing TD32 procedure: `@Spells@SpellIDToUnitEnchantment`; locals: [ebp-0x8] Result, [ebp-0x4] sp

```text
5C2F24  55                     push    ebp
5C2F25  8bec                   mov     ebp, esp
5C2F27  83c4f8                 add     esp, -8
5C2F2A  8945fc                 mov     dword ptr [ebp - 4{sp}], eax
5C2F2D  8b45fc                 mov     eax, dword ptr [ebp - 4{sp}]
5C2F30  3d90010000             cmp     eax, 0x190
5C2F35  7605                   jbe     0x5c2f3c
5C2F37  e8a43fe4ff             call    0x406ee0  ; @System@@BoundErr
5C2F3C  6bc017                 imul    eax, eax, 0x17
5C2F3F  7105                   jno     0x5c2f46
5C2F41  e8a23fe4ff             call    0x406ee8  ; @System@@IntOver
5C2F46  8b1564817000           mov     edx, dword ptr [0x708164]
5C2F4C  8b84c290000000         mov     eax, dword ptr [edx + eax*8 + 0x90]
5C2F53  8945f8                 mov     dword ptr [ebp - 8{Result}], eax
5C2F56  837df800               cmp     dword ptr [ebp - 8{Result}], 0
5C2F5A  7507                   jne     0x5c2f63
5C2F5C  c745f8ffffffff         mov     dword ptr [ebp - 8{Result}], 0xffffffff
5C2F63  8b45fc                 mov     eax, dword ptr [ebp - 4{sp}]
5C2F66  3d90010000             cmp     eax, 0x190
5C2F6B  7605                   jbe     0x5c2f72
5C2F6D  e86e3fe4ff             call    0x406ee0  ; @System@@BoundErr
5C2F72  6bc017                 imul    eax, eax, 0x17
5C2F75  7105                   jno     0x5c2f7c
5C2F77  e86c3fe4ff             call    0x406ee8  ; @System@@IntOver
5C2F7C  8b1564817000           mov     edx, dword ptr [0x708164]
5C2F82  8b44c22c               mov     eax, dword ptr [edx + eax*8 + 0x2c]
5C2F86  83e801                 sub     eax, 1
5C2F89  740f                   je      0x5c2f9a
5C2F8B  83c0f4                 add     eax, -0xc
5C2F8E  83e804                 sub     eax, 4
5C2F91  7207                   jb      0x5c2f9a
5C2F93  c745f8ffffffff         mov     dword ptr [ebp - 8{Result}], 0xffffffff
5C2F9A  8b45f8                 mov     eax, dword ptr [ebp - 8{Result}]
5C2F9D  59                     pop     ecx
5C2F9E  59                     pop     ecx
5C2F9F  5d                     pop     ebp
5C2FA0  c3                     ret
```

## INI loader block storing spell-table byte `+$5D` (the gap between F-5B and F-5C): `[$62D4A7,$62D530)` — 34 instructions; SHA256 `3770e590fb3040c0c3abb7bc5718975da6da5f6ae55c84240318ca7b59a5792d`

Enclosing TD32 procedure: `@Init@LoadSpellsINI`; locals: [ebp-0x260] uf, [ebp-0xc] IniFile, [ebp-0x8] j, [ebp-0x4] i

```text
62D4A7  6890e06200             push    0x62e090
62D4AC  8d859cfaffff           lea     eax, [ebp - 0x564]
62D4B2  50                     push    eax
62D4B3  8d9598faffff           lea     edx, [ebp - 0x568]
62D4B9  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D4BC  e85348dfff             call    0x421d14  ; ?
62D4C1  8b9598faffff           mov     edx, dword ptr [ebp - 0x568]
62D4C7  b9ece56200             mov     ecx, 0x62e5ec
62D4CC  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D4CF  8b18                   mov     ebx, dword ptr [eax]
62D4D1  ff5304                 call    dword ptr [ebx + 4]
62D4D4  8b859cfaffff           mov     eax, dword ptr [ebp - 0x564]
62D4DA  bacce06200             mov     edx, 0x62e0cc
62D4DF  e804c9ddff             call    0x409de8  ; @System@@UStrEqual
62D4E4  7526                   jne     0x62d50c
62D4E6  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D4E9  3d90010000             cmp     eax, 0x190
62D4EE  7605                   jbe     0x62d4f5
62D4F0  e8eb99ddff             call    0x406ee0  ; @System@@BoundErr
62D4F5  6bc017                 imul    eax, eax, 0x17
62D4F8  7105                   jno     0x62d4ff
62D4FA  e8e999ddff             call    0x406ee8  ; @System@@IntOver
62D4FF  8b1564817000           mov     edx, dword ptr [0x708164]
62D505  c644c25d01             mov     byte ptr [edx + eax*8 + 0x5d], 1
62D50A  eb24                   jmp     0x62d530
62D50C  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D50F  3d90010000             cmp     eax, 0x190
62D514  7605                   jbe     0x62d51b
62D516  e8c599ddff             call    0x406ee0  ; @System@@BoundErr
62D51B  6bc017                 imul    eax, eax, 0x17
62D51E  7105                   jno     0x62d525
62D520  e8c399ddff             call    0x406ee8  ; @System@@IntOver
62D525  8b1564817000           mov     edx, dword ptr [0x708164]
62D52B  c644c25d00             mov     byte ptr [edx + eax*8 + 0x5d], 0
```

## @Castercore@SetAutoMode, complete routine (TD32 length $18): `[$645824,$64583C)` — 10 instructions; SHA256 `b4a8df22368b2076b677ff4657ab8f4c2cc0381e36e82be6eef28f9005843875`

Enclosing TD32 procedure: `@Castercore@SetAutoMode`; locals: [ebp-0x4] i

```text
645824  55                     push    ebp
645825  8bec                   mov     ebp, esp
645827  51                     push    ecx
645828  8945fc                 mov     dword ptr [ebp - 4{i}], eax
64582B  a19c967000             mov     eax, dword ptr [0x70969c]
645830  8b55fc                 mov     edx, dword ptr [ebp - 4{i}]
645833  899094450000           mov     dword ptr [eax + 0x4594], edx
645839  59                     pop     ecx
64583A  5d                     pop     ebp
64583B  c3                     ret
```

## @Castercore@GetAutoMode, complete routine (TD32 length $18): `[$64583C,$645854)` — 10 instructions; SHA256 `0121107f75afcab5b93f3697c9121bf3d825098bc8b0999d0298f9835b00bbda`

Enclosing TD32 procedure: `@Castercore@GetAutoMode`; locals: [ebp-0x4] Result

```text
64583C  55                     push    ebp
64583D  8bec                   mov     ebp, esp
64583F  51                     push    ecx
645840  a19c967000             mov     eax, dword ptr [0x70969c]
645845  8b8094450000           mov     eax, dword ptr [eax + 0x4594]
64584B  8945fc                 mov     dword ptr [ebp - 4{Result}], eax
64584E  8b45fc                 mov     eax, dword ptr [ebp - 4{Result}]
645851  59                     pop     ecx
645852  5d                     pop     ebp
645853  c3                     ret
```

- `$62E5EC` UnicodeString `'NonHero'` (key literal of the `+$5D` block)

Reviewed boundary (existing project evidence, not re-derived here), quoted verbatim:

```text
F250.2.loader.evidence.md:39: | INI key | UTF-16 literal | Passed default | Dword store |
F250.2.loader.evidence.md:40: |---|---|---:|---|
F250.2.loader.evidence.md:41: | SpellTypeGroup | 0x62DD04 | 0 | 0x62BD5C → `[M32[0x708164] + i*0xB8 + 0x2C]` |
F250.2.loader.evidence.md:42: | EnchantmentID | 0x62E038 | −1 | 0x62C4DE → `[M32[0x708164] + i*0xB8 + 0x90]` |
```

## Source headers (declarations, not reconstructions; the headers are a minor version behind the binary, so check any computed offset against an executable anchor)

`SharedConstants.pas` constants:

```text
SharedConstants.pas 1: unit SharedConstants;
SharedConstants.pas 2:
SharedConstants.pas 3: interface
SharedConstants.pas 4:
SharedConstants.pas 5: Const VERSION = '1.05.00, 2023-06-21';
SharedConstants.pas 6:       Fulldebugtestuntil = 1;    // Debug feature
SharedConstants.pas 7:
SharedConstants.pas 8: Const MaxMaxGameOptions=100;
SharedConstants.pas 9: Const MaxWizardPortraits=14;
SharedConstants.pas 10: Const MaxRetorts = 18;
SharedConstants.pas 11: Const MaxItemtypes = 10;    // Sword, Armor, Accessory etc
SharedConstants.pas 12: Const MaxMaxWizards = 13;   // Highest amount of supported AI wizards in a game (player 0 is always the human player)
SharedConstants.pas 13: Const Maxqueuesize = 100;   // Maximal amount of entires in building queues
SharedConstants.pas 14: Const Maxunitslots = 39999;
SharedConstants.pas 15: Const Maxcityslots = 1000;
SharedConstants.pas 16: Const Maxunittypesarraysize = 400; // Highest amount of different unit types supported
SharedConstants.pas 17: Const MaxHeroes = 6; // Maximal heroes per player
SharedConstants.pas 18: Const NofPlanes = 2;
SharedConstants.pas 19: Const MaxMaxBuildings = 100; // Maximal amount of building types supported in the game (with modding)
SharedConstants.pas 20: Const MaxMaxitempowers = 150; // Maximal amount of different item powers supported (with modding)
SharedConstants.pas 21: Const MaxMaxherotypes = 85; // Maximal different type of hero units supported (with modding)
SharedConstants.pas 22: Const MaxMaxspells = 400; // Maximal amount of spells supported (with modding)
SharedConstants.pas 23: Const MaxMaxraces = 100; // Maximal amount of races supported (with modding)
SharedConstants.pas 24: Const maxturns = 10000; // Highest overland game turn
SharedConstants.pas 25: Const CSX = 29; // Combat map size X
SharedConstants.pas 26: Const CSY = 29; // Combat map size Y
SharedConstants.pas 27: Const MaxMaxlevel=20; // Highest maximal unit or hero level with modding
SharedConstants.pas 28: Const MaxMaxGlobals = 100; // Highest amount of global enchantments with modding
SharedConstants.pas 29: Const MaxMaxEnchantmentFlag = 100;  // Same for unit enchantments
SharedConstants.pas 30: Const MaxMaxCityBuffs = 100; // And city enchantments
SharedConstants.pas 31: Const Maxmaxcombatenchantments = 100;
SharedConstants.pas 32: Const MaxRealm = 5;
SharedConstants.pas 33: Const NeutralplayerID = 15;
SharedConstants.pas 34: Const MaxDifficulty=9;
SharedConstants.pas 35: Const MaxLandSize=8;
SharedConstants.pas 36: Const MaxMagicPower=6;
SharedConstants.pas 37: Const MaxClimate=6;
SharedConstants.pas 38: Const MaxMinerals=4;
SharedConstants.pas 39: Const MaxContSizes=6;
SharedConstants.pas 40: Const MaxLandtype = 16;
SharedConstants.pas 41: Const Maxpersonality = 6;
SharedConstants.pas 42: Const Maxobjective = 6;
SharedConstants.pas 43: Const MaxOreType = 12;
SharedConstants.pas 44: Const Maxvault = 8; // Available space in wizard valuts
SharedConstants.pas 45: Const MaxVortex = 3; // Maximal allowed magic vortexes per player
SharedConstants.pas 46: Const MaxMaxrangedtype=100; // Highest ranged type valid on a unit (RangedType.INI)
SharedConstants.pas 47: Const maxitemslottypes=6;
SharedConstants.pas 48: Const maxpredefined = 250;
SharedConstants.pas 49: Const CastedFromItem = -999999; // Add this to Caster value if an item or ability is used from a unit
SharedConstants.pas 50:       maxmaxheroability = 50;
SharedConstants.pas 51:       MaxMaxevents = 100;
SharedConstants.pas 52:       // map size
SharedConstants.pas 53:       MaxXArea = 200;
SharedConstants.pas 54:       MaxYArea = 200;
SharedConstants.pas 55:       maxtowerslots  = 18;
SharedConstants.pas 56:       maxnodeslots = 300;
SharedConstants.pas 57:       maxlairslots = 1000;
SharedConstants.pas 58:       NofSkyFire = 3; // Number of Sky Fire Bolts
SharedConstants.pas 59:       NofACEffects=7;
SharedConstants.pas 60: Const Dirx: array [1 .. 4] of integer = (1, 0, -1, 0); // Map processing
```

`Typedec.pas` `EnchFlagT` and the whole `unitT` declaration:

```text
Typedec.pas 147: Type EnchFlagT = array[1..maxmaxenchantmentflag] of boolean;
```

```text
Typedec.pas 161: type unitT = record
Typedec.pas 162:   name : str30;
Typedec.pas 163:   attack, ranged : integer;
Typedec.pas 164:   rangedtype : integer;
Typedec.pas 165:   thrown : integer;
Typedec.pas 166:   firebreath,lightningbreath : integer;
Typedec.pas 167:   deathgaze,stoninggaze,doomgaze : integer;
Typedec.pas 168:   maxammo, ammo : integer;
Typedec.pas 169:   hitchance,defendchance : integer;
Typedec.pas 170:   hitchancethrown,hitchancebreath,hitchancemelee,hitchanceranged : integer;  // Additional chance to hit on top of the default for specific attacks
Typedec.pas 171:   defense,resistance : integer;
Typedec.pas 172:   expvalue : integer;
Typedec.pas 173:   goldupkeep : integer;
Typedec.pas 174:   manaupkeep : integer;
Typedec.pas 175:   foodupkeep : integer;
Typedec.pas 176:   race : integer;
Typedec.pas 177:   hp : integer;
Typedec.pas 178:   scouting : integer;
Typedec.pas 179:   figures : integer;
Typedec.pas 180:   roadbuilding : integer;
Typedec.pas 181:   savemodifier : integer;
Typedec.pas 182:
Typedec.pas 183:   rqbuilding : array[1..3] of integer;
Typedec.pas 184:   famerequirement : integer;
Typedec.pas 185:   laircost : integer;
Typedec.pas 186:   productioncost : integer;
Typedec.pas 187:
Typedec.pas 188:   aigroupingpriority : integer;
Typedec.pas 189:   aiproductionpriority : integer;
Typedec.pas 190:   aigarrisonpriority : integer;
Typedec.pas 191:   sound : word;
Typedec.pas 192:
Typedec.pas 193:   Sailing,Waterwalking,flying,teleporting,forester,mountaineer,merging : boolean;
Typedec.pas 194:   Fireimmunity,stoningimmunity,missileImmunity,illusionimmunity,coldimmunity,magicimmunity,deathimmunity,poisonimmunity,weaponimmunity : boolean;
Typedec.pas 195:   transport : boolean;
Typedec.pas 196:   Lucky : boolean;
Typedec.pas 197:   Displayrace,immolation : boolean;
Typedec.pas 198:   fear : boolean;
Typedec.pas 199:   Fantastic,LargeShield,Planeshifting,wallcrusher,healer,createoutpost,invisible,createundead : boolean;
Typedec.pas 200:   longrange,quickcasting,meld,noncorporeal,windwalking,purify,negatefirststrike : boolean;
Typedec.pas 201:   firststrike, lightningresist, healingaura,bloodsucker: boolean;
Typedec.pas 202:
Typedec.pas 203:   ishero : boolean;
Typedec.pas 204:   equip : array[1..3] of ItemT;
Typedec.pas 205:
Typedec.pas 206:   Spellability : smallint;
Typedec.pas 207:   maxcharges,chargesleft : shortint;
Typedec.pas 208:   ResistToAll,HolyBonus : shortint;
Typedec.pas 209:   regeneration : shortint;
Typedec.pas 210:   attackflags, meleeflags,rangedflags : attackflagsT;
Typedec.pas 211:
Typedec.pas 212:   overlandx,overlandy : integer;
Typedec.pas 213:   otherplanex,otherplaney : integer; // use while in towers
Typedec.pas 214:   overlandtox,overlandtoy,combattox,combattoy,disembarktox,disembarktoy : integer;
Typedec.pas 215:   settlertox,settlertoy : integer;
Typedec.pas 216:   plane : integer;
Typedec.pas 217:   overlandmaxmoves,overlandmovesleft : integer;
Typedec.pas 218:
Typedec.pas 219:   cox,coy, unused1 {combatfacing} : integer;
Typedec.pas 220:   unused2,unused3,unused4,unused5
Typedec.pas 221:   {coanix,coaniy, coaniframe,groundmerge} : shortint; // combat movement animation
Typedec.pas 222:   combatmaxmoves : smallint;
Typedec.pas 223:   combatmovesleft : smallint;
Typedec.pas 224:
Typedec.pas 225:   overlandcommand : shortint;
Typedec.pas 226:   level : shortint;
Typedec.pas 227:   experience : smallint;
Typedec.pas 228:
Typedec.pas 229:   Totaldamage : smallint;
Typedec.pas 230:   Irrecoverabledamage : smallint;
Typedec.pas 231:   Undeaddamage : smallint;
Typedec.pas 232:   Overdamage : smallint;
Typedec.pas 233:   foughtalready : boolean;
Typedec.pas 234:   EnchantmentFlags : EnchFlagT;
Typedec.pas 235:   OverlandEnchantmentFlags : EnchFlagT;
Typedec.pas 236:   CombatEnchantmentFlags : EnchFlagT;
Typedec.pas 237:   ItemEnchantmentFlags : EnchFlagT;
Typedec.pas 238:   owner : shortint;
Typedec.pas 239:   combatattacksdone : shortint;
Typedec.pas 240:   PandoraBoxBudget : smallint;
Typedec.pas 241:   dead,fleeing,undeaded,irrecoverable,incombat : boolean;
Typedec.pas 242:   bonushp : smallint; // from draining effects
Typedec.pas 243:   goldhp : smallint; // hp icons that need to be displayed in bonus color
Typedec.pas 244:   maxmp, mp : smallint;
Typedec.pas 245:   suppression : smallint;
Typedec.pas 246:   unittype : smallint;
Typedec.pas 247:   herotype : smallint;
Typedec.pas 248:   webleft,confusioneffect : shortint;
Typedec.pas 249:   combatsummoned : boolean;
Typedec.pas 250:   laircontent : boolean;
Typedec.pas 251:   stasisnextturn : boolean;
Typedec.pas 252:
Typedec.pas 253:   ainotdone : boolean;
Typedec.pas 254:   AIstayBehindWalls : boolean;
Typedec.pas 255:   Aicombatwaiting : boolean;
Typedec.pas 256:   Neutrallock : shortint;
Typedec.pas 257:
Typedec.pas 258:   attackbonus,defensebonus,resistancebonus,rangedbonus : smallint; // needed for gold icons. calculate grey icons from difference between base and current
Typedec.pas 259:   attackpenal,defensepenal,resistancepenal,rangedpenal : smallint; // needed for gold icons. calculate grey icons from difference between base and current
Typedec.pas 260:   stopmove : boolean;
Typedec.pas 261:   egoism,darkforce,amplifier,stealth : boolean;
Typedec.pas 262:   custom : array[1..20] of integer;
Typedec.pas 263:   ignorepact: byte;
Typedec.pas 264:   multihead : boolean;
Typedec.pas 265:   createpower : byte;
Typedec.pas 266:   lairinvalid,rampageinvalid : boolean;
Typedec.pas 267:   counterimmunity : boolean;
Typedec.pas 268:   nohealing : boolean;
Typedec.pas 269:   eotheal,eothealperc : shortint;
Typedec.pas 270:   PLACEHOLDER : array[1..86] of byte;
Typedec.pas 271: end;
```

`Typedec.pas` records used by `GameDataType` after its `Units` field, `GameDataType` itself, and `CombatdataT`:

```text
Typedec.pas 125: type EventT = array[1..maxmaxevents] of record
Typedec.pas 126:      startturn : integer;
Typedec.pas 127:      val1,val2,val3 : integer; // various parameters
Typedec.pas 128:      end;
```

```text
Typedec.pas 273: Type LairT = record
Typedec.pas 274:   plane : shortint;
Typedec.pas 275:   x,y : smallint;
Typedec.pas 276:   lairtype : shortint;
Typedec.pas 277:   gold,mana : integer;
Typedec.pas 278:   spell : smallint;
Typedec.pas 279:   picks : shortint;
Typedec.pas 280:   prisoner : boolean;
Typedec.pas 281:   defenders : array[1..2] of smallint;
Typedec.pas 282:   nofdefenders : array[1..2] of shortint;
Typedec.pas 283:   scouted : array[1..2] of boolean;
Typedec.pas 284:   nofitems : shortint;
Typedec.pas 285:   items : array[1..3] of smallint;
Typedec.pas 286:   towerlink : smallint;
Typedec.pas 287:   vial : boolean;
Typedec.pas 288:   fullscouted : boolean;
Typedec.pas 289:   PLACEHOLDER : array[1..98] of byte;
Typedec.pas 290: end;
```

```text
Typedec.pas 292: Type CityT = record
Typedec.pas 293:   Name : string[30];
Typedec.pas 294:   Race,plane,Owner : shortint;
Typedec.pas 295:   x,y: smallint;
Typedec.pas 296:   Population : word;
Typedec.pas 297:   Farmers : shortint; // do not include minimalfarmers
Typedec.pas 298:   Soldbuilding : boolean;
Typedec.pas 299:   Razing : boolean;
Typedec.pas 300:   Scoutedby : array[0..MaxMaxwizards] of boolean;
Typedec.pas 301:   Queue : array[1..maxqueuesize] of smallint;
Typedec.pas 302:   Queuecount : shortint;
Typedec.pas 303:   ProductionDone : integer;
Typedec.pas 304:   Buildings : Array[1..{37}MaxMaxBuildings] of shortint;
Typedec.pas 305:   Enchantments : Array[1..MaxMaxCitybuffs] of shortint;
Typedec.pas 306:   Aidraftcounter : smallint;
Typedec.pas 307:   AIneedtosummon : boolean;
Typedec.pas 308:   RallyX, RallyY : smallint;
Typedec.pas 309:   new : boolean;
Typedec.pas 310:   AutoBuy : array[1..maxqueuesize] of boolean;
Typedec.pas 311:   Housingtradeloop : byte;
Typedec.pas 312:   Custom : array[1..100] of integer;
Typedec.pas 313:   PLACEHOLDER : array[1..999] of byte;
Typedec.pas 314: end;
```

```text
Typedec.pas 316: Type GameDataType = record
Typedec.pas 317:   Difficulty : byte;
Typedec.pas 318:   Landsize : byte;
Typedec.pas 319:   Continentsize : byte;
Typedec.pas 320:   Maxwizards : byte;
Typedec.pas 321:   Climate : byte;
Typedec.pas 322:   Minerals : byte;
Typedec.pas 323:   MagicPower : byte;
Typedec.pas 324:   Wizards : array[0..MaxMaxwizards] of WizardT;
Typedec.pas 325:   Map : array[1..NofPlanes,1..MaxXArea,1..MaxYArea] of MapTileT;
Typedec.pas 326:   PlaneSizeX : array[1..NofPlanes] of smallint;
Typedec.pas 327:   PlaneSizeY : array[1..NofPlanes] of smallint;
Typedec.pas 328:   PlaneRatio : array[1..NofPlanes] of real;
Typedec.pas 329:   MaxContinent : array[1..Nofplanes] of smallint;
Typedec.pas 330:   MainSeed : longint;
Typedec.pas 331:   MaxTowers : integer;
Typedec.pas 332:   Towers : array[1..maxtowerslots] of TowerT;
Typedec.pas 333:   MaxNodes : longint;
Typedec.pas 334:   Nodes : array[1..maxnodeslots] of NodeT;
Typedec.pas 335:   Maxunits : integer;
Typedec.pas 336:   BaseUnits, Units : array[1..maxunitslots+1] of UnitT;
Typedec.pas 337:   Unittype : integer;
Typedec.pas 338:   Maxlairs : integer;
Typedec.pas 339:   Lairs : array[1..maxlairslots] of LairT;
Typedec.pas 340:   MaxCities : integer;
Typedec.pas 341:   Cities : array[1..maxCityslots] of CityT;
Typedec.pas 342:   TimeStopCounter : integer;
Typedec.pas 343:   CurrentTurn : integer;
Typedec.pas 344:   Events : EventT;
Typedec.pas 345:   LastEvent : integer;
Typedec.pas 346:   PredefinedUsed : array[1..maxpredefined*2] of boolean;
Typedec.pas 347:   RaiderTimer : integer;
Typedec.pas 348:   GrandVizier : boolean;
Typedec.pas 349:   VizierMilitary : boolean;
Typedec.pas 350:   nofchain : integer;
Typedec.pas 351:   chainship,chaincargo : array[1..maxunitslots] of smallint;
Typedec.pas 352:   options : array[1..MaxMaxgameoptions] of boolean;
Typedec.pas 353:   LastOverlandPage : integer;
Typedec.pas 354:   FinalWar : boolean;
Typedec.pas 355:   Version : byte;
Typedec.pas 356:   PLACEHOLDER : array[1..499992] of byte;
Typedec.pas 357: end;
```

```text
Typedec.pas 372: type CombatdataT = record
Typedec.pas 373:     CombatEnchantments : array[1..2,1..maxmaxcombatenchantments] of integer;
Typedec.pas 374:     DefenderIsland,Attackerisland : boolean;
Typedec.pas 375:     DefenderSight,AttackerSight : boolean; // Who can see invisible units
Typedec.pas 376:     CastingAvailable : boolean; // Human player hasn't used a spell yet
Typedec.pas 377:     Terrain : array[1..CSX,1..CSY] of integer;
Typedec.pas 378:     Road, River, Reverseflow,Ismud : array[1..CSX,1..CSY] of boolean;
Typedec.pas 379:     RoadFlowX,RoadFlowY, Rivertiletype : array[1..CSX,1..CSY] of integer;
Typedec.pas 380:     Turn,LastAIAction : integer;
Typedec.pas 381:     attackerturn : boolean;
Typedec.pas 382:     Selectedunit : integer;
Typedec.pas 383:     allimmobilized : boolean;
Typedec.pas 384:     Wallstate : array[1..12] of integer;
Typedec.pas 385:     CombatEndPhase : integer;
Typedec.pas 386:     HadesID : integer;
Typedec.pas 387:     HadesDamage : integer;
Typedec.pas 388:     Fortligstr : integer;
Typedec.pas 389:     Callligcounter : integer;
Typedec.pas 390:     VortexCounter : integer;
Typedec.pas 391:     VortexStepCounter : integer;
Typedec.pas 392:     NofVortex : array[1..2] of integer;
Typedec.pas 393:     Aiturninit : boolean;
Typedec.pas 394:     VortexX,Vortexy, Vortexprevdir : array[1..2,1..maxvortex] of integer;
Typedec.pas 395:     AIUnitOrder : integer;
Typedec.pas 396:     Auto : integer;
Typedec.pas 397:     LastAISpellTurn : integer;
Typedec.pas 398:     Skyfire : array[1..2,1..NofSkyFire] of integer;
Typedec.pas 399:     end;
```

Executable anchors for the `GameDataType` tail: the packet's operand displacements put `BaseUnits[u]` at `GD + $1AC1798 + u*$784` and `Units[u]` at `GD + $6426898 + u*$784`.

## Prose context (manual; prose does not outrank bytes and is not evidence of any offset)

Tag-stripped lines from `Reference docs/CoM2manual.html`, quoted because they name a setting; use them only as a naming lead, labelled as such:

```text
CoM2manual.html 7641: -Fixed
CoM2manual.html 7642: bug : Mind Storm is not reported "invalid target" when
CoM2manual.html 7643: targeting aid option is enabled.
CoM2manual.html 7645: -Fixed
CoM2manual.html 7646: bug : Mind Storm is not blocked by Magic Immunity
CoM2manual.html 7648: -Fixed
CoM2manual.html 7649: bug : Direct damage spells don't report "invalid target" on
CoM2manual.html 7650: units immune to magic even if the option is enabled.
CoM2manual.html 8469: -The
CoM2manual.html 8470: "Auto" function in combat will no longer target enemies
CoM2manual.html 8471: immune to a spell regardless of the Targeting Aid setting.
CoM2manual.html 11368: on non-damage spells. (Confusion, Vertigo, Mind Storm)
CoM2manual.html 11370: This
CoM2manual.html 11371: caused the AI to use those spells against those targets and made the
CoM2manual.html 11372: game fail to warn the player when "Targeting Aid" was
```

Supplied instructions in this continuation: **91** (packet 946; total 1037, limit 1,800).
