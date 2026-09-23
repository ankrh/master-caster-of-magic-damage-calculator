# F346 continuation evidence (answers to both agents' evidence requests)

Same frozen `Caster.exe` as `packet.md`. Reproduce with `python .reviews/F346/extract_continuation.py`. Supplied identically to both derivation agents.

## Strings

- `$62E5EC` UnicodeString `'NonHero'`
- `$62E090` UnicodeString `'False'`
- `$62E0CC` UnicodeString `'True'`
- `$62DD04` UnicodeString `'SpellTypeGroup'`

`$409DE8` is TD32 `@System@@UStrEqual`; `$421D14` is TD32 `?`.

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

## @Init@LoadSpellsINI: the spell-table +$5D store: `[$62D4A7,$62D530)` — 34 instructions; SHA256 `3770e590fb3040c0c3abb7bc5718975da6da5f6ae55c84240318ca7b59a5792d`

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

## @Units@RecalculateUnit, complete routine (TD32 length $93): `[$5A8BD8,$5A8C6B)` — 43 instructions; SHA256 `0853d5f9e0597125e6bcb48d7a7ea1b01338813d5e61d098c75cd5b0f8caf20f`

Enclosing TD32 procedure: `@Units@RecalculateUnit`; locals: [ebp-0x4] u

```text
5A8BD8  55                     push    ebp
5A8BD9  8bec                   mov     ebp, esp
5A8BDB  51                     push    ecx
5A8BDC  8945fc                 mov     dword ptr [ebp - 4{u}], eax
5A8BDF  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5A8BE2  48                     dec     eax
5A8BE3  3d3f9c0000             cmp     eax, 0x9c3f
5A8BE8  7605                   jbe     0x5a8bef
5A8BEA  e8f1e2e5ff             call    0x406ee0  ; @System@@BoundErr
5A8BEF  40                     inc     eax
5A8BF0  69c0e1010000           imul    eax, eax, 0x1e1
5A8BF6  7105                   jno     0x5a8bfd
5A8BF8  e8ebe2e5ff             call    0x406ee8  ; @System@@IntOver
5A8BFD  8b1588917000           mov     edx, dword ptr [0x709188]
5A8C03  8b8482481cac01         mov     eax, dword ptr [edx + eax*4 + 0x1ac1c48]
5A8C0A  50                     push    eax
5A8C0B  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5A8C0E  48                     dec     eax
5A8C0F  3d3f9c0000             cmp     eax, 0x9c3f
5A8C14  7605                   jbe     0x5a8c1b
5A8C16  e8c5e2e5ff             call    0x406ee0  ; @System@@BoundErr
5A8C1B  40                     inc     eax
5A8C1C  69c0e1010000           imul    eax, eax, 0x1e1
5A8C22  7105                   jno     0x5a8c29
5A8C24  e8bfe2e5ff             call    0x406ee8  ; @System@@IntOver
5A8C29  8b1588917000           mov     edx, dword ptr [0x709188]
5A8C2F  8b8c82441cac01         mov     ecx, dword ptr [edx + eax*4 + 0x1ac1c44]
5A8C36  8b45fc                 mov     eax, dword ptr [ebp - 4{u}]
5A8C39  48                     dec     eax
5A8C3A  3d3f9c0000             cmp     eax, 0x9c3f
5A8C3F  7605                   jbe     0x5a8c46
5A8C41  e89ae2e5ff             call    0x406ee0  ; @System@@BoundErr
5A8C46  40                     inc     eax
5A8C47  69c0e1010000           imul    eax, eax, 0x1e1
5A8C4D  7105                   jno     0x5a8c54
5A8C4F  e894e2e5ff             call    0x406ee8  ; @System@@IntOver
5A8C54  8b1588917000           mov     edx, dword ptr [0x709188]
5A8C5A  8b9482741cac01         mov     edx, dword ptr [edx + eax*4 + 0x1ac1c74]
5A8C61  33c0                   xor     eax, eax
5A8C63  e8b80cffff             call    0x599920  ; @Units@RecalculateUnits
5A8C68  59                     pop     ecx
5A8C69  5d                     pop     ebp
5A8C6A  c3                     ret
```

