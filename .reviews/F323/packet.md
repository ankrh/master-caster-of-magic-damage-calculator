# F323 Method B raw evidence packet

Question: independently reconstruct how DOS Black Sleep record 165 is loaded and kept as the selected player class-13 spell, then derive the successful generic Combat_Effects store's immediate continuation and relevant post-store call sequence/version differences. Separate immediate writes/calls from later recalculation and from AI selection/resistance. Do not rederive Black Sleep's later consumer arithmetic.

All addresses are executable file offsets and all code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F323/extract_packet.py`. The packet contains no existing reconstruction of Black Sleep's named binding or its immediate continuation. A32's generic writer and existing constructor/battlefield routines are external reviewed boundaries, quoted below only to identify joins.

## Frozen inputs and extraction

Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; this instrument uses Capstone 16-bit mode and the project's 0x98/0x99 mnemonic correction.

## mom131

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/WIZARDS.EXE`; size 1001232; SHA256 `83e273105b49ebb758b041c965298e45d491513e448e84ede2c6152232ad4e3d`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/SPELLDAT.LBX`; size 8288; SHA256 `428e1fd02698ae0c1d5f48b753bb155df271f5bec10e65d32cd8ec1807926844`.

SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 165 `[0x1958,0x197C)`; SHA256 `071af64f2c8f88f41cf3361722874b94b24d3835088567a61486d582b95b72de`:
`42 6c 61 63 6b 20 53 6c 65 65 70 00 00 00 00 00 00 00 00 05 00 0d 05 04 ff 00 0f 00 64 00 fd 00 40 00 00 00`

### SPELLDAT loader: `[0x0395EF,0x03961C)` — 21 instructions; SHA256 `6f4b951c94b59faca16429c7616b61834394dcbdf9ed9996de4239956c407601`

```text
0395EF 55                            push     bp
0395F0 8b ec                         mov      bp, sp
0395F2 b8 24 00                      mov      ax, 0x24
0395F5 50                            push     ax
0395F6 b8 d7 00                      mov      ax, 0xd7
0395F9 50                            push     ax
0395FA 33 c0                         xor      ax, ax
0395FC 50                            push     ax
0395FD 33 c0                         xor      ax, ax
0395FF 50                            push     ax
039600 b8 05 2a                      mov      ax, 0x2a05
039603 50                            push     ax
039604 9a 60 00 50 00                lcall    0x50, 0x60
039609 83 c4 0a                      add      sp, 0xa
03960C 50                            push     ax
03960D 9a 80 04 40 00                lcall    0x40, 0x480
039612 59                            pop      cx
039613 89 16 2e 91                   mov      word ptr [0x912e], dx
039617 a3 2c 91                      mov      word ptr [0x912c], ax
03961A 5d                            pop      bp
03961B cb                            retf
```

### caller keeps SI spell index through target screen and resolver calls: `[0x083C53,0x083CF2)` — 55 instructions; SHA256 `8de427414d02cb4bd1e792ca8a7d074b4016e0a46d0998020f7b636a952656d8`

```text
083C53 83 7e f0 00                   cmp      word ptr [bp - 0x10], 0
083C57 75 1d                         jne      0x83c76
083C59 83 3e 32 c4 00                cmp      word ptr [0xc432], 0
083C5E 75 16                         jne      0x83c76
083C60 8d 46 f2                      lea      ax, [bp - 0xe]
083C63 50                            push     ax
083C64 8d 46 f4                      lea      ax, [bp - 0xc]
083C67 50                            push     ax
083C68 56                            push     si
083C69 9a 2a 00 88 03                lcall    0x388, 0x2a
083C6E 83 c4 06                      add      sp, 6
083C71 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C74 eb 47                         jmp      0x83cbd
083C76 8d 46 f2                      lea      ax, [bp - 0xe]
083C79 50                            push     ax
083C7A 8d 46 f4                      lea      ax, [bp - 0xc]
083C7D 50                            push     ax
083C7E ff 76 f0                      push     word ptr [bp - 0x10]
083C81 56                            push     si
083C82 9a 20 00 78 03                lcall    0x378, 0x20
083C87 83 c4 08                      add      sp, 8
083C8A 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C8D 83 7e f6 63                   cmp      word ptr [bp - 0xa], 0x63
083C91 74 2a                         je       0x83cbd
083C93 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
083C96 ba 6e 00                      mov      dx, 0x6e
083C99 f7 ea                         imul     dx
083C9B c4 1e 2a 92                   les      bx, ptr [0x922a]
083C9F 03 d8                         add      bx, ax
083CA1 26 8b 47 44                   mov      ax, word ptr es:[bx + 0x44]
083CA5 89 46 f4                      mov      word ptr [bp - 0xc], ax
083CA8 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
083CAB ba 6e 00                      mov      dx, 0x6e
083CAE f7 ea                         imul     dx
083CB0 c4 1e 2a 92                   les      bx, ptr [0x922a]
083CB4 03 d8                         add      bx, ax
083CB6 26 8b 47 46                   mov      ax, word ptr es:[bx + 0x46]
083CBA 89 46 f2                      mov      word ptr [bp - 0xe], ax
083CBD eb 0f                         jmp      0x83cce
083CBF c7 46 f6 63 00                mov      word ptr [bp - 0xa], 0x63
083CC4 c7 46 f4 00 00                mov      word ptr [bp - 0xc], 0
083CC9 c7 46 f2 00 00                mov      word ptr [bp - 0xe], 0
083CCE 81 7e f6 e7 03                cmp      word ptr [bp - 0xa], 0x3e7
083CD3 75 03                         jne      0x83cd8
083CD5 e9 d5 01                      jmp      0x83ead
083CD8 b8 01 00                      mov      ax, 1
083CDB 50                            push     ax
083CDC 57                            push     di
083CDD ff 76 f2                      push     word ptr [bp - 0xe]
083CE0 ff 76 f4                      push     word ptr [bp - 0xc]
083CE3 ff 76 06                      push     word ptr [bp + 6]
083CE6 ff 76 f6                      push     word ptr [bp - 0xa]
083CE9 56                            push     si
083CEA 9a 48 00 78 03                lcall    0x378, 0x48
083CEF 83 c4 0e                      add      sp, 0xe
```

### target-screen parameter and class dispatch: `[0x085BF7,0x085C55)` — 34 instructions; SHA256 `c72c5a67aca628223590e7bee9476ed50531541a56bc189b3ba6e8291341e736`

```text
085BF7 55                            push     bp
085BF8 8b ec                         mov      bp, sp
085BFA 83 ec 28                      sub      sp, 0x28
085BFD 56                            push     si
085BFE 57                            push     di
085BFF 8b 76 06                      mov      si, word ptr [bp + 6]
085C02 b8 02 00                      mov      ax, 2
085C05 50                            push     ax
085C06 b8 88 03                      mov      ax, 0x388
085C09 50                            push     ax
085C0A b8 25 00                      mov      ax, 0x25
085C0D 50                            push     ax
085C0E 9a 59 94 20 01                lcall    0x120, 0x9459
085C13 83 c4 06                      add      sp, 6
085C16 c7 06 fc c8 00 00             mov      word ptr [0xc8fc], 0
085C1C 0b f6                         or       si, si
085C1E 75 09                         jne      0x85c29
085C20 c7 06 a6 c8 01 00             mov      word ptr [0xc8a6], 1
085C26 e9 e5 00                      jmp      0x85d0e
085C29 8b c6                         mov      ax, si
085C2B ba 24 00                      mov      dx, 0x24
085C2E f7 ea                         imul     dx
085C30 c4 1e 2c 91                   les      bx, ptr [0x912c]
085C34 03 d8                         add      bx, ax
085C36 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
085C3A 98                            cbw
085C3B 8b d8                         mov      bx, ax
085C3D 83 fb 17                      cmp      bx, 0x17
085C40 76 03                         jbe      0x85c45
085C42 e9 c9 00                      jmp      0x85d0e
085C45 d1 e3                         shl      bx, 1
085C47 2e ff a7 a9 10                jmp      word ptr cs:[bx + 0x10a9]
085C4C c7 06 a6 c8 0a 00             mov      word ptr [0xc8a6], 0xa
085C52 e9 b9 00                      jmp      0x85d0e
```

### selected-target controller/type-10 admission: `[0x085F01,0x085F50)` — 25 instructions; SHA256 `b6a5d500caf2feba7a19705757f44f8249a6b12483b598967e3f2caceaabe4ee`

```text
085F01 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F04 ba 6e 00                      mov      dx, 0x6e
085F07 f7 ea                         imul     dx
085F09 c4 1e 2a 92                   les      bx, ptr [0x922a]
085F0D 03 d8                         add      bx, ax
085F0F 26 80 7f 35 00                cmp      byte ptr es:[bx + 0x35], 0
085F14 75 03                         jne      0x85f19
085F16 e9 e0 03                      jmp      0x862f9
085F19 83 3e a6 c8 0a                cmp      word ptr [0xc8a6], 0xa
085F1E 74 0e                         je       0x85f2e
085F20 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
085F25 74 07                         je       0x85f2e
085F27 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
085F2C 75 03                         jne      0x85f31
085F2E bf 01 00                      mov      di, 1
085F31 83 3e a6 c8 0b                cmp      word ptr [0xc8a6], 0xb
085F36 75 18                         jne      0x85f50
085F38 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F3B ba 6e 00                      mov      dx, 0x6e
085F3E f7 ea                         imul     dx
085F40 c4 1e 2a 92                   les      bx, ptr [0x922a]
085F44 03 d8                         add      bx, ax
085F46 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
085F4B 7d 03                         jge      0x85f50
085F4D bf 01 00                      mov      di, 1
```

### class-13 filter and already-set refusal: `[0x086128,0x086210)` — 92 instructions; SHA256 `864aedf19141e3f71f369b6fa442a96ca5ea713957de379ff682f6aac8436f6c`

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
08616C 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08616F ba 6e 00                      mov      dx, 0x6e
086172 f7 ea                         imul     dx
086174 c4 1e 2a 92                   les      bx, ptr [0x922a]
086178 03 d8                         add      bx, ax
08617A 26 80 7f 33 00                cmp      byte ptr es:[bx + 0x33], 0
08617F 7e 5a                         jle      0x861db
086181 33 ff                         xor      di, di
086183 8b c6                         mov      ax, si
086185 ba 24 00                      mov      dx, 0x24
086188 f7 ea                         imul     dx
08618A 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08618E 03 d0                         add      dx, ax
086190 ff 36 2e 91                   push     word ptr [0x912e]
086194 52                            push     dx
086195 33 c0                         xor      ax, ax
086197 50                            push     ax
086198 8d 46 d8                      lea      ax, [bp - 0x28]
08619B 50                            push     ax
08619C 9a e1 00 48 00                lcall    0x48, 0xe1
0861A1 83 c4 08                      add      sp, 8
0861A4 b8 48 5b                      mov      ax, 0x5b48
0861A7 50                            push     ax
0861A8 b8 fc c7                      mov      ax, 0xc7fc
0861AB 50                            push     ax
0861AC 9a 37 3c 00 00                lcall    0, 0x3c37
0861B1 59                            pop      cx
0861B2 59                            pop      cx
0861B3 8d 46 d8                      lea      ax, [bp - 0x28]
0861B6 50                            push     ax
0861B7 b8 fc c7                      mov      ax, 0xc7fc
0861BA 50                            push     ax
0861BB 9a fe 3b 00 00                lcall    0, 0x3bfe
0861C0 59                            pop      cx
0861C1 59                            pop      cx
0861C2 b8 5f 5b                      mov      ax, 0x5b5f
0861C5 50                            push     ax
0861C6 b8 fc c7                      mov      ax, 0xc7fc
0861C9 50                            push     ax
0861CA 9a fe 3b 00 00                lcall    0, 0x3bfe
0861CF 59                            pop      cx
0861D0 59                            pop      cx
0861D1 b8 fc c7                      mov      ax, 0xc7fc
0861D4 50                            push     ax
0861D5 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0861DA 59                            pop      cx
0861DB e9 18 01                      jmp      0x862f6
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
```

