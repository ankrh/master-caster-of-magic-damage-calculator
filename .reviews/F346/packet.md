# F346 Method B raw evidence packet

Reproduce with `python .reviews/F346/extract_packet.py` (Capstone x86-32). All addresses are virtual addresses in the frozen `Caster.exe` below (image base `0x400000`). Disassembly is raw; the only annotations are TD32 local names in `{}` and TD32 procedure names of direct call targets. Derive every semantic claim from these bytes.

## Frozen inputs

- Binary `C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster Windows\Caster.exe`: size 10584041; MD5 `540c22dbd701fb2caa95bd3ecccd9447`; SHA256 `3cc24227765987871476274149bd1d691906e724357fb21494f78e28c1af8d1e`. CoM2 1.05.11; Warlord 1.5.12.9 ships the same file.
- `Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI`: SHA256 `f7373cd271fc5a4e16a855e01e910b60b5ad1f879860db6648b7b38c0d79ec24`
- `Reference docs/Script source/CoM2 1.05.11 base/spells.ini`: SHA256 `0d616fe5c0d7241298445e78fd5bf3d0a403a18ba934bdb7bf2f8b94635670c1`
- `Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI`: SHA256 `5240e9f038c99583843cc9c28101b1447bf5a556ed53dd9cb25e7b7d94b83c34`
- `Reference docs/Script source/Warlord 1.5.12.9/spells.ini`: SHA256 `897709f05515266b0d85119d47be4dfa5fbec093d937db9b0cb10a293d40b9c3`

### INI lines (verbatim, `file:line`)

CoM2 1.05.11 base:
```text
MODDING.INI 435: [Spells]
MODDING.INI 439: CCRangedFBAllowed=0
MODDING.INI 1049: [Scripts]
MODDING.INI 1107: OverlandSpellEffect=OLSpell
spells.ini 1806: [93]
spells.ini 1807: Name=Chaos Channels
spells.ini 1808: Rarity=2
spells.ini 1809: TradeValue=12
spells.ini 1810: Category=4
spells.ini 1811: Realm=3
spells.ini 1812: CastingCost=50
spells.ini 1813: ResearchCost=640
spells.ini 1814: AIResearchPriority=180
spells.ini 1815: AIResearchGroup=7
spells.ini 1816: SpellTypeGroup=5
spells.ini 1817: CastingLocation=1
spells.ini 1818: CustomPriority=15
```
Warlord 1.5.12.9:
```text
MODDING.INI 435: [Spells]
MODDING.INI 439: CCRangedFBAllowed=0
MODDING.INI 1049: [Scripts]
MODDING.INI 1107: OverlandSpellEffect=OLSpell
spells.ini 2121: [93]
spells.ini 2122: Name=Chaos Channels
spells.ini 2123: Rarity=2
spells.ini 2124: TradeValue=15
spells.ini 2125: Category=4
spells.ini 2126: Realm=3
spells.ini 2127: CastingCost=50
spells.ini 2128: ResearchCost=700
spells.ini 2129: AIResearchPriority=180
spells.ini 2130: AIResearchGroup=7
spells.ini 2131: SpellTypeGroup=5
spells.ini 2132: CastingLocation=1
spells.ini 2133: CustomPriority=15
```

## TD32 symbols

- `@Spells@ChaosChannelsEffect` `$5C4070..$5C4326` (TD32 length `$2B6`, module Spells); locals: [ebp-0x9] b, [ebp-0x8] i, [ebp-0x4] u
- `@Spelltargeting@ValidUnitSpellTarget` `$53DB78..$53E9BA` (TD32 length `$E42`, module SpellTargeting); locals: [ebp-0x18] i, [ebp-0x14] enchantflag, [ebp-0x10] Result, [ebp-0xc] sp, [ebp-0x8] u, [ebp-0x4] w
- `@Spells@SpellEffect` `$5C47E4..$5C8E08` (TD32 length `$4624`, module Spells); locals: [ebp-0x7a7] s, [ebp-0x6ac] ringmon, [ebp-0x6c] dest, [ebp-0x60] $161760412, [ebp-0x5c] $161755560, [ebp-0x50] ThisSpellBaseCost, [ebp-0x4c] Nofringmon, [ebp-0x45] b, [ebp-0x44] res, [ebp-0x40] str, [ebp-0x3c] level, [ebp-0x38] n, [ebp-0x34] u, [ebp-0x30] k, [ebp-0x2c] j, [ebp-0x28] i, [ebp-0x24] c, [ebp-0x20] flag, [ebp-0x1c] y, [ebp-0x18] x, [ebp-0x14] p, [ebp-0x10] r, [ebp-0xc] Result, [ebp-0x8] w, [ebp-0x4] sp
- `@Scripts@Run` `$58A400..$590CF0` (TD32 length `$68F0`, module Scripts); locals: [ebp-0x4b8] AI, [ebp-0x451] vartoassign, [ebp-0x351] s1, [ebp-0x251] s2, [ebp-0x151] s, [ebp-0x51] msv, [ebp-0x50] y, [ebp-0x4c] AF, [ebp-0x48] sb1, [ebp-0x40] sa1, [ebp-0x34] stlen, [ebp-0x30] j, [ebp-0x2c] a4, [ebp-0x28] t1, [ebp-0x24] b1, [ebp-0x20] a1, [ebp-0x1c] t2, [ebp-0x18] b2, [ebp-0x14] a2, [ebp-0x10] t, [ebp-0xc] b, [ebp-0x8] a, [ebp-0x3] at, [ebp-0x2] ok, [ebp-0x1] righttp
- `@Castercore@ValidUnitSpellTarget` `$6437D0..$6437F7` (TD32 length `$27`, module CasterCore); locals: [ebp-0x10] Result, [ebp-0xc] sp, [ebp-0x8] u, [ebp-0x4] w

Pointer globals (the instruction operand holds the address of a variable). Value = the dword stored at the operand; name = the TD32 global data symbol at that value:

- `[$709188]` -> `$0BB78248` `@Vars@GD`
- `[$708164]` -> `$16C892E0` `@Vars@SpellTable`
- `[$70802C]` -> `$19BEED2C` `@Vars@SpellTargetUnit`
- `[$708F6C]` -> `$1A694B48` `@Vars@CCRangedFBAllowed`
- `[$709068]` -> `$1A6B6184` `@Vars@OverlandSpellEffectScript`
- `[$709B54]` -> `$19BEED30` `@Vars@SpellTargetCity`
- `[$707F58]` -> `$19BEED28` `@Vars@SpellTargetPlane`
- `[$7085B8]` -> `$19BEED20` `@Vars@SpellTargetX`
- `[$7082F8]` -> `$19BEED24` `@Vars@SpellTargetY`
- `[$709E54]` -> `$19BEED34` `@Vars@SpellTargetPlayer`
- `[$7096E4]` -> `$1A6B6839` `@Vars@SpellHadEffect`
- `[$708668]` -> `$1A69F990` `@Vars@PowerLinkCap`
- `[$707F3C]` -> `$16BAEDA9` `@Vars@Debug`
- `[$708ED8]` -> `$1A6B6180` `@Vars@DispelPowerScript`
- `[$70A1D0]` -> `$19BC2370` `@Vars@SeismicMasteryTrigger`

TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):

`SPTValid=0`, `SPTMustBeSea=-1`, `SPTTooManyUnits=-2`, `SPTMustBeOwn=-3`, `SPTMustBeNormal=-4`, `SPTMustBeFantastic=-5`, `SPTAlreadyHasBuff=-6`, `SPTAlreadyHasAbility=-7`, `SPTMustBeCorporeal=-8`, `SPTAlreadyHasMaxResistance=-9`, `SPTHasImmunity=-10`, `SPTNoHeroes=-11`, `SPTNoShips=-12`, `SPTMustTargetCity=-13`, `SPTMustBeEnemy=-14`, `SPTHasALlWards=-15`, `SPTHasToBeScouted=-16`, `SPTInvalidTerrain=-17`, `SPTMustTargetNode=-18`, `SPTMustBeMelded=-19`, `SPTNothingToDispel=-20`, `SPTNoContact=-21`, `SPTSelfTarget=-22`, `SPTNotcasting=-23`, `SPTCannotCounter=-24`, `SPTNotEnoughMana=-25`, `SPTNoHealing=-26`, `SPTTileOccupied=-27`, `SPTWrongSide=-28`, `SPTOutside=-29`, `SPTInvalidTile=-30`, `SPTMustTargetUnit=-31`, `SPTMustTargetWall=-32`, `SPTMustHaveRanged=-33`, `SPTMustBeHero=-34`, `SPTMustTargetLand=-35`, `SPTNoBanished=-36`, `SPTNoSettlers=-37`, `SPTNoInput=-999`

Strings referenced by supplied code:

- `$63B1EC` UnicodeString `'Spells'`
- `$63B3FC` UnicodeString `'CCRangedFBAllowed'`
- `$63CAF0` UnicodeString `'Scripts'`
- `$63D310` UnicodeString `'OverlandSpellEffect'`
- `$63D2F4` UnicodeString `'OLSpell'`
- `$5C8D78` raw `02 53 50 00 01 57 00 00 0f 53 50 45 4c 4c 54 41 52 47 45 54` (as ShortString: `'SP'`)
- `$5C8D7C` raw `01 57 00 00 0f 53 50 45 4c 4c 54 41 52 47 45 54 43 49 54 59` (as ShortString: `'W'`)
- `$5C8D80` raw `0f 53 50 45 4c 4c 54 41 52 47 45 54 43 49 54 59 10 53 50 45` (as ShortString: `'SPELLTARGETCITY'`)
- `$5C8D90` raw `10 53 50 45 4c 4c 54 41 52 47 45 54 50 4c 41 4e 45 00 00 00` (as ShortString: `'SPELLTARGETPLANE'`)
- `$5C8DA4` raw `0c 53 50 45 4c 4c 54 41 52 47 45 54 58 00 00 00 0c 53 50 45` (as ShortString: `'SPELLTARGETX'`)
- `$5C8DB4` raw `0c 53 50 45 4c 4c 54 41 52 47 45 54 59 00 00 00 0f 53 50 45` (as ShortString: `'SPELLTARGETY'`)
- `$5C8DC4` raw `0f 53 50 45 4c 4c 54 41 52 47 45 54 55 4e 49 54 11 53 50 45` (as ShortString: `'SPELLTARGETUNIT'`)
- `$5C8DD4` raw `11 53 50 45 4c 4c 54 41 52 47 45 54 50 4c 41 59 45 52 00 00` (as ShortString: `'SPELLTARGETPLAYER'`)

## Direct callers of `$5C4070`

Byte scan of `E8 rel32` in `$401000..$680000` resolving to `$5C4070` (reconnaissance; indirect calls are not covered): `$58BACA` in `@Scripts@Run`, `$5C5049` in `@Spells@SpellEffect`, `$5CB1A1` in `@Spells@CombatSpellEffect`.

