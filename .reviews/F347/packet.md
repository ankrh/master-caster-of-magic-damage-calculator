# F347 Method B raw evidence packet

Reproduce with `python .reviews/F347/extract_packet.py` (Capstone x86-32). All addresses are virtual addresses in the frozen `Caster.exe` below (image base `0x400000`). Disassembly is raw; the only annotations are TD32 local names in `{}` and TD32 procedure names of direct call targets. Derive every semantic claim from these bytes.

## Frozen inputs

- Binary `C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster Windows\Caster.exe`: size 10584041; MD5 `540c22dbd701fb2caa95bd3ecccd9447`; SHA256 `3cc24227765987871476274149bd1d691906e724357fb21494f78e28c1af8d1e`. CoM2 1.05.11; Warlord 1.5.12.9 ships the same file.
- `Reference docs/Script source/CoM2 1.05.11 base/spells.ini`: SHA256 `0d616fe5c0d7241298445e78fd5bf3d0a403a18ba934bdb7bf2f8b94635670c1`
- `Reference docs/Script source/Warlord 1.5.12.9/spells.ini`: SHA256 `897709f05515266b0d85119d47be4dfa5fbec093d937db9b0cb10a293d40b9c3`

### spells.ini sections (verbatim, `file:line`; each section ends where the next `[n]` begins)

CoM2 1.05.11 base:
```text
spells.ini 1214: [53]
spells.ini 1215: Name=Vertigo
spells.ini 1216: Rarity=2
spells.ini 1217: TradeValue=15
spells.ini 1218: Category=4
spells.ini 1219: Realm=2
spells.ini 1220: CastingCost=10
spells.ini 1221: ResearchCost=640
spells.ini 1222: AIResearchPriority=626
spells.ini 1223: AIResearchGroup=3
spells.ini 1224: SavePenalty=-4
spells.ini 1225: SpellTypeGroup=13
spells.ini 1226: CastingLocation=255
spells.ini 1227: EnchantmentID=25
spells.ini 1228: ACCurse=3
spells.ini 1229: Illusion=True
spells.ini 1419: [67]
spells.ini 1420: Name=Mind Storm
spells.ini 1421: Rarity=3
spells.ini 1422: TradeValue=33
spells.ini 1423: Category=4
spells.ini 1424: Realm=2
spells.ini 1425: CastingCost=35
spells.ini 1426: ResearchCost=4800
spells.ini 1427: AIResearchPriority=1147
spells.ini 1428: AIResearchGroup=24
spells.ini 1429: SpellTypeGroup=14
spells.ini 1430: CastingLocation=255
spells.ini 1431: EnchantmentID=14
spells.ini 1432: ACDirectDamage=5
spells.ini 1433: Illusion=True
spells.ini 1749: [89]
spells.ini 1750: Name=Warp Creature
spells.ini 1751: Rarity=1
spells.ini 1752: TradeValue=2
spells.ini 1753: Category=4
spells.ini 1754: Realm=3
spells.ini 1755: CastingCost=10
spells.ini 1756: ResearchCost=380
spells.ini 1757: AIResearchPriority=270
spells.ini 1758: AIResearchGroup=3
spells.ini 1759: SavePenalty=-5
spells.ini 1760: SpellTypeGroup=5
spells.ini 1761: CastingLocation=255
spells.ini 1762: ACCurse=2
spells.ini 2823: [162]
spells.ini 2824: Name=Weakness
spells.ini 2825: Rarity=1
spells.ini 2826: TradeValue=2
spells.ini 2827: Category=4
spells.ini 2828: Realm=5
spells.ini 2829: CastingCost=7
spells.ini 2830: ResearchCost=200
spells.ini 2831: AIResearchPriority=310
spells.ini 2832: AIResearchGroup=3
spells.ini 2833: SavePenalty=-7
spells.ini 2834: SpellTypeGroup=13
spells.ini 2835: CastingLocation=255
spells.ini 2836: EnchantmentID=13
spells.ini 2837: ACCurse=1
```
Warlord 1.5.12.9:
```text
spells.ini 1516: [53]
spells.ini 1517: Name=Vertigo
spells.ini 1518: Rarity=1
spells.ini 1519: TradeValue=11
spells.ini 1520: Category=4
spells.ini 1521: Realm=2
spells.ini 1522: CastingCost=10
spells.ini 1523: ResearchCost=280
spells.ini 1524: AIResearchPriority=40
spells.ini 1525: AIResearchGroup=3
spells.ini 1526: SavePenalty=-4
spells.ini 1527: SpellTypeGroup=13
spells.ini 1528: CastingLocation=255
spells.ini 1529: EnchantmentID=25
spells.ini 1530: ACCurse=3
spells.ini 1531: Illusion=True
spells.ini 1726: [67]
spells.ini 1727: Name=Mind Storm
spells.ini 1728: Rarity=3
spells.ini 1729: TradeValue=33
spells.ini 1730: Category=4
spells.ini 1731: Realm=2
spells.ini 1732: CastingCost=35
spells.ini 1733: ResearchCost=4000
spells.ini 1734: AIResearchPriority=1147
spells.ini 1735: AIResearchGroup=24
spells.ini 1736: SpellTypeGroup=14
spells.ini 1737: CastingLocation=255
spells.ini 1738: EnchantmentID=14
spells.ini 1739: ACDirectDamage=5
spells.ini 1740: Illusion=True
spells.ini 2062: [89]
spells.ini 2063: Name=Warp Creature
spells.ini 2064: Rarity=1
spells.ini 2065: TradeValue=5
spells.ini 2066: Category=4
spells.ini 2067: Realm=3
spells.ini 2068: CastingCost=10
spells.ini 2069: ResearchCost=320
spells.ini 2070: AIResearchPriority=270
spells.ini 2071: AIResearchGroup=3
spells.ini 2072: SavePenalty=-5
spells.ini 2073: SpellTypeGroup=5
spells.ini 2074: CastingLocation=255
spells.ini 2075: ACCurse=2
spells.ini 3157: [162]
spells.ini 3158: Name=Weakness
spells.ini 3159: Rarity=1
spells.ini 3160: TradeValue=2
spells.ini 3161: Category=4
spells.ini 3162: Realm=5
spells.ini 3163: CastingCost=8
spells.ini 3164: ResearchCost=200
spells.ini 3165: AIResearchPriority=310
spells.ini 3166: AIResearchGroup=3
spells.ini 3167: SpellTypeGroup=14
spells.ini 3168: CastingLocation=255
spells.ini 3169: EnchantmentID=13
spells.ini 3170: ACCurse=1
```

## TD32 symbols

- `@Spelltargeting@ValidUnitSpellTarget` `$53DB78..$53E9BA` (TD32 length `$E42`, module SpellTargeting); locals: [ebp-0x18] i, [ebp-0x14] enchantflag, [ebp-0x10] Result, [ebp-0xc] sp, [ebp-0x8] u, [ebp-0x4] w
- `@Spelltargeting@Immunitycheck` `$53C714..$53C752` (TD32 length `$3E`, module SpellTargeting); locals: [ebp-0x5] Result, [ebp-0x4] w
- `@System@Random` `$40495C..$404976` (TD32 length `$1A`, module System); locals: none
- `@System@Randomize` `$404934..$404959` (TD32 length `$25`, module System); locals: [ebp+0x0] Counter
- `@Spells@WarpCreatureEffect` `$5C8E34..$5C8EFB` (TD32 length `$C7`, module Spells); locals: [ebp-0x10] $161826884, [ebp-0xc] j, [ebp-0x8] i, [ebp-0x4] SpellTargetUnit

Globals. For `$709188` and `$708164` the instruction operand holds the address of a variable: value = the dword stored at the operand; name = the TD32 global data symbol at that value. `$6F0008` is addressed directly by extents C and D; its own TD32 name is given.

- `[$709188]` -> `$0BB78248` `@Vars@GD`
- `[$708164]` -> `$16C892E0` `@Vars@SpellTable`
- `$6F0008` TD32 data symbol: `@System@RandSeed`

TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):

`SPTValid=0`, `SPTMustBeSea=-1`, `SPTTooManyUnits=-2`, `SPTMustBeOwn=-3`, `SPTMustBeNormal=-4`, `SPTMustBeFantastic=-5`, `SPTAlreadyHasBuff=-6`, `SPTAlreadyHasAbility=-7`, `SPTMustBeCorporeal=-8`, `SPTAlreadyHasMaxResistance=-9`, `SPTHasImmunity=-10`, `SPTNoHeroes=-11`, `SPTNoShips=-12`, `SPTMustTargetCity=-13`, `SPTMustBeEnemy=-14`, `SPTHasALlWards=-15`, `SPTHasToBeScouted=-16`, `SPTInvalidTerrain=-17`, `SPTMustTargetNode=-18`, `SPTMustBeMelded=-19`, `SPTNothingToDispel=-20`, `SPTNoContact=-21`, `SPTSelfTarget=-22`, `SPTNotcasting=-23`, `SPTCannotCounter=-24`, `SPTNotEnoughMana=-25`, `SPTNoHealing=-26`, `SPTTileOccupied=-27`, `SPTWrongSide=-28`, `SPTOutside=-29`, `SPTInvalidTile=-30`, `SPTMustTargetUnit=-31`, `SPTMustTargetWall=-32`, `SPTMustHaveRanged=-33`, `SPTMustBeHero=-34`, `SPTMustTargetLand=-35`, `SPTNoBanished=-36`, `SPTNoSettlers=-37`, `SPTNoInput=-999`

Direct callers of `$40495C`: a byte scan of `E8 rel32` in `$401000..$680000` finds 615 sites (reconnaissance; not listed). Those inside `@Spells@WarpCreatureEffect`: `$5C8E94`.

Direct callers of `$5C8E34` (byte scan of `E8 rel32` in `$401000..$680000`; reconnaissance, indirect calls not covered): `$5CA1A5` in `@Spells@CombatSpellEffect`, `$5CB0D9` in `@Spells@CombatSpellEffect`.

