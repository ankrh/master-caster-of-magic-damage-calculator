# F324 Method B raw evidence packet

Question: independently reconstruct the complete named player-cast path for DOS Vertigo record 53 in MoM 1.31, CP 1.60 and CoM 1. Compose the reviewed loader/player-dispatch/resolver boundaries below with the raw record and raw missing slices. Establish recast and immunity admission, explain how refusal survives or is re-read across intervening calls, distinguish player selection from AI selection and the later resistance roll, and reconstruct the immediate continuation after the successful generic Combat_Effects store. Compare the continuation's recalculation calls with the calculator's continueDosCombatCast sequence. Do not rederive Vertigo stat penalties.

All addresses are executable file offsets; code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F324/extract_packet.py`. Existing reviewed reconstructions are quoted only as composition boundaries; independently reason from the supplied record/bytes and identify any claim they do not establish.

## Frozen inputs and extraction

Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; this instrument uses Capstone 16-bit mode and the project's 0x98/0x99 mnemonic correction.

## mom131

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/WIZARDS.EXE`; size 1001232; SHA256 `83e273105b49ebb758b041c965298e45d491513e448e84ede2c6152232ad4e3d`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/SPELLDAT.LBX`; size 8288; SHA256 `428e1fd02698ae0c1d5f48b753bb155df271f5bec10e65d32cd8ec1807926844`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 53 `[0x0998,0x09BC)`; SHA256 `a5454eba8d16cb8db49054dbae4fbd189c00c313099ed13cbe399059214daf0e`:
`56 65 72 74 69 67 6f 00 00 00 00 00 00 00 00 00 00 00 00 05 00 0d 05 01 ff 00 19 00 90 01 f7 00 01 00 00 00`

### class filter through excluded spell-5 body: `[0x086128,0x08616C)` — 24 instructions; SHA256 `f495760d2642da74f50c296f8f68cfdea16de4576d6c9f78a6eba2600a43cccb`

```text
086128 8b c6                         mov      ax, si
08612A ba 24 00                      mov      dx, 0x24
08612D f7 ea                         imul     dx
08612F c4 1e 2c 91                   les      bx, ptr [0x912c]
086133 03 d8                         add      bx, ax
086135 26 80 7f 15 0d                cmp      byte ptr es:[bx + 0x15], 0xd
08613A 74 2b                         je       0x86167
08613C 8b c6                         mov      ax, si
08613E ba 24 00                      mov      dx, 0x24
086141 f7 ea                         imul     dx
086143 c4 1e 2c 91                   les      bx, ptr [0x912c]
086147 03 d8                         add      bx, ax
086149 26 80 7f 15 10                cmp      byte ptr es:[bx + 0x15], 0x10
08614E 74 17                         je       0x86167
086150 8b c6                         mov      ax, si
086152 ba 24 00                      mov      dx, 0x24
086155 f7 ea                         imul     dx
086157 c4 1e 2c 91                   les      bx, ptr [0x912c]
08615B 03 d8                         add      bx, ax
08615D 26 80 7f 15 0e                cmp      byte ptr es:[bx + 0x15], 0xe
086162 74 03                         je       0x86167
086164 e9 8f 01                      jmp      0x862f6
086167 83 fe 05                      cmp      si, 5
08616A 75 72                         jne      0x861de
```

### recast and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 113 instructions; SHA256 `be126a925708719d12db6c4fe2ea7bb73ed8bea5e11b7bea76e3950b17b88f13`

```text
0861DE 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0861E1 ba 6e 00                      mov      dx, 0x6e
0861E4 f7 ea                         imul     dx
0861E6 c4 1e 2a 92                   les      bx, ptr [0x922a]
0861EA 03 d8                         add      bx, ax
0861EC 26 8b 47 22                   mov      ax, word ptr es:[bx + 0x22]
0861F0 99                            cwd
0861F1 50                            push     ax
0861F2 8b c6                         mov      ax, si
0861F4 bb 24 00                      mov      bx, 0x24
0861F7 52                            push     dx
0861F8 f7 eb                         imul     bx
0861FA c4 1e 2c 91                   les      bx, ptr [0x912c]
0861FE 03 d8                         add      bx, ax
086200 58                            pop      ax
086201 5a                            pop      dx
086202 26 23 57 20                   and      dx, word ptr es:[bx + 0x20]
086206 26 23 47 22                   and      ax, word ptr es:[bx + 0x22]
08620A 0b d0                         or       dx, ax
08620C 74 5d                         je       0x8626b
08620E 33 ff                         xor      di, di
086210 8b c6                         mov      ax, si
086212 ba 24 00                      mov      dx, 0x24
086215 f7 ea                         imul     dx
086217 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08621B 03 d0                         add      dx, ax
08621D ff 36 2e 91                   push     word ptr [0x912e]
086221 52                            push     dx
086222 33 c0                         xor      ax, ax
086224 50                            push     ax
086225 8d 46 d8                      lea      ax, [bp - 0x28]
086228 50                            push     ax
086229 9a e1 00 48 00                lcall    0x48, 0xe1
08622E 83 c4 08                      add      sp, 8
086231 b8 48 5b                      mov      ax, 0x5b48
086234 50                            push     ax
086235 b8 fc c7                      mov      ax, 0xc7fc
086238 50                            push     ax
086239 9a 37 3c 00 00                lcall    0, 0x3c37
08623E 59                            pop      cx
08623F 59                            pop      cx
086240 8d 46 d8                      lea      ax, [bp - 0x28]
086243 50                            push     ax
086244 b8 fc c7                      mov      ax, 0xc7fc
086247 50                            push     ax
086248 9a fe 3b 00 00                lcall    0, 0x3bfe
08624D 59                            pop      cx
08624E 59                            pop      cx
08624F b8 5f 5b                      mov      ax, 0x5b5f
086252 50                            push     ax
086253 b8 fc c7                      mov      ax, 0xc7fc
086256 50                            push     ax
086257 9a fe 3b 00 00                lcall    0, 0x3bfe
08625C 59                            pop      cx
08625D 59                            pop      cx
08625E b8 fc c7                      mov      ax, 0xc7fc
086261 50                            push     ax
086262 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086267 59                            pop      cx
086268 e9 8b 00                      jmp      0x862f6
08626B 8b c6                         mov      ax, si
08626D ba 24 00                      mov      dx, 0x24
086270 f7 ea                         imul     dx
086272 c4 1e 2c 91                   les      bx, ptr [0x912c]
086276 03 d8                         add      bx, ax
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### route to refusal continuation: `[0x08675C,0x08675F)` — 1 instructions; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

