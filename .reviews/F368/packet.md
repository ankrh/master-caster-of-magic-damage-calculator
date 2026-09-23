# F368 Method B raw evidence packet

Reproduce with `python .reviews/F368/extract_packet.py` (Capstone x86-32). All addresses are virtual addresses in the frozen `Caster.exe` below (image base `0x400000`). Disassembly is raw; the only annotations are TD32 local names in `{}` and TD32 procedure names of direct call targets. Derive every semantic claim from these bytes.

## Frozen inputs

- Binary `C:\Program Files (x86)\Steam\steamapps\common\Master of Magic Classic\Master of Magic Caster Windows\Caster.exe`: size 10584041; MD5 `540c22dbd701fb2caa95bd3ecccd9447`; SHA256 `3cc24227765987871476274149bd1d691906e724357fb21494f78e28c1af8d1e`. CoM2 1.05.11; Warlord 1.5.12.9 ships the same file.
- `Reference docs/Script source/CoM2 1.05.11 base/spells.ini`: SHA256 `0d616fe5c0d7241298445e78fd5bf3d0a403a18ba934bdb7bf2f8b94635670c1`
- `Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI`: SHA256 `f7373cd271fc5a4e16a855e01e910b60b5ad1f879860db6648b7b38c0d79ec24`
- `Reference docs/Script source/Warlord 1.5.12.9/spells.ini`: SHA256 `897709f05515266b0d85119d47be4dfa5fbec093d937db9b0cb10a293d40b9c3`
- `Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI`: SHA256 `5240e9f038c99583843cc9c28101b1447bf5a556ed53dd9cb25e7b7d94b83c34`

### Spell names (verbatim `Name=` line of each `[n]` section, `file:line`)

Names are supplied only for the spell ids that appear as an immediate `sp` compare between `$0053DD31` and `$0053E5FF`.

```text
CoM2 1.05.11 base/spells.ini 468: [2] Name=Resist Elements
CoM2 1.05.11 base/spells.ini 512: [5] Name=Web
CoM2 1.05.11 base/spells.ini 889: [31] Name=Regeneration
CoM2 1.05.11 base/spells.ini 1042: [41] Name=Resist Magic
CoM2 1.05.11 base/spells.ini 1086: [44] Name=Guardian Wind
CoM2 1.05.11 base/spells.ini 1259: [56] Name=Flight
CoM2 1.05.11 base/spells.ini 1349: [62] Name=Invisibility
CoM2 1.05.11 base/spells.ini 1435: [68] Name=Stasis
CoM2 1.05.11 base/spells.ini 1450: [69] Name=Magic Immunity
CoM2 1.05.11 base/spells.ini 1510: [73] Name=Creature Binding
CoM2 1.05.11 base/spells.ini 1807: [93] Name=Chaos Channels
CoM2 1.05.11 base/spells.ini 1900: [99] Name=Immolation
CoM2 1.05.11 base/spells.ini 2293: [125] Name=Healing
CoM2 1.05.11 base/spells.ini 2363: [130] Name=Heroism
CoM2 1.05.11 base/spells.ini 2379: [131] Name=True Sight
CoM2 1.05.11 base/spells.ini 2853: [164] Name=Cloak of Fear
CoM2 1.05.11 base/spells.ini 2913: [168] Name=Wraith Form
CoM2 1.05.11 base/spells.ini 2971: [172] Name=Possession
CoM2 1.05.11 base/spells.ini 2989: [173] Name=Lycanthropy
CoM2 1.05.11 base/spells.ini 3791: [229] Name=Destiny
Warlord 1.5.12.9/spells.ini 750: [2] Name=Resist Elements
Warlord 1.5.12.9/spells.ini 794: [5] Name=Web
Warlord 1.5.12.9/spells.ini 1183: [31] Name=Regeneration
Warlord 1.5.12.9/spells.ini 1339: [41] Name=Resist Magic
Warlord 1.5.12.9/spells.ini 1384: [44] Name=Guardian Wind
Warlord 1.5.12.9/spells.ini 1562: [56] Name=Flight
Warlord 1.5.12.9/spells.ini 1653: [62] Name=Invisibility
Warlord 1.5.12.9/spells.ini 1742: [68] Name=Stasis
Warlord 1.5.12.9/spells.ini 1757: [69] Name=Magic Immunity
Warlord 1.5.12.9/spells.ini 1817: [73] Name=Creature Binding
Warlord 1.5.12.9/spells.ini 2122: [93] Name=Chaos Channels
Warlord 1.5.12.9/spells.ini 2219: [99] Name=Immolation
Warlord 1.5.12.9/spells.ini 2623: [125] Name=Healing
Warlord 1.5.12.9/spells.ini 2694: [130] Name=Heroism
Warlord 1.5.12.9/spells.ini 2710: [131] Name=True Sight
Warlord 1.5.12.9/spells.ini 3186: [164] Name=Cloak of Fear
Warlord 1.5.12.9/spells.ini 3246: [168] Name=Wraith Form
Warlord 1.5.12.9/spells.ini 3305: [172] Name=Possession
Warlord 1.5.12.9/spells.ini 3323: [173] Name=Lycanthropy
Warlord 1.5.12.9/spells.ini 4145: [229] Name=Apotheosis
```

### MODDING.INI `[Gameplay]` experience keys (verbatim, `file:line`)

```text
CoM2 1.05.11 base/MODDING.INI 623: [Gameplay]
CoM2 1.05.11 base/MODDING.INI 713: AbsoluteMaxLevel=9
CoM2 1.05.11 base/MODDING.INI 715: ExpForLevel1=0
CoM2 1.05.11 base/MODDING.INI 716: ExpForLevel2=30
CoM2 1.05.11 base/MODDING.INI 717: ExpForLevel3=80
CoM2 1.05.11 base/MODDING.INI 718: ExpForLevel4=180
CoM2 1.05.11 base/MODDING.INI 719: ExpForLevel5=300
CoM2 1.05.11 base/MODDING.INI 720: ExpForLevel6=550
CoM2 1.05.11 base/MODDING.INI 721: ExpForLevel7=900
CoM2 1.05.11 base/MODDING.INI 722: ExpForLevel8=1400
CoM2 1.05.11 base/MODDING.INI 723: ExpForLevel9=2000
Warlord 1.5.12.9/MODDING.INI 623: [Gameplay]
Warlord 1.5.12.9/MODDING.INI 713: AbsoluteMaxLevel=9
Warlord 1.5.12.9/MODDING.INI 715: ExpForLevel1=0
Warlord 1.5.12.9/MODDING.INI 716: ExpForLevel2=30
Warlord 1.5.12.9/MODDING.INI 717: ExpForLevel3=80
Warlord 1.5.12.9/MODDING.INI 718: ExpForLevel4=180
Warlord 1.5.12.9/MODDING.INI 719: ExpForLevel5=300
Warlord 1.5.12.9/MODDING.INI 720: ExpForLevel6=550
Warlord 1.5.12.9/MODDING.INI 721: ExpForLevel7=900
Warlord 1.5.12.9/MODDING.INI 722: ExpForLevel8=1400
Warlord 1.5.12.9/MODDING.INI 723: ExpForLevel9=2000
```