Direct callers of `$53C714` (byte scan of `E8 rel32` in `$401000..$680000`; reconnaissance, indirect calls not covered): `$53CCB3` in `@Spelltargeting@ValidCombatSpellTarget`, `$53E602` in `@Spelltargeting@ValidUnitSpellTarget`.

`sp` (`[ebp-$C]`) writes in the whole of `@Spelltargeting@ValidUnitSpellTarget` (coordinator scan of every instruction whose first operand is `[ebp-$C]`, excluding `cmp`/`test`): `$53DB7E` `mov dword ptr [ebp - 0xc], ecx`. The elisions in extent A rely on this.

## Record displacements used

Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form `[GD + idx*4 + disp]` after `idx := unit*$1E1` (the `dec`/`cmp $9C3F`/`inc` sequence is the checked `1..40000` bound) (stride `$1E1*4 = $784 = 1924` bytes). Names below come from `tools/caster_record_layout.py`, which lays out `unitT` from `Reference docs/Script source/CAS reference/Typedec.pas` under Delphi alignment (1,924 bytes). Two unit arrays exist: `U.` = calculated `Units` (disp base `$6426898`), `BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a reconstruction; check it against the offsets; a name derived from a displacement is wrong where the operand also carries a scaled sub-index. The tool indexes 1-based arrays.

- `$1AC1798` = base + `$0` -> `BU.name?? indexed access, not a name read`
- `$1AC1867` = base + `$CF` -> `BU.Fantastic`
- `$1AC187A` = base + `$E2` -> `BU.ishero`
- `$1AC1D04` = base + `$56C` -> `BU.EnchantmentFlags[100]`
- `$1AC1D68` = base + `$5D0` -> `BU.OverlandEnchantmentFlags[100]`
- `$6426959` = base + `$C1` -> `U.Fireimmunity`
- `$642695A` = base + `$C2` -> `U.stoningimmunity`
- `$642695C` = base + `$C4` -> `U.illusionimmunity`
- `$642695D` = base + `$C5` -> `U.coldimmunity`
- `$642695E` = base + `$C6` -> `U.magicimmunity`
- `$642695F` = base + `$C7` -> `U.deathimmunity`
- `$6426960` = base + `$C8` -> `U.poisonimmunity`
- `$6426967` = base + `$CF` -> `U.Fantastic`
- `$6426972` = base + `$DA` -> `U.noncorporeal`
- `$6426DA6` = base + `$50E` -> `U.EnchantmentFlags[6=EncWarpAttack]`
- `$6426DA7` = base + `$50F` -> `U.EnchantmentFlags[7=EncWarpDefense]`
- `$6426DA8` = base + `$510` -> `U.EnchantmentFlags[8=EncWarpResist]`
- `$6426F31` = base + `$699` -> `U.owner`

`unitT` declaration lines holding the byte fields named above, verbatim from `Typedec.pas` (the layout tool places line 194's first field at `+$C1`; check the order against the offsets yourself):

```text
Typedec.pas 194:   Fireimmunity,stoningimmunity,missileImmunity,illusionimmunity,coldimmunity,magicimmunity,deathimmunity,poisonimmunity,weaponimmunity : boolean;
Typedec.pas 195:   transport : boolean;
Typedec.pas 196:   Lucky : boolean;
Typedec.pas 197:   Displayrace,immolation : boolean;
Typedec.pas 198:   fear : boolean;
Typedec.pas 199:   Fantastic,LargeShield,Planeshifting,wallcrusher,healer,createoutpost,invisible,createundead : boolean;
Typedec.pas 200:   longrange,quickcasting,meld,noncorporeal,windwalking,purify,negatefirststrike : boolean;
```

Spell table: `[$708164]` points to the runtime spell table, stride `$17*8 = $B8`, bound `0..$190`. Its record declaration, verbatim from `Typedec.pas` (the offsets are not stated in the source; derive them under Delphi alignment and check them against the loader blocks F-xx, which store each byte):

```text
Typedec.pas 449: Type SpellTableT = array[0..MaxMaxspells] of record
Typedec.pas 450: name : string[30];
Typedec.pas 451: Rarity : integer;
Typedec.pas 452: AICat : integer;
Typedec.pas 453: AItrade: integer;
Typedec.pas 454: SpellGroup : integer;
Typedec.pas 455: Category : integer;
Typedec.pas 456: Realm : integer;
Typedec.pas 457: Loc,CCost, RCost : integer;
Typedec.pas 458: Disabled : boolean;
Typedec.pas 459: Attack,savepen : integer;
Typedec.pas 460: Illusion,Doom,Piercing,Lightning,Area : boolean;
Typedec.pas 461: Poison,Fire,Cold,Missile,Stoning,Death,Nonmagic,Corporeal : boolean;
Typedec.pas 462: Nonhero : boolean;
Typedec.pas 463: hitchance : integer;
Typedec.pas 464: Undeadpen,fantasticpen,normalpen : integer;
Typedec.pas 465: treasureoverride : integer;
Typedec.pas 466: invalidtreasure : boolean;
Typedec.pas 467: aiwatermove : boolean;
Typedec.pas 468: iscustom : boolean;
Typedec.pas 469: customanimation, custompriority, customprioritycombat, custompriorityspecial, customsound : integer;
Typedec.pas 470: summonedunit : integer;
Typedec.pas 471: EnchantmentID : integer;
Typedec.pas 472: irrecoverable, undeaddamage, spellblastneeded : boolean;
Typedec.pas 473: ACEffect : array[1..NofACEffects] of integer;
Typedec.pas 474: end;
```

Reviewed boundary (not a derivation of the target): `Caster binary/F250.2.loader.evidence.md:41` records the INI loader storing `SpellTypeGroup` to dword `+$2C` of this table.

UnicodeString literals referenced by the loader blocks:

- `$62E090` `'False'`
- `$62E0CC` `'True'`
- `$62E41C` `'Illusion'`
- `$62E530` `'Poison'`
- `$62E54C` `'Fire'`
- `$62E564` `'Cold'`
- `$62E57C` `'Missile'`
- `$62E598` `'Stoning'`
- `$62E5B4` `'Death'`
- `$62E5CC` `'NonMagic'`
- `$62E608` `'Corporeal'`

## Disassembly

### A. @Spelltargeting@ValidUnitSpellTarget, complete routine (TD32 bounds); bodies of sibling arms gated by a constant `sp` compare against a value outside {$35, $43, $59, $A2} are elided: `[$53DB78,$53E9BA)` — 537 supplied instructions; SHA256 of the full range `ac72a6cb8887f88d2787a87ae2cd800684d15c378e097266df4107fcabd68eb9`

```text
53DB78  55                     push    ebp
53DB79  8bec                   mov     ebp, esp
53DB7B  83c4e8                 add     esp, -0x18
53DB7E  894df4                 mov     dword ptr [ebp - 0xc{sp}], ecx
53DB81  8955f8                 mov     dword ptr [ebp - 8{u}], edx
53DB84  8945fc                 mov     dword ptr [ebp - 4{w}], eax
53DB87  33c0                   xor     eax, eax
53DB89  8945f0                 mov     dword ptr [ebp - 0x10{Result}], eax
53DB8C  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DB8F  3d90010000             cmp     eax, 0x190
53DB94  7605                   jbe     0x53db9b
53DB96  e84593ecff             call    0x406ee0  ; @System@@BoundErr
53DB9B  6bc017                 imul    eax, eax, 0x17
53DB9E  7105                   jno     0x53dba5
53DBA0  e84393ecff             call    0x406ee8  ; @System@@IntOver
53DBA5  8b1564817000           mov     edx, dword ptr [0x708164]
53DBAB  8b44c22c               mov     eax, dword ptr [edx + eax*8 + 0x2c]
53DBAF  83e801                 sub     eax, 1
53DBB2  7412                   je      0x53dbc6
53DBB4  83e80e                 sub     eax, 0xe
53DBB7  740d                   je      0x53dbc6
53DBB9  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DBBC  83e87d                 sub     eax, 0x7d
53DBBF  7405                   je      0x53dbc6
53DBC1  83e817                 sub     eax, 0x17
53DBC4  7538                   jne     0x53dbfe
53DBC6  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DBC9  48                     dec     eax
53DBCA  3d3f9c0000             cmp     eax, 0x9c3f
53DBCF  7605                   jbe     0x53dbd6
53DBD1  e80a93ecff             call    0x406ee0  ; @System@@BoundErr
53DBD6  40                     inc     eax
53DBD7  69c0e1010000           imul    eax, eax, 0x1e1
53DBDD  7105                   jno     0x53dbe4
53DBDF  e80493ecff             call    0x406ee8  ; @System@@IntOver
53DBE4  8b1588917000           mov     edx, dword ptr [0x709188]
53DBEA  0fbe8482316f4206       movsx   eax, byte ptr [edx + eax*4 + 0x6426f31]
53DBF2  3b45fc                 cmp     eax, dword ptr [ebp - 4{w}]
53DBF5  7407                   je      0x53dbfe
53DBF7  c745f0fdffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffd
53DBFE  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DC01  3d90010000             cmp     eax, 0x190
53DC06  7605                   jbe     0x53dc0d
53DC08  e8d392ecff             call    0x406ee0  ; @System@@BoundErr
53DC0D  6bc017                 imul    eax, eax, 0x17
53DC10  7105                   jno     0x53dc17
53DC12  e8d192ecff             call    0x406ee8  ; @System@@IntOver
53DC17  8b1564817000           mov     edx, dword ptr [0x708164]
53DC1D  8b44c22c               mov     eax, dword ptr [edx + eax*8 + 0x2c]
53DC21  83c0f3                 add     eax, -0xd
53DC24  83e802                 sub     eax, 2
53DC27  721a                   jb      0x53dc43
53DC29  83e801                 sub     eax, 1
53DC2C  7415                   je      0x53dc43
53DC2E  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DC31  83e805                 sub     eax, 5
53DC34  740d                   je      0x53dc43
53DC36  83c0c2                 add     eax, -0x3e
53DC39  83e802                 sub     eax, 2
53DC3C  7205                   jb      0x53dc43
53DC3E  83e814                 sub     eax, 0x14
53DC41  7538                   jne     0x53dc7b
53DC43  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DC46  48                     dec     eax
53DC47  3d3f9c0000             cmp     eax, 0x9c3f
53DC4C  7605                   jbe     0x53dc53
53DC4E  e88d92ecff             call    0x406ee0  ; @System@@BoundErr
53DC53  40                     inc     eax
53DC54  69c0e1010000           imul    eax, eax, 0x1e1
53DC5A  7105                   jno     0x53dc61
53DC5C  e88792ecff             call    0x406ee8  ; @System@@IntOver
53DC61  8b1588917000           mov     edx, dword ptr [0x709188]
53DC67  0fbe8482316f4206       movsx   eax, byte ptr [edx + eax*4 + 0x6426f31]
53DC6F  3b45fc                 cmp     eax, dword ptr [ebp - 4{w}]
53DC72  7507                   jne     0x53dc7b
53DC74  c745f0f2ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff2
53DC7B  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DC7E  3d90010000             cmp     eax, 0x190
53DC83  7605                   jbe     0x53dc8a
53DC85  e85692ecff             call    0x406ee0  ; @System@@BoundErr
53DC8A  6bc017                 imul    eax, eax, 0x17
53DC8D  7105                   jno     0x53dc94
53DC8F  e85492ecff             call    0x406ee8  ; @System@@IntOver
53DC94  8b1564817000           mov     edx, dword ptr [0x708164]
53DC9A  837cc22c0f             cmp     dword ptr [edx + eax*8 + 0x2c], 0xf
53DC9F  7535                   jne     0x53dcd6
53DCA1  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DCA4  48                     dec     eax
53DCA5  3d3f9c0000             cmp     eax, 0x9c3f
53DCAA  7605                   jbe     0x53dcb1
53DCAC  e82f92ecff             call    0x406ee0  ; @System@@BoundErr
53DCB1  40                     inc     eax
53DCB2  69c0e1010000           imul    eax, eax, 0x1e1
53DCB8  7105                   jno     0x53dcbf
53DCBA  e82992ecff             call    0x406ee8  ; @System@@IntOver
53DCBF  8b1588917000           mov     edx, dword ptr [0x709188]
53DCC5  80bc826718ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1867], 0
53DCCD  7407                   je      0x53dcd6
53DCCF  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DCD6  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DCD9  3d90010000             cmp     eax, 0x190
53DCDE  7605                   jbe     0x53dce5
53DCE0  e8fb91ecff             call    0x406ee0  ; @System@@BoundErr
53DCE5  6bc017                 imul    eax, eax, 0x17
53DCE8  7105                   jno     0x53dcef
53DCEA  e8f991ecff             call    0x406ee8  ; @System@@IntOver
53DCEF  8b1564817000           mov     edx, dword ptr [0x708164]
53DCF5  837cc22c10             cmp     dword ptr [edx + eax*8 + 0x2c], 0x10
53DCFA  7535                   jne     0x53dd31
53DCFC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DCFF  48                     dec     eax
53DD00  3d3f9c0000             cmp     eax, 0x9c3f
53DD05  7605                   jbe     0x53dd0c
53DD07  e8d491ecff             call    0x406ee0  ; @System@@BoundErr
53DD0C  40                     inc     eax
53DD0D  69c0e1010000           imul    eax, eax, 0x1e1
53DD13  7105                   jno     0x53dd1a
53DD15  e8ce91ecff             call    0x406ee8  ; @System@@IntOver
53DD1A  8b1588917000           mov     edx, dword ptr [0x709188]
53DD20  80bc826769420600       cmp     byte ptr [edx + eax*4 + 0x6426967], 0
53DD28  7407                   je      0x53dd31
53DD2A  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DD31  837df45d               cmp     dword ptr [ebp - 0xc{sp}], 0x5d
53DD35  7535                   jne     0x53dd6c
        ... elided `[$53DD37,$53DD6C)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DD6C  817df482000000         cmp     dword ptr [ebp - 0xc{sp}], 0x82
53DD73  753e                   jne     0x53ddb3
        ... elided `[$53DD75,$53DDB3)`: 15 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DDB3  817df4ac000000         cmp     dword ptr [ebp - 0xc{sp}], 0xac
53DDBA  7535                   jne     0x53ddf1
        ... elided `[$53DDBC,$53DDF1)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DDF1  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DDF8  7535                   jne     0x53de2f
        ... elided `[$53DDFA,$53DE2F)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DE2F  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DE36  7535                   jne     0x53de6d
        ... elided `[$53DE38,$53DE6D)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DE6D  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DE74  7535                   jne     0x53deab
        ... elided `[$53DE76,$53DEAB)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DEAB  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DEB2  7535                   jne     0x53dee9
        ... elided `[$53DEB4,$53DEE9)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DEE9  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DEF0  7535                   jne     0x53df27
        ... elided `[$53DEF2,$53DF27)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DF27  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DF2A  3d90010000             cmp     eax, 0x190
53DF2F  7605                   jbe     0x53df36
53DF31  e8aa8fecff             call    0x406ee0  ; @System@@BoundErr
53DF36  6bc017                 imul    eax, eax, 0x17
53DF39  7105                   jno     0x53df40
53DF3B  e8a88fecff             call    0x406ee8  ; @System@@IntOver
53DF40  8b1564817000           mov     edx, dword ptr [0x708164]
53DF46  807cc25d00             cmp     byte ptr [edx + eax*8 + 0x5d], 0
53DF4B  7435                   je      0x53df82
53DF4D  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DF50  48                     dec     eax
53DF51  3d3f9c0000             cmp     eax, 0x9c3f
53DF56  7605                   jbe     0x53df5d
53DF58  e8838fecff             call    0x406ee0  ; @System@@BoundErr
53DF5D  40                     inc     eax
53DF5E  69c0e1010000           imul    eax, eax, 0x1e1
53DF64  7105                   jno     0x53df6b
53DF66  e87d8fecff             call    0x406ee8  ; @System@@IntOver
53DF6B  8b1588917000           mov     edx, dword ptr [0x709188]
53DF71  80bc827a18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac187a], 0
53DF79  7407                   je      0x53df82
53DF7B  c745f0f5ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff5
53DF82  817df4e5000000         cmp     dword ptr [ebp - 0xc{sp}], 0xe5
53DF89  7535                   jne     0x53dfc0
        ... elided `[$53DF8B,$53DFC0)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DFC0  837df449               cmp     dword ptr [ebp - 0xc{sp}], 0x49