```text
08675C e9 6a 01                      jmp      0x868c9
```

### live-validity tests, intervening calls and return: `[0x0868C9,0x086959)` — 62 instructions; SHA256 `6a8f143b4d8bc3e7996f89b62b22996bd89aead6deaf8e822d6237b6a39f645c`

```text
0868C9 0b ff                         or       di, di
0868CB 75 61                         jne      0x8692e
0868CD b8 21 5b                      mov      ax, 0x5b21
0868D0 50                            push     ax
0868D1 b8 fc c7                      mov      ax, 0xc7fc
0868D4 50                            push     ax
0868D5 9a 37 3c 00 00                lcall    0, 0x3c37
0868DA 59                            pop      cx
0868DB 59                            pop      cx
0868DC 8b c6                         mov      ax, si
0868DE ba 24 00                      mov      dx, 0x24
0868E1 f7 ea                         imul     dx
0868E3 8b 16 2c 91                   mov      dx, word ptr [0x912c]
0868E7 03 d0                         add      dx, ax
0868E9 ff 36 2e 91                   push     word ptr [0x912e]
0868ED 52                            push     dx
0868EE 33 c0                         xor      ax, ax
0868F0 50                            push     ax
0868F1 8d 46 d8                      lea      ax, [bp - 0x28]
0868F4 50                            push     ax
0868F5 9a e1 00 48 00                lcall    0x48, 0xe1
0868FA 83 c4 08                      add      sp, 8
0868FD 8d 46 d8                      lea      ax, [bp - 0x28]
086900 50                            push     ax
086901 b8 fc c7                      mov      ax, 0xc7fc
086904 50                            push     ax
086905 9a fe 3b 00 00                lcall    0, 0x3bfe
08690A 59                            pop      cx
08690B 59                            pop      cx
08690C b8 38 5b                      mov      ax, 0x5b38
08690F 50                            push     ax
086910 b8 fc c7                      mov      ax, 0xc7fc
086913 50                            push     ax
086914 9a fe 3b 00 00                lcall    0, 0x3bfe
086919 59                            pop      cx
08691A 59                            pop      cx
08691B 0e                            push     cs
08691C e8 3a f2                      call     0x85b59
08691F 9a 03 05 08 00                lcall    8, 0x503
086924 b8 02 00                      mov      ax, 2
086927 50                            push     ax
086928 9a 2c 00 10 00                lcall    0x10, 0x2c
08692D 59                            pop      cx
08692E 0b ff                         or       di, di
086930 75 03                         jne      0x86935
086932 e9 33 f4                      jmp      0x85d68
086935 9a 73 59 20 01                lcall    0x120, 0x5973
08693A b8 02 00                      mov      ax, 2
08693D 50                            push     ax
08693E b8 18 03                      mov      ax, 0x318
086941 50                            push     ax
086942 b8 20 00                      mov      ax, 0x20
086945 50                            push     ax
086946 9a 59 94 20 01                lcall    0x120, 0x9459
08694B 83 c4 06                      add      sp, 6
08694E 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086951 eb 00                         jmp      0x86953
086953 5f                            pop      di
086954 5e                            pop      si
086955 8b e5                         mov      sp, bp
086957 5d                            pop      bp
086958 cb                            retf
```

### successful-store continuation and sibling exclusions: `[0x0822E9,0x082451)` — 127 instructions; SHA256 `ad589cc17fd1aad3eb664f5410f6b29b278774de543e7d7536f3504318278f68`