### resolver class dispatch: `[0x081F4C,0x081F6F)` — 13 instructions; SHA256 `96e5ebee9b6d850456ba20be96165c3700d2d960dba9b3f931467dc006efabb5`

```text
081F4C 8b c7                         mov      ax, di
081F4E ba 24 00                      mov      dx, 0x24
081F51 f7 ea                         imul     dx
081F53 c4 1e 2c 91                   les      bx, ptr [0x912c]
081F57 03 d8                         add      bx, ax
081F59 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
081F5D 98                            cbw
081F5E 8b d8                         mov      bx, ax
081F60 83 fb 17                      cmp      bx, 0x17
081F63 76 03                         jbe      0x81f68
081F65 e9 f9 0f                      jmp      0x82f61
081F68 d1 e3                         shl      bx, 1
081F6A 2e ff a7 41 2c                jmp      word ptr cs:[bx + 0x2c41]
```

### Weakness post-store tests and recomputation tail: `[0x0822E9,0x082451)` — 127 instructions; SHA256 `ad589cc17fd1aad3eb664f5410f6b29b278774de543e7d7536f3504318278f68`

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

Data — target-screen class-13 jump-table word: `[0x086973,0x086975)`; SHA256 `17889cf59ed2f9a737c31d76d9a15b0ba103f4a81402f7ce70669a9461b12db1`; bytes `9c 03`.