53DFC4  7535                   jne     0x53dffb
        ... elided `[$53DFC6,$53DFFB)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53DFFB  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53DFFE  e8214f0800             call    0x5c2f24  ; @Spells@SpellIDToUnitEnchantment
53E003  8945ec                 mov     dword ptr [ebp - 0x14{enchantflag}], eax
53E006  837decff               cmp     dword ptr [ebp - 0x14{enchantflag}], -1
53E00A  0f8e91000000           jle     0x53e0a1
53E010  837df405               cmp     dword ptr [ebp - 0xc{sp}], 5
53E014  0f8487000000           je      0x53e0a1
53E01A  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E01D  48                     dec     eax
53E01E  3d3f9c0000             cmp     eax, 0x9c3f
53E023  7605                   jbe     0x53e02a
53E025  e8b68eecff             call    0x406ee0  ; @System@@BoundErr
53E02A  40                     inc     eax
53E02B  69c0e1010000           imul    eax, eax, 0x1e1
53E031  7105                   jno     0x53e038
53E033  e8b08eecff             call    0x406ee8  ; @System@@IntOver
53E038  8b1588917000           mov     edx, dword ptr [0x709188]
53E03E  8d0482                 lea     eax, [edx + eax*4]
53E041  8b55ec                 mov     edx, dword ptr [ebp - 0x14{enchantflag}]
53E044  4a                     dec     edx
53E045  83fa63                 cmp     edx, 0x63
53E048  7605                   jbe     0x53e04f
53E04A  e8918eecff             call    0x406ee0  ; @System@@BoundErr
53E04F  42                     inc     edx
53E050  80bc10041dac0100       cmp     byte ptr [eax + edx + 0x1ac1d04], 0
53E058  7540                   jne     0x53e09a
53E05A  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E05D  48                     dec     eax
53E05E  3d3f9c0000             cmp     eax, 0x9c3f
53E063  7605                   jbe     0x53e06a
53E065  e8768eecff             call    0x406ee0  ; @System@@BoundErr
53E06A  40                     inc     eax
53E06B  69c0e1010000           imul    eax, eax, 0x1e1
53E071  7105                   jno     0x53e078
53E073  e8708eecff             call    0x406ee8  ; @System@@IntOver
53E078  8b1588917000           mov     edx, dword ptr [0x709188]
53E07E  8d0482                 lea     eax, [edx + eax*4]
53E081  8b55ec                 mov     edx, dword ptr [ebp - 0x14{enchantflag}]
53E084  4a                     dec     edx
53E085  83fa63                 cmp     edx, 0x63
53E088  7605                   jbe     0x53e08f
53E08A  e8518eecff             call    0x406ee0  ; @System@@BoundErr
53E08F  42                     inc     edx
53E090  80bc10681dac0100       cmp     byte ptr [eax + edx + 0x1ac1d68], 0
53E098  7407                   je      0x53e0a1
53E09A  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
53E0A1  837df402               cmp     dword ptr [ebp - 0xc{sp}], 2
53E0A5  750d                   jne     0x53e0b4
        ... elided `[$53E0A7,$53E0B4)`: 3 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E0B4  c745e802000000         mov     dword ptr [ebp - 0x18{i}], 2
53E0BB  837dfc00               cmp     dword ptr [ebp - 4{w}], 0
53E0BF  7e05                   jle     0x53e0c6
53E0C1  33c0                   xor     eax, eax
53E0C3  8945e8                 mov     dword ptr [ebp - 0x18{i}], eax
53E0C6  837df41f               cmp     dword ptr [ebp - 0xc{sp}], 0x1f
53E0CA  7538                   jne     0x53e104
        ... elided `[$53E0CC,$53E104)`: 14 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E104  837df429               cmp     dword ptr [ebp - 0xc{sp}], 0x29
53E108  7535                   jne     0x53e13f
        ... elided `[$53E10A,$53E13F)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E13F  837df42c               cmp     dword ptr [ebp - 0xc{sp}], 0x2c