```text
0822E9 81 ff ac 00                   cmp      di, 0xac
0822ED 74 05                         je       0x822f4
0822EF 83 ff 49                      cmp      di, 0x49
0822F2 75 65                         jne      0x82359
0822F4 8b c6                         mov      ax, si
0822F6 ba 6e 00                      mov      dx, 0x6e
0822F9 f7 ea                         imul     dx
0822FB c4 1e 2a 92                   les      bx, ptr [0x922a]
0822FF 03 d8                         add      bx, ax
082301 26 8a 47 35                   mov      al, byte ptr es:[bx + 0x35]
082305 98                            cbw
082306 3b 06 86 c5                   cmp      ax, word ptr [0xc586]
08230A 75 12                         jne      0x8231e
08230C 8b c6                         mov      ax, si
08230E ba 6e 00                      mov      dx, 0x6e
082311 f7 ea                         imul     dx
082313 c4 1e 2a 92                   les      bx, ptr [0x922a]
082317 03 d8                         add      bx, ax
082319 a0 84 c5                      mov      al, byte ptr [0xc584]
08231C eb 10                         jmp      0x8232e
08231E 8b c6                         mov      ax, si
082320 ba 6e 00                      mov      dx, 0x6e
082323 f7 ea                         imul     dx
082325 c4 1e 2a 92                   les      bx, ptr [0x922a]
082329 03 d8                         add      bx, ax
08232B a0 86 c5                      mov      al, byte ptr [0xc586]
08232E 26 88 47 35                   mov      byte ptr es:[bx + 0x35], al
082332 8b c6                         mov      ax, si
082334 ba 6e 00                      mov      dx, 0x6e
082337 f7 ea                         imul     dx
082339 c4 1e 2a 92                   les      bx, ptr [0x922a]
08233D 03 d8                         add      bx, ax
08233F 26 80 7f 35 00                cmp      byte ptr es:[bx + 0x35], 0
082344 75 13                         jne      0x82359
082346 8b c6                         mov      ax, si
082348 ba 6e 00                      mov      dx, 0x6e
08234B f7 ea                         imul     dx
08234D c4 1e 2a 92                   les      bx, ptr [0x922a]
082351 03 d8                         add      bx, ax
082353 26 c7 47 54 00 00             mov      word ptr es:[bx + 0x54], 0
082359 81 ff a5 00                   cmp      di, 0xa5
08235D 75 25                         jne      0x82384
08235F 8b c6                         mov      ax, si
082361 ba 6e 00                      mov      dx, 0x6e
082364 f7 ea                         imul     dx
082366 c4 1e 2a 92                   les      bx, ptr [0x922a]
08236A 03 d8                         add      bx, ax
08236C 26 c7 47 54 04 00             mov      word ptr es:[bx + 0x54], 4
082372 8b c6                         mov      ax, si
082374 ba 6e 00                      mov      dx, 0x6e
082377 f7 ea                         imul     dx
082379 c4 1e 2a 92                   les      bx, ptr [0x922a]
08237D 03 d8                         add      bx, ax
08237F 26 c6 47 07 00                mov      byte ptr es:[bx + 7], 0
082384 9a 1a 00 e0 00                lcall    0xe0, 0x1a
082389 9a 20 00 18 03                lcall    0x318, 0x20
08238E 9a 03 05 08 00                lcall    8, 0x503
082393 56                            push     si
082394 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
082399 59                            pop      cx
08239A 89 46 ea                      mov      word ptr [bp - 0x16], ax
08239D c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
0823A2 8b c6                         mov      ax, si
0823A4 ba 6e 00                      mov      dx, 0x6e
0823A7 f7 ea                         imul     dx
0823A9 c4 1e 2a 92                   les      bx, ptr [0x922a]
0823AD 03 d8                         add      bx, ax
0823AF 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0823B3 98                            cbw
0823B4 3b 46 ea                      cmp      ax, word ptr [bp - 0x16]
0823B7 75 07                         jne      0x823c0
0823B9 c7 46 e8 01 00                mov      word ptr [bp - 0x18], 1
0823BE eb 15                         jmp      0x823d5
0823C0 8b c6                         mov      ax, si
0823C2 ba 6e 00                      mov      dx, 0x6e
0823C5 f7 ea                         imul     dx
0823C7 c4 1e 2a 92                   les      bx, ptr [0x922a]
0823CB 03 d8                         add      bx, ax
0823CD 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0823D1 98                            cbw
0823D2 89 46 ea                      mov      word ptr [bp - 0x16], ax
0823D5 8b c6                         mov      ax, si
0823D7 ba 6e 00                      mov      dx, 0x6e
0823DA f7 ea                         imul     dx
0823DC 8b 16 2a 92                   mov      dx, word ptr [0x922a]
0823E0 03 d0                         add      dx, ax
0823E2 ff 36 2c 92                   push     word ptr [0x922c]
0823E6 52                            push     dx
0823E7 9a 3e 00 a0 03                lcall    0x3a0, 0x3e
0823EC 59                            pop      cx
0823ED 59                            pop      cx
0823EE 8b c6                         mov      ax, si
0823F0 ba 6e 00                      mov      dx, 0x6e
0823F3 f7 ea                         imul     dx
0823F5 8b 16 2a 92                   mov      dx, word ptr [0x922a]
0823F9 03 d0                         add      dx, ax
0823FB ff 36 2c 92                   push     word ptr [0x922c]
0823FF 52                            push     dx
082400 9a 52 00 a0 03                lcall    0x3a0, 0x52
082405 59                            pop      cx
082406 59                            pop      cx
082407 83 7e e8 01                   cmp      word ptr [bp - 0x18], 1
08240B 75 1c                         jne      0x82429
08240D 56                            push     si
08240E 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
082413 59                            pop      cx
082414 50                            push     ax
082415 8b c6                         mov      ax, si
082417 ba 6e 00                      mov      dx, 0x6e
08241A f7 ea                         imul     dx
08241C c4 1e 2a 92                   les      bx, ptr [0x922a]
082420 03 d8                         add      bx, ax
082422 58                            pop      ax
082423 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082427 eb 14                         jmp      0x8243d
082429 8b c6                         mov      ax, si
08242B ba 6e 00                      mov      dx, 0x6e
08242E f7 ea                         imul     dx
082430 c4 1e 2a 92                   les      bx, ptr [0x922a]
082434 03 d8                         add      bx, ax
082436 8a 46 ea                      mov      al, byte ptr [bp - 0x16]
082439 26 88 47 07                   mov      byte ptr es:[bx + 7], al
08243D eb 0f                         jmp      0x8244e
08243F 9a 1a 00 e0 00                lcall    0xe0, 0x1a
082444 9a 20 00 18 03                lcall    0x318, 0x20
082449 9a 03 05 08 00                lcall    8, 0x503
08244E e9 10 0b                      jmp      0x82f61
```

## mom160

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/WIZARDS.EXE`; size 1001232; SHA256 `0da58b0987e5fff7ae6e8959a7e35986f3b62939ec938245940fc8ba0c81bccb`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/SPELLDAT.LBX`; size 8288; SHA256 `fa5d61acfbf7b0d9948134f20c3b2c8f3dfce002c8067d652d4fc8ef66498bf5`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 53 `[0x0998,0x09BC)`; SHA256 `e9aaccf038ea52b395128e32fa2238deb2499fa7ca80d994d307c8c41aec2299`:
`56 65 72 74 69 67 6f 00 00 00 00 00 00 00 00 00 00 00 00 03 00 0d 05 01 ff 00 19 00 90 01 f7 00 01 00 00 00`