Data — resolver class-13 jump-table word: `[0x082F8B,0x082F8D)`; SHA256 `1304ce37bcb2a5cc94cacde5b4ce367823f84d90619731dca098a71d5e8e9303`; bytes `26 1f`.

## mom160

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/WIZARDS.EXE`; size 1001232; SHA256 `0da58b0987e5fff7ae6e8959a7e35986f3b62939ec938245940fc8ba0c81bccb`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/SPELLDAT.LBX`; size 8288; SHA256 `fa5d61acfbf7b0d9948134f20c3b2c8f3dfce002c8067d652d4fc8ef66498bf5`.

SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 165 `[0x1958,0x197C)`; SHA256 `be81924a0a61aaf473937e0ae5bff546b681af78f832918740bb188354ac7aac`:
`42 6c 61 63 6b 20 53 6c 65 65 70 00 00 00 00 00 00 00 00 03 00 0d 05 04 ff 00 0f 00 64 00 fd 00 40 00 00 00`

### SPELLDAT loader: `[0x0395EF,0x03961C)` — 21 instructions; SHA256 `6f4b951c94b59faca16429c7616b61834394dcbdf9ed9996de4239956c407601`

```text
0395EF 55                            push     bp
0395F0 8b ec                         mov      bp, sp
0395F2 b8 24 00                      mov      ax, 0x24
0395F5 50                            push     ax
0395F6 b8 d7 00                      mov      ax, 0xd7
0395F9 50                            push     ax
0395FA 33 c0                         xor      ax, ax
0395FC 50                            push     ax
0395FD 33 c0                         xor      ax, ax
0395FF 50                            push     ax
039600 b8 05 2a                      mov      ax, 0x2a05
039603 50                            push     ax
039604 9a 60 00 50 00                lcall    0x50, 0x60
039609 83 c4 0a                      add      sp, 0xa
03960C 50                            push     ax
03960D 9a 80 04 40 00                lcall    0x40, 0x480
039612 59                            pop      cx
039613 89 16 2e 91                   mov      word ptr [0x912e], dx
039617 a3 2c 91                      mov      word ptr [0x912c], ax
03961A 5d                            pop      bp
03961B cb                            retf
```