53E143  7535                   jne     0x53e17a
        ... elided `[$53E145,$53E17A)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E17A  837df438               cmp     dword ptr [ebp - 0xc{sp}], 0x38
53E17E  0f8592000000           jne     0x53e216
        ... elided `[$53E184,$53E216)`: 37 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E216  837df444               cmp     dword ptr [ebp - 0xc{sp}], 0x44
53E21A  753e                   jne     0x53e25a
        ... elided `[$53E21C,$53E25A)`: 16 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E25A  837df444               cmp     dword ptr [ebp - 0xc{sp}], 0x44
53E25E  753e                   jne     0x53e29e
        ... elided `[$53E260,$53E29E)`: 16 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E29E  837df445               cmp     dword ptr [ebp - 0xc{sp}], 0x45
53E2A2  7535                   jne     0x53e2d9
        ... elided `[$53E2A4,$53E2D9)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E2D9  837df459               cmp     dword ptr [ebp - 0xc{sp}], 0x59
53E2DD  0f8591000000           jne     0x53e374
53E2E3  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E2E6  48                     dec     eax
53E2E7  3d3f9c0000             cmp     eax, 0x9c3f
53E2EC  7605                   jbe     0x53e2f3
53E2EE  e8ed8becff             call    0x406ee0  ; @System@@BoundErr
53E2F3  40                     inc     eax
53E2F4  69c0e1010000           imul    eax, eax, 0x1e1
53E2FA  7105                   jno     0x53e301
53E2FC  e8e78becff             call    0x406ee8  ; @System@@IntOver
53E301  8b1588917000           mov     edx, dword ptr [0x709188]
53E307  80bc82a66d420600       cmp     byte ptr [edx + eax*4 + 0x6426da6], 0
53E30F  7463                   je      0x53e374
53E311  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E314  48                     dec     eax
53E315  3d3f9c0000             cmp     eax, 0x9c3f
53E31A  7605                   jbe     0x53e321
53E31C  e8bf8becff             call    0x406ee0  ; @System@@BoundErr
53E321  40                     inc     eax
53E322  69c0e1010000           imul    eax, eax, 0x1e1
53E328  7105                   jno     0x53e32f
53E32A  e8b98becff             call    0x406ee8  ; @System@@IntOver
53E32F  8b1588917000           mov     edx, dword ptr [0x709188]
53E335  80bc82a76d420600       cmp     byte ptr [edx + eax*4 + 0x6426da7], 0
53E33D  7435                   je      0x53e374
53E33F  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E342  48                     dec     eax
53E343  3d3f9c0000             cmp     eax, 0x9c3f
53E348  7605                   jbe     0x53e34f
53E34A  e8918becff             call    0x406ee0  ; @System@@BoundErr
53E34F  40                     inc     eax
53E350  69c0e1010000           imul    eax, eax, 0x1e1
53E356  7105                   jno     0x53e35d
53E358  e88b8becff             call    0x406ee8  ; @System@@IntOver
53E35D  8b1588917000           mov     edx, dword ptr [0x709188]
53E363  80bc82a86d420600       cmp     byte ptr [edx + eax*4 + 0x6426da8], 0
53E36B  7407                   je      0x53e374
53E36D  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
53E374  837df45d               cmp     dword ptr [ebp - 0xc{sp}], 0x5d
53E378  0f8591000000           jne     0x53e40f
        ... elided `[$53E37E,$53E40F)`: 37 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E40F  837df463               cmp     dword ptr [ebp - 0xc{sp}], 0x63
53E413  7535                   jne     0x53e44a
        ... elided `[$53E415,$53E44A)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E44A  817df483000000         cmp     dword ptr [ebp - 0xc{sp}], 0x83
53E451  7535                   jne     0x53e488
        ... elided `[$53E453,$53E488)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E488  817df4a4000000         cmp     dword ptr [ebp - 0xc{sp}], 0xa4