## TD32 symbols

- `@Spelltargeting@ValidUnitSpellTarget` `$53DB78..$53E9BA` (TD32 length `$E42`, module SpellTargeting); locals: [ebp-0x18] i, [ebp-0x14] enchantflag, [ebp-0x10] Result, [ebp-0xc] sp, [ebp-0x8] u, [ebp-0x4] w
- `@Combat@Iscombat` `$5B9C54..$5B9C6A` (TD32 length `$16`, module Combat); locals: [ebp-0x1] Result
- `@Game@CanHealNaturally` `$5ECB4C..$5ECBC4` (TD32 length `$78`, module Game); locals: [ebp-0x5] Result, [ebp-0x4] u
- `@Init@GameInitialize` `$63111C..$63E054` (TD32 length `$CF38`, module Init); locals: (not listed; only extent D of this routine is supplied)

Globals. Each operand below holds the address of a variable: value = the dword stored at the operand; name = the TD32 global data symbol at that value.

- `[$709188]` -> `$0BB78248` `@Vars@GD`
- `[$708164]` -> `$16C892E0` `@Vars@SpellTable`
- `[$708200]` -> `$19BECEF4` `@Vars@ExpToLevel`
- `[$708324]` -> `$19BF2294` `@Vars@CombatPlane`
- `[$708968]` -> `$006FA480` `@Constants@ExpToLevelC`
- `[$708A14]` -> `$19BECEE8` `@Vars@Maxlevel`
- `[$708518]` -> `$19BECEEC` `@Vars@MaxNormalLevel`

`@Constants@ExpToLevelC` (`$6FA480`, `.data`, initialised in the file): the 20 dwords from its address, in order: 0, 30, 80, 180, 300, 550, 900, 1400, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500.

UnicodeString literals used by extent D: `$63AA84` `'ExpForLevel'`; `$639CEC` `'Gameplay'`. `$421D14` is not named by TD32; `@System@@UStrCat3` is `$409C50`. The IniFile object's virtual `call [ebx+$C]` is opaque.

TD32 `@Sharedconstants@SPT*` constants (value as signed 32-bit):

`SPTValid=0`, `SPTMustBeSea=-1`, `SPTTooManyUnits=-2`, `SPTMustBeOwn=-3`, `SPTMustBeNormal=-4`, `SPTMustBeFantastic=-5`, `SPTAlreadyHasBuff=-6`, `SPTAlreadyHasAbility=-7`, `SPTMustBeCorporeal=-8`, `SPTAlreadyHasMaxResistance=-9`, `SPTHasImmunity=-10`, `SPTNoHeroes=-11`, `SPTNoShips=-12`, `SPTMustTargetCity=-13`, `SPTMustBeEnemy=-14`, `SPTHasALlWards=-15`, `SPTHasToBeScouted=-16`, `SPTInvalidTerrain=-17`, `SPTMustTargetNode=-18`, `SPTMustBeMelded=-19`, `SPTNothingToDispel=-20`, `SPTNoContact=-21`, `SPTSelfTarget=-22`, `SPTNotcasting=-23`, `SPTCannotCounter=-24`, `SPTNotEnoughMana=-25`, `SPTNoHealing=-26`, `SPTTileOccupied=-27`, `SPTWrongSide=-28`, `SPTOutside=-29`, `SPTInvalidTile=-30`, `SPTMustTargetUnit=-31`, `SPTMustTargetWall=-32`, `SPTMustHaveRanged=-33`, `SPTMustBeHero=-34`, `SPTMustTargetLand=-35`, `SPTNoBanished=-36`, `SPTNoSettlers=-37`, `SPTNoInput=-999`

`sp` (`[ebp-$C]`) writes in the whole of `@Spelltargeting@ValidUnitSpellTarget` (coordinator scan of every instruction whose first operand is `[ebp-$C]`, excluding `cmp`/`test`): `$53DB7E` `mov dword ptr [ebp - 0xc], ecx`.

Inbound branches into `$0053DD31..$0053E5FF` from elsewhere in the routine (Capstone scan; `tools/annotate_caster_disasm.py <exe> 0x53DD31 0x8CE --inbound` agrees and finds no branch straddling the range): `$53DCFA` jne -> `$53DD31`, `$53DD28` je -> `$53DD31`.

## Record displacements used

Data block base is `[$709188]` (`@Vars@GD`, above). Every unit-field operand has the form `[GD + idx*4 + disp]` after `idx := unit*$1E1` (stride `$1E1*4 = $784 = 1924` bytes). Names below come from `tools/caster_record_layout.py`, which lays out `unitT` from `Typedec.pas` under Delphi alignment. Two unit arrays exist: `U.` = calculated `Units` (disp base `$6426898`), `BU.` = `BaseUnits` (disp base `$1AC1798`). This naming is a tool result, not a reconstruction: check it against the offsets and the declaration below. A name derived from a displacement is wrong where the operand also carries a register sub-index (it then names one array element too low). The tool indexes 1-based arrays.