### caller keeps SI spell index through target screen and resolver calls: `[0x083C53,0x083CF2)` — 55 instructions; SHA256 `8de427414d02cb4bd1e792ca8a7d074b4016e0a46d0998020f7b636a952656d8`

```text
083C53 83 7e f0 00                   cmp      word ptr [bp - 0x10], 0
083C57 75 1d                         jne      0x83c76
083C59 83 3e 32 c4 00                cmp      word ptr [0xc432], 0
083C5E 75 16                         jne      0x83c76
083C60 8d 46 f2                      lea      ax, [bp - 0xe]
083C63 50                            push     ax
083C64 8d 46 f4                      lea      ax, [bp - 0xc]
083C67 50                            push     ax
083C68 56                            push     si
083C69 9a 2a 00 88 03                lcall    0x388, 0x2a
083C6E 83 c4 06                      add      sp, 6
083C71 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C74 eb 47                         jmp      0x83cbd
083C76 8d 46 f2                      lea      ax, [bp - 0xe]
083C79 50                            push     ax
083C7A 8d 46 f4                      lea      ax, [bp - 0xc]
083C7D 50                            push     ax
083C7E ff 76 f0                      push     word ptr [bp - 0x10]
083C81 56                            push     si
083C82 9a 20 00 78 03                lcall    0x378, 0x20
083C87 83 c4 08                      add      sp, 8
083C8A 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C8D 83 7e f6 63                   cmp      word ptr [bp - 0xa], 0x63
083C91 74 2a                         je       0x83cbd
083C93 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
083C96 ba 6e 00                      mov      dx, 0x6e
083C99 f7 ea                         imul     dx
083C9B c4 1e 2a 92                   les      bx, ptr [0x922a]
083C9F 03 d8                         add      bx, ax
083CA1 26 8b 47 44                   mov      ax, word ptr es:[bx + 0x44]
083CA5 89 46 f4                      mov      word ptr [bp - 0xc], ax
083CA8 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
083CAB ba 6e 00                      mov      dx, 0x6e
083CAE f7 ea                         imul     dx
083CB0 c4 1e 2a 92                   les      bx, ptr [0x922a]
083CB4 03 d8                         add      bx, ax
083CB6 26 8b 47 46                   mov      ax, word ptr es:[bx + 0x46]
083CBA 89 46 f2                      mov      word ptr [bp - 0xe], ax
083CBD eb 0f                         jmp      0x83cce
083CBF c7 46 f6 63 00                mov      word ptr [bp - 0xa], 0x63
083CC4 c7 46 f4 00 00                mov      word ptr [bp - 0xc], 0
083CC9 c7 46 f2 00 00                mov      word ptr [bp - 0xe], 0
083CCE 81 7e f6 e7 03                cmp      word ptr [bp - 0xa], 0x3e7
083CD3 75 03                         jne      0x83cd8
083CD5 e9 d5 01                      jmp      0x83ead
083CD8 b8 01 00                      mov      ax, 1
083CDB 50                            push     ax
083CDC 57                            push     di
083CDD ff 76 f2                      push     word ptr [bp - 0xe]
083CE0 ff 76 f4                      push     word ptr [bp - 0xc]
083CE3 ff 76 06                      push     word ptr [bp + 6]
083CE6 ff 76 f6                      push     word ptr [bp - 0xa]
083CE9 56                            push     si
083CEA 9a 48 00 78 03                lcall    0x378, 0x48
083CEF 83 c4 0e                      add      sp, 0xe
```

### target-screen parameter and class dispatch: `[0x085BF7,0x085C55)` — 35 instructions; SHA256 `b4dfa46e42c418e5132da8b385cc745a71633a81e8ec1310a98499141ef80f87`

```text
085BF7 55                            push     bp
085BF8 8b ec                         mov      bp, sp
085BFA 83 ec 2c                      sub      sp, 0x2c
085BFD 56                            push     si
085BFE 57                            push     di
085BFF 8b 76 06                      mov      si, word ptr [bp + 6]
085C02 b8 02 00                      mov      ax, 2
085C05 50                            push     ax
085C06 b8 88 03                      mov      ax, 0x388
085C09 50                            push     ax
085C0A b8 25 00                      mov      ax, 0x25
085C0D 50                            push     ax
085C0E 9a 59 94 20 01                lcall    0x120, 0x9459
085C13 83 c4 06                      add      sp, 6
085C16 c7 06 fc c8 00 00             mov      word ptr [0xc8fc], 0
085C1C 0b f6                         or       si, si
085C1E 75 09                         jne      0x85c29
085C20 c7 06 a6 c8 01 00             mov      word ptr [0xc8a6], 1
085C26 e9 e5 00                      jmp      0x85d0e
085C29 8b c6                         mov      ax, si
085C2B ba 24 00                      mov      dx, 0x24
085C2E f7 ea                         imul     dx
085C30 c4 1e 2c 91                   les      bx, ptr [0x912c]
085C34 03 d8                         add      bx, ax
085C36 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
085C3A 98                            cbw
085C3B 8b d8                         mov      bx, ax
085C3D 83 fb 17                      cmp      bx, 0x17
085C40 76 03                         jbe      0x85c45
085C42 e9 c9 00                      jmp      0x85d0e
085C45 d1 e3                         shl      bx, 1
085C47 2e ff a7 a9 10                jmp      word ptr cs:[bx + 0x10a9]
085C4C b0 0a                         mov      al, 0xa
085C4E eb 16                         jmp      0x85c66
085C50 b0 0b                         mov      al, 0xb
```