### class filter through excluded spell-5 body: `[0x086128,0x08616C)` — 26 instructions; SHA256 `456bb2776663a6b8a838d1c74a21fda86259355d206adc6c9d3f79cc467c4fb3`

```text
086128 8b c6                         mov      ax, si
08612A ba 24 00                      mov      dx, 0x24
08612D f7 ea                         imul     dx
08612F c4 1e 2c 91                   les      bx, ptr [0x912c]
086133 03 d8                         add      bx, ax
086135 26 80 7f 15 0d                cmp      byte ptr es:[bx + 0x15], 0xd
08613A 74 2b                         je       0x86167
08613C 81 fe a7 00                   cmp      si, 0xa7
086140 75 03                         jne      0x86145
086142 e9 8f 01                      jmp      0x862d4
086145 90                            nop
086146 90                            nop
086147 90                            nop
086148 90                            nop
086149 26 80 7f 15 10                cmp      byte ptr es:[bx + 0x15], 0x10
08614E 74 17                         je       0x86167
086150 8b c6                         mov      ax, si
086152 ba 24 00                      mov      dx, 0x24
086155 f7 ea                         imul     dx
086157 c4 1e 2c 91                   les      bx, ptr [0x912c]
08615B 03 d8                         add      bx, ax
08615D 26 80 7f 15 0e                cmp      byte ptr es:[bx + 0x15], 0xe
086162 74 03                         je       0x86167
086164 e9 8f 01                      jmp      0x862f6
086167 83 fe 05                      cmp      si, 5
08616A 75 72                         jne      0x861de
```

### recast and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 113 instructions; SHA256 `be126a925708719d12db6c4fe2ea7bb73ed8bea5e11b7bea76e3950b17b88f13`