- `$1AC1854` = base + `$BC` -> `BU.flying`
- `$1AC185B` = base + `$C3` -> `BU.missileImmunity`
- `$1AC185C` = base + `$C4` -> `BU.illusionimmunity`
- `$1AC185E` = base + `$C6` -> `BU.magicimmunity`
- `$1AC1861` = base + `$C9` -> `BU.weaponimmunity`
- `$1AC1862` = base + `$CA` -> `BU.transport`
- `$1AC1865` = base + `$CD` -> `BU.immolation`
- `$1AC1866` = base + `$CE` -> `BU.fear`
- `$1AC1867` = base + `$CF` -> `BU.Fantastic`
- `$1AC186C` = base + `$D4` -> `BU.createoutpost`
- `$1AC186D` = base + `$D5` -> `BU.invisible`
- `$1AC1872` = base + `$DA` -> `BU.noncorporeal`
- `$1AC187A` = base + `$E2` -> `BU.ishero`
- `$1AC1B5E` = base + `$3C6` -> `BU.regeneration`
- `$1AC1C78` = base + `$4E0` -> `BU.overlandmaxmoves`
- `$1AC1C90` = base + `$4F8` -> `BU.combatmaxmoves`
- `$1AC1C96` = base + `$4FE` -> `BU.experience`
- `$1AC1D04` = base + `$56C` -> `BU.EnchantmentFlags[100]`
- `$1AC1D0E` = base + `$576` -> `BU.OverlandEnchantmentFlags[10=EncStasisOverland]`
- `$1AC1D68` = base + `$5D0` -> `BU.OverlandEnchantmentFlags[100]`
- `$1AC1D71` = base + `$5D9` -> `BU.CombatEnchantmentFlags[9=EncStasisCombat]`
- `$1AC1E4A` = base + `$6B2` -> `BU.webleft`
- `$6426914` = base + `$7C` -> `U.race`
- `$6426967` = base + `$CF` -> `U.Fantastic`
- `$6426DA5` = base + `$50D` -> `U.EnchantmentFlags[5=EncUndead]`
- `$6426DA6` = base + `$50E` -> `U.EnchantmentFlags[6=EncWarpAttack]`
- `$6426DA7` = base + `$50F` -> `U.EnchantmentFlags[7=EncWarpDefense]`
- `$6426DA8` = base + `$510` -> `U.EnchantmentFlags[8=EncWarpResist]`
- `$6426DC1` = base + `$529` -> `U.EnchantmentFlags[33=EncCCBreath]`
- `$6426DC2` = base + `$52A` -> `U.EnchantmentFlags[34=EncCCFlight]`
- `$6426DC3` = base + `$52B` -> `U.EnchantmentFlags[35=EncCCArmor]`
- `$6426F31` = base + `$699` -> `U.owner`
- `$6426FC2` = base + `$72A` -> `U.nohealing`

Declarations, verbatim (`SharedConstants.pas`:22, :29; `Typedec.pas`:147 and the whole `unitT` record). Offsets are not stated in the source: derive them under Delphi alignment and check them against the displacements.