### selected-target controller/type-10 admission: `[0x085F01,0x085F50)` — 28 instructions; SHA256 `66c3e8436b601406ce12cd30c45308fc4736015b0f556239710f13b3a315f620`

```text
085F01 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F04 ba 6e 00                      mov      dx, 0x6e
085F07 f7 ea                         imul     dx
085F09 c4 1e 2a 92                   les      bx, ptr [0x922a]
085F0D 03 d8                         add      bx, ax
085F0F 26 80 7f 35 00                cmp      byte ptr es:[bx + 0x35], 0
085F14 75 03                         jne      0x85f19
085F16 e9 e0 03                      jmp      0x862f9
085F19 a1 a6 c8                      mov      ax, word ptr [0xc8a6]
085F1C 3c 1e                         cmp      al, 0x1e
085F1E 74 0e                         je       0x85f2e
085F20 3c 02                         cmp      al, 2
085F22 74 0a                         je       0x85f2e
085F24 3c 14                         cmp      al, 0x14
085F26 0f 8d 9f 09                   jge      0x868c9
085F2A 3c 0a                         cmp      al, 0xa
085F2C 75 03                         jne      0x85f31
085F2E bf 01 00                      mov      di, 1
085F31 83 3e a6 c8 0b                cmp      word ptr [0xc8a6], 0xb
085F36 7c 18                         jl       0x85f50
085F38 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F3B ba 6e 00                      mov      dx, 0x6e
085F3E f7 ea                         imul     dx
085F40 c4 1e 2a 92                   les      bx, ptr [0x922a]
085F44 03 d8                         add      bx, ax
085F46 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
085F4B 7d 03                         jge      0x85f50
085F4D bf 01 00                      mov      di, 1
```