## Record displacements used

Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form `[GD + idx*4 + disp]` after `idx := unit*$1E1` (the `dec`/`cmp $9C3F`/`inc` sequence is the checked `1..40000` bound) (stride `$1E1*4 = $784 = 1924` bytes). Names below come from `tools/caster_record_layout.py`, which lays out `unitT` from `Reference docs/Script source/CAS reference/Typedec.pas` under Delphi alignment (1,924 bytes). Two unit arrays exist: `U.` = calculated `Units` (disp base `$6426898`), `BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a reconstruction; check it against the offsets; a name derived from a displacement is wrong where the operand also carries a scaled sub-index. `EncCCBreath=33`, `EncCCFlight=34`, `EncCCArmor=35` are from `SharedConstants.pas:768-770`; the tool indexes 1-based arrays.

- `$1AC17BC` = base + `$24` -> `BU.ranged`
- `$1AC17C8` = base + `$30` -> `BU.firebreath`
- `$1AC1854` = base + `$BC` -> `BU.flying`
- `$1AC1867` = base + `$CF` -> `BU.Fantastic`
- `$1AC187A` = base + `$E2` -> `BU.ishero`
- `$1AC1C7C` = base + `$4E4` -> `BU.overlandmovesleft`
- `$1AC1D04` = base + `$56C` -> `BU.EnchantmentFlags[100]`
- `$1AC1D25` = base + `$58D` -> `BU.OverlandEnchantmentFlags[33=EncCCBreath]`
- `$1AC1D26` = base + `$58E` -> `BU.OverlandEnchantmentFlags[34=EncCCFlight]`
- `$1AC1D27` = base + `$58F` -> `BU.OverlandEnchantmentFlags[35=EncCCArmor]`
- `$1AC1D68` = base + `$5D0` -> `BU.OverlandEnchantmentFlags[100]`
- `$1AC1F18` = base + `$780` -> `BU.PLACEHOLDER[84]`
- `$6426959` = base + `$C1` -> `U.Fireimmunity`
- `$642695A` = base + `$C2` -> `U.stoningimmunity`
- `$642695C` = base + `$C4` -> `U.illusionimmunity`
- `$642695D` = base + `$C5` -> `U.coldimmunity`
- `$642695E` = base + `$C6` -> `U.magicimmunity`
- `$642695F` = base + `$C7` -> `U.deathimmunity`
- `$6426960` = base + `$C8` -> `U.poisonimmunity`
- `$6426967` = base + `$CF` -> `U.Fantastic`
- `$6426972` = base + `$DA` -> `U.noncorporeal`
- `$6426DC1` = base + `$529` -> `U.EnchantmentFlags[33=EncCCBreath]`
- `$6426DC2` = base + `$52A` -> `U.EnchantmentFlags[34=EncCCFlight]`
- `$6426DC3` = base + `$52B` -> `U.EnchantmentFlags[35=EncCCArmor]`
- `$6426F31` = base + `$699` -> `U.owner`

`sp` (`[ebp-$C]`) in `@Spelltargeting@ValidUnitSpellTarget` has exactly one write in the whole routine, at `$53DB7E` (a full-routine scan by the coordinator); the elisions in extent B rely on that.

Spell table: `[$708164]` points to the runtime spell table, stride `$17*8 = $B8`, bound `0..$190`. Reviewed boundary (not a Chaos Channels derivation): `Caster binary/F250.2.loader.evidence.md:41` records the INI loader storing `SpellTypeGroup` to dword `+$2C` of this table.

## Disassembly

### A. @Spells@ChaosChannelsEffect, complete routine (TD32 bounds): `[$5C4070,$5C4326)` — 181 supplied instructions; SHA256 of the full range `5ab01f9acc644276cf371b59f0fba99e40360c1cb37e560c8194703daefd3f56`

```text
5C4070  55                     push    ebp
5C4071  8bec                   mov     ebp, esp
5C4073  83c4f4                 add     esp, -0xc
5C4076  8945fc                 mov     dword ptr [ebp - 4{u}], eax
5C4079  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C407C  48                     dec     eax
5C407D  3d3f9c0000             cmp     eax, 0x9c3f
5C4082  7605                   jbe     0x5c4089
5C4084  e8572ee4ff             call    0x406ee0  ; @System@@BoundErr
5C4089  40                     inc     eax
5C408A  69c0e1010000           imul    eax, eax, 0x1e1
5C4090  7105                   jno     0x5c4097
5C4092  e8512ee4ff             call    0x406ee8  ; @System@@IntOver
5C4097  8b1588917000           mov     edx, dword ptr [0x709188]
5C409D  80bc82271dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d27], 0
5C40A5  0f8577020000           jne     0x5c4322
5C40AB  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C40AE  48                     dec     eax
5C40AF  3d3f9c0000             cmp     eax, 0x9c3f
5C40B4  7605                   jbe     0x5c40bb
5C40B6  e8252ee4ff             call    0x406ee0  ; @System@@BoundErr
5C40BB  40                     inc     eax
5C40BC  69c0e1010000           imul    eax, eax, 0x1e1
5C40C2  7105                   jno     0x5c40c9
5C40C4  e81f2ee4ff             call    0x406ee8  ; @System@@IntOver
5C40C9  8b1588917000           mov     edx, dword ptr [0x709188]
5C40CF  80bc82261dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d26], 0
5C40D7  0f8545020000           jne     0x5c4322
5C40DD  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C40E0  48                     dec     eax
5C40E1  3d3f9c0000             cmp     eax, 0x9c3f
5C40E6  7605                   jbe     0x5c40ed
5C40E8  e8f32de4ff             call    0x406ee0  ; @System@@BoundErr
5C40ED  40                     inc     eax
5C40EE  69c0e1010000           imul    eax, eax, 0x1e1
5C40F4  7105                   jno     0x5c40fb
5C40F6  e8ed2de4ff             call    0x406ee8  ; @System@@IntOver
5C40FB  8b1588917000           mov     edx, dword ptr [0x709188]
5C4101  80bc82251dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d25], 0
5C4109  0f8513020000           jne     0x5c4322
5C410F  c645f701               mov     byte ptr [ebp - 9{b}], 1
5C4113  b803000000             mov     eax, 3
5C4118  e83f08e4ff             call    0x40495c  ; @System@Random
5C411D  8945f8                 mov     dword ptr [ebp - 8{i}], eax
5C4120  8b45f8                 mov     eax, dword ptr [ebp - 8{i}]
5C4123  83e801                 sub     eax, 1
5C4126  720e                   jb      0x5c4136
5C4128  7447                   je      0x5c4171
5C412A  48                     dec     eax
5C412B  0f84ad000000           je      0x5c41de
5C4131  e948010000             jmp     0x5c427e
5C4136  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C4139  48                     dec     eax
5C413A  3d3f9c0000             cmp     eax, 0x9c3f
5C413F  7605                   jbe     0x5c4146
5C4141  e89a2de4ff             call    0x406ee0  ; @System@@BoundErr
5C4146  40                     inc     eax
5C4147  69c0e1010000           imul    eax, eax, 0x1e1
5C414D  7105                   jno     0x5c4154
5C414F  e8942de4ff             call    0x406ee8  ; @System@@IntOver
5C4154  8b1588917000           mov     edx, dword ptr [0x709188]
5C415A  80bc82271dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d27], 0
5C4162  0f8416010000           je      0x5c427e
5C4168  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C416C  e90d010000             jmp     0x5c427e
5C4171  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C4174  48                     dec     eax
5C4175  3d3f9c0000             cmp     eax, 0x9c3f
5C417A  7605                   jbe     0x5c4181
5C417C  e85f2de4ff             call    0x406ee0  ; @System@@BoundErr
5C4181  40                     inc     eax
5C4182  69c0e1010000           imul    eax, eax, 0x1e1
5C4188  7105                   jno     0x5c418f
5C418A  e8592de4ff             call    0x406ee8  ; @System@@IntOver
5C418F  8b1588917000           mov     edx, dword ptr [0x709188]
5C4195  80bc82261dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d26], 0
5C419D  7404                   je      0x5c41a3
5C419F  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C41A3  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C41A6  48                     dec     eax
5C41A7  3d3f9c0000             cmp     eax, 0x9c3f
5C41AC  7605                   jbe     0x5c41b3
5C41AE  e82d2de4ff             call    0x406ee0  ; @System@@BoundErr
5C41B3  40                     inc     eax
5C41B4  69c0e1010000           imul    eax, eax, 0x1e1
5C41BA  7105                   jno     0x5c41c1
5C41BC  e8272de4ff             call    0x406ee8  ; @System@@IntOver
5C41C1  8b1588917000           mov     edx, dword ptr [0x709188]
5C41C7  80bc825418ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1854], 0
5C41CF  0f84a9000000           je      0x5c427e
5C41D5  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C41D9  e9a0000000             jmp     0x5c427e
5C41DE  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C41E1  48                     dec     eax
5C41E2  3d3f9c0000             cmp     eax, 0x9c3f
5C41E7  7605                   jbe     0x5c41ee
5C41E9  e8f22ce4ff             call    0x406ee0  ; @System@@BoundErr
5C41EE  40                     inc     eax
5C41EF  69c0e1010000           imul    eax, eax, 0x1e1
5C41F5  7105                   jno     0x5c41fc
5C41F7  e8ec2ce4ff             call    0x406ee8  ; @System@@IntOver
5C41FC  8b1588917000           mov     edx, dword ptr [0x709188]
5C4202  80bc82251dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d25], 0
5C420A  7404                   je      0x5c4210
5C420C  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C4210  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C4213  48                     dec     eax
5C4214  3d3f9c0000             cmp     eax, 0x9c3f
5C4219  7605                   jbe     0x5c4220
5C421B  e8c02ce4ff             call    0x406ee0  ; @System@@BoundErr
5C4220  40                     inc     eax
5C4221  69c0e1010000           imul    eax, eax, 0x1e1
5C4227  7105                   jno     0x5c422e
5C4229  e8ba2ce4ff             call    0x406ee8  ; @System@@IntOver
5C422E  8b1588917000           mov     edx, dword ptr [0x709188]
5C4234  83bc82c817ac0100       cmp     dword ptr [edx + eax*4 + 0x1ac17c8], 0
5C423C  7e04                   jle     0x5c4242
5C423E  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C4242  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C4245  48                     dec     eax
5C4246  3d3f9c0000             cmp     eax, 0x9c3f
5C424B  7605                   jbe     0x5c4252
5C424D  e88e2ce4ff             call    0x406ee0  ; @System@@BoundErr
5C4252  40                     inc     eax
5C4253  69c0e1010000           imul    eax, eax, 0x1e1
5C4259  7105                   jno     0x5c4260
5C425B  e8882ce4ff             call    0x406ee8  ; @System@@IntOver
5C4260  8b1588917000           mov     edx, dword ptr [0x709188]
5C4266  83bc82bc17ac0100       cmp     dword ptr [edx + eax*4 + 0x1ac17bc], 0
5C426E  7e0e                   jle     0x5c427e
5C4270  a16c8f7000             mov     eax, dword ptr [0x708f6c]
5C4275  833800                 cmp     dword ptr [eax], 0
5C4278  7504                   jne     0x5c427e
5C427A  c645f700               mov     byte ptr [ebp - 9{b}], 0
5C427E  807df700               cmp     byte ptr [ebp - 9{b}], 0
5C4282  0f8487feffff           je      0x5c410f
5C4288  8b45f8                 mov     eax, dword ptr [ebp - 8{i}]
5C428B  83e801                 sub     eax, 1
5C428E  720a                   jb      0x5c429a
5C4290  7436                   je      0x5c42c8
5C4292  48                     dec     eax
5C4293  7461                   je      0x5c42f6
5C4295  e988000000             jmp     0x5c4322
5C429A  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C429D  48                     dec     eax
5C429E  3d3f9c0000             cmp     eax, 0x9c3f
5C42A3  7605                   jbe     0x5c42aa
5C42A5  e8362ce4ff             call    0x406ee0  ; @System@@BoundErr
5C42AA  40                     inc     eax
5C42AB  69c0e1010000           imul    eax, eax, 0x1e1
5C42B1  7105                   jno     0x5c42b8
5C42B3  e8302ce4ff             call    0x406ee8  ; @System@@IntOver
5C42B8  8b1588917000           mov     edx, dword ptr [0x709188]
5C42BE  c68482271dac0101       mov     byte ptr [edx + eax*4 + 0x1ac1d27], 1
5C42C6  eb5a                   jmp     0x5c4322
5C42C8  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C42CB  48                     dec     eax
5C42CC  3d3f9c0000             cmp     eax, 0x9c3f
5C42D1  7605                   jbe     0x5c42d8
5C42D3  e8082ce4ff             call    0x406ee0  ; @System@@BoundErr
5C42D8  40                     inc     eax
5C42D9  69c0e1010000           imul    eax, eax, 0x1e1
5C42DF  7105                   jno     0x5c42e6
5C42E1  e8022ce4ff             call    0x406ee8  ; @System@@IntOver
5C42E6  8b1588917000           mov     edx, dword ptr [0x709188]
5C42EC  c68482261dac0101       mov     byte ptr [edx + eax*4 + 0x1ac1d26], 1
5C42F4  eb2c                   jmp     0x5c4322
5C42F6  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5C42F9  48                     dec     eax
5C42FA  3d3f9c0000             cmp     eax, 0x9c3f
5C42FF  7605                   jbe     0x5c4306
5C4301  e8da2be4ff             call    0x406ee0  ; @System@@BoundErr
5C4306  40                     inc     eax
5C4307  69c0e1010000           imul    eax, eax, 0x1e1
5C430D  7105                   jno     0x5c4314
5C430F  e8d42be4ff             call    0x406ee8  ; @System@@IntOver
5C4314  8b1588917000           mov     edx, dword ptr [0x709188]
5C431A  c68482251dac0101       mov     byte ptr [edx + eax*4 + 0x1ac1d25], 1
5C4322  8be5                   mov     esp, ebp
5C4324  5d                     pop     ebp
5C4325  c3                     ret
```

### B. @Spelltargeting@ValidUnitSpellTarget, complete routine (TD32 bounds); bodies of sibling arms gated by a constant `sp` compare other than $5D are elided: `[$53DB78,$53E9BA)` — 550 supplied instructions; SHA256 of the full range `ac72a6cb8887f88d2787a87ae2cd800684d15c378e097266df4107fcabd68eb9`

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
53DD37  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DD3A  48                     dec     eax
53DD3B  3d3f9c0000             cmp     eax, 0x9c3f
53DD40  7605                   jbe     0x53dd47
53DD42  e89991ecff             call    0x406ee0  ; @System@@BoundErr
53DD47  40                     inc     eax
53DD48  69c0e1010000           imul    eax, eax, 0x1e1
53DD4E  7105                   jno     0x53dd55
53DD50  e89391ecff             call    0x406ee8  ; @System@@IntOver
53DD55  8b1588917000           mov     edx, dword ptr [0x709188]
53DD5B  80bc826718ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1867], 0
53DD63  7407                   je      0x53dd6c
53DD65  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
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
        ... elided `[$53E2E3,$53E374)`: 37 instructions, reachable only through the `jne` fall-through above (no branch from outside lands inside)
53E374  837df45d               cmp     dword ptr [ebp - 0xc{sp}], 0x5d
53E378  0f8591000000           jne     0x53e40f
53E37E  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E381  48                     dec     eax
53E382  3d3f9c0000             cmp     eax, 0x9c3f
53E387  7605                   jbe     0x53e38e
53E389  e8528becff             call    0x406ee0  ; @System@@BoundErr
53E38E  40                     inc     eax
53E38F  69c0e1010000           imul    eax, eax, 0x1e1
53E395  7105                   jno     0x53e39c
53E397  e84c8becff             call    0x406ee8  ; @System@@IntOver
53E39C  8b1588917000           mov     edx, dword ptr [0x709188]
53E3A2  80bc82c16d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc1], 0
53E3AA  755c                   jne     0x53e408
53E3AC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E3AF  48                     dec     eax
53E3B0  3d3f9c0000             cmp     eax, 0x9c3f
53E3B5  7605                   jbe     0x53e3bc
53E3B7  e8248becff             call    0x406ee0  ; @System@@BoundErr
53E3BC  40                     inc     eax
53E3BD  69c0e1010000           imul    eax, eax, 0x1e1
53E3C3  7105                   jno     0x53e3ca
53E3C5  e81e8becff             call    0x406ee8  ; @System@@IntOver
53E3CA  8b1588917000           mov     edx, dword ptr [0x709188]
53E3D0  80bc82c36d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc3], 0
53E3D8  752e                   jne     0x53e408
53E3DA  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E3DD  48                     dec     eax
53E3DE  3d3f9c0000             cmp     eax, 0x9c3f
53E3E3  7605                   jbe     0x53e3ea
53E3E5  e8f68aecff             call    0x406ee0  ; @System@@BoundErr
53E3EA  40                     inc     eax
53E3EB  69c0e1010000           imul    eax, eax, 0x1e1
53E3F1  7105                   jno     0x53e3f8
53E3F3  e8f08aecff             call    0x406ee8  ; @System@@IntOver
53E3F8  8b1588917000           mov     edx, dword ptr [0x709188]
53E3FE  80bc82c26d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc2], 0
53E406  7407                   je      0x53e40f
53E408  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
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

### C1. @Spells@SpellEffect entry, Power Link pass and first type gate: `[$5C47E4,$5C4AE0)` — 187 supplied instructions; SHA256 of the full range `33ebf04a6fb38818c55f73533b99b51ff24cf7581d3d75274a0378db6f0687fa`

```text
5C47E4  55                     push    ebp
5C47E5  8bec                   mov     ebp, esp
5C47E7  b9cb010000             mov     ecx, 0x1cb
5C47EC  6a00                   push    0
5C47EE  6a00                   push    0
5C47F0  49                     dec     ecx
5C47F1  75f9                   jne     0x5c47ec
5C47F3  53                     push    ebx
5C47F4  8955f8                 mov     dword ptr [ebp - 8{w}], edx
5C47F7  8945fc                 mov     dword ptr [ebp - 4{sp}], eax
5C47FA  33c0                   xor     eax, eax
5C47FC  55                     push    ebp
5C47FD  686f8a5c00             push    0x5c8a6f
5C4802  64ff30                 push    dword ptr fs:[eax]
5C4805  648920                 mov     dword ptr fs:[eax], esp
5C4808  a1e4967000             mov     eax, dword ptr [0x7096e4]
5C480D  c60001                 mov     byte ptr [eax], 1
5C4810  33c0                   xor     eax, eax
5C4812  8945f4                 mov     dword ptr [ebp - 0xc{Result}], eax
5C4815  8b45f8                 mov     eax, dword ptr [ebp - 8{w}]
5C4818  83f80d                 cmp     eax, 0xd
5C481B  7605                   jbe     0x5c4822
5C481D  e8be26e4ff             call    0x406ee0  ; @System@@BoundErr
5C4822  69c097290300           imul    eax, eax, 0x32997
5C4828  7105                   jno     0x5c482f
5C482A  e8b926e4ff             call    0x406ee8  ; @System@@IntOver
5C482F  8b1588917000           mov     edx, dword ptr [0x709188]
5C4835  8b84c240190f00         mov     eax, dword ptr [edx + eax*8 + 0xf1940]
5C483C  8945d4                 mov     dword ptr [ebp - 0x2c{j}], eax
5C483F  8b45f8                 mov     eax, dword ptr [ebp - 8{w}]
5C4842  83f80d                 cmp     eax, 0xd
5C4845  7605                   jbe     0x5c484c
5C4847  e89426e4ff             call    0x406ee0  ; @System@@BoundErr
5C484C  69c097290300           imul    eax, eax, 0x32997
5C4852  7105                   jno     0x5c4859
5C4854  e88f26e4ff             call    0x406ee8  ; @System@@IntOver
5C4859  8b1588917000           mov     edx, dword ptr [0x709188]
5C485F  8b4dfc                 mov     ecx, dword ptr [ebp - 4{sp}]
5C4862  898cc240190f00         mov     dword ptr [edx + eax*8 + 0xf1940], ecx
5C4869  8b55fc                 mov     edx, dword ptr [ebp - 4{sp}]
5C486C  8b45f8                 mov     eax, dword ptr [ebp - 8{w}]
5C486F  e894dcffff             call    0x5c2508  ; @Spells@OverlandBaseCost
5C4874  8945b0                 mov     dword ptr [ebp - 0x50{ThisSpellBaseCost}], eax
5C4877  8b45f8                 mov     eax, dword ptr [ebp - 8{w}]
5C487A  83f80d                 cmp     eax, 0xd
5C487D  7605                   jbe     0x5c4884
5C487F  e85c26e4ff             call    0x406ee0  ; @System@@BoundErr
5C4884  69c097290300           imul    eax, eax, 0x32997
5C488A  7105                   jno     0x5c4891
5C488C  e85726e4ff             call    0x406ee8  ; @System@@IntOver
5C4891  8b1588917000           mov     edx, dword ptr [0x709188]
5C4897  8b4dd4                 mov     ecx, dword ptr [ebp - 0x2c{j}]
5C489A  898cc240190f00         mov     dword ptr [edx + eax*8 + 0xf1940], ecx
5C48A1  c745d0ffffffff         mov     dword ptr [ebp - 0x30{k}], 0xffffffff
5C48A8  e8c3baffff             call    0x5c0370  ; @Spells@TimeStop
5C48AD  40                     inc     eax
5C48AE  0f8feb010000           jg      0x5c4a9f
5C48B4  a188917000             mov     eax, dword ptr [0x709188]
5C48B9  0fb64003               movzx   eax, byte ptr [eax + 3]
5C48BD  85c0                   test    eax, eax
5C48BF  0f8cda010000           jl      0x5c4a9f
5C48C5  40                     inc     eax
5C48C6  8945ac                 mov     dword ptr [ebp - 0x54], eax
5C48C9  c745d800000000         mov     dword ptr [ebp - 0x28{i}], 0
5C48D0  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C48D3  83f80d                 cmp     eax, 0xd
5C48D6  7605                   jbe     0x5c48dd
5C48D8  e80326e4ff             call    0x406ee0  ; @System@@BoundErr
5C48DD  69c097290300           imul    eax, eax, 0x32997
5C48E3  7105                   jno     0x5c48ea
5C48E5  e8fe25e4ff             call    0x406ee8  ; @System@@IntOver
5C48EA  8b1588917000           mov     edx, dword ptr [0x709188]
5C48F0  80bcc2f99a080000       cmp     byte ptr [edx + eax*8 + 0x89af9], 0
5C48F8  0f8495010000           je      0x5c4a93
5C48FE  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C4901  3b45f8                 cmp     eax, dword ptr [ebp - 8{w}]
5C4904  0f8489010000           je      0x5c4a93
5C490A  8b45b0                 mov     eax, dword ptr [ebp - 0x50{ThisSpellBaseCost}]
5C490D  8945d4                 mov     dword ptr [ebp - 0x2c{j}], eax
5C4910  837dd464               cmp     dword ptr [ebp - 0x2c{j}], 0x64
5C4914  7f10                   jg      0x5c4926
5C4916  6b45d404               imul    eax, dword ptr [ebp - 0x2c{j}], 4
5C491A  8945d4                 mov     dword ptr [ebp - 0x2c{j}], eax
5C491D  7129                   jno     0x5c4948
5C491F  e8c425e4ff             call    0x406ee8  ; @System@@IntOver
5C4924  eb22                   jmp     0x5c4948
5C4926  817dd4f4010000         cmp     dword ptr [ebp - 0x2c{j}], 0x1f4
5C492D  7f14                   jg      0x5c4943
5C492F  b8f4010000             mov     eax, 0x1f4
5C4934  2b45d4                 sub     eax, dword ptr [ebp - 0x2c{j}]
5C4937  7105                   jno     0x5c493e
5C4939  e8aa25e4ff             call    0x406ee8  ; @System@@IntOver
5C493E  8945d4                 mov     dword ptr [ebp - 0x2c{j}], eax
5C4941  eb05                   jmp     0x5c4948
5C4943  33c0                   xor     eax, eax
5C4945  8945d4                 mov     dword ptr [ebp - 0x2c{j}], eax
5C4948  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C494B  83f80d                 cmp     eax, 0xd
5C494E  7605                   jbe     0x5c4955
5C4950  e88b25e4ff             call    0x406ee0  ; @System@@BoundErr
5C4955  69c097290300           imul    eax, eax, 0x32997
5C495B  7105                   jno     0x5c4962
5C495D  e88625e4ff             call    0x406ee8  ; @System@@IntOver
5C4962  8b1588917000           mov     edx, dword ptr [0x709188]
5C4968  8b4dd4                 mov     ecx, dword ptr [ebp - 0x2c{j}]
5C496B  018cc2dca70800         add     dword ptr [edx + eax*8 + 0x8a7dc], ecx
5C4972  7105                   jno     0x5c4979
5C4974  e86f25e4ff             call    0x406ee8  ; @System@@IntOver
5C4979  a13c7f7000             mov     eax, dword ptr [0x707f3c]
5C497E  803800                 cmp     byte ptr [eax], 0
5C4981  0f84ac000000           je      0x5c4a33
5C4987  837dd400               cmp     dword ptr [ebp - 0x2c{j}], 0
5C498B  0f8ea2000000           jle     0x5c4a33
5C4991  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C4994  83f80d                 cmp     eax, 0xd
5C4997  7605                   jbe     0x5c499e
5C4999  e84225e4ff             call    0x406ee0  ; @System@@BoundErr
5C499E  69c097290300           imul    eax, eax, 0x32997
5C49A4  7105                   jno     0x5c49ab
5C49A6  e83d25e4ff             call    0x406ee8  ; @System@@IntOver
5C49AB  8b1588917000           mov     edx, dword ptr [0x709188]
5C49B1  8d54c22e               lea     edx, [edx + eax*8 + 0x2e]
5C49B5  8d8518f7ffff           lea     eax, [ebp - 0x8e8]
5C49BB  e8d449e4ff             call    0x409394  ; @System@@PStrCpy
5C49C0  ba808a5c00             mov     edx, 0x5c8a80
5C49C5  8d8518f7ffff           lea     eax, [ebp - 0x8e8]
5C49CB  b134                   mov     cl, 0x34
5C49CD  e8ea49e4ff             call    0x4093bc  ; @System@@PStrNCat
5C49D2  8d9518f7ffff           lea     edx, [ebp - 0x8e8]
5C49D8  8d8550f7ffff           lea     eax, [ebp - 0x8b0]
5C49DE  e88951e4ff             call    0x409b6c  ; @System@@UStrFromString
5C49E3  ffb550f7ffff           push    dword ptr [ebp - 0x8b0]
5C49E9  8d9514f7ffff           lea     edx, [ebp - 0x8ec]
5C49EF  8b45d4                 mov     eax, dword ptr [ebp - 0x2c{j}]
5C49F2  e81dd3e5ff             call    0x421d14  ; ?
5C49F7  ffb514f7ffff           push    dword ptr [ebp - 0x8ec]
5C49FD  68a48a5c00             push    0x5c8aa4
5C4A02  8d8554f7ffff           lea     eax, [ebp - 0x8ac]
5C4A08  ba03000000             mov     edx, 3
5C4A0D  e8c652e4ff             call    0x409cd8  ; @System@@UStrCatN
5C4A12  8b9554f7ffff           mov     edx, dword ptr [ebp - 0x8ac]
5C4A18  8d8558f7ffff           lea     eax, [ebp - 0x8a8]
5C4A1E  b9ff000000             mov     ecx, 0xff
5C4A23  e8d850e4ff             call    0x409b00  ; @System@@UStrToString
5C4A28  8d8558f7ffff           lea     eax, [ebp - 0x8a8]
5C4A2E  e8d5840300             call    0x5fcf08  ; @Game@debuglog
5C4A33  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C4A36  83f80d                 cmp     eax, 0xd
5C4A39  7605                   jbe     0x5c4a40
5C4A3B  e8a024e4ff             call    0x406ee0  ; @System@@BoundErr
5C4A40  69c097290300           imul    eax, eax, 0x32997
5C4A46  7105                   jno     0x5c4a4d
5C4A48  e89b24e4ff             call    0x406ee8  ; @System@@IntOver
5C4A4D  8b1588917000           mov     edx, dword ptr [0x709188]
5C4A53  8b84c2dca70800         mov     eax, dword ptr [edx + eax*8 + 0x8a7dc]
5C4A5A  8b1568867000           mov     edx, dword ptr [0x708668]
5C4A60  3b02                   cmp     eax, dword ptr [edx]
5C4A62  7e2f                   jle     0x5c4a93
5C4A64  8b45d8                 mov     eax, dword ptr [ebp - 0x28{i}]
5C4A67  83f80d                 cmp     eax, 0xd
5C4A6A  7605                   jbe     0x5c4a71
5C4A6C  e86f24e4ff             call    0x406ee0  ; @System@@BoundErr
5C4A71  69c097290300           imul    eax, eax, 0x32997
5C4A77  7105                   jno     0x5c4a7e
5C4A79  e86a24e4ff             call    0x406ee8  ; @System@@IntOver
5C4A7E  8b1588917000           mov     edx, dword ptr [0x709188]
5C4A84  8b0d68867000           mov     ecx, dword ptr [0x708668]
5C4A8A  8b09                   mov     ecx, dword ptr [ecx]
5C4A8C  898cc2dca70800         mov     dword ptr [edx + eax*8 + 0x8a7dc], ecx
5C4A93  ff45d8                 inc     dword ptr [ebp - 0x28{i}]
5C4A96  ff4dac                 dec     dword ptr [ebp - 0x54]
5C4A99  0f8531feffff           jne     0x5c48d0
5C4A9F  837dd0ff               cmp     dword ptr [ebp - 0x30{k}], -1
5C4AA3  0f850c3a0000           jne     0x5c84b5
5C4AA9  8b45fc                 mov     eax, dword ptr [ebp - 4{sp}]
5C4AAC  3d90010000             cmp     eax, 0x190
5C4AB1  7605                   jbe     0x5c4ab8
5C4AB3  e82824e4ff             call    0x406ee0  ; @System@@BoundErr
5C4AB8  6bc017                 imul    eax, eax, 0x17
5C4ABB  7105                   jno     0x5c4ac2
5C4ABD  e82624e4ff             call    0x406ee8  ; @System@@IntOver
5C4AC2  8b1564817000           mov     edx, dword ptr [0x708164]
5C4AC8  837cc22c00             cmp     dword ptr [edx + eax*8 + 0x2c], 0
5C4ACD  0f85a2010000           jne     0x5c4c75
5C4AD3  837dfc2b               cmp     dword ptr [ebp - 4{sp}], 0x2b
5C4AD7  0f8498010000           je      0x5c4c75
5C4ADD  8b45f8                 mov     eax, dword ptr [ebp - 8{w}]
```

### C2. @Spells@SpellEffect: `sp=$2B` arm and the second type gate: `[$5C4C75,$5C4D2A)` — 48 supplied instructions; SHA256 of the full range `6f9eee941aac3fa8dbb54502d58a2d5b8715e41d567adb2f05c37ee6552db554`

```text
5C4C75  837dfc2b               cmp     dword ptr [ebp - 4{sp}], 0x2b
5C4C79  757e                   jne     0x5c4cf9
5C4C7B  a1b8857000             mov     eax, dword ptr [0x7085b8]
5C4C80  8b00                   mov     eax, dword ptr [eax]
5C4C82  50                     push    eax
5C4C83  a1f8827000             mov     eax, dword ptr [0x7082f8]
5C4C88  8b00                   mov     eax, dword ptr [eax]
5C4C8A  50                     push    eax
5C4C8B  8b45fc                 mov     eax, dword ptr [ebp - 4{sp}]
5C4C8E  e811e3ffff             call    0x5c2fa4  ; @Spells@SpellIDToSummon
5C4C93  8b0d587f7000           mov     ecx, dword ptr [0x707f58]
5C4C99  8b09                   mov     ecx, dword ptr [ecx]
5C4C9B  8b55f8                 mov     edx, dword ptr [ebp - 8{w}]
5C4C9E  e8a51bfdff             call    0x596848  ; @Units@NewUnit
5C4CA3  a188917000             mov     eax, dword ptr [0x709188]
5C4CA8  8b80181fac01           mov     eax, dword ptr [eax + 0x1ac1f18]
5C4CAE  48                     dec     eax
5C4CAF  3d3f9c0000             cmp     eax, 0x9c3f
5C4CB4  7605                   jbe     0x5c4cbb
5C4CB6  e82522e4ff             call    0x406ee0  ; @System@@BoundErr
5C4CBB  40                     inc     eax
5C4CBC  69c0e1010000           imul    eax, eax, 0x1e1
5C4CC2  7105                   jno     0x5c4cc9
5C4CC4  e81f22e4ff             call    0x406ee8  ; @System@@IntOver
5C4CC9  8b1588917000           mov     edx, dword ptr [0x709188]
5C4CCF  33c9                   xor     ecx, ecx
5C4CD1  898c827c1cac01         mov     dword ptr [edx + eax*4 + 0x1ac1c7c], ecx
5C4CD8  8b0df8827000           mov     ecx, dword ptr [0x7082f8]
5C4CDE  8b09                   mov     ecx, dword ptr [ecx]
5C4CE0  8b15b8857000           mov     edx, dword ptr [0x7085b8]
5C4CE6  8b12                   mov     edx, dword ptr [edx]
5C4CE8  a1587f7000             mov     eax, dword ptr [0x707f58]
5C4CED  8b00                   mov     eax, dword ptr [eax]
5C4CEF  e820e20200             call    0x5f2f14  ; @Game@checkover9regroup
5C4CF4  e9bc370000             jmp     0x5c84b5
5C4CF9  8b45fc                 mov     eax, dword ptr [ebp - 4{sp}]
5C4CFC  3d90010000             cmp     eax, 0x190
5C4D01  7605                   jbe     0x5c4d08
5C4D03  e8d821e4ff             call    0x406ee0  ; @System@@BoundErr
5C4D08  6bc017                 imul    eax, eax, 0x17
5C4D0B  7105                   jno     0x5c4d12
5C4D0D  e8d621e4ff             call    0x406ee8  ; @System@@IntOver
5C4D12  8b1564817000           mov     edx, dword ptr [0x708164]
5C4D18  8b44c22c               mov     eax, dword ptr [edx + eax*8 + 0x2c]
5C4D1C  83e801                 sub     eax, 1
5C4D1F  7409                   je      0x5c4d2a
5C4D21  83e80e                 sub     eax, 0xe
5C4D24  0f8512030000           jne     0x5c503c
```

### C3. @Spells@SpellEffect: `sp=$5D` arm and its `$AD` sibling: `[$5C503C,$5C5085)` — 18 supplied instructions; SHA256 of the full range `780ad3839aa6c1d4086e33ff3ddeb8b682b268b8c5ca23c6fcb27be77ac1351d`

```text
5C503C  837dfc5d               cmp     dword ptr [ebp - 4{sp}], 0x5d
5C5040  751d                   jne     0x5c505f
5C5042  a12c807000             mov     eax, dword ptr [0x70802c]
5C5047  8b00                   mov     eax, dword ptr [eax]
5C5049  e822f0ffff             call    0x5c4070  ; @Spells@ChaosChannelsEffect
5C504E  a12c807000             mov     eax, dword ptr [0x70802c]
5C5053  8b00                   mov     eax, dword ptr [eax]
5C5055  e87e3bfeff             call    0x5a8bd8  ; @Units@RecalculateUnit
5C505A  e956340000             jmp     0x5c84b5
5C505F  817dfcad000000         cmp     dword ptr [ebp - 4{sp}], 0xad
5C5066  751d                   jne     0x5c5085
5C5068  a12c807000             mov     eax, dword ptr [0x70802c]
5C506D  8b00                   mov     eax, dword ptr [eax]
5C506F  e828f5ffff             call    0x5c459c  ; @Spells@WereWolfEffect
5C5074  a12c807000             mov     eax, dword ptr [0x70802c]
5C5079  8b00                   mov     eax, dword ptr [eax]
5C507B  e8583bfeff             call    0x5a8bd8  ; @Units@RecalculateUnit
5C5080  e930340000             jmp     0x5c84b5
```

### C4. @Spells@SpellEffect common tail through the script hook call: `[$5C84B5,$5C8578)` — 43 supplied instructions; SHA256 of the full range `8edc95e492b477d897e18650e3c55b384145fa6e1fc24e07e5e0e4ad3071e330`

```text
5C84B5  b901000000             mov     ecx, 1
5C84BA  8b55fc                 mov     edx, dword ptr [ebp - 4{sp}]
5C84BD  b8788d5c00             mov     eax, 0x5c8d78
5C84C2  e82988fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C84C7  b901000000             mov     ecx, 1
5C84CC  8b55f8                 mov     edx, dword ptr [ebp - 8{w}]
5C84CF  b87c8d5c00             mov     eax, 0x5c8d7c
5C84D4  e81788fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C84D9  8b15549b7000           mov     edx, dword ptr [0x709b54]
5C84DF  8b12                   mov     edx, dword ptr [edx]
5C84E1  b901000000             mov     ecx, 1
5C84E6  b8808d5c00             mov     eax, 0x5c8d80
5C84EB  e80088fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C84F0  8b15587f7000           mov     edx, dword ptr [0x707f58]
5C84F6  8b12                   mov     edx, dword ptr [edx]
5C84F8  b901000000             mov     ecx, 1
5C84FD  b8908d5c00             mov     eax, 0x5c8d90
5C8502  e8e987fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C8507  8b15b8857000           mov     edx, dword ptr [0x7085b8]
5C850D  8b12                   mov     edx, dword ptr [edx]
5C850F  b901000000             mov     ecx, 1
5C8514  b8a48d5c00             mov     eax, 0x5c8da4
5C8519  e8d287fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C851E  8b15f8827000           mov     edx, dword ptr [0x7082f8]
5C8524  8b12                   mov     edx, dword ptr [edx]
5C8526  b901000000             mov     ecx, 1
5C852B  b8b48d5c00             mov     eax, 0x5c8db4
5C8530  e8bb87fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C8535  8b152c807000           mov     edx, dword ptr [0x70802c]
5C853B  8b12                   mov     edx, dword ptr [edx]
5C853D  b901000000             mov     ecx, 1
5C8542  b8c48d5c00             mov     eax, 0x5c8dc4
5C8547  e8a487fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C854C  8b15549e7000           mov     edx, dword ptr [0x709e54]
5C8552  8b12                   mov     edx, dword ptr [edx]
5C8554  b901000000             mov     ecx, 1
5C8559  b8d48d5c00             mov     eax, 0x5c8dd4
5C855E  e88d87fcff             call    0x590cf0  ; @Scripts@SetScriptNumVar
5C8563  a168907000             mov     eax, dword ptr [0x709068]
5C8568  8b00                   mov     eax, dword ptr [eax]
5C856A  b201                   mov     dl, 1
5C856C  e8a3a6fbff             call    0x582c14  ; @Scripts@RunScript
5C8571  817db072010000         cmp     dword ptr [ebp - 0x50{ThisSpellBaseCost}], 0x172
```

### D. @Scripts@Run: the script-command caller of $5C4070: `[$58BABF,$58BAD4)` — 5 supplied instructions; SHA256 of the full range `ff5d2ac367c833865eb34cfb7466f04d12b9d07cbf047d1bc57f6c64ea995bd6`

```text
58BABF  e87080ffff             call    0x583b34  ; @Scripts@GetIntVal
58BAC4  8945e0                 mov     dword ptr [ebp - 0x20{a1}], eax
58BAC7  8b45e0                 mov     eax, dword ptr [ebp - 0x20{a1}]
58BACA  e8a1850300             call    0x5c4070  ; @Spells@ChaosChannelsEffect
58BACF  e98c500000             jmp     0x590b60
```

### E1. INI loader: the CCRangedFBAllowed store: `[$6341BB,$6341D7)` — 8 supplied instructions; SHA256 of the full range `f600705ddbb34030f9c2d12e37950211c61445307df765c5497ebeeca8503a6b`

```text
6341BB  6a00                   push    0
6341BD  b9fcb36300             mov     ecx, 0x63b3fc
6341C2  baecb16300             mov     edx, 0x63b1ec
6341C7  8b45e4                 mov     eax, dword ptr [ebp - 0x1c{IniFile}]
6341CA  8b18                   mov     ebx, dword ptr [eax]
6341CC  ff530c                 call    dword ptr [ebx + 0xc]
6341CF  8b156c8f7000           mov     edx, dword ptr [0x708f6c]
6341D5  8902                   mov     dword ptr [edx], eax
```

### E2. INI loader: the OverlandSpellEffect script store: `[$635460,$6354A6)` — 17 supplied instructions; SHA256 of the full range `0317bc18b6053b07f778bed14de9af5582348dcfd85311c89ad6283699a88b88`

```text
635460  a1d88e7000             mov     eax, dword ptr [0x708ed8]
635465  8b00                   mov     eax, dword ptr [eax]
635467  e878b7f4ff             call    0x580be4  ; @Scripts@Loadscript
63546C  68f4d26300             push    0x63d2f4
635471  8d8534f5ffff           lea     eax, [ebp - 0xacc]
635477  50                     push    eax
635478  b910d36300             mov     ecx, 0x63d310
63547D  baf0ca6300             mov     edx, 0x63caf0
635482  8b45e4                 mov     eax, dword ptr [ebp - 0x1c{IniFile}]
635485  8b18                   mov     ebx, dword ptr [eax]
635487  ff5304                 call    dword ptr [ebx + 4]
63548A  8b9534f5ffff           mov     edx, dword ptr [ebp - 0xacc]
635490  a168907000             mov     eax, dword ptr [0x709068]
635495  e8163cddff             call    0x4090b0  ; @System@@UStrAsg
63549A  a168907000             mov     eax, dword ptr [0x709068]
63549F  8b00                   mov     eax, dword ptr [eax]
6354A1  e83eb7f4ff             call    0x580be4  ; @Scripts@Loadscript
```

## Composition boundaries (not supplied, keep opaque)

- `@Units@RecalculateUnit` (`$5A8BD8`), `@Units@RecalculateUnits` (`$599920`), `@Scripts@SetScriptNumVar` (`$590CF0`), `@Scripts@RunScript` (`$582C14`), `@System@Random` (`$40495C`, Delphi `Random(Range)`), `@Scripts@GetIntVal`, `@Spells@TimeStop`, `@Spells@OverlandBaseCost`, `@Spells@SpellIDToUnitEnchantment`, `@Spelltargeting@Immunitycheck`, `@Combat@Iscombat` and the `$406EE0`/`$406EE8` range and overflow error helpers are not supplied. How the calculated `Units` enchantment array is formed from `BaseUnits` layers is owned by `RecalculateUnits` and is outside this packet: name it as a join, do not assume it.
- The `ini` object's virtual calls (`call [ebx+4]`, `call [ebx+$C]`) are not decoded here; infer only what the arguments and the store show.
- The command-name dispatch into `$58BABF` (a case table inside `@Scripts@Run`) is not supplied. The base CoM2 creation script that uses the command is `Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS`; the line `IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}` is quoted from it.
- The combat caller `$5CB1A1` in `@Spells@CombatSpellEffect` is out of scope.

Total supplied instructions: **1057** (initial-packet limit 1,200).