```text
SharedConstants.pas 22: Const MaxMaxspells = 400; // Maximal amount of spells supported (with modding)
SharedConstants.pas 29: Const MaxMaxEnchantmentFlag = 100;  // Same for unit enchantments
Typedec.pas 147: Type EnchFlagT = array[1..maxmaxenchantmentflag] of boolean;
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

Header constants, verbatim (`SharedConstants.pas`:734-798 enchantment flags, :940-964 races). Header prose is a naming lead, not a derivation; the bytes decide which index is read.

```text
SharedConstants.pas 734:       // Enchantment flags
SharedConstants.pas 736:       EncMagic = 1;
SharedConstants.pas 737:       EncMithril = 2;
SharedConstants.pas 738:       EncAdamant = 3;
SharedConstants.pas 739:       EncOrihalcon = 4;
SharedConstants.pas 740:       EncUndead = 5;
SharedConstants.pas 741:       EncWarpAttack = 6;
SharedConstants.pas 742:       EncWarpDefense = 7;
SharedConstants.pas 743:       EncWarpResist = 8;
SharedConstants.pas 744:       EncStasisCombat = 9;
SharedConstants.pas 745:       EncStasisOverland = 10;
SharedConstants.pas 746:       EncShatter = 11;
SharedConstants.pas 747:       EncConfusion = 12;
SharedConstants.pas 748:       EncWeakness = 13;
SharedConstants.pas 749:       EncMindStorm = 14;
SharedConstants.pas 750:       EncHaste = 15;
SharedConstants.pas 751:       EncResistElements = 16;
SharedConstants.pas 752:       EncWeb = 17;  // can't fly part of effect.
SharedConstants.pas 753:       EncWaterWalking = 18;
SharedConstants.pas 754:       EncLandLink = 19;
SharedConstants.pas 755:       EncElementalArmor = 20;
SharedConstants.pas 756:       EncIronSkin = 21;
SharedConstants.pas 757:       EncRegeneration = 22;
SharedConstants.pas 758:       EncResistMagic = 23;
SharedConstants.pas 759:       EncGuardianWind = 24;
SharedConstants.pas 760:       EncVertigo = 25;
SharedConstants.pas 761:       EncSpellLock = 26;
SharedConstants.pas 762:       EncFlight = 27;
SharedConstants.pas 763:       EncInvisibility = 28;
SharedConstants.pas 764:       EncWindWalking = 29;
SharedConstants.pas 765:       EncMagicImmunity = 30;
SharedConstants.pas 766:       EncFlameBlade = 31;
SharedConstants.pas 767:       EncMysticSurge = 32;
SharedConstants.pas 768:       EncCCBreath = 33;
SharedConstants.pas 769:       EncCCFlight = 34;
SharedConstants.pas 770:       EncCCArmor = 35;
SharedConstants.pas 771:       EncImmolation = 36;
SharedConstants.pas 772:       EncEndurance = 37;
SharedConstants.pas 773:       EncHolyArmor = 38;
SharedConstants.pas 774:       EncHolyWeapon  =39;
SharedConstants.pas 775:       EncHeroism = 40;
SharedConstants.pas 776:       EncTrueSight = 41;
SharedConstants.pas 777:       EncSanctify = 42;
SharedConstants.pas 778:       EncLionheart = 43;
SharedConstants.pas 779:       EncInvulnerability = 44;
SharedConstants.pas 780:       EncCloakofFear = 45;
SharedConstants.pas 781:       EncBlackSleep = 46;
SharedConstants.pas 782:       EncWraithForm = 47;
SharedConstants.pas 783:       EncBloodLust = 48;
SharedConstants.pas 784:       EncFocusMagic = 49;
SharedConstants.pas 785:       EncAnimated = 50;
SharedConstants.pas 786:       EncBless = 51;
SharedConstants.pas 787:       EncPossession = 52;
SharedConstants.pas 788:       EncCreatureBinding = 53;
SharedConstants.pas 789:       EncSupremeLightRegen = 54;
SharedConstants.pas 790:       EncNecromancy = 55;
SharedConstants.pas 791:       EncDiscipline = 56;
SharedConstants.pas 792:       EncDestiny = 57;
SharedConstants.pas 793:       EncMisfortune = 58;
SharedConstants.pas 794:       EncHovering = 59;
SharedConstants.pas 795:       EncBuried = 60;
SharedConstants.pas 796:       EncFrozen = 61;
SharedConstants.pas 797:       EncNoHeal = 62;
SharedConstants.pas 941:       RCBarbarian = 0;
SharedConstants.pas 942:       RCBeastmen = 1;
SharedConstants.pas 943:       RCDarkElf = 2;
SharedConstants.pas 944:       RCDraconian = 3;
SharedConstants.pas 945:       RCDwarf = 4;
SharedConstants.pas 946:       RCGnoll =5;
SharedConstants.pas 947:       RCHalfling = 6;
SharedConstants.pas 948:       RCHighElf = 7;
SharedConstants.pas 949:       RCHighMen = 8;
SharedConstants.pas 950:       RCKlackon = 9;
SharedConstants.pas 951:       RCLizard = 10;
SharedConstants.pas 952:       RCNomad = 11;
SharedConstants.pas 953:       RCOrc = 12;
SharedConstants.pas 954:       RCTroll = 13;
SharedConstants.pas 955:       RCGeneric = 14;
SharedConstants.pas 956:       RCArcane = 15;
SharedConstants.pas 957: //----------------------------------------------------
SharedConstants.pas 958:       RCNature = 16;  // Do not change these
SharedConstants.pas 959:       RCSorcery = 17;
SharedConstants.pas 960:       RCChaos = 18;
SharedConstants.pas 961:       RCLife = 19;
SharedConstants.pas 962:       RCDeath = 20;
SharedConstants.pas 963: //----------------------------------------------------
SharedConstants.pas 964:       RCNoHeal = 21;
```

## Disassembly

### A. @Spelltargeting@ValidUnitSpellTarget, from the routine's TD32 start to the `Immunitycheck` call site (every instruction; nothing elided): `[$53DB78,$53E5FF)` — 691 instructions; SHA256 `7c6b5124235edfc4e4b9bcce20bb268aec3c0f3b1811faa6189c2fab18e2e1e2`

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
53DD75  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DD78  48                     dec     eax
53DD79  3d3f9c0000             cmp     eax, 0x9c3f
53DD7E  7605                   jbe     0x53dd85
53DD80  e85b91ecff             call    0x406ee0  ; @System@@BoundErr
53DD85  40                     inc     eax
53DD86  69c0e1010000           imul    eax, eax, 0x1e1
53DD8C  7105                   jno     0x53dd93
53DD8E  e85591ecff             call    0x406ee8  ; @System@@IntOver
53DD93  8b1588917000           mov     edx, dword ptr [0x709188]
53DD99  0fbf8482961cac01       movsx   eax, word ptr [edx + eax*4 + 0x1ac1c96]
53DDA1  8b1500827000           mov     edx, dword ptr [0x708200]
53DDA7  3b420c                 cmp     eax, dword ptr [edx + 0xc]
53DDAA  7c07                   jl      0x53ddb3
53DDAC  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53DDB3  817df4ac000000         cmp     dword ptr [ebp - 0xc{sp}], 0xac
53DDBA  7535                   jne     0x53ddf1
53DDBC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DDBF  48                     dec     eax
53DDC0  3d3f9c0000             cmp     eax, 0x9c3f
53DDC5  7605                   jbe     0x53ddcc
53DDC7  e81491ecff             call    0x406ee0  ; @System@@BoundErr
53DDCC  40                     inc     eax
53DDCD  69c0e1010000           imul    eax, eax, 0x1e1
53DDD3  7105                   jno     0x53ddda
53DDD5  e80e91ecff             call    0x406ee8  ; @System@@IntOver
53DDDA  8b1588917000           mov     edx, dword ptr [0x709188]
53DDE0  80bc826769420600       cmp     byte ptr [edx + eax*4 + 0x6426967], 0
53DDE8  7407                   je      0x53ddf1
53DDEA  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DDF1  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DDF8  7535                   jne     0x53de2f
53DDFA  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DDFD  48                     dec     eax
53DDFE  3d3f9c0000             cmp     eax, 0x9c3f
53DE03  7605                   jbe     0x53de0a
53DE05  e8d690ecff             call    0x406ee0  ; @System@@BoundErr
53DE0A  40                     inc     eax
53DE0B  69c0e1010000           imul    eax, eax, 0x1e1
53DE11  7105                   jno     0x53de18
53DE13  e8d090ecff             call    0x406ee8  ; @System@@IntOver
53DE18  8b1588917000           mov     edx, dword ptr [0x709188]
53DE1E  80bc826718ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1867], 0
53DE26  7407                   je      0x53de2f
53DE28  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DE2F  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DE36  7535                   jne     0x53de6d
53DE38  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DE3B  48                     dec     eax
53DE3C  3d3f9c0000             cmp     eax, 0x9c3f
53DE41  7605                   jbe     0x53de48
53DE43  e89890ecff             call    0x406ee0  ; @System@@BoundErr
53DE48  40                     inc     eax
53DE49  69c0e1010000           imul    eax, eax, 0x1e1
53DE4F  7105                   jno     0x53de56
53DE51  e89290ecff             call    0x406ee8  ; @System@@IntOver
53DE56  8b1588917000           mov     edx, dword ptr [0x709188]
53DE5C  80bc82a56d420600       cmp     byte ptr [edx + eax*4 + 0x6426da5], 0
53DE64  7407                   je      0x53de6d
53DE66  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DE6D  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DE74  7535                   jne     0x53deab
53DE76  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DE79  48                     dec     eax
53DE7A  3d3f9c0000             cmp     eax, 0x9c3f
53DE7F  7605                   jbe     0x53de86
53DE81  e85a90ecff             call    0x406ee0  ; @System@@BoundErr
53DE86  40                     inc     eax
53DE87  69c0e1010000           imul    eax, eax, 0x1e1
53DE8D  7105                   jno     0x53de94
53DE8F  e85490ecff             call    0x406ee8  ; @System@@IntOver
53DE94  8b1588917000           mov     edx, dword ptr [0x709188]
53DE9A  80bc82c36d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc3], 0
53DEA2  7407                   je      0x53deab
53DEA4  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DEAB  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DEB2  7535                   jne     0x53dee9
53DEB4  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DEB7  48                     dec     eax
53DEB8  3d3f9c0000             cmp     eax, 0x9c3f
53DEBD  7605                   jbe     0x53dec4
53DEBF  e81c90ecff             call    0x406ee0  ; @System@@BoundErr
53DEC4  40                     inc     eax
53DEC5  69c0e1010000           imul    eax, eax, 0x1e1
53DECB  7105                   jno     0x53ded2
53DECD  e81690ecff             call    0x406ee8  ; @System@@IntOver
53DED2  8b1588917000           mov     edx, dword ptr [0x709188]
53DED8  80bc82c16d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc1], 0
53DEE0  7407                   je      0x53dee9
53DEE2  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
53DEE9  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53DEF0  7535                   jne     0x53df27
53DEF2  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DEF5  48                     dec     eax
53DEF6  3d3f9c0000             cmp     eax, 0x9c3f
53DEFB  7605                   jbe     0x53df02
53DEFD  e8de8fecff             call    0x406ee0  ; @System@@BoundErr
53DF02  40                     inc     eax
53DF03  69c0e1010000           imul    eax, eax, 0x1e1
53DF09  7105                   jno     0x53df10
53DF0B  e8d88fecff             call    0x406ee8  ; @System@@IntOver
53DF10  8b1588917000           mov     edx, dword ptr [0x709188]
53DF16  80bc82c26d420600       cmp     byte ptr [edx + eax*4 + 0x6426dc2], 0
53DF1E  7407                   je      0x53df27
53DF20  c745f0fcffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffc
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
53DF8B  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DF8E  48                     dec     eax
53DF8F  3d3f9c0000             cmp     eax, 0x9c3f
53DF94  7605                   jbe     0x53df9b
53DF96  e8458fecff             call    0x406ee0  ; @System@@BoundErr
53DF9B  40                     inc     eax
53DF9C  69c0e1010000           imul    eax, eax, 0x1e1
53DFA2  7105                   jno     0x53dfa9
53DFA4  e83f8fecff             call    0x406ee8  ; @System@@IntOver
53DFA9  8b1588917000           mov     edx, dword ptr [0x709188]
53DFAF  80bc826c18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac186c], 0
53DFB7  7407                   je      0x53dfc0
53DFB9  c745f0dbffffff         mov     dword ptr [ebp - 0x10{Result}], 0xffffffdb
53DFC0  837df449               cmp     dword ptr [ebp - 0xc{sp}], 0x49
53DFC4  7535                   jne     0x53dffb
53DFC6  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53DFC9  48                     dec     eax
53DFCA  3d3f9c0000             cmp     eax, 0x9c3f
53DFCF  7605                   jbe     0x53dfd6
53DFD1  e80a8fecff             call    0x406ee0  ; @System@@BoundErr
53DFD6  40                     inc     eax
53DFD7  69c0e1010000           imul    eax, eax, 0x1e1
53DFDD  7105                   jno     0x53dfe4
53DFDF  e8048fecff             call    0x406ee8  ; @System@@IntOver
53DFE4  8b1588917000           mov     edx, dword ptr [0x709188]
53DFEA  80bc826769420600       cmp     byte ptr [edx + eax*4 + 0x6426967], 0
53DFF2  7507                   jne     0x53dffb
53DFF4  c745f0fbffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffb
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
53E0A7  837df851               cmp     dword ptr [ebp - 8{u}], 0x51
53E0AB  7507                   jne     0x53e0b4
53E0AD  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E0B4  c745e802000000         mov     dword ptr [ebp - 0x18{i}], 2
53E0BB  837dfc00               cmp     dword ptr [ebp - 4{w}], 0
53E0BF  7e05                   jle     0x53e0c6
53E0C1  33c0                   xor     eax, eax
53E0C3  8945e8                 mov     dword ptr [ebp - 0x18{i}], eax
53E0C6  837df41f               cmp     dword ptr [ebp - 0xc{sp}], 0x1f
53E0CA  7538                   jne     0x53e104
53E0CC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E0CF  48                     dec     eax
53E0D0  3d3f9c0000             cmp     eax, 0x9c3f
53E0D5  7605                   jbe     0x53e0dc
53E0D7  e8048eecff             call    0x406ee0  ; @System@@BoundErr
53E0DC  40                     inc     eax
53E0DD  69c0e1010000           imul    eax, eax, 0x1e1
53E0E3  7105                   jno     0x53e0ea
53E0E5  e8fe8decff             call    0x406ee8  ; @System@@IntOver
53E0EA  8b1588917000           mov     edx, dword ptr [0x709188]
53E0F0  0fbe84825e1bac01       movsx   eax, byte ptr [edx + eax*4 + 0x1ac1b5e]
53E0F8  3b45e8                 cmp     eax, dword ptr [ebp - 0x18{i}]
53E0FB  7c07                   jl      0x53e104
53E0FD  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E104  837df429               cmp     dword ptr [ebp - 0xc{sp}], 0x29
53E108  7535                   jne     0x53e13f
53E10A  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E10D  48                     dec     eax
53E10E  3d3f9c0000             cmp     eax, 0x9c3f
53E113  7605                   jbe     0x53e11a
53E115  e8c68decff             call    0x406ee0  ; @System@@BoundErr
53E11A  40                     inc     eax
53E11B  69c0e1010000           imul    eax, eax, 0x1e1
53E121  7105                   jno     0x53e128
53E123  e8c08decff             call    0x406ee8  ; @System@@IntOver
53E128  8b1588917000           mov     edx, dword ptr [0x709188]
53E12E  80bc825e18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac185e], 0
53E136  7407                   je      0x53e13f
53E138  c745f0f7ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff7
53E13F  837df42c               cmp     dword ptr [ebp - 0xc{sp}], 0x2c
53E143  7535                   jne     0x53e17a
53E145  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E148  48                     dec     eax
53E149  3d3f9c0000             cmp     eax, 0x9c3f
53E14E  7605                   jbe     0x53e155
53E150  e88b8decff             call    0x406ee0  ; @System@@BoundErr
53E155  40                     inc     eax
53E156  69c0e1010000           imul    eax, eax, 0x1e1
53E15C  7105                   jno     0x53e163
53E15E  e8858decff             call    0x406ee8  ; @System@@IntOver
53E163  8b1588917000           mov     edx, dword ptr [0x709188]
53E169  80bc825b18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac185b], 0
53E171  7407                   je      0x53e17a
53E173  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E17A  837df438               cmp     dword ptr [ebp - 0xc{sp}], 0x38
53E17E  0f8592000000           jne     0x53e216
53E184  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E187  48                     dec     eax
53E188  3d3f9c0000             cmp     eax, 0x9c3f
53E18D  7605                   jbe     0x53e194
53E18F  e84c8decff             call    0x406ee0  ; @System@@BoundErr
53E194  40                     inc     eax
53E195  69c0e1010000           imul    eax, eax, 0x1e1
53E19B  7105                   jno     0x53e1a2
53E19D  e8468decff             call    0x406ee8  ; @System@@IntOver
53E1A2  8b1588917000           mov     edx, dword ptr [0x709188]
53E1A8  80bc825418ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1854], 0
53E1B0  7464                   je      0x53e216
53E1B2  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E1B5  48                     dec     eax
53E1B6  3d3f9c0000             cmp     eax, 0x9c3f
53E1BB  7605                   jbe     0x53e1c2
53E1BD  e81e8decff             call    0x406ee0  ; @System@@BoundErr
53E1C2  40                     inc     eax
53E1C3  69c0e1010000           imul    eax, eax, 0x1e1
53E1C9  7105                   jno     0x53e1d0
53E1CB  e8188decff             call    0x406ee8  ; @System@@IntOver
53E1D0  8b1588917000           mov     edx, dword ptr [0x709188]
53E1D6  83bc82781cac0106       cmp     dword ptr [edx + eax*4 + 0x1ac1c78], 6
53E1DE  7c36                   jl      0x53e216
53E1E0  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E1E3  48                     dec     eax
53E1E4  3d3f9c0000             cmp     eax, 0x9c3f
53E1E9  7605                   jbe     0x53e1f0
53E1EB  e8f08cecff             call    0x406ee0  ; @System@@BoundErr
53E1F0  40                     inc     eax
53E1F1  69c0e1010000           imul    eax, eax, 0x1e1
53E1F7  7105                   jno     0x53e1fe
53E1F9  e8ea8cecff             call    0x406ee8  ; @System@@IntOver
53E1FE  8b1588917000           mov     edx, dword ptr [0x709188]
53E204  6683bc82901cac0106     cmp     word ptr [edx + eax*4 + 0x1ac1c90], 6
53E20D  7c07                   jl      0x53e216
53E20F  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E216  837df444               cmp     dword ptr [ebp - 0xc{sp}], 0x44
53E21A  753e                   jne     0x53e25a
53E21C  e833ba0700             call    0x5b9c54  ; @Combat@Iscombat
53E221  84c0                   test    al, al
53E223  7435                   je      0x53e25a
53E225  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E228  48                     dec     eax
53E229  3d3f9c0000             cmp     eax, 0x9c3f
53E22E  7605                   jbe     0x53e235
53E230  e8ab8cecff             call    0x406ee0  ; @System@@BoundErr
53E235  40                     inc     eax
53E236  69c0e1010000           imul    eax, eax, 0x1e1
53E23C  7105                   jno     0x53e243
53E23E  e8a58cecff             call    0x406ee8  ; @System@@IntOver
53E243  8b1588917000           mov     edx, dword ptr [0x709188]
53E249  80bc82711dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d71], 0
53E251  7407                   je      0x53e25a
53E253  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
53E25A  837df444               cmp     dword ptr [ebp - 0xc{sp}], 0x44
53E25E  753e                   jne     0x53e29e
53E260  e8efb90700             call    0x5b9c54  ; @Combat@Iscombat
53E265  84c0                   test    al, al
53E267  7535                   jne     0x53e29e
53E269  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E26C  48                     dec     eax
53E26D  3d3f9c0000             cmp     eax, 0x9c3f
53E272  7605                   jbe     0x53e279
53E274  e8678cecff             call    0x406ee0  ; @System@@BoundErr
53E279  40                     inc     eax
53E27A  69c0e1010000           imul    eax, eax, 0x1e1
53E280  7105                   jno     0x53e287
53E282  e8618cecff             call    0x406ee8  ; @System@@IntOver
53E287  8b1588917000           mov     edx, dword ptr [0x709188]
53E28D  80bc820e1dac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1d0e], 0
53E295  7407                   je      0x53e29e
53E297  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
53E29E  837df445               cmp     dword ptr [ebp - 0xc{sp}], 0x45
53E2A2  7535                   jne     0x53e2d9
53E2A4  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E2A7  48                     dec     eax
53E2A8  3d3f9c0000             cmp     eax, 0x9c3f
53E2AD  7605                   jbe     0x53e2b4
53E2AF  e82c8cecff             call    0x406ee0  ; @System@@BoundErr
53E2B4  40                     inc     eax
53E2B5  69c0e1010000           imul    eax, eax, 0x1e1
53E2BB  7105                   jno     0x53e2c2
53E2BD  e8268cecff             call    0x406ee8  ; @System@@IntOver
53E2C2  8b1588917000           mov     edx, dword ptr [0x709188]
53E2C8  80bc825e18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac185e], 0
53E2D0  7407                   je      0x53e2d9
53E2D2  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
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
53E415  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E418  48                     dec     eax
53E419  3d3f9c0000             cmp     eax, 0x9c3f
53E41E  7605                   jbe     0x53e425
53E420  e8bb8aecff             call    0x406ee0  ; @System@@BoundErr
53E425  40                     inc     eax
53E426  69c0e1010000           imul    eax, eax, 0x1e1
53E42C  7105                   jno     0x53e433
53E42E  e8b58aecff             call    0x406ee8  ; @System@@IntOver
53E433  8b1588917000           mov     edx, dword ptr [0x709188]
53E439  80bc826518ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1865], 0
53E441  7407                   je      0x53e44a
53E443  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E44A  817df483000000         cmp     dword ptr [ebp - 0xc{sp}], 0x83
53E451  7535                   jne     0x53e488
53E453  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E456  48                     dec     eax
53E457  3d3f9c0000             cmp     eax, 0x9c3f
53E45C  7605                   jbe     0x53e463
53E45E  e87d8aecff             call    0x406ee0  ; @System@@BoundErr
53E463  40                     inc     eax
53E464  69c0e1010000           imul    eax, eax, 0x1e1
53E46A  7105                   jno     0x53e471
53E46C  e8778aecff             call    0x406ee8  ; @System@@IntOver
53E471  8b1588917000           mov     edx, dword ptr [0x709188]
53E477  80bc825c18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac185c], 0
53E47F  7407                   je      0x53e488
53E481  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E488  817df4a4000000         cmp     dword ptr [ebp - 0xc{sp}], 0xa4
53E48F  7535                   jne     0x53e4c6
53E491  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E494  48                     dec     eax
53E495  3d3f9c0000             cmp     eax, 0x9c3f
53E49A  7605                   jbe     0x53e4a1
53E49C  e83f8aecff             call    0x406ee0  ; @System@@BoundErr
53E4A1  40                     inc     eax
53E4A2  69c0e1010000           imul    eax, eax, 0x1e1
53E4A8  7105                   jno     0x53e4af
53E4AA  e8398aecff             call    0x406ee8  ; @System@@IntOver
53E4AF  8b1588917000           mov     edx, dword ptr [0x709188]
53E4B5  80bc826618ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1866], 0
53E4BD  7407                   je      0x53e4c6
53E4BF  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E4C6  837df43e               cmp     dword ptr [ebp - 0xc{sp}], 0x3e
53E4CA  7535                   jne     0x53e501
53E4CC  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E4CF  48                     dec     eax
53E4D0  3d3f9c0000             cmp     eax, 0x9c3f
53E4D5  7605                   jbe     0x53e4dc
53E4D7  e8048aecff             call    0x406ee0  ; @System@@BoundErr
53E4DC  40                     inc     eax
53E4DD  69c0e1010000           imul    eax, eax, 0x1e1
53E4E3  7105                   jno     0x53e4ea
53E4E5  e8fe89ecff             call    0x406ee8  ; @System@@IntOver
53E4EA  8b1588917000           mov     edx, dword ptr [0x709188]
53E4F0  80bc826d18ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac186d], 0
53E4F8  7407                   je      0x53e501
53E4FA  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E501  817df4ad000000         cmp     dword ptr [ebp - 0xc{sp}], 0xad
53E508  7535                   jne     0x53e53f
53E50A  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E50D  48                     dec     eax
53E50E  3d3f9c0000             cmp     eax, 0x9c3f
53E513  7605                   jbe     0x53e51a
53E515  e8c689ecff             call    0x406ee0  ; @System@@BoundErr
53E51A  40                     inc     eax
53E51B  69c0e1010000           imul    eax, eax, 0x1e1
53E521  7105                   jno     0x53e528
53E523  e8c089ecff             call    0x406ee8  ; @System@@IntOver
53E528  8b1588917000           mov     edx, dword ptr [0x709188]
53E52E  80bc826218ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1862], 0
53E536  7407                   je      0x53e53f
53E538  c745f0f4ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff4
53E53F  817df4a8000000         cmp     dword ptr [ebp - 0xc{sp}], 0xa8
53E546  7563                   jne     0x53e5ab
53E548  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E54B  48                     dec     eax
53E54C  3d3f9c0000             cmp     eax, 0x9c3f
53E551  7605                   jbe     0x53e558
53E553  e88889ecff             call    0x406ee0  ; @System@@BoundErr
53E558  40                     inc     eax
53E559  69c0e1010000           imul    eax, eax, 0x1e1
53E55F  7105                   jno     0x53e566
53E561  e88289ecff             call    0x406ee8  ; @System@@IntOver
53E566  8b1588917000           mov     edx, dword ptr [0x709188]
53E56C  80bc826118ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1861], 0
53E574  7435                   je      0x53e5ab
53E576  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E579  48                     dec     eax
53E57A  3d3f9c0000             cmp     eax, 0x9c3f
53E57F  7605                   jbe     0x53e586
53E581  e85a89ecff             call    0x406ee0  ; @System@@BoundErr
53E586  40                     inc     eax
53E587  69c0e1010000           imul    eax, eax, 0x1e1
53E58D  7105                   jno     0x53e594
53E58F  e85489ecff             call    0x406ee8  ; @System@@IntOver
53E594  8b1588917000           mov     edx, dword ptr [0x709188]
53E59A  80bc827218ac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1872], 0
53E5A2  7407                   je      0x53e5ab
53E5A4  c745f0f9ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffff9
53E5AB  837df47d               cmp     dword ptr [ebp - 0xc{sp}], 0x7d
53E5AF  7513                   jne     0x53e5c4
53E5B1  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E5B4  e893e50a00             call    0x5ecb4c  ; @Game@CanHealNaturally
53E5B9  84c0                   test    al, al
53E5BB  7507                   jne     0x53e5c4
53E5BD  c745f0e6ffffff         mov     dword ptr [ebp - 0x10{Result}], 0xffffffe6
53E5C4  837df405               cmp     dword ptr [ebp - 0xc{sp}], 5
53E5C8  7535                   jne     0x53e5ff
53E5CA  8b45f8                 mov     eax, dword ptr [ebp - 8{u}]
53E5CD  48                     dec     eax
53E5CE  3d3f9c0000             cmp     eax, 0x9c3f
53E5D3  7605                   jbe     0x53e5da
53E5D5  e80689ecff             call    0x406ee0  ; @System@@BoundErr
53E5DA  40                     inc     eax
53E5DB  69c0e1010000           imul    eax, eax, 0x1e1
53E5E1  7105                   jno     0x53e5e8
53E5E3  e80089ecff             call    0x406ee8  ; @System@@IntOver
53E5E8  8b1588917000           mov     edx, dword ptr [0x709188]
53E5EE  80bc824a1eac0100       cmp     byte ptr [edx + eax*4 + 0x1ac1e4a], 0
53E5F6  7e07                   jle     0x53e5ff
53E5F8  c745f0faffffff         mov     dword ptr [ebp - 0x10{Result}], 0xfffffffa
```