53E48F  7535                   jne     0x53e4c6
        ... elided `[$53E491,$53E4C6)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E4C6  837df43e               cmp     dword ptr [ebp - 0xc{sp}], 0x3e
53E4CA  7535                   jne     0x53e501
        ... elided `[$53E4CC,$53E501)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E501  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53E508  7535                   jne     0x53e53f
        ... elided `[$53E50A,$53E53F)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E53F  817df4a8000000         cmp     dword ptr [ebp - 0xc{sp}], 0xa8
53E546  7563                   jne     0x53e5ab
        ... elided `[$53E548,$53E5AB)`: 25 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E5AB  837df47d               cmp     dword ptr [ebp - 0xc{sp}], 0x7d
53E5AF  7513                   jne     0x53e5c4
        ... elided `[$53E5B1,$53E5C4)`: 5 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E5C4  837df405               cmp     dword ptr [ebp - 0xc{sp}], 5
53E5C8  7535                   jne     0x53e5ff
        ... elided `[$53E5CA,$53E5FF)`: 13 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E5FF  8b45fc                 mov     eax, dword ptr [ebp - 4{w}]
53E602  e80de1ffff             call    0x53c714  ; @Spelltargeting@Immunitycheck
53E607  84c0                   test    al, al
53E609  0f84a4030000           je      0x53e9b3
53E60F  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E612  3d90010000             cmp     eax, 0x190
53E617  7605                   jbe     0x53e61e
53E619  e8c288ecff             call    0x406ee0  ; @System@@BoundErr
53E61E  6bc017                 imul    eax, eax, 0x17
53E621  7105                   jno     0x53e628
53E623  e8c088ecff             call    0x406ee8  ; @System@@IntOver
53E628  8b1564817000           mov     edx, dword ptr [0x708164]
53E62E  8b44c22c               mov     eax, dword ptr [edx + eax*8 + 0x2c]
53E632  83e804                 sub     eax, 4
53E635  7423                   je      0x53e65a
53E637  83c0f7                 add     eax, -9
53E63A  83e802                 sub     eax, 2
53E63D  721b                   jb      0x53e65a
53E63F  83e801                 sub     eax, 1
53E642  7416                   je      0x53e65a
53E644  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E647  83e805                 sub     eax, 5
53E64A  740e                   je      0x53e65a
53E64C  83e83f                 sub     eax, 0x3f
53E64F  7409                   je      0x53e65a
53E651  83e815                 sub     eax, 0x15
53E654  0f8559030000           jne     0x53e9b3
53E65A  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E65D  3d90010000             cmp     eax, 0x190
53E662  7605                   jbe     0x53e669
53E664  e87788ecff             call    0x406ee0  ; @System@@BoundErr
53E669  6bc017                 imul    eax, eax, 0x17
53E66C  7105                   jno     0x53e673
53E66E  e87588ecff             call    0x406ee8  ; @System@@IntOver
53E673  8b1564817000           mov     edx, dword ptr [0x708164]
53E679  807cc25700             cmp     byte ptr [edx + eax*8 + 0x57], 0
53E67E  7435                   je      0x53e6b5
53E680  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E683  48                     dec     eax
53E684  3d3f9c0000             cmp     eax, 0x9c3f
53E689  7605                   jbe     0x53e690
53E68B  e85088ecff             call    0x406ee0  ; @System@@BoundErr
53E690  40                     inc     eax
53E691  69c0e1010000           imul    eax, eax, 0x1e1
53E697  7105                   jno     0x53e69e
53E699  e84a88ecff             call    0x406ee8  ; @System@@IntOver
53E69E  8b1588917000           mov     edx, dword ptr [0x709188]
53E6A4  80bc825d69420600       cmp     byte ptr [edx + eax*4 + 0x642695d], 0
53E6AC  7407                   je      0x53e6b5
53E6AE  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E6B5  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E6B8  3d90010000             cmp     eax, 0x190
53E6BD  7605                   jbe     0x53e6c4
53E6BF  e81c88ecff             call    0x406ee0  ; @System@@BoundErr
53E6C4  6bc017                 imul    eax, eax, 0x17
53E6C7  7105                   jno     0x53e6ce
53E6C9  e81a88ecff             call    0x406ee8  ; @System@@IntOver
53E6CE  8b1564817000           mov     edx, dword ptr [0x708164]
53E6D4  807cc25600             cmp     byte ptr [edx + eax*8 + 0x56], 0
53E6D9  7435                   je      0x53e710
53E6DB  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E6DE  48                     dec     eax
53E6DF  3d3f9c0000             cmp     eax, 0x9c3f
53E6E4  7605                   jbe     0x53e6eb
53E6E6  e8f587ecff             call    0x406ee0  ; @System@@BoundErr
53E6EB  40                     inc     eax
53E6EC  69c0e1010000           imul    eax, eax, 0x1e1
53E6F2  7105                   jno     0x53e6f9
53E6F4  e8ef87ecff             call    0x406ee8  ; @System@@IntOver
53E6F9  8b1588917000           mov     edx, dword ptr [0x709188]
53E6FF  80bc825969420600       cmp     byte ptr [edx + eax*4 + 0x6426959], 0
53E707  7407                   je      0x53e710
53E709  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E710  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E713  3d90010000             cmp     eax, 0x190
53E718  7605                   jbe     0x53e71f
53E71A  e8c187ecff             call    0x406ee0  ; @System@@BoundErr
53E71F  6bc017                 imul    eax, eax, 0x17
53E722  7105                   jno     0x53e729
53E724  e8bf87ecff             call    0x406ee8  ; @System@@IntOver
53E729  8b1564817000           mov     edx, dword ptr [0x708164]
53E72F  807cc25500             cmp     byte ptr [edx + eax*8 + 0x55], 0
53E734  7435                   je      0x53e76b
53E736  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E739  48                     dec     eax
53E73A  3d3f9c0000             cmp     eax, 0x9c3f
53E73F  7605                   jbe     0x53e746
53E741  e89a87ecff             call    0x406ee0  ; @System@@BoundErr
53E746  40                     inc     eax
53E747  69c0e1010000           imul    eax, eax, 0x1e1
53E74D  7105                   jno     0x53e754
53E74F  e89487ecff             call    0x406ee8  ; @System@@IntOver
53E754  8b1588917000           mov     edx, dword ptr [0x709188]
53E75A  80bc826069420600       cmp     byte ptr [edx + eax*4 + 0x6426960], 0
53E762  7407                   je      0x53e76b
53E764  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E76B  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E76E  3d90010000             cmp     eax, 0x190
53E773  7605                   jbe     0x53e77a
53E775  e86687ecff             call    0x406ee0  ; @System@@BoundErr
53E77A  6bc017                 imul    eax, eax, 0x17
53E77D  7105                   jno     0x53e784
53E77F  e86487ecff             call    0x406ee8  ; @System@@IntOver
53E784  8b1564817000           mov     edx, dword ptr [0x708164]
53E78A  807cc25c00             cmp     byte ptr [edx + eax*8 + 0x5c], 0
53E78F  7435                   je      0x53e7c6
53E791  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E794  48                     dec     eax
53E795  3d3f9c0000             cmp     eax, 0x9c3f
53E79A  7605                   jbe     0x53e7a1
53E79C  e83f87ecff             call    0x406ee0  ; @System@@BoundErr
53E7A1  40                     inc     eax
53E7A2  69c0e1010000           imul    eax, eax, 0x1e1
53E7A8  7105                   jno     0x53e7af
53E7AA  e83987ecff             call    0x406ee8  ; @System@@IntOver
53E7AF  8b1588917000           mov     edx, dword ptr [0x709188]
53E7B5  80bc827269420600       cmp     byte ptr [edx + eax*4 + 0x6426972], 0
53E7BD  7407                   je      0x53e7c6
53E7BF  c745f0f8ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff8
53E7C6  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E7C9  3d90010000             cmp     eax, 0x190
53E7CE  7605                   jbe     0x53e7d5
53E7D0  e80b87ecff             call    0x406ee0  ; @System@@BoundErr
53E7D5  6bc017                 imul    eax, eax, 0x17
53E7D8  7105                   jno     0x53e7df
53E7DA  e80987ecff             call    0x406ee8  ; @System@@IntOver
53E7DF  8b1564817000           mov     edx, dword ptr [0x708164]
53E7E5  807cc25900             cmp     byte ptr [edx + eax*8 + 0x59], 0
53E7EA  7435                   je      0x53e821
53E7EC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E7EF  48                     dec     eax
53E7F0  3d3f9c0000             cmp     eax, 0x9c3f
53E7F5  7605                   jbe     0x53e7fc
53E7F7  e8e486ecff             call    0x406ee0  ; @System@@BoundErr
53E7FC  40                     inc     eax
53E7FD  69c0e1010000           imul    eax, eax, 0x1e1
53E803  7105                   jno     0x53e80a
53E805  e8de86ecff             call    0x406ee8  ; @System@@IntOver
53E80A  8b1588917000           mov     edx, dword ptr [0x709188]
53E810  80bc825a69420600       cmp     byte ptr [edx + eax*4 + 0x642695a], 0
53E818  7407                   je      0x53e821
53E81A  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E821  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E824  3d90010000             cmp     eax, 0x190
53E829  7605                   jbe     0x53e830
53E82B  e8b086ecff             call    0x406ee0  ; @System@@BoundErr
53E830  6bc017                 imul    eax, eax, 0x17
53E833  7105                   jno     0x53e83a
53E835  e8ae86ecff             call    0x406ee8  ; @System@@IntOver
53E83A  8b1564817000           mov     edx, dword ptr [0x708164]
53E840  807cc25a00             cmp     byte ptr [edx + eax*8 + 0x5a], 0
53E845  7435                   je      0x53e87c
53E847  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E84A  48                     dec     eax
53E84B  3d3f9c0000             cmp     eax, 0x9c3f
53E850  7605                   jbe     0x53e857
53E852  e88986ecff             call    0x406ee0  ; @System@@BoundErr
53E857  40                     inc     eax
53E858  69c0e1010000           imul    eax, eax, 0x1e1
53E85E  7105                   jno     0x53e865
53E860  e88386ecff             call    0x406ee8  ; @System@@IntOver
53E865  8b1588917000           mov     edx, dword ptr [0x709188]
53E86B  80bc825f69420600       cmp     byte ptr [edx + eax*4 + 0x642695f], 0
53E873  7407                   je      0x53e87c
53E875  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E87C  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E87F  3d90010000             cmp     eax, 0x190
53E884  7605                   jbe     0x53e88b
53E886  e85586ecff             call    0x406ee0  ; @System@@BoundErr
53E88B  6bc017                 imul    eax, eax, 0x17
53E88E  7105                   jno     0x53e895
53E890  e85386ecff             call    0x406ee8  ; @System@@IntOver
53E895  8b1564817000           mov     edx, dword ptr [0x708164]
53E89B  807cc25800             cmp     byte ptr [edx + eax*8 + 0x58], 0
53E8A0  7435                   je      0x53e8d7
53E8A2  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E8A5  48                     dec     eax
53E8A6  3d3f9c0000             cmp     eax, 0x9c3f
53E8AB  7605                   jbe     0x53e8b2
53E8AD  e82e86ecff             call    0x406ee0  ; @System@@BoundErr
53E8B2  40                     inc     eax
53E8B3  69c0e1010000           imul    eax, eax, 0x1e1
53E8B9  7105                   jno     0x53e8c0
53E8BB  e82886ecff             call    0x406ee8  ; @System@@IntOver
53E8C0  8b1588917000           mov     edx, dword ptr [0x709188]
53E8C6  80bc825d69420600       cmp     byte ptr [edx + eax*4 + 0x642695d], 0
53E8CE  7407                   je      0x53e8d7
53E8D0  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E8D7  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E8DA  3d90010000             cmp     eax, 0x190
53E8DF  7605                   jbe     0x53e8e6
53E8E1  e8fa85ecff             call    0x406ee0  ; @System@@BoundErr
53E8E6  6bc017                 imul    eax, eax, 0x17
53E8E9  7105                   jno     0x53e8f0
53E8EB  e8f885ecff             call    0x406ee8  ; @System@@IntOver
53E8F0  8b1564817000           mov     edx, dword ptr [0x708164]
53E8F6  837cc22c04             cmp     dword ptr [edx + eax*8 + 0x2c], 4
53E8FB  745b                   je      0x53e958
53E8FD  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E900  3d90010000             cmp     eax, 0x190
53E905  7605                   jbe     0x53e90c
53E907  e8d485ecff             call    0x406ee0  ; @System@@BoundErr
53E90C  6bc017                 imul    eax, eax, 0x17
53E90F  7105                   jno     0x53e916
53E911  e8d285ecff             call    0x406ee8  ; @System@@IntOver
53E916  8b1564817000           mov     edx, dword ptr [0x708164]
53E91C  807cc25000             cmp     byte ptr [edx + eax*8 + 0x50], 0
53E921  7435                   je      0x53e958
53E923  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E926  48                     dec     eax
53E927  3d3f9c0000             cmp     eax, 0x9c3f
53E92C  7605                   jbe     0x53e933
53E92E  e8ad85ecff             call    0x406ee0  ; @System@@BoundErr
53E933  40                     inc     eax
53E934  69c0e1010000           imul    eax, eax, 0x1e1
53E93A  7105                   jno     0x53e941
53E93C  e8a785ecff             call    0x406ee8  ; @System@@IntOver
53E941  8b1588917000           mov     edx, dword ptr [0x709188]
53E947  80bc825c69420600       cmp     byte ptr [edx + eax*4 + 0x642695c], 0
53E94F  7407                   je      0x53e958
53E951  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E958  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E95B  48                     dec     eax
53E95C  3d3f9c0000             cmp     eax, 0x9c3f
53E961  7605                   jbe     0x53e968
53E963  e87885ecff             call    0x406ee0  ; @System@@BoundErr
53E968  40                     inc     eax
53E969  69c0e1010000           imul    eax, eax, 0x1e1
53E96F  7105                   jno     0x53e976
53E971  e87285ecff             call    0x406ee8  ; @System@@IntOver
53E976  8b1588917000           mov     edx, dword ptr [0x709188]
53E97C  80bc825e69420600       cmp     byte ptr [edx + eax*4 + 0x642695e], 0
53E984  742d                   je      0x53e9b3
53E986  8b45f4                 mov     eax, dword ptr [ebp - 0xc{sp}]
53E989  3d90010000             cmp     eax, 0x190
53E98E  7605                   jbe     0x53e995
53E990  e84b85ecff             call    0x406ee0  ; @System@@BoundErr
53E995  6bc017                 imul    eax, eax, 0x17
53E998  7105                   jno     0x53e99f
53E99A  e84985ecff             call    0x406ee8  ; @System@@IntOver
53E99F  8b1564817000           mov     edx, dword ptr [0x708164]
53E9A5  807cc25b00             cmp     byte ptr [edx + eax*8 + 0x5b], 0
53E9AA  7507                   jne     0x53e9b3
53E9AC  c745f0f6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff6
53E9B3  8b45f0                 mov     eax, dword ptr [ebp - 0x10{Result}]
53E9B6  8be5                   mov     esp, ebp
53E9B8  5d                     pop     ebp
53E9B9  c3                     ret
```