## @Spelltargeting@Immunitycheck, complete routine (TD32 length $3E): `[$53C714,$53C752)` — 21 instructions; SHA256 `1253bd7c29da5cc5d5f374a22b1d99efbc9af92d4f9755fdb79477bbc53ff317`

Enclosing TD32 procedure: `@Spelltargeting@Immunitycheck`; locals: [ebp-0x5] Result, [ebp-0x4] w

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

## @Init@LoadSpellsINI: the spell-table +$2C store: `[$62BD19,$62BD60)` — 18 instructions; SHA256 `51ec1c44f86f7f78623f04e747f282c62f2980effa69f94f29434ce2e946f043`

Enclosing TD32 procedure: `@Init@LoadSpellsINI`; locals: [ebp-0x260] uf, [ebp-0xc] IniFile, [ebp-0x8] j, [ebp-0x4] i

```text
62BD19  6a00                   push    0
62BD1B  8d951cfcffff           lea     edx, [ebp - 0x3e4]
62BD21  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
62BD24  e8eb5fdfff             call    0x421d14  ; ?
62BD29  8b951cfcffff           mov     edx, dword ptr [ebp - 0x3e4]
62BD2F  b904dd6200             mov     ecx, 0x62dd04
62BD34  8b45f4                 mov     eax, dword ptr [ebp - 0xc{IniFile}]
62BD37  8b18                   mov     ebx, dword ptr [eax]
62BD39  ff530c                 call    dword ptr [ebx + 0xc]
62BD3C  8b55fc                 mov     edx, dword ptr [ebp - 4{i}]
62BD3F  81fa90010000           cmp     edx, 0x190
62BD45  7605                   jbe     0x62bd4c
62BD47  e894b1ddff             call    0x406ee0  ; @System@@BoundErr
62BD4C  6bd217                 imul    edx, edx, 0x17
62BD4F  7105                   jno     0x62bd56
62BD51  e892b1ddff             call    0x406ee8  ; @System@@IntOver
62BD56  8b0d64817000           mov     ecx, dword ptr [0x708164]
62BD5C  8944d12c               mov     dword ptr [ecx + edx*8 + 0x2c], eax
```

## Writers of `@Vars@OverlandSpellEffectScript`