### class-13 filter and already-set refusal: `[0x086128,0x086210)` — 94 instructions; SHA256 `18d5d4754c0797e0f45dc8ba4cf45b95533441acb6bc8ef83160c75cfecd82b9`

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
08616C 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08616F ba 6e 00                      mov      dx, 0x6e
086172 f7 ea                         imul     dx
086174 c4 1e 2a 92                   les      bx, ptr [0x922a]
086178 03 d8                         add      bx, ax
08617A 26 80 7f 33 00                cmp      byte ptr es:[bx + 0x33], 0
08617F 7e 5a                         jle      0x861db
086181 33 ff                         xor      di, di
086183 8b c6                         mov      ax, si
086185 ba 24 00                      mov      dx, 0x24
086188 f7 ea                         imul     dx
08618A 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08618E 03 d0                         add      dx, ax
086190 ff 36 2e 91                   push     word ptr [0x912e]
086194 52                            push     dx
086195 33 c0                         xor      ax, ax
086197 50                            push     ax
086198 8d 46 d8                      lea      ax, [bp - 0x28]
08619B 50                            push     ax
08619C 9a e1 00 48 00                lcall    0x48, 0xe1
0861A1 83 c4 08                      add      sp, 8
0861A4 b8 48 5b                      mov      ax, 0x5b48
0861A7 50                            push     ax
0861A8 b8 fc c7                      mov      ax, 0xc7fc
0861AB 50                            push     ax
0861AC 9a 37 3c 00 00                lcall    0, 0x3c37
0861B1 59                            pop      cx
0861B2 59                            pop      cx
0861B3 8d 46 d8                      lea      ax, [bp - 0x28]
0861B6 50                            push     ax
0861B7 b8 fc c7                      mov      ax, 0xc7fc
0861BA 50                            push     ax
0861BB 9a fe 3b 00 00                lcall    0, 0x3bfe
0861C0 59                            pop      cx
0861C1 59                            pop      cx
0861C2 b8 5f 5b                      mov      ax, 0x5b5f
0861C5 50                            push     ax
0861C6 b8 fc c7                      mov      ax, 0xc7fc
0861C9 50                            push     ax
0861CA 9a fe 3b 00 00                lcall    0, 0x3bfe
0861CF 59                            pop      cx
0861D0 59                            pop      cx
0861D1 b8 fc c7                      mov      ax, 0xc7fc
0861D4 50                            push     ax
0861D5 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0861DA 59                            pop      cx
0861DB e9 18 01                      jmp      0x862f6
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
```

### resolver class dispatch: `[0x081F4C,0x081F6F)` — 13 instructions; SHA256 `96e5ebee9b6d850456ba20be96165c3700d2d960dba9b3f931467dc006efabb5`

```text
081F4C 8b c7                         mov      ax, di
081F4E ba 24 00                      mov      dx, 0x24
081F51 f7 ea                         imul     dx
081F53 c4 1e 2c 91                   les      bx, ptr [0x912c]
081F57 03 d8                         add      bx, ax
081F59 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
081F5D 98                            cbw
081F5E 8b d8                         mov      bx, ax
081F60 83 fb 17                      cmp      bx, 0x17
081F63 76 03                         jbe      0x81f68
081F65 e9 f9 0f                      jmp      0x82f61
081F68 d1 e3                         shl      bx, 1
081F6A 2e ff a7 41 2c                jmp      word ptr cs:[bx + 0x2c41]
```

### Weakness post-store tests and recomputation tail: `[0x0822E9,0x082451)` — 127 instructions; SHA256 `ad589cc17fd1aad3eb664f5410f6b29b278774de543e7d7536f3504318278f68`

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

Data — target-screen class-13 jump-table word: `[0x086973,0x086975)`; SHA256 `17889cf59ed2f9a737c31d76d9a15b0ba103f4a81402f7ce70669a9461b12db1`; bytes `9c 03`.

Data — resolver class-13 jump-table word: `[0x082F8B,0x082F8D)`; SHA256 `1304ce37bcb2a5cc94cacde5b4ce367823f84d90619731dca098a71d5e8e9303`; bytes `26 1f`.

## com1

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.

SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 165 `[0x1958,0x197C)`; SHA256 `897a927ba41ba69ddfa32951c4f074e5e0f85f1754fd5bfc2bb335b2e7e89802`:
`42 6c 61 63 6b 20 53 6c 65 65 70 00 00 00 00 00 00 00 00 03 0f 0d 04 04 ff 00 0f 00 40 01 fd 00 40 00 00 00`

### SPELLDAT loader: `[0x0395EF,0x03961C)` — 21 instructions; SHA256 `6f4b951c94b59faca16429c7616b61834394dcbdf9ed9996de4239956c407601`

```text
0395EF 55                            push     bp
0395F0 8b ec                         mov      bp, sp
0395F2 b8 24 00                      mov      ax, 0x24
0395F5 50                            push     ax
0395F6 b8 d7 00                      mov      ax, 0xd7
0395F9 50                            push     ax
0395FA 33 c0                         xor      ax, ax
0395FC 50                            push     ax
0395FD 33 c0                         xor      ax, ax
0395FF 50                            push     ax
039600 b8 05 2a                      mov      ax, 0x2a05
039603 50                            push     ax
039604 9a 60 00 50 00                lcall    0x50, 0x60
039609 83 c4 0a                      add      sp, 0xa
03960C 50                            push     ax
03960D 9a 80 04 40 00                lcall    0x40, 0x480
039612 59                            pop      cx
039613 89 16 2e 91                   mov      word ptr [0x912e], dx
039617 a3 2c 91                      mov      word ptr [0x912c], ax
03961A 5d                            pop      bp
03961B cb                            retf
```

### caller keeps SI spell index through target screen and resolver calls: `[0x083C53,0x083CF2)` — 58 instructions; SHA256 `0667e21f74d1bc99312f2f31631ab2ba646e64986a3d95706b7adae028ee0f04`

```text
083C53 83 7e f0 00                   cmp      word ptr [bp - 0x10], 0
083C57 75 1d                         jne      0x83c76
083C59 83 3e 32 c4 00                cmp      word ptr [0xc432], 0
083C5E 75 16                         jne      0x83c76
083C60 8d 46 f2                      lea      ax, [bp - 0xe]
083C63 50                            push     ax
083C64 8d 46 f4                      lea      ax, [bp - 0xc]
083C67 50                            push     ax
083C68 56                            push     si
083C69 9a 2a 00 88 03                lcall    0x388, 0x2a
083C6E 83 c4 06                      add      sp, 6
083C71 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C74 eb 47                         jmp      0x83cbd
083C76 33 c9                         xor      cx, cx
083C78 51                            push     cx
083C79 8d 46 f2                      lea      ax, [bp - 0xe]
083C7C 50                            push     ax
083C7D 8d 46 f4                      lea      ax, [bp - 0xc]
083C80 50                            push     ax
083C81 ff 76 06                      push     word ptr [bp + 6]
083C84 56                            push     si
083C85 9a 20 00 78 03                lcall    0x378, 0x20
083C8A 83 c4 08                      add      sp, 8
083C8D 59                            pop      cx
083C8E 89 46 f6                      mov      word ptr [bp - 0xa], ax
083C91 83 7e f6 63                   cmp      word ptr [bp - 0xa], 0x63
083C95 74 26                         je       0x83cbd
083C97 0b c0                         or       ax, ax
083C99 7d 06                         jge      0x83ca1
083C9B 41                            inc      cx
083C9C 83 f9 78                      cmp      cx, 0x78
083C9F 7c d7                         jl       0x83c78
083CA1 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
083CA4 ba 6e 00                      mov      dx, 0x6e
083CA7 f7 ea                         imul     dx
083CA9 c4 1e 2a 92                   les      bx, ptr [0x922a]
083CAD 03 d8                         add      bx, ax
083CAF 26 8b 47 44                   mov      ax, word ptr es:[bx + 0x44]
083CB3 89 46 f4                      mov      word ptr [bp - 0xc], ax
083CB6 26 8b 47 46                   mov      ax, word ptr es:[bx + 0x46]
083CBA 89 46 f2                      mov      word ptr [bp - 0xe], ax
083CBD eb 0f                         jmp      0x83cce
083CBF c7 46 f6 63 00                mov      word ptr [bp - 0xa], 0x63
083CC4 c7 46 f4 00 00                mov      word ptr [bp - 0xc], 0
083CC9 c7 46 f2 00 00                mov      word ptr [bp - 0xe], 0
083CCE 81 7e f6 e7 03                cmp      word ptr [bp - 0xa], 0x3e7
083CD3 75 03                         jne      0x83cd8
083CD5 e9 f8 f8                      jmp      0x835d0
083CD8 b8 01 00                      mov      ax, 1
083CDB 50                            push     ax
083CDC 57                            push     di
083CDD ff 76 f2                      push     word ptr [bp - 0xe]
083CE0 ff 76 f4                      push     word ptr [bp - 0xc]
083CE3 ff 76 06                      push     word ptr [bp + 6]
083CE6 ff 76 f6                      push     word ptr [bp - 0xa]
083CE9 56                            push     si
083CEA 9a 48 00 78 03                lcall    0x378, 0x48
083CEF 83 c4 0e                      add      sp, 0xe
```

### target-screen parameter and class dispatch: `[0x085BF7,0x085C55)` — 35 instructions; SHA256 `b1623ee43f0831eda3500a5cdbc687588373d545cd48958ff396cf9abea48af6`

```text
085BF7 55                            push     bp
085BF8 8b ec                         mov      bp, sp
085BFA 83 ec 2a                      sub      sp, 0x2a
085BFD 56                            push     si
085BFE 57                            push     di
085BFF 8b 76 06                      mov      si, word ptr [bp + 6]
085C02 b8 02 00                      mov      ax, 2
085C05 50                            push     ax
085C06 b8 88 03                      mov      ax, 0x388
085C09 50                            push     ax
085C0A b8 25 00                      mov      ax, 0x25
085C0D 50                            push     ax
085C0E 9a 59 94 20 01                lcall    0x120, 0x9459
085C13 83 c4 06                      add      sp, 6
085C16 c7 06 fc c8 00 00             mov      word ptr [0xc8fc], 0
085C1C 0b f6                         or       si, si
085C1E 75 09                         jne      0x85c29
085C20 c7 06 a6 c8 01 00             mov      word ptr [0xc8a6], 1
085C26 e9 e5 00                      jmp      0x85d0e
085C29 8b c6                         mov      ax, si
085C2B ba 24 00                      mov      dx, 0x24
085C2E f7 ea                         imul     dx
085C30 c4 1e 2c 91                   les      bx, ptr [0x912c]
085C34 03 d8                         add      bx, ax
085C36 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
085C3A 98                            cbw
085C3B 8b d8                         mov      bx, ax
085C3D 83 fb 17                      cmp      bx, 0x17
085C40 76 03                         jbe      0x85c45
085C42 e9 c9 00                      jmp      0x85d0e
085C45 d1 e3                         shl      bx, 1
085C47 2e ff a7 a9 10                jmp      word ptr cs:[bx + 0x10a9]
085C4C b0 0a                         mov      al, 0xa
085C4E eb 16                         jmp      0x85c66
085C50 b0 0b                         mov      al, 0xb
```

### selected-target controller/type-10 admission: `[0x085F01,0x085F50)` — 24 instructions; SHA256 `720d34d33f8caecb2d7ade09aee05aea61287e057a13fae666322ef6e190bf12`

```text
085F01 26 0b 57 3a                   or       dx, word ptr es:[bx + 0x3a]
085F05 26 0b 47 3c                   or       ax, word ptr es:[bx + 0x3c]
085F09 89 46 f0                      mov      word ptr [bp - 0x10], ax
085F0C 89 56 ee                      mov      word ptr [bp - 0x12], dx
085F0F 26 80 7f 35 00                cmp      byte ptr es:[bx + 0x35], 0
085F14 75 03                         jne      0x85f19
085F16 e9 e0 03                      jmp      0x862f9
085F19 83 3e a6 c8 0a                cmp      word ptr [0xc8a6], 0xa
085F1E 74 0e                         je       0x85f2e
085F20 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
085F25 74 07                         je       0x85f2e
085F27 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
085F2C 75 03                         jne      0x85f31
085F2E bf 01 00                      mov      di, 1
085F31 83 3e a6 c8 0b                cmp      word ptr [0xc8a6], 0xb
085F36 75 18                         jne      0x85f50
085F38 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F3B ba 6e 00                      mov      dx, 0x6e
085F3E f7 ea                         imul     dx
085F40 c4 1e 2a 92                   les      bx, ptr [0x922a]
085F44 03 d8                         add      bx, ax
085F46 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
085F4B 7d 03                         jge      0x85f50
085F4D bf 01 00                      mov      di, 1
```

### class-13 filter and already-set refusal: `[0x086128,0x086210)` — 98 instructions; SHA256 `b00e054657ce02101c2b62029280832a9e6760ca9b4a9b3bbd571e325d50dd9f`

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
08616C 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08616F ba 6e 00                      mov      dx, 0x6e
086172 f7 ea                         imul     dx
086174 c4 1e 2a 92                   les      bx, ptr [0x922a]
086178 03 d8                         add      bx, ax
08617A 26 80 7f 33 00                cmp      byte ptr es:[bx + 0x33], 0
08617F 7e 5a                         jle      0x861db
086181 33 ff                         xor      di, di
086183 8b c6                         mov      ax, si
086185 ba 24 00                      mov      dx, 0x24
086188 f7 ea                         imul     dx
08618A 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08618E 03 d0                         add      dx, ax
086190 ff 36 2e 91                   push     word ptr [0x912e]
086194 52                            push     dx
086195 33 c0                         xor      ax, ax
086197 50                            push     ax
086198 8d 46 d8                      lea      ax, [bp - 0x28]
08619B 50                            push     ax
08619C 9a e1 00 48 00                lcall    0x48, 0xe1
0861A1 83 c4 08                      add      sp, 8
0861A4 b8 48 5b                      mov      ax, 0x5b48
0861A7 50                            push     ax
0861A8 b8 fc c7                      mov      ax, 0xc7fc
0861AB 50                            push     ax
0861AC 9a 37 3c 00 00                lcall    0, 0x3c37
0861B1 59                            pop      cx
0861B2 59                            pop      cx
0861B3 8d 46 d8                      lea      ax, [bp - 0x28]
0861B6 50                            push     ax
0861B7 b8 fc c7                      mov      ax, 0xc7fc
0861BA 50                            push     ax
0861BB 9a fe 3b 00 00                lcall    0, 0x3bfe
0861C0 59                            pop      cx
0861C1 59                            pop      cx
0861C2 b8 5f 5b                      mov      ax, 0x5b5f
0861C5 50                            push     ax
0861C6 b8 fc c7                      mov      ax, 0xc7fc
0861C9 50                            push     ax
0861CA 9a fe 3b 00 00                lcall    0, 0x3bfe
0861CF 59                            pop      cx
0861D0 59                            pop      cx
0861D1 b8 fc c7                      mov      ax, 0xc7fc
0861D4 50                            push     ax
0861D5 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0861DA 59                            pop      cx
0861DB e9 18 01                      jmp      0x862f6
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
```