### B. @Spelltargeting@Immunitycheck, complete routine (TD32 bounds): `[$53C714,$53C752)` — 21 supplied instructions; SHA256 of the full range `1253bd7c29da5cc5d5f374a22b1d99efbc9af92d4f9755fdb79477bbc53ff317`

```text
53C714  55                     push    ebp
53C715  8bec                   mov     ebp, esp
53C717  83c4f8                 add     esp, -8
53C71A  8945fc                 mov     dword ptr [ebp - 4{w}], eax
53C71D  837dfc00               cmp     dword ptr [ebp - 4{w}], 0
53C721  7e06                   jle     0x53c729
53C723  c645fb01               mov     byte ptr [ebp - 5{Result}], 1
53C727  eb22                   jmp     0x53c74b
53C729  a19c967000             mov     eax, dword ptr [0x70969c]
53C72E  83b89445000000         cmp     dword ptr [eax + 0x4594], 0
53C735  7e06                   jle     0x53c73d
53C737  c645fb01               mov     byte ptr [ebp - 5{Result}], 1
53C73B  eb0e                   jmp     0x53c74b
53C73D  a188917000             mov     eax, dword ptr [0x709188]
53C742  8a801784fb0a           mov     al, byte ptr [eax + 0xafb8417]
53C748  8845fb                 mov     byte ptr [ebp - 5{Result}], al
53C74B  8a45fb                 mov     al, byte ptr [ebp - 5{Result}]
53C74E  59                     pop     ecx
53C74F  59                     pop     ecx
53C750  5d                     pop     ebp
53C751  c3                     ret
```

### C. @System@Random, complete routine (TD32 bounds): `[$40495C,$404976)` — 9 supplied instructions; SHA256 of the full range `3b88b279e43e010c6000a112d82c4df0749d994dceb374275a93f0d903e187b5`

```text
40495C  53                     push    ebx
40495D  31db                   xor     ebx, ebx
40495F  699308006f0005840808   imul    edx, dword ptr [ebx + 0x6f0008], 0x8088405
404969  42                     inc     edx
40496A  899308006f00           mov     dword ptr [ebx + 0x6f0008], edx
404970  f7e2                   mul     edx
404972  89d0                   mov     eax, edx
404974  5b                     pop     ebx
404975  c3                     ret
```

### D. @System@Randomize, complete routine (TD32 bounds): `[$404934,$404959)` — 15 supplied instructions; SHA256 of the full range `026ab120834b9791285d82972bbdeb1dadc3ec3d5e5c87cc54f6cfc4ff2eabbd`

```text
404934  83c4f8                 add     esp, -8
404937  54                     push    esp
404938  e81be0ffff             call    0x402958  ; @SystemQueryPerformanceCounter
40493D  85c0                   test    eax, eax
40493F  740b                   je      0x40494c
404941  8b0424                 mov     eax, dword ptr [esp]
404944  a308006f00             mov     dword ptr [0x6f0008], eax
404949  59                     pop     ecx
40494A  5a                     pop     edx
40494B  c3                     ret
40494C  e8ffdfffff             call    0x402950  ; @SystemGetTickCount
404951  a308006f00             mov     dword ptr [0x6f0008], eax
404956  59                     pop     ecx
404957  5a                     pop     edx
404958  c3                     ret
```

### E. @Spells@WarpCreatureEffect, complete routine (TD32 bounds): `[$5C8E34,$5C8EFB)` — 58 supplied instructions; SHA256 of the full range `a459875825a3c61fba21f1a9ec78e6d1beefdd24f0b86146df3755ac0c1d4658`

```text
5C8E34  55                     push    ebp
5C8E35  8bec                   mov     ebp, esp
5C8E37  83c4f0                 add     esp, -0x10
5C8E3A  8945fc                 mov     dword ptr [ebp - 4{SpellTargetUnit}], eax
5C8E3D  8b45fc                 mov     eax, dword ptr [ebp - 4{SpellTargetUnit}]
5C8E40  48                     dec     eax
5C8E41  3d3f9c0000             cmp     eax, 0x9c3f
5C8E46  7605                   jbe     0x5c8e4d
5C8E48  e893e0e3ff             call    0x406ee0  ; @System@@BoundErr
5C8E4D  40                     inc     eax
5C8E4E  69c0e1010000           imul    eax, eax, 0x1e1
5C8E54  7105                   jno     0x5c8e5b
5C8E56  e88de0e3ff             call    0x406ee8  ; @System@@IntOver
5C8E5B  8b1588917000           mov     edx, dword ptr [0x709188]
5C8E61  8d84829817ac01         lea     eax, [edx + eax*4 + 0x1ac1798]
5C8E68  8945f0                 mov     dword ptr [ebp - 0x10{$161826884}], eax
5C8E6B  8b45f0                 mov     eax, dword ptr [ebp - 0x10{$161826884}]
5C8E6E  80b8d605000000         cmp     byte ptr [eax + 0x5d6], 0
5C8E75  7418                   je      0x5c8e8f
5C8E77  8b45f0                 mov     eax, dword ptr [ebp - 0x10{$161826884}]
5C8E7A  80b8d705000000         cmp     byte ptr [eax + 0x5d7], 0
5C8E81  740c                   je      0x5c8e8f
5C8E83  8b45f0                 mov     eax, dword ptr [ebp - 0x10{$161826884}]
5C8E86  80b8d805000000         cmp     byte ptr [eax + 0x5d8], 0
5C8E8D  7568                   jne     0x5c8ef7
5C8E8F  b803000000             mov     eax, 3
5C8E94  e8c3bae3ff             call    0x40495c  ; @System@Random
5C8E99  8945f8                 mov     dword ptr [ebp - 8{i}], eax
5C8E9C  8b45f8                 mov     eax, dword ptr [ebp - 8{i}]
5C8E9F  83e801                 sub     eax, 1
5C8EA2  7204                   jb      0x5c8ea8
5C8EA4  740b                   je      0x5c8eb1
5C8EA6  eb12                   jmp     0x5c8eba
5C8EA8  c745f406000000         mov     dword ptr [ebp - 0xc{j}], 6
5C8EAF  eb10                   jmp     0x5c8ec1
5C8EB1  c745f407000000         mov     dword ptr [ebp - 0xc{j}], 7
5C8EB8  eb07                   jmp     0x5c8ec1
5C8EBA  c745f408000000         mov     dword ptr [ebp - 0xc{j}], 8
5C8EC1  8b45f4                 mov     eax, dword ptr [ebp - 0xc{j}]
5C8EC4  48                     dec     eax
5C8EC5  83f863                 cmp     eax, 0x63
5C8EC8  7605                   jbe     0x5c8ecf
5C8ECA  e811e0e3ff             call    0x406ee0  ; @System@@BoundErr
5C8ECF  40                     inc     eax
5C8ED0  8b55f0                 mov     edx, dword ptr [ebp - 0x10{$161826884}]
5C8ED3  80bc02d005000000       cmp     byte ptr [edx + eax + 0x5d0], 0
5C8EDB  75b2                   jne     0x5c8e8f
5C8EDD  8b45f4                 mov     eax, dword ptr [ebp - 0xc{j}]
5C8EE0  48                     dec     eax
5C8EE1  83f863                 cmp     eax, 0x63
5C8EE4  7605                   jbe     0x5c8eeb
5C8EE6  e8f5dfe3ff             call    0x406ee0  ; @System@@BoundErr
5C8EEB  40                     inc     eax
5C8EEC  8b55f0                 mov     edx, dword ptr [ebp - 0x10{$161826884}]
5C8EEF  c68402d005000001       mov     byte ptr [edx + eax + 0x5d0], 1
5C8EF7  8be5                   mov     esp, ebp
5C8EF9  5d                     pop     ebp
5C8EFA  c3                     ret
```

### F-50. INI loader block storing spell-table byte `+$50`: `[$62CCDE,$62CD67)` — 34 supplied instructions; SHA256 of the full range `45b29a61aa10af57f910b93f0ec1917e4a8508d267088a9afe49e0f3c1a160af`

```text
62CCDE  6890e06200             push    0x62e090
62CCE3  8d850cfbffff           lea     eax, [ebp - 0x4f4]
62CCE9  50                     push    eax
62CCEA  8d9508fbffff           lea     edx, [ebp - 0x4f8]
62CCF0  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62CCF3  e81c50dfff             call    0x421d14  ; ?
62CCF8  8b9508fbffff           mov     edx, dword ptr [ebp - 0x4f8]
62CCFE  b91ce46200             mov     ecx, 0x62e41c
62CD03  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62CD06  8b18                   mov     ebx, dword ptr [eax]
62CD08  ff5304                 call    dword ptr [ebx + 4]
62CD0B  8b850cfbffff           mov     eax, dword ptr [ebp - 0x4f4]
62CD11  bacce06200             mov     edx, 0x62e0cc
62CD16  e8cdd0ddff             call    0x409de8  ; @System@@UStrEqual
62CD1B  7526                   jne     0x62cd43
62CD1D  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62CD20  3d90010000             cmp     eax, 0x190
62CD25  7605                   jbe     0x62cd2c
62CD27  e8b4a1ddff             call    0x406ee0  ; @System@@BoundErr
62CD2C  6bc017                 imul    eax, eax, 0x17
62CD2F  7105                   jno     0x62cd36
62CD31  e8b2a1ddff             call    0x406ee8  ; @System@@IntOver
62CD36  8b1564817000           mov     edx, dword ptr [0x708164]
62CD3C  c644c25001             mov     byte ptr [edx + eax*8 + 0x50], 1
62CD41  eb24                   jmp     0x62cd67
62CD43  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62CD46  3d90010000             cmp     eax, 0x190
62CD4B  7605                   jbe     0x62cd52
62CD4D  e88ea1ddff             call    0x406ee0  ; @System@@BoundErr
62CD52  6bc017                 imul    eax, eax, 0x17
62CD55  7105                   jno     0x62cd5c
62CD57  e88ca1ddff             call    0x406ee8  ; @System@@IntOver
62CD5C  8b1564817000           mov     edx, dword ptr [0x708164]
62CD62  c644c25000             mov     byte ptr [edx + eax*8 + 0x50], 0
```