Byte scan of the whole file for the 4-byte immediate `$00709068` (the pointer global that holds the variable's address). Hits, with the enclosing TD32 procedure: `$5C8564` (in `@Spells@SpellEffect`), `$635491` (in `@Init@GameInitialize`), `$63549B` (in `@Init@GameInitialize`). Code that reaches the variable other than through this pointer global is not covered by the scan.

## `unitT` declaration order (source header, not a reconstruction)

```text
Typedec.pas:234:   EnchantmentFlags : EnchFlagT;
Typedec.pas:235:   OverlandEnchantmentFlags : EnchFlagT;
Typedec.pas:236:   CombatEnchantmentFlags : EnchFlagT;
Typedec.pas:237:   ItemEnchantmentFlags : EnchFlagT;
```

## Reviewed composition boundary (existing project reconstruction, not re-derived here)

`Reference docs/Caster binary/Units.RecalculateUnits.pas` records, for `@Units@RecalculateUnits` `$599920`, the per-unit filter and base-to-current copy of its first pass and an aggregate rebuild tagged exact at both of its sites, quoted verbatim:

```text
Units.RecalculateUnits.pas:697:   for i := 1 to Maxunits do
Units.RecalculateUnits.pas:698:   begin
Units.RecalculateUnits.pas:699:     { $0059997D..$00599A8D [exact] }
Units.RecalculateUnits.pas:700:     if BaseUnits[i].dead then
Units.RecalculateUnits.pas:701:       Continue;                                      { target $005A6816 }
Units.RecalculateUnits.pas:702:
Units.RecalculateUnits.pas:703:     if com and not BaseUnits[i].incombat then
Units.RecalculateUnits.pas:704:       Continue;                                      { target $005A6816 }
Units.RecalculateUnits.pas:705:
Units.RecalculateUnits.pas:706:     { tax = -1 disables all three location filters. The unusual parameter
Units.RecalculateUnits.pas:707:       order is preserved: tap is plane, tax is X, tay is Y. }
Units.RecalculateUnits.pas:708:     if tax <> -1 then
Units.RecalculateUnits.pas:709:     begin
Units.RecalculateUnits.pas:710:       if BaseUnits[i].plane <> tap then
Units.RecalculateUnits.pas:711:         Continue;
Units.RecalculateUnits.pas:712:       if BaseUnits[i].overlandx <> tax then
Units.RecalculateUnits.pas:713:         Continue;
Units.RecalculateUnits.pas:714:       if BaseUnits[i].overlandy <> tay then
Units.RecalculateUnits.pas:715:         Continue;
Units.RecalculateUnits.pas:716:     end;
Units.RecalculateUnits.pas:717:
Units.RecalculateUnits.pas:718:     { $00599A8D..$00599B30 [exact]
Units.RecalculateUnits.pas:719:       Save the old current movement before overwriting the complete current
Units.RecalculateUnits.pas:720:       record with its base record. REP MOVSD count is exactly $01E1. The saved
Units.RecalculateUnits.pas:721:       value is sign-extended from combatmaxmoves' 16 bits into a 32-bit slot. }
Units.RecalculateUnits.pas:722:     prevmaxmoves[i] := Units[i].combatmaxmoves;
Units.RecalculateUnits.pas:723:     Units[i] := BaseUnits[i];
...
Units.RecalculateUnits.pas:741:     for j := 1 to maxmaxenchantmentflag do
Units.RecalculateUnits.pas:742:       Units[i].EnchantmentFlags[j] :=
Units.RecalculateUnits.pas:743:         Units[i].EnchantmentFlags[j] or
Units.RecalculateUnits.pas:744:         Units[i].ItemEnchantmentFlags[j] or
Units.RecalculateUnits.pas:745:         Units[i].CombatEnchantmentFlags[j] or
Units.RecalculateUnits.pas:746:         Units[i].OverlandEnchantmentFlags[j];
...
Units.RecalculateUnits.pas:1377:       U.EnchantmentFlags[j] :=
Units.RecalculateUnits.pas:1378:         U.EnchantmentFlags[j] or
Units.RecalculateUnits.pas:1379:         U.ItemEnchantmentFlags[j] or
Units.RecalculateUnits.pas:1380:         U.CombatEnchantmentFlags[j] or
Units.RecalculateUnits.pas:1381:         U.OverlandEnchantmentFlags[j];
Units.RecalculateUnits.pas:1382:
...
Units.RecalculateUnits.pas:776:     { $00599EE8..$00599FA8 [exact values/order] }
Units.RecalculateUnits.pas:777:     if Units[i].EnchantmentFlags[EncCCBreath] then
Units.RecalculateUnits.pas:778:     begin
Units.RecalculateUnits.pas:779:       Inc(Units[i].firebreath, 4);
Units.RecalculateUnits.pas:780:       Units[i].race := RCChaos;
Units.RecalculateUnits.pas:781:       Units[i].Fantastic := True;
```

Treat these as a boundary: you may state what follows *if* they hold, but name the dependency. Not supplied: the rest of `@Spells@SpellEffect` after `$5C8571` (outside the questions; the eight exports and the hook call are already in `packet.md`), the SEH handler, and the `ini` object's methods.

Supplied instructions in this continuation: **153** (packet 1,057; total 1210, limit 1,800).