### B. @Combat@Iscombat, complete routine (TD32 bounds): `[$5B9C54,$5B9C6A)` — 10 instructions; SHA256 `73fdb8d4bdd864dee19bdd6ca771c0937fca5dea52d238703939742b986ef0e0`

```text
5B9C54  55                     push    ebp
5B9C55  8bec                   mov     ebp, esp
5B9C57  51                     push    ecx
5B9C58  a124837000             mov     eax, dword ptr [0x708324]
5B9C5D  8338ff                 cmp     dword ptr [eax], -1
5B9C60  0f9545ff               setne   byte ptr [ebp - 1{Result}]
5B9C64  8a45ff                 mov     al, byte ptr [ebp - 1{Result}]
5B9C67  59                     pop     ecx
5B9C68  5d                     pop     ebp
5B9C69  c3                     ret
```

### C. @Game@CanHealNaturally, complete routine (TD32 bounds): `[$5ECB4C,$5ECBC4)` — 36 instructions; SHA256 `69cb6636ed44bf248d0a794fb415575ad9e6c7902b83719e671c7dbb1ecd819b`

```text
5ECB4C  55                     push    ebp
5ECB4D  8bec                   mov     ebp, esp
5ECB4F  83c4f8                 add     esp, -8
5ECB52  8945fc                 mov     dword ptr [ebp - 4{u}], eax
5ECB55  c645fb01               mov     byte ptr [ebp - 5{Result}], 1
5ECB59  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5ECB5C  48                     dec     eax
5ECB5D  3d3f9c0000             cmp     eax, 0x9c3f
5ECB62  7605                   jbe     0x5ecb69
5ECB64  e877a3e1ff             call    0x406ee0  ; @System@@BoundErr
5ECB69  40                     inc     eax
5ECB6A  69c0e1010000           imul    eax, eax, 0x1e1
5ECB70  7105                   jno     0x5ecb77
5ECB72  e871a3e1ff             call    0x406ee8  ; @System@@IntOver
5ECB77  8b1588917000           mov     edx, dword ptr [0x709188]
5ECB7D  80bc82c26f420600       cmp     byte ptr [edx + eax*4 + 0x6426fc2], 0
5ECB85  7404                   je      0x5ecb8b
5ECB87  c645fb00               mov     byte ptr [ebp - 5{Result}], 0
5ECB8B  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5ECB8E  48                     dec     eax
5ECB8F  3d3f9c0000             cmp     eax, 0x9c3f
5ECB94  7605                   jbe     0x5ecb9b
5ECB96  e845a3e1ff             call    0x406ee0  ; @System@@BoundErr
5ECB9B  40                     inc     eax
5ECB9C  69c0e1010000           imul    eax, eax, 0x1e1
5ECBA2  7105                   jno     0x5ecba9
5ECBA4  e83fa3e1ff             call    0x406ee8  ; @System@@IntOver
5ECBA9  8b1588917000           mov     edx, dword ptr [0x709188]
5ECBAF  83bc821469420615       cmp     dword ptr [edx + eax*4 + 0x6426914], 0x15
5ECBB7  7504                   jne     0x5ecbbd
5ECBB9  c645fb00               mov     byte ptr [ebp - 5{Result}], 0
5ECBBD  8a45fb                 mov     al, byte ptr [ebp - 5{Result}]
5ECBC0  59                     pop     ecx
5ECBC1  59                     pop     ecx
5ECBC2  5d                     pop     ebp
5ECBC3  c3                     ret
```