```text
0861DE 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0861E1 ba 6e 00                      mov      dx, 0x6e
0861E4 f7 ea                         imul     dx
0861E6 c4 1e 2a 92                   les      bx, ptr [0x922a]
0861EA 03 d8                         add      bx, ax
0861EC 26 8b 47 22                   mov      ax, word ptr es:[bx + 0x22]
0861F0 99                            cwd
0861F1 50                            push     ax
0861F2 8b c6                         mov      ax, si
0861F4 bb 24 00                      mov      bx, 0x24
0861F7 52                            push     dx
0861F8 f7 eb                         imul     bx
0861FA c4 1e 2c 91                   les      bx, ptr [0x912c]
0861FE 03 d8                         add      bx, ax
086200 58                            pop      ax
086201 5a                            pop      dx
086202 26 23 57 20                   and      dx, word ptr es:[bx + 0x20]
086206 26 23 47 22                   and      ax, word ptr es:[bx + 0x22]
08620A 0b d0                         or       dx, ax
08620C 74 5d                         je       0x8626b
08620E 33 ff                         xor      di, di
086210 8b c6                         mov      ax, si
086212 ba 24 00                      mov      dx, 0x24
086215 f7 ea                         imul     dx
086217 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08621B 03 d0                         add      dx, ax
08621D ff 36 2e 91                   push     word ptr [0x912e]
086221 52                            push     dx
086222 33 c0                         xor      ax, ax
086224 50                            push     ax
086225 8d 46 d8                      lea      ax, [bp - 0x28]
086228 50                            push     ax
086229 9a e1 00 48 00                lcall    0x48, 0xe1
08622E 83 c4 08                      add      sp, 8
086231 b8 48 5b                      mov      ax, 0x5b48
086234 50                            push     ax
086235 b8 fc c7                      mov      ax, 0xc7fc
086238 50                            push     ax
086239 9a 37 3c 00 00                lcall    0, 0x3c37
08623E 59                            pop      cx
08623F 59                            pop      cx
086240 8d 46 d8                      lea      ax, [bp - 0x28]
086243 50                            push     ax
086244 b8 fc c7                      mov      ax, 0xc7fc
086247 50                            push     ax
086248 9a fe 3b 00 00                lcall    0, 0x3bfe
08624D 59                            pop      cx
08624E 59                            pop      cx
08624F b8 5f 5b                      mov      ax, 0x5b5f
086252 50                            push     ax
086253 b8 fc c7                      mov      ax, 0xc7fc
086256 50                            push     ax
086257 9a fe 3b 00 00                lcall    0, 0x3bfe
08625C 59                            pop      cx
08625D 59                            pop      cx
08625E b8 fc c7                      mov      ax, 0xc7fc
086261 50                            push     ax
086262 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086267 59                            pop      cx
086268 e9 8b 00                      jmp      0x862f6
08626B 8b c6                         mov      ax, si
08626D ba 24 00                      mov      dx, 0x24
086270 f7 ea                         imul     dx
086272 c4 1e 2c 91                   les      bx, ptr [0x912c]
086276 03 d8                         add      bx, ax
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### route to refusal continuation: `[0x08675C,0x08675F)` — 1 instructions; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

```text
08675C e9 6a 01                      jmp      0x868c9
```

### live-validity tests, intervening calls and return: `[0x0868C9,0x086959)` — 60 instructions; SHA256 `8eb267e05766244ea48f1ca3702479c270da7e2359a30a4fe7f899f6561b1714`

```text
0868C9 0b ff                         or       di, di
0868CB 75 61                         jne      0x8692e
0868CD b8 21 5b                      mov      ax, 0x5b21
0868D0 50                            push     ax
0868D1 b8 fc c7                      mov      ax, 0xc7fc
0868D4 50                            push     ax
0868D5 9a 37 3c 00 00                lcall    0, 0x3c37
0868DA 59                            pop      cx
0868DB 59                            pop      cx
0868DC 8b c6                         mov      ax, si
0868DE ba 24 00                      mov      dx, 0x24
0868E1 f7 ea                         imul     dx
0868E3 8b 16 2c 91                   mov      dx, word ptr [0x912c]
0868E7 03 d0                         add      dx, ax
0868E9 ff 36 2e 91                   push     word ptr [0x912e]
0868ED 52                            push     dx
0868EE 33 c0                         xor      ax, ax
0868F0 50                            push     ax
0868F1 8d 46 d8                      lea      ax, [bp - 0x28]
0868F4 50                            push     ax
0868F5 9a e1 00 48 00                lcall    0x48, 0xe1
0868FA 83 c4 08                      add      sp, 8
0868FD 8d 46 d8                      lea      ax, [bp - 0x28]
086900 50                            push     ax
086901 b8 fc c7                      mov      ax, 0xc7fc
086904 50                            push     ax
086905 9a fe 3b 00 00                lcall    0, 0x3bfe
08690A 59                            pop      cx
08690B 59                            pop      cx
08690C b8 38 5b                      mov      ax, 0x5b38
08690F 50                            push     ax
086910 b8 fc c7                      mov      ax, 0xc7fc
086913 50                            push     ax
086914 9a fe 3b 00 00                lcall    0, 0x3bfe
086919 59                            pop      cx
08691A 59                            pop      cx
08691B 0e                            push     cs
08691C e8 3a f2                      call     0x85b59
08691F 9a 03 05 08 00                lcall    8, 0x503
086924 b8 01 00                      mov      ax, 1
086927 50                            push     ax
086928 9a 2c 00 10 00                lcall    0x10, 0x2c
08692D 59                            pop      cx
08692E 0b ff                         or       di, di
086930 75 03                         jne      0x86935
086932 e9 33 f4                      jmp      0x85d68
086935 9a 73 59 20 01                lcall    0x120, 0x5973
08693A c6 06 82 92 00                mov      byte ptr [0x9282], 0
08693F 6a 02                         push     2
086941 68 18 03                      push     0x318
086944 6a 20                         push     0x20
086946 9a 59 94 20 01                lcall    0x120, 0x9459
08694B 83 c4 06                      add      sp, 6
08694E 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086951 eb 00                         jmp      0x86953
086953 5f                            pop      di
086954 5e                            pop      si
086955 8b e5                         mov      sp, bp
086957 5d                            pop      bp
086958 cb                            retf
```

### successful-store continuation and sibling exclusions: `[0x0822E9,0x082451)` — 127 instructions; SHA256 `ad589cc17fd1aad3eb664f5410f6b29b278774de543e7d7536f3504318278f68`

```text
0822E9 81 ff ac 00                   cmp      di, 0xac
0822ED 74 05                         je       0x822f4
0822EF 83 ff 49                      cmp      di, 0x49
0822F2 75 65                         jne      0x82359
0822F4 8b c6                         mov      ax, si
0822F6 ba 6e 00                      mov      dx, 0x6e
0822F9 f7 ea                         imul     dx
0822FB c4 1e 2a 92                   les      bx, ptr [0x922a]
0822FF 03 d8                         add      bx, ax
082301 26 8a 47 35                   mov      al, byte ptr es:[bx + 0x35]
082305 98                            cbw
082306 3b 06 86 c5                   cmp      ax, word ptr [0xc586]
08230A 75 12                         jne      0x8231e
08230C 8b c6                         mov      ax, si
08230E ba 6e 00                      mov      dx, 0x6e
082311 f7 ea                         imul     dx
082313 c4 1e 2a 92                   les      bx, ptr [0x922a]
082317 03 d8                         add      bx, ax
082319 a0 84 c5                      mov      al, byte ptr [0xc584]
08231C eb 10                         jmp      0x8232e
08231E 8b c6                         mov      ax, si
082320 ba 6e 00                      mov      dx, 0x6e
082323 f7 ea                         imul     dx
082325 c4 1e 2a 92                   les      bx, ptr [0x922a]
082329 03 d8                         add      bx, ax
08232B a0 86 c5                      mov      al, byte ptr [0xc586]
08232E 26 88 47 35                   mov      byte ptr es:[bx + 0x35], al
082332 8b c6                         mov      ax, si
082334 ba 6e 00                      mov      dx, 0x6e
082337 f7 ea                         imul     dx
082339 c4 1e 2a 92                   les      bx, ptr [0x922a]
08233D 03 d8                         add      bx, ax
08233F 26 80 7f 35 00                cmp      byte ptr es:[bx + 0x35], 0
082344 75 13                         jne      0x82359
082346 8b c6                         mov      ax, si
082348 ba 6e 00                      mov      dx, 0x6e
08234B f7 ea                         imul     dx
08234D c4 1e 2a 92                   les      bx, ptr [0x922a]
082351 03 d8                         add      bx, ax
082353 26 c7 47 54 00 00             mov      word ptr es:[bx + 0x54], 0
082359 81 ff a5 00                   cmp      di, 0xa5
08235D 75 25                         jne      0x82384
08235F 8b c6                         mov      ax, si
082361 ba 6e 00                      mov      dx, 0x6e
082364 f7 ea                         imul     dx
082366 c4 1e 2a 92                   les      bx, ptr [0x922a]
08236A 03 d8                         add      bx, ax
08236C 26 c7 47 54 04 00             mov      word ptr es:[bx + 0x54], 4
082372 8b c6                         mov      ax, si
082374 ba 6e 00                      mov      dx, 0x6e
082377 f7 ea                         imul     dx
082379 c4 1e 2a 92                   les      bx, ptr [0x922a]
08237D 03 d8                         add      bx, ax
08237F 26 c6 47 07 00                mov      byte ptr es:[bx + 7], 0
082384 9a 1a 00 e0 00                lcall    0xe0, 0x1a
082389 9a 20 00 18 03                lcall    0x318, 0x20
08238E 9a 03 05 08 00                lcall    8, 0x503
082393 56                            push     si
082394 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
082399 59                            pop      cx
08239A 89 46 ea                      mov      word ptr [bp - 0x16], ax
08239D c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
0823A2 8b c6                         mov      ax, si
0823A4 ba 6e 00                      mov      dx, 0x6e
0823A7 f7 ea                         imul     dx
0823A9 c4 1e 2a 92                   les      bx, ptr [0x922a]
0823AD 03 d8                         add      bx, ax
0823AF 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0823B3 98                            cbw
0823B4 3b 46 ea                      cmp      ax, word ptr [bp - 0x16]
0823B7 75 07                         jne      0x823c0
0823B9 c7 46 e8 01 00                mov      word ptr [bp - 0x18], 1
0823BE eb 15                         jmp      0x823d5
0823C0 8b c6                         mov      ax, si
0823C2 ba 6e 00                      mov      dx, 0x6e
0823C5 f7 ea                         imul     dx
0823C7 c4 1e 2a 92                   les      bx, ptr [0x922a]
0823CB 03 d8                         add      bx, ax
0823CD 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0823D1 98                            cbw
0823D2 89 46 ea                      mov      word ptr [bp - 0x16], ax
0823D5 8b c6                         mov      ax, si
0823D7 ba 6e 00                      mov      dx, 0x6e
0823DA f7 ea                         imul     dx
0823DC 8b 16 2a 92                   mov      dx, word ptr [0x922a]
0823E0 03 d0                         add      dx, ax
0823E2 ff 36 2c 92                   push     word ptr [0x922c]
0823E6 52                            push     dx
0823E7 9a 3e 00 a0 03                lcall    0x3a0, 0x3e
0823EC 59                            pop      cx
0823ED 59                            pop      cx
0823EE 8b c6                         mov      ax, si
0823F0 ba 6e 00                      mov      dx, 0x6e
0823F3 f7 ea                         imul     dx
0823F5 8b 16 2a 92                   mov      dx, word ptr [0x922a]
0823F9 03 d0                         add      dx, ax
0823FB ff 36 2c 92                   push     word ptr [0x922c]
0823FF 52                            push     dx
082400 9a 52 00 a0 03                lcall    0x3a0, 0x52
082405 59                            pop      cx
082406 59                            pop      cx
082407 83 7e e8 01                   cmp      word ptr [bp - 0x18], 1
08240B 75 1c                         jne      0x82429
08240D 56                            push     si
08240E 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
082413 59                            pop      cx
082414 50                            push     ax
082415 8b c6                         mov      ax, si
082417 ba 6e 00                      mov      dx, 0x6e
08241A f7 ea                         imul     dx
08241C c4 1e 2a 92                   les      bx, ptr [0x922a]
082420 03 d8                         add      bx, ax
082422 58                            pop      ax
082423 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082427 eb 14                         jmp      0x8243d
082429 8b c6                         mov      ax, si
08242B ba 6e 00                      mov      dx, 0x6e
08242E f7 ea                         imul     dx
082430 c4 1e 2a 92                   les      bx, ptr [0x922a]
082434 03 d8                         add      bx, ax
082436 8a 46 ea                      mov      al, byte ptr [bp - 0x16]
082439 26 88 47 07                   mov      byte ptr es:[bx + 7], al
08243D eb 0f                         jmp      0x8244e
08243F 9a 1a 00 e0 00                lcall    0xe0, 0x1a
082444 9a 20 00 18 03                lcall    0x318, 0x20
082449 9a 03 05 08 00                lcall    8, 0x503
08244E e9 10 0b                      jmp      0x82f61
```

## com1

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 53 `[0x0998,0x09BC)`; SHA256 `8e49bda5e5a9f4227f4c6467c7ac9aea3d4658d78fb4b40e5d09ac37614146d7`:
`56 65 72 74 69 67 6f 00 00 00 00 00 00 00 00 00 00 00 00 03 0f 0d 04 01 ff 00 0a 00 80 02 f7 00 01 00 00 00`

### class filter through excluded spell-5 body: `[0x086128,0x08616C)` — 30 instructions; SHA256 `fddd2156ce8e8e4d3fa1e45e595b962bcc7a4c0d4492b8727ce17b21fe17e292`

```text
086128 8b c6                         mov      ax, si
08612A ba 24 00                      mov      dx, 0x24
08612D f7 ea                         imul     dx
08612F c4 1e 2c 91                   les      bx, ptr [0x912c]
086133 03 d8                         add      bx, ax
086135 26 80 7f 15 0d                cmp      byte ptr es:[bx + 0x15], 0xd
08613A 74 2b                         je       0x86167
08613C 81 fe a7 00                   cmp      si, 0xa7
086140 75 03                         jne      0x86145
086142 e9 8f 01                      jmp      0x862d4
086145 90                            nop
086146 90                            nop
086147 90                            nop
086148 90                            nop
086149 26 80 7f 15 10                cmp      byte ptr es:[bx + 0x15], 0x10
08614E 74 17                         je       0x86167
086150 81 fe af 00                   cmp      si, 0xaf
086154 74 ec                         je       0x86142
086156 90                            nop
086157 90                            nop
086158 90                            nop
086159 90                            nop
08615A 90                            nop
08615B 90                            nop
08615C 90                            nop
08615D 26 80 7f 15 0e                cmp      byte ptr es:[bx + 0x15], 0xe
086162 74 03                         je       0x86167
086164 e9 8f 01                      jmp      0x862f6
086167 83 fe 05                      cmp      si, 5
08616A 75 72                         jne      0x861de
```

### recast and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 114 instructions; SHA256 `75bf6d665eee138a72f261b602601f61644bee5dd292016d94f66a480aeeda0b`

```text
0861DE 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0861E1 ba 6e 00                      mov      dx, 0x6e
0861E4 f7 ea                         imul     dx
0861E6 c4 1e 2a 92                   les      bx, ptr [0x922a]
0861EA 03 d8                         add      bx, ax
0861EC 26 8b 47 22                   mov      ax, word ptr es:[bx + 0x22]
0861F0 99                            cwd
0861F1 50                            push     ax
0861F2 8b c6                         mov      ax, si
0861F4 bb 24 00                      mov      bx, 0x24
0861F7 52                            push     dx
0861F8 f7 eb                         imul     bx
0861FA c4 1e 2c 91                   les      bx, ptr [0x912c]
0861FE 03 d8                         add      bx, ax
086200 58                            pop      ax
086201 5a                            pop      dx
086202 26 23 57 20                   and      dx, word ptr es:[bx + 0x20]
086206 26 23 47 22                   and      ax, word ptr es:[bx + 0x22]
08620A 0b d0                         or       dx, ax
08620C 74 5d                         je       0x8626b
08620E 33 ff                         xor      di, di
086210 8b c6                         mov      ax, si
086212 ba 24 00                      mov      dx, 0x24
086215 f7 ea                         imul     dx
086217 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08621B 03 d0                         add      dx, ax
08621D ff 36 2e 91                   push     word ptr [0x912e]
086221 52                            push     dx
086222 33 c0                         xor      ax, ax
086224 50                            push     ax
086225 8d 46 d8                      lea      ax, [bp - 0x28]
086228 50                            push     ax
086229 9a e1 00 48 00                lcall    0x48, 0xe1
08622E 83 c4 08                      add      sp, 8
086231 b8 48 5b                      mov      ax, 0x5b48
086234 50                            push     ax
086235 b8 fc c7                      mov      ax, 0xc7fc
086238 50                            push     ax
086239 9a 37 3c 00 00                lcall    0, 0x3c37
08623E 59                            pop      cx
08623F 59                            pop      cx
086240 8d 46 d8                      lea      ax, [bp - 0x28]
086243 50                            push     ax
086244 b8 fc c7                      mov      ax, 0xc7fc
086247 50                            push     ax
086248 9a fe 3b 00 00                lcall    0, 0x3bfe
08624D 59                            pop      cx
08624E 59                            pop      cx
08624F b8 5f 5b                      mov      ax, 0x5b5f
086252 50                            push     ax
086253 b8 fc c7                      mov      ax, 0xc7fc
086256 50                            push     ax
086257 9a fe 3b 00 00                lcall    0, 0x3bfe
08625C 59                            pop      cx
08625D 59                            pop      cx
08625E b8 fc c7                      mov      ax, 0xc7fc
086261 50                            push     ax
086262 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086267 59                            pop      cx
086268 e9 8b 00                      jmp      0x862f6
08626B 90                            nop
08626C 90                            nop
08626D 83 fe 49                      cmp      si, 0x49
086270 74 4e                         je       0x862c0
086272 81 fe a2 00                   cmp      si, 0xa2
086276 74 7e                         je       0x862f6
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### route to refusal continuation: `[0x08675C,0x08675F)` — 1 instructions; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