### F-55. INI loader block storing spell-table byte `+$55`: `[$62D0E8,$62D171)` — 34 supplied instructions; SHA256 of the full range `c1381fe0ce4267bb1608ed3d930d3d8f43a45e8b60fcedea8a729be9490dc681`

```text
62D0E8  6890e06200             push    0x62e090
62D0ED  8d85d4faffff           lea     eax, [ebp - 0x52c]
62D0F3  50                     push    eax
62D0F4  8d95d0faffff           lea     edx, [ebp - 0x530]
62D0FA  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D0FD  e8124cdfff             call    0x421d14  ; ?
62D102  8b95d0faffff           mov     edx, dword ptr [ebp - 0x530]
62D108  b930e56200             mov     ecx, 0x62e530
62D10D  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D110  8b18                   mov     ebx, dword ptr [eax]
62D112  ff5304                 call    dword ptr [ebx + 4]
62D115  8b85d4faffff           mov     eax, dword ptr [ebp - 0x52c]
62D11B  bacce06200             mov     edx, 0x62e0cc
62D120  e8c3ccddff             call    0x409de8  ; @System@@UStrEqual
62D125  7526                   jne     0x62d14d
62D127  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D12A  3d90010000             cmp     eax, 0x190
62D12F  7605                   jbe     0x62d136
62D131  e8aa9dddff             call    0x406ee0  ; @System@@BoundErr
62D136  6bc017                 imul    eax, eax, 0x17
62D139  7105                   jno     0x62d140
62D13B  e8a89dddff             call    0x406ee8  ; @System@@IntOver
62D140  8b1564817000           mov     edx, dword ptr [0x708164]
62D146  c644c25501             mov     byte ptr [edx + eax*8 + 0x55], 1
62D14B  eb24                   jmp     0x62d171
62D14D  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D150  3d90010000             cmp     eax, 0x190
62D155  7605                   jbe     0x62d15c
62D157  e8849dddff             call    0x406ee0  ; @System@@BoundErr
62D15C  6bc017                 imul    eax, eax, 0x17
62D15F  7105                   jno     0x62d166
62D161  e8829dddff             call    0x406ee8  ; @System@@IntOver
62D166  8b1564817000           mov     edx, dword ptr [0x708164]
62D16C  c644c25500             mov     byte ptr [edx + eax*8 + 0x55], 0
```

### F-56. INI loader block storing spell-table byte `+$56`: `[$62D171,$62D1FA)` — 34 supplied instructions; SHA256 of the full range `de11c39aecb5812acf922ae174f27dcde533ee630cc95b808422a93f8b8c619c`

```text
62D171  6890e06200             push    0x62e090
62D176  8d85ccfaffff           lea     eax, [ebp - 0x534]
62D17C  50                     push    eax
62D17D  8d95c8faffff           lea     edx, [ebp - 0x538]
62D183  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D186  e8894bdfff             call    0x421d14  ; ?
62D18B  8b95c8faffff           mov     edx, dword ptr [ebp - 0x538]
62D191  b94ce56200             mov     ecx, 0x62e54c
62D196  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D199  8b18                   mov     ebx, dword ptr [eax]
62D19B  ff5304                 call    dword ptr [ebx + 4]
62D19E  8b85ccfaffff           mov     eax, dword ptr [ebp - 0x534]
62D1A4  bacce06200             mov     edx, 0x62e0cc
62D1A9  e83accddff             call    0x409de8  ; @System@@UStrEqual
62D1AE  7526                   jne     0x62d1d6
62D1B0  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D1B3  3d90010000             cmp     eax, 0x190
62D1B8  7605                   jbe     0x62d1bf
62D1BA  e8219dddff             call    0x406ee0  ; @System@@BoundErr
62D1BF  6bc017                 imul    eax, eax, 0x17
62D1C2  7105                   jno     0x62d1c9
62D1C4  e81f9dddff             call    0x406ee8  ; @System@@IntOver
62D1C9  8b1564817000           mov     edx, dword ptr [0x708164]
62D1CF  c644c25601             mov     byte ptr [edx + eax*8 + 0x56], 1
62D1D4  eb24                   jmp     0x62d1fa
62D1D6  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D1D9  3d90010000             cmp     eax, 0x190
62D1DE  7605                   jbe     0x62d1e5
62D1E0  e8fb9cddff             call    0x406ee0  ; @System@@BoundErr
62D1E5  6bc017                 imul    eax, eax, 0x17
62D1E8  7105                   jno     0x62d1ef
62D1EA  e8f99cddff             call    0x406ee8  ; @System@@IntOver
62D1EF  8b1564817000           mov     edx, dword ptr [0x708164]
62D1F5  c644c25600             mov     byte ptr [edx + eax*8 + 0x56], 0
```

### F-57. INI loader block storing spell-table byte `+$57`: `[$62D1FA,$62D283)` — 34 supplied instructions; SHA256 of the full range `bb69f1cb7be930e1f992d59e109eec77cdffe367ced97e155a45942726896776`

```text
62D1FA  6890e06200             push    0x62e090
62D1FF  8d85c4faffff           lea     eax, [ebp - 0x53c]
62D205  50                     push    eax
62D206  8d95c0faffff           lea     edx, [ebp - 0x540]
62D20C  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D20F  e8004bdfff             call    0x421d14  ; ?
62D214  8b95c0faffff           mov     edx, dword ptr [ebp - 0x540]
62D21A  b964e56200             mov     ecx, 0x62e564
62D21F  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D222  8b18                   mov     ebx, dword ptr [eax]
62D224  ff5304                 call    dword ptr [ebx + 4]
62D227  8b85c4faffff           mov     eax, dword ptr [ebp - 0x53c]
62D22D  bacce06200             mov     edx, 0x62e0cc
62D232  e8b1cbddff             call    0x409de8  ; @System@@UStrEqual
62D237  7526                   jne     0x62d25f
62D239  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D23C  3d90010000             cmp     eax, 0x190
62D241  7605                   jbe     0x62d248
62D243  e8989cddff             call    0x406ee0  ; @System@@BoundErr
62D248  6bc017                 imul    eax, eax, 0x17
62D24B  7105                   jno     0x62d252
62D24D  e8969cddff             call    0x406ee8  ; @System@@IntOver
62D252  8b1564817000           mov     edx, dword ptr [0x708164]
62D258  c644c25701             mov     byte ptr [edx + eax*8 + 0x57], 1
62D25D  eb24                   jmp     0x62d283
62D25F  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D262  3d90010000             cmp     eax, 0x190
62D267  7605                   jbe     0x62d26e
62D269  e8729cddff             call    0x406ee0  ; @System@@BoundErr
62D26E  6bc017                 imul    eax, eax, 0x17
62D271  7105                   jno     0x62d278
62D273  e8709cddff             call    0x406ee8  ; @System@@IntOver
62D278  8b1564817000           mov     edx, dword ptr [0x708164]
62D27E  c644c25700             mov     byte ptr [edx + eax*8 + 0x57], 0
```

### F-58. INI loader block storing spell-table byte `+$58`: `[$62D283,$62D30C)` — 34 supplied instructions; SHA256 of the full range `6eed803c44ca2c16db035ed01f252d91dc7d4875274134e444a16fd803259a5e`

```text
62D283  6890e06200             push    0x62e090
62D288  8d85bcfaffff           lea     eax, [ebp - 0x544]
62D28E  50                     push    eax
62D28F  8d95b8faffff           lea     edx, [ebp - 0x548]
62D295  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D298  e8774adfff             call    0x421d14  ; ?
62D29D  8b95b8faffff           mov     edx, dword ptr [ebp - 0x548]
62D2A3  b97ce56200             mov     ecx, 0x62e57c
62D2A8  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D2AB  8b18                   mov     ebx, dword ptr [eax]
62D2AD  ff5304                 call    dword ptr [ebx + 4]
62D2B0  8b85bcfaffff           mov     eax, dword ptr [ebp - 0x544]
62D2B6  bacce06200             mov     edx, 0x62e0cc
62D2BB  e828cbddff             call    0x409de8  ; @System@@UStrEqual
62D2C0  7526                   jne     0x62d2e8
62D2C2  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D2C5  3d90010000             cmp     eax, 0x190
62D2CA  7605                   jbe     0x62d2d1
62D2CC  e80f9cddff             call    0x406ee0  ; @System@@BoundErr
62D2D1  6bc017                 imul    eax, eax, 0x17
62D2D4  7105                   jno     0x62d2db
62D2D6  e80d9cddff             call    0x406ee8  ; @System@@IntOver
62D2DB  8b1564817000           mov     edx, dword ptr [0x708164]
62D2E1  c644c25801             mov     byte ptr [edx + eax*8 + 0x58], 1
62D2E6  eb24                   jmp     0x62d30c
62D2E8  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D2EB  3d90010000             cmp     eax, 0x190
62D2F0  7605                   jbe     0x62d2f7
62D2F2  e8e99bddff             call    0x406ee0  ; @System@@BoundErr
62D2F7  6bc017                 imul    eax, eax, 0x17
62D2FA  7105                   jno     0x62d301
62D2FC  e8e79bddff             call    0x406ee8  ; @System@@IntOver
62D301  8b1564817000           mov     edx, dword ptr [0x708164]
62D307  c644c25800             mov     byte ptr [edx + eax*8 + 0x58], 0
```

### F-59. INI loader block storing spell-table byte `+$59`: `[$62D30C,$62D395)` — 34 supplied instructions; SHA256 of the full range `9af2f88bcae727503c03130a9fee39b13432d32e9a823eb95bab5984c6a3fd67`