### D. fragment of @Init@GameInitialize: the loop storing `@Vars@ExpToLevel`: `[$633A20,$633AB4)` — 41 instructions; SHA256 `886dd8beac88cb23009d32e4dff084ec9a3fbcc8046fb0307cbe30e659fa5bec`

```text
633A20  8b1518857000           mov     edx, dword ptr [0x708518]
633A26  8b12                   mov     edx, dword ptr [edx]
633A28  a1148a7000             mov     eax, dword ptr [0x708a14]
633A2D  8b00                   mov     eax, dword ptr [eax]
633A2F  e87495fcff             call    0x5fcfa8  ; @Game@Max
633A34  85c0                   test    eax, eax
633A36  7e7c                   jle     0x633ab4
633A38  8945e0                 mov     dword ptr [ebp - 0x20], eax
633A3B  c745fc01000000         mov     dword ptr [ebp - 4], 1
633A42  8b45fc                 mov     eax, dword ptr [ebp - 4]
633A45  48                     dec     eax
633A46  83f813                 cmp     eax, 0x13
633A49  7605                   jbe     0x633a50
633A4B  e89034ddff             call    0x406ee0  ; @System@@BoundErr
633A50  40                     inc     eax
633A51  8b1568897000           mov     edx, dword ptr [0x708968]
633A57  8b4482fc               mov     eax, dword ptr [edx + eax*4 - 4]
633A5B  50                     push    eax
633A5C  8d95d8f5ffff           lea     edx, [ebp - 0xa28]
633A62  8b45fc                 mov     eax, dword ptr [ebp - 4]
633A65  e8aae2deff             call    0x421d14  ; ?
633A6A  8b8dd8f5ffff           mov     ecx, dword ptr [ebp - 0xa28]
633A70  8d85dcf5ffff           lea     eax, [ebp - 0xa24]
633A76  ba84aa6300             mov     edx, 0x63aa84
633A7B  e8d061ddff             call    0x409c50  ; @System@@UStrCat3
633A80  8b8ddcf5ffff           mov     ecx, dword ptr [ebp - 0xa24]
633A86  baec9c6300             mov     edx, 0x639cec
633A8B  8b45e4                 mov     eax, dword ptr [ebp - 0x1c]
633A8E  8b18                   mov     ebx, dword ptr [eax]
633A90  ff530c                 call    dword ptr [ebx + 0xc]
633A93  8b55fc                 mov     edx, dword ptr [ebp - 4]
633A96  4a                     dec     edx
633A97  83fa13                 cmp     edx, 0x13
633A9A  7605                   jbe     0x633aa1
633A9C  e83f34ddff             call    0x406ee0  ; @System@@BoundErr
633AA1  42                     inc     edx
633AA2  8b0d00827000           mov     ecx, dword ptr [0x708200]
633AA8  894491fc               mov     dword ptr [ecx + edx*4 - 4], eax
633AAC  ff45fc                 inc     dword ptr [ebp - 4]
633AAF  ff4de0                 dec     dword ptr [ebp - 0x20]
633AB2  758e                   jne     0x633a42
```

## Composition boundaries (not supplied, keep opaque)

- `$0053E5FF..$0053E9BA` (the unit-target tail after the `Immunitycheck` call) and `@Spells@SpellIDToUnitEnchantment` are not supplied as disassembly; their merged reconstruction is in `context-F347.evidence.md` (context from an earlier reviewed package; it does not reconstruct any arm gated by a constant `sp` outside {53, 67, 89, 162}).
- Every callee not supplied is opaque: `$406EE0`/`$406EE8`, `$421D14`, `$409C50`, `@Game@Max` `$5FCFA8`, the IniFile virtual `call [ebx+$C]`.
- How the calculated `Units` record's bytes and the `BaseUnits` record's bytes are formed, and who writes `@Vars@CombatPlane`, `@Vars@Maxlevel` and `@Vars@MaxNormalLevel`, is outside this packet: name each as a join, do not assume it.
- Which INI file the IniFile object of extent D reads is not supplied; the key and section strings and the shipped `MODDING.INI` lines are.
- Callers of `ValidUnitSpellTarget` and what they do with a nonzero result are out of scope.

Total supplied instructions: **778** (initial-packet limit 1,200).