```text
08675C e9 6a 01                      jmp      0x868c9
```

### live-validity tests, intervening calls and return: `[0x0868C9,0x086959)` — 60 instructions; SHA256 `8eb267e05766244ea48f1ca3702479c270da7e2359a30a4fe7f899f6561b1714`

```text
0868C9 0b ff                         or       di, di
0868CB 75 61                         jne      0x8692e
0868CD b8 21 5b                      mov      ax, 0x5b21
0868D0 50                            push     ax
0868D1 b8 fc c7                      mov      ax, 0xc7fc
0868D4 50                            push     ax
0868D5 9a 37 3c 00 00                lcall    0, 0x3c37
0868DA 59                            pop      cx
0868DB 59                            pop      cx
0868DC 8b c6                         mov      ax, si
0868DE ba 24 00                      mov      dx, 0x24
0868E1 f7 ea                         imul     dx
0868E3 8b 16 2c 91                   mov      dx, word ptr [0x912c]
0868E7 03 d0                         add      dx, ax
0868E9 ff 36 2e 91                   push     word ptr [0x912e]
0868ED 52                            push     dx
0868EE 33 c0                         xor      ax, ax
0868F0 50                            push     ax
0868F1 8d 46 d8                      lea      ax, [bp - 0x28]
0868F4 50                            push     ax
0868F5 9a e1 00 48 00                lcall    0x48, 0xe1
0868FA 83 c4 08                      add      sp, 8
0868FD 8d 46 d8                      lea      ax, [bp - 0x28]
086900 50                            push     ax
086901 b8 fc c7                      mov      ax, 0xc7fc
086904 50                            push     ax
086905 9a fe 3b 00 00                lcall    0, 0x3bfe
08690A 59                            pop      cx
08690B 59                            pop      cx
08690C b8 38 5b                      mov      ax, 0x5b38
08690F 50                            push     ax
086910 b8 fc c7                      mov      ax, 0xc7fc
086913 50                            push     ax
086914 9a fe 3b 00 00                lcall    0, 0x3bfe
086919 59                            pop      cx
08691A 59                            pop      cx
08691B 0e                            push     cs
08691C e8 3a f2                      call     0x85b59
08691F 9a 03 05 08 00                lcall    8, 0x503
086924 b8 01 00                      mov      ax, 1
086927 50                            push     ax
086928 9a 2c 00 10 00                lcall    0x10, 0x2c
08692D 59                            pop      cx
08692E 0b ff                         or       di, di
086930 75 03                         jne      0x86935
086932 e9 33 f4                      jmp      0x85d68
086935 9a 73 59 20 01                lcall    0x120, 0x5973
08693A c6 06 82 92 00                mov      byte ptr [0x9282], 0
08693F 6a 02                         push     2
086941 68 18 03                      push     0x318
086944 6a 20                         push     0x20
086946 9a 59 94 20 01                lcall    0x120, 0x9459
08694B 83 c4 06                      add      sp, 6
08694E 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086951 eb 00                         jmp      0x86953
086953 5f                            pop      di
086954 5e                            pop      si
086955 8b e5                         mov      sp, bp
086957 5d                            pop      bp
086958 cb                            retf
```