### resolver class dispatch: `[0x081F4C,0x081F6F)` — 13 instructions; SHA256 `96e5ebee9b6d850456ba20be96165c3700d2d960dba9b3f931467dc006efabb5`

```text
081F4C 8b c7                         mov      ax, di
081F4E ba 24 00                      mov      dx, 0x24
081F51 f7 ea                         imul     dx
081F53 c4 1e 2c 91                   les      bx, ptr [0x912c]
081F57 03 d8                         add      bx, ax
081F59 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
081F5D 98                            cbw
081F5E 8b d8                         mov      bx, ax
081F60 83 fb 17                      cmp      bx, 0x17
081F63 76 03                         jbe      0x81f68
081F65 e9 f9 0f                      jmp      0x82f61
081F68 d1 e3                         shl      bx, 1
081F6A 2e ff a7 41 2c                jmp      word ptr cs:[bx + 0x2c41]
```

### Weakness post-store tests and live CoM tail: `[0x0822E9,0x082396)` — 71 instructions; SHA256 `40583e7b65fa497cc9bb6aaf78746626fc81e73400cf2eaa85b532d531277344`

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

### CoM tail exit jump target: `[0x08244E,0x082451)` — 1 instructions; SHA256 `9627dddcea9dc0fc24a0897d733c3883a24aa7ed0cbdf963b1c1d6074adc675a`