```text
62D30C  6890e06200             push    0x62e090
62D311  8d85b4faffff           lea     eax, [ebp - 0x54c]
62D317  50                     push    eax
62D318  8d95b0faffff           lea     edx, [ebp - 0x550]
62D31E  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D321  e8ee49dfff             call    0x421d14  ; ?
62D326  8b95b0faffff           mov     edx, dword ptr [ebp - 0x550]
62D32C  b998e56200             mov     ecx, 0x62e598
62D331  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D334  8b18                   mov     ebx, dword ptr [eax]
62D336  ff5304                 call    dword ptr [ebx + 4]
62D339  8b85b4faffff           mov     eax, dword ptr [ebp - 0x54c]
62D33F  bacce06200             mov     edx, 0x62e0cc
62D344  e89fcaddff             call    0x409de8  ; @System@@UStrEqual
62D349  7526                   jne     0x62d371
62D34B  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D34E  3d90010000             cmp     eax, 0x190
62D353  7605                   jbe     0x62d35a
62D355  e8869bddff             call    0x406ee0  ; @System@@BoundErr
62D35A  6bc017                 imul    eax, eax, 0x17
62D35D  7105                   jno     0x62d364
62D35F  e8849bddff             call    0x406ee8  ; @System@@IntOver
62D364  8b1564817000           mov     edx, dword ptr [0x708164]
62D36A  c644c25901             mov     byte ptr [edx + eax*8 + 0x59], 1
62D36F  eb24                   jmp     0x62d395
62D371  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D374  3d90010000             cmp     eax, 0x190
62D379  7605                   jbe     0x62d380
62D37B  e8609bddff             call    0x406ee0  ; @System@@BoundErr
62D380  6bc017                 imul    eax, eax, 0x17
62D383  7105                   jno     0x62d38a
62D385  e85e9bddff             call    0x406ee8  ; @System@@IntOver
62D38A  8b1564817000           mov     edx, dword ptr [0x708164]
62D390  c644c25900             mov     byte ptr [edx + eax*8 + 0x59], 0
```

### F-5A. INI loader block storing spell-table byte `+$5A`: `[$62D395,$62D41E)` — 34 supplied instructions; SHA256 of the full range `59e687f4469f0baa7f08f895a6dc1bdb2aad77298dcda1ff2d521fd91d7bb7ef`

```text
62D395  6890e06200             push    0x62e090
62D39A  8d85acfaffff           lea     eax, [ebp - 0x554]
62D3A0  50                     push    eax
62D3A1  8d95a8faffff           lea     edx, [ebp - 0x558]
62D3A7  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D3AA  e86549dfff             call    0x421d14  ; ?
62D3AF  8b95a8faffff           mov     edx, dword ptr [ebp - 0x558]
62D3B5  b9b4e56200             mov     ecx, 0x62e5b4
62D3BA  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D3BD  8b18                   mov     ebx, dword ptr [eax]
62D3BF  ff5304                 call    dword ptr [ebx + 4]
62D3C2  8b85acfaffff           mov     eax, dword ptr [ebp - 0x554]
62D3C8  bacce06200             mov     edx, 0x62e0cc
62D3CD  e816caddff             call    0x409de8  ; @System@@UStrEqual
62D3D2  7526                   jne     0x62d3fa
62D3D4  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D3D7  3d90010000             cmp     eax, 0x190
62D3DC  7605                   jbe     0x62d3e3
62D3DE  e8fd9addff             call    0x406ee0  ; @System@@BoundErr
62D3E3  6bc017                 imul    eax, eax, 0x17
62D3E6  7105                   jno     0x62d3ed
62D3E8  e8fb9addff             call    0x406ee8  ; @System@@IntOver
62D3ED  8b1564817000           mov     edx, dword ptr [0x708164]
62D3F3  c644c25a01             mov     byte ptr [edx + eax*8 + 0x5a], 1
62D3F8  eb24                   jmp     0x62d41e
62D3FA  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D3FD  3d90010000             cmp     eax, 0x190
62D402  7605                   jbe     0x62d409
62D404  e8d79addff             call    0x406ee0  ; @System@@BoundErr
62D409  6bc017                 imul    eax, eax, 0x17
62D40C  7105                   jno     0x62d413
62D40E  e8d59addff             call    0x406ee8  ; @System@@IntOver
62D413  8b1564817000           mov     edx, dword ptr [0x708164]
62D419  c644c25a00             mov     byte ptr [edx + eax*8 + 0x5a], 0
```

### F-5B. INI loader block storing spell-table byte `+$5B`: `[$62D41E,$62D4A7)` — 34 supplied instructions; SHA256 of the full range `98dc9534c355051b5db99db9defd828262b71b04185c994056484c833e91ba9d`

```text
62D41E  6890e06200             push    0x62e090
62D423  8d85a4faffff           lea     eax, [ebp - 0x55c]
62D429  50                     push    eax
62D42A  8d95a0faffff           lea     edx, [ebp - 0x560]
62D430  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D433  e8dc48dfff             call    0x421d14  ; ?
62D438  8b95a0faffff           mov     edx, dword ptr [ebp - 0x560]
62D43E  b9cce56200             mov     ecx, 0x62e5cc
62D443  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D446  8b18                   mov     ebx, dword ptr [eax]
62D448  ff5304                 call    dword ptr [ebx + 4]
62D44B  8b85a4faffff           mov     eax, dword ptr [ebp - 0x55c]
62D451  bacce06200             mov     edx, 0x62e0cc
62D456  e88dc9ddff             call    0x409de8  ; @System@@UStrEqual
62D45B  7526                   jne     0x62d483
62D45D  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D460  3d90010000             cmp     eax, 0x190
62D465  7605                   jbe     0x62d46c
62D467  e8749addff             call    0x406ee0  ; @System@@BoundErr
62D46C  6bc017                 imul    eax, eax, 0x17
62D46F  7105                   jno     0x62d476
62D471  e8729addff             call    0x406ee8  ; @System@@IntOver
62D476  8b1564817000           mov     edx, dword ptr [0x708164]
62D47C  c644c25b01             mov     byte ptr [edx + eax*8 + 0x5b], 1
62D481  eb24                   jmp     0x62d4a7
62D483  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D486  3d90010000             cmp     eax, 0x190
62D48B  7605                   jbe     0x62d492
62D48D  e84e9addff             call    0x406ee0  ; @System@@BoundErr
62D492  6bc017                 imul    eax, eax, 0x17
62D495  7105                   jno     0x62d49c
62D497  e84c9addff             call    0x406ee8  ; @System@@IntOver
62D49C  8b1564817000           mov     edx, dword ptr [0x708164]
62D4A2  c644c25b00             mov     byte ptr [edx + eax*8 + 0x5b], 0
```

### F-5C. INI loader block storing spell-table byte `+$5C`: `[$62D530,$62D5B9)` — 34 supplied instructions; SHA256 of the full range `d1ccc46483beaefeef7f659e085b44105003f02f4f62cd30fa87ada47800b93b`

```text
62D530  6890e06200             push    0x62e090
62D535  8d8594faffff           lea     eax, [ebp - 0x56c]
62D53B  50                     push    eax
62D53C  8d9590faffff           lea     edx, [ebp - 0x570]
62D542  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D545  e8ca47dfff             call    0x421d14  ; ?
62D54A  8b9590faffff           mov     edx, dword ptr [ebp - 0x570]
62D550  b908e66200             mov     ecx, 0x62e608
62D555  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62D558  8b18                   mov     ebx, dword ptr [eax]
62D55A  ff5304                 call    dword ptr [ebx + 4]
62D55D  8b8594faffff           mov     eax, dword ptr [ebp - 0x56c]
62D563  bacce06200             mov     edx, 0x62e0cc
62D568  e87bc8ddff             call    0x409de8  ; @System@@UStrEqual
62D56D  7526                   jne     0x62d595
62D56F  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D572  3d90010000             cmp     eax, 0x190
62D577  7605                   jbe     0x62d57e
62D579  e86299ddff             call    0x406ee0  ; @System@@BoundErr
62D57E  6bc017                 imul    eax, eax, 0x17
62D581  7105                   jno     0x62d588
62D583  e86099ddff             call    0x406ee8  ; @System@@IntOver
62D588  8b1564817000           mov     edx, dword ptr [0x708164]
62D58E  c644c25c01             mov     byte ptr [edx + eax*8 + 0x5c], 1
62D593  eb24                   jmp     0x62d5b9
62D595  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62D598  3d90010000             cmp     eax, 0x190
62D59D  7605                   jbe     0x62d5a4
62D59F  e83c99ddff             call    0x406ee0  ; @System@@BoundErr
62D5A4  6bc017                 imul    eax, eax, 0x17
62D5A7  7105                   jno     0x62d5ae
62D5A9  e83a99ddff             call    0x406ee8  ; @System@@IntOver
62D5AE  8b1564817000           mov     edx, dword ptr [0x708164]
62D5B4  c644c25c00             mov     byte ptr [edx + eax*8 + 0x5c], 0
```

## Composition boundaries (not supplied, keep opaque)

- Every callee not supplied above is opaque, including `$406EE0`/`$406EE8` (range and overflow error helpers), `$421D14`, `$409DE8`, the `ini` object's virtual `call [ebx+4]`, and every `@Castercore@*`, `@Combat@*` and `@Units@*` helper called from extent A.
- How the calculated `Units` record's immunity bytes are formed is owned by `@Units@RecalculateUnits` and is outside this packet: name it as a join, do not assume it.
- The loader blocks are fragments of a larger first loader; startup can select a cached `Spells.dat` instead (boundary: `Caster binary/F250.2.loader.evidence.md`). No other writer census of the spell-table flag bytes is supplied.
- The combat caller of `@Spells@WarpCreatureEffect`, and every caller of `@System@Random` other than extent E, are out of scope.

Total supplied instructions: **946** (initial-packet limit 1,200).