### successful-store continuation and live CoM tail: `[0x0822E9,0x082396)` — 71 instructions; SHA256 `40583e7b65fa497cc9bb6aaf78746626fc81e73400cf2eaa85b532d531277344`

```text
0822E9 81 ff ac 00                   cmp      di, 0xac
0822ED 74 36                         je       0x82325
0822EF 83 ff 49                      cmp      di, 0x49
0822F2 74 31                         je       0x82325
0822F4 83 ff 2e                      cmp      di, 0x2e
0822F7 75 54                         jne      0x8234d
0822F9 06                            push     es
0822FA 53                            push     bx
0822FB 6a 04                         push     4
0822FD 9a d8 00 b0 00                lcall    0xb0, 0xd8
082302 59                            pop      cx
082303 5b                            pop      bx
082304 07                            pop      es
082305 3c 01                         cmp      al, 1
082307 75 0a                         jne      0x82313
082309 26 c6 47 54 04                mov      byte ptr es:[bx + 0x54], 4
08230E 26 c6 47 07 00                mov      byte ptr es:[bx + 7], 0
082313 3c 02                         cmp      al, 2
082315 75 05                         jne      0x8231c
082317 26 c6 47 56 01                mov      byte ptr es:[bx + 0x56], 1
08231C 3c 03                         cmp      al, 3
08231E 75 2d                         jne      0x8234d
082320 26 c6 47 56 02                mov      byte ptr es:[bx + 0x56], 2
082325 a1 84 c5                      mov      ax, word ptr [0xc584]
082328 03 06 86 c5                   add      ax, word ptr [0xc586]
08232C 26 2a 47 35                   sub      al, byte ptr es:[bx + 0x35]
082330 26 88 47 35                   mov      byte ptr es:[bx + 0x35], al
082334 26 c6 47 54 00                mov      byte ptr es:[bx + 0x54], 0
082339 06                            push     es
08233A 53                            push     bx
08233B 56                            push     si
08233C 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
082341 59                            pop      cx
082342 5b                            pop      bx
082343 07                            pop      es
082344 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082348 c6 06 1e c5 00                mov      byte ptr [0xc51e], 0
08234D 90                            nop
08234E 90                            nop
08234F 90                            nop
082350 90                            nop
082351 90                            nop
082352 90                            nop
082353 90                            nop
082354 90                            nop
082355 90                            nop
082356 90                            nop
082357 90                            nop
082358 90                            nop
082359 90                            nop
08235A 90                            nop
08235B 90                            nop
08235C 90                            nop
08235D 90                            nop
08235E 90                            nop
08235F 90                            nop
082360 81 ff 44 00                   cmp      di, 0x44
082364 74 06                         je       0x8236c
082366 81 ff a5 00                   cmp      di, 0xa5
08236A 75 18                         jne      0x82384
08236C 8b c6                         mov      ax, si
08236E ba 6e 00                      mov      dx, 0x6e
082371 f7 ea                         imul     dx
082373 c4 1e 2a 92                   les      bx, ptr [0x922a]
082377 03 d8                         add      bx, ax
082379 26 c7 47 54 04 00             mov      word ptr es:[bx + 0x54], 4
08237F 26 c6 47 07 00                mov      byte ptr es:[bx + 7], 0
082384 9a 1a 00 e0 00                lcall    0xe0, 0x1a
082389 9a 20 00 18 03                lcall    0x318, 0x20
08238E 9a 03 05 08 00                lcall    8, 0x503
082393 e9 b8 00                      jmp      0x8244e
```