```text
08244E e9 10 0b                      jmp      0x82f61
```

Data — target-screen class-13 jump-table word: `[0x086973,0x086975)`; SHA256 `17889cf59ed2f9a737c31d76d9a15b0ba103f4a81402f7ce70669a9461b12db1`; bytes `9c 03`.

Data — resolver class-13 jump-table word: `[0x082F8B,0x082F8D)`; SHA256 `1304ce37bcb2a5cc94cacde5b4ce367823f84d90619731dca098a71d5e8e9303`; bytes `26 1f`.

## Reviewed boundaries to reuse, not rederive

`Reference docs/DOS reconstructed/F250.3.reconciliation.md:11-14`: "[A32](A32.evidence.md) and [combat.c](combat.c) own the existing class-13/16 prefix/store, `[0x81F4C,0x81F6F)` and `[0x82256,0x822E9)`, in every build. On a successful resistance check it ORs the runtime spell mask into **BATTLE_UNIT.Combat_Effects**, not `_UNITS.enchantments`."

`Reference docs/DOS reconstructed/F250.3.reconciliation.md:22`: Black Sleep's "Binding remains open; additional immediate post-store effects lie beyond A32 and are not merged. The known readers do not establish those effects."

`Reference docs/DOS reconstructed/P1.holy-weapon-cast-boundary.md:49-50` identifies far `03A0:003E` as `BU_Construct` at file `0x8EDFD`, and `03A0:0052` as `BU_Apply_Battlefield_Effects` at file `0x8FF09`. Reuse those reviewed bodies; do not derive them again.

`Reference docs/DOS reconstructed/F250.4.dos.evidence.md:15-18` owns the target-screen already-set and realm-specific immunity predicate. Join the named record to it; do not rederive excluded predicate bytes.

## Required output

Return a complete source-shaped C derivation with mandatory `131 / 160 / com1` address annotations, per-build no-gap coverage ledgers for every supplied code extent, record-field decoding, explicit call/branch/write inventories, instruction totals, and uncertainties. State exactly which Black Sleep writes occur immediately after the generic store in each build, which calls follow, whether constructor/battlefield recalculation occurs locally, and what movement value is saved/restored. Identify player targeting/casting versus AI selection and resistance. Treat unreviewed callees as opaque and do not infer preservation across them. Expand symbolic values back to raw operands. Do not claim code outside supplied extents is absent.

Total supplied instructions across all builds: **1061** (limit 1,200).