### common resolver exit jump: `[0x08244E,0x082451)` — 1 instructions; SHA256 `9627dddcea9dc0fc24a0897d733c3883a24aa7ed0cbdf963b1c1d6074adc675a`

```text
08244E e9 10 0b                      jmp      0x82f61
```

## Reviewed composition boundaries (reuse; do not rederive)

`F322.evidence.md` supplies the byte-reviewed common live loader `[0x395EF,0x3961C)`, selected-spell caller `[0x83C53,0x83CF2)`, player class-13 target-type dispatch, controller/type-10 admission, resolver prologue/dispatch, and generic successful-tail entry. Its raw packet confirms all live spell-table accesses use index times stride `0x24`, and that the interactive selector is the `0388:002A` call while the alternate/automatic selector is opaque `0378:0020`; both converge on resolver `0378:0048` with the selected spell index.

`A32.evidence.md` supplies the reviewed generic class-13/16 resolver: after `Combat_Resistance_Check`, success ORs the runtime record mask at `+0x20` into `BATTLE_UNIT.Combat_Effects` at `0x822E5`. The resistance failure edge remains distinct from target-screen refusal.

`F250.4.dos.evidence.md` owns the broader target-screen splice and identifies the live local-validity register as DI; use its source vocabulary but verify the requested Vertigo route against the raw bytes above.

`R6.1d.evidence.md`/`unitcalc.c` own Vertigo's stat consumer. Do not reconstruct the penalties.

The calculator comparison target is `continueDosCombatCast` and its invoked constructor/battlefield sequence; inspect calculator source only for the final comparison, not as evidence of binary behavior.

## Required output

Return complete source-shaped C for the requested named composition, with mandatory `131 / 160 / com1` address annotations, per-build no-gap ledgers for every supplied raw extent, explicit call/branch/write inventories, instruction totals and uncertainties. Expand symbols to raw operands. Treat unnamed calls as opaque. State exactly how a local refusal is handled after the calls and whether the final return is based on a cached Boolean or live DI. State every version difference. Do not claim excluded code is absent.

Total supplied instructions across all builds: **931** (initial-packet limit 1,200).
