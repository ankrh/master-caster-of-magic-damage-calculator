# F325 Method B raw evidence packet

Question: independently reconstruct the complete named player-cast path for DOS Mind Storm record 67 in MoM 1.31, CP 1.60 and CoM 1. Compose the reviewed loader/player-dispatch/class-14-resolver boundaries below with the raw record and raw missing target-screen slices. Establish the class-14 target type, player admission and refusal, including existing-effect and target-screen Illusion Immunity checks; distinguish them from the resolver-local Magic/Illusion Immunity guards, the opaque automatic/AI selector and any resistance roll or modifier; and state the immediate continuation after the successful Combat_Effects store, including version differences. Compare the engine continuation with the calculator's continueDosCombatCast sequence. Do not rederive Mind Storm stat penalties.

All addresses are executable file offsets; code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F325/extract_packet.py`. Existing reviewed reconstructions are quoted only as composition boundaries; independently reason from the supplied record/bytes and identify any claim they do not establish.

## Frozen inputs and extraction

Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; this instrument uses Capstone 16-bit mode and the project's 0x98/0x99 mnemonic correction.

## mom131

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/WIZARDS.EXE`; size 1001232; SHA256 `83e273105b49ebb758b041c965298e45d491513e448e84ede2c6152232ad4e3d`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/SPELLDAT.LBX`; size 8288; SHA256 `428e1fd02698ae0c1d5f48b753bb155df271f5bec10e65d32cd8ec1807926844`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 67 `[0x0B90,0x0BB4)`; SHA256 `35cf165b18d1186a8dc05c7b35196547f0745efb77e98c5b60bcea5224800f7c`:
`4d 69 6e 64 20 53 74 6f 72 6d 00 00 00 00 00 00 00 00 00 2f 00 0e 05 01 ff 00 23 00 78 05 f4 00 08 00 00 00`
Class-14 target-dispatch table word `[0x086971,0x086973)`: `9c 03`.

### spell-class dispatch through class-14 target-type body: `[0x085C29,0x085C70)` — 21 instructions; SHA256 `62bcee7b97a3154751d1a06b40a41d2ff3d51cf747d962c77d3b8fff63245c31`

```text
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
085C55 c7 06 a6 c8 0b 00             mov      word ptr [0xc8a6], 0xb
085C5B e9 b0 00                      jmp      0x85d0e
085C5E c7 06 a6 c8 1e 00             mov      word ptr [0xc8a6], 0x1e
085C64 e9 a7 00                      jmp      0x85d0e
085C67 c7 06 a6 c8 14 00             mov      word ptr [0xc8a6], 0x14
085C6D e9 9e 00                      jmp      0x85d0e
```

### target record preparation and controller/type path: `[0x085E82,0x085F50)` — 74 instructions; SHA256 `73a9523fe4b86c54a59bb4ec723a81b8c4b1e5b0b131154c127bdbd5e4913c9c`

```text
085E82 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E85 8b 1f                         mov      bx, word ptr [bx]
085E87 d1 e3                         shl      bx, 1
085E89 8b 87 24 c5                   mov      ax, word ptr [bx - 0x3adc]
085E8D 8b 5e 08                      mov      bx, word ptr [bp + 8]
085E90 03 07                         add      ax, word ptr [bx]
085E92 8b d8                         mov      bx, ax
085E94 8a 07                         mov      al, byte ptr [bx]
085E96 98                            cbw
085E97 89 46 f4                      mov      word ptr [bp - 0xc], ax
085E9A 83 7e f4 00                   cmp      word ptr [bp - 0xc], 0
085E9E 7d 03                         jge      0x85ea3
085EA0 e9 bc 08                      jmp      0x8675f
085EA3 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EA6 ba 6e 00                      mov      dx, 0x6e
085EA9 f7 ea                         imul     dx
085EAB c4 1e 2a 92                   les      bx, ptr [0x922a]
085EAF 03 d8                         add      bx, ax
085EB1 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
085EB5 b1 05                         mov      cl, 5
085EB7 d3 e0                         shl      ax, cl
085EB9 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
085EBD 03 d8                         add      bx, ax
085EBF 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
085EC3 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
085EC7 50                            push     ax
085EC8 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085ECB bb 6e 00                      mov      bx, 0x6e
085ECE 52                            push     dx
085ECF f7 eb                         imul     bx
085ED1 c4 1e 2a 92                   les      bx, ptr [0x922a]
085ED5 03 d8                         add      bx, ax
085ED7 58                            pop      ax
085ED8 26 0b 47 2c                   or       ax, word ptr es:[bx + 0x2c]
085EDC 5a                            pop      dx
085EDD 26 0b 57 2e                   or       dx, word ptr es:[bx + 0x2e]
085EE1 50                            push     ax
085EE2 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EE5 bb 6e 00                      mov      bx, 0x6e
085EE8 52                            push     dx
085EE9 f7 eb                         imul     bx
085EEB c4 1e 2a 92                   les      bx, ptr [0x922a]
085EEF 03 d8                         add      bx, ax
085EF1 58                            pop      ax
085EF2 5a                            pop      dx
085EF3 26 0b 57 3a                   or       dx, word ptr es:[bx + 0x3a]
085EF7 26 0b 47 3c                   or       ax, word ptr es:[bx + 0x3c]
085EFB 89 46 f0                      mov      word ptr [bp - 0x10], ax
085EFE 89 56 ee                      mov      word ptr [bp - 0x12], dx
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

### existing-effect and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 113 instructions; SHA256 `be126a925708719d12db6c4fe2ea7bb73ed8bea5e11b7bea76e3950b17b88f13`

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

### controller-zero target-kind continuation: `[0x0862F9,0x086337)` — 19 instructions; SHA256 `35baa459c24fdde0df1772fce2ecc97aa2121917b61f0bc567207945b1b2a992`

```text
0862F9 83 3e a6 c8 14                cmp      word ptr [0xc8a6], 0x14
0862FE 74 0e                         je       0x8630e
086300 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
086305 74 07                         je       0x8630e
086307 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
08630C 75 03                         jne      0x86311
08630E bf 01 00                      mov      di, 1
086311 83 3e a6 c8 15                cmp      word ptr [0xc8a6], 0x15
086316 75 18                         jne      0x86330
086318 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08631B ba 6e 00                      mov      dx, 0x6e
08631E f7 ea                         imul     dx
086320 c4 1e 2a 92                   les      bx, ptr [0x922a]
086324 03 d8                         add      bx, ax
086326 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
08632B 7d 03                         jge      0x86330
08632D bf 01 00                      mov      di, 1
086330 83 3e a6 c8 17                cmp      word ptr [0xc8a6], 0x17
086335 75 26                         jne      0x8635d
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

### resolver resistance-modifier preparation: `[0x081E4D,0x081E57)` — 4 instructions; SHA256 `e0438da00edc4d1fcd0dbcd708044db5800ed3cea7b5c516cf91dc57b538a207`

```text
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
```

## mom160

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/WIZARDS.EXE`; size 1001232; SHA256 `0da58b0987e5fff7ae6e8959a7e35986f3b62939ec938245940fc8ba0c81bccb`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/SPELLDAT.LBX`; size 8288; SHA256 `fa5d61acfbf7b0d9948134f20c3b2c8f3dfce002c8067d652d4fc8ef66498bf5`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 67 `[0x0B90,0x0BB4)`; SHA256 `eb6e227d950b59edf987852efb455a0e1d1ce2c68addfdf0a3cee60c1aa2c203`:
`4d 69 6e 64 20 53 74 6f 72 6d 00 00 00 00 00 00 00 00 00 2f 01 0e 05 01 ff 00 23 00 78 05 f4 00 08 00 00 00`
Class-14 target-dispatch table word `[0x086971,0x086973)`: `9c 03`.

### spell-class dispatch through class-14 target-type body: `[0x085C29,0x085C70)` — 30 instructions; SHA256 `52ef5def150183d7b6e75b40fec7930d86f2eaf29b218957c4dbbb3433ff94c6`

```text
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
085C52 81 fe ac 00                   cmp      si, 0xac
085C56 75 0e                         jne      0x85c66
085C58 b0 0c                         mov      al, 0xc
085C5A eb 0a                         jmp      0x85c66
085C5C b0 1e                         mov      al, 0x1e
085C5E eb 06                         jmp      0x85c66
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

### target record preparation and controller/type path: `[0x085E82,0x085F50)` — 77 instructions; SHA256 `ca7b353d55ee7abba98918815a7107ef3fd4429a851307829ab46acde2142fc4`

```text
085E82 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E85 8b 1f                         mov      bx, word ptr [bx]
085E87 d1 e3                         shl      bx, 1
085E89 8b 87 24 c5                   mov      ax, word ptr [bx - 0x3adc]
085E8D 8b 5e 08                      mov      bx, word ptr [bp + 8]
085E90 03 07                         add      ax, word ptr [bx]
085E92 8b d8                         mov      bx, ax
085E94 8a 07                         mov      al, byte ptr [bx]
085E96 98                            cbw
085E97 89 46 f4                      mov      word ptr [bp - 0xc], ax
085E9A 83 7e f4 00                   cmp      word ptr [bp - 0xc], 0
085E9E 7d 03                         jge      0x85ea3
085EA0 e9 bc 08                      jmp      0x8675f
085EA3 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EA6 ba 6e 00                      mov      dx, 0x6e
085EA9 f7 ea                         imul     dx
085EAB c4 1e 2a 92                   les      bx, ptr [0x922a]
085EAF 03 d8                         add      bx, ax
085EB1 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
085EB5 b1 05                         mov      cl, 5
085EB7 d3 e0                         shl      ax, cl
085EB9 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
085EBD 03 d8                         add      bx, ax
085EBF 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
085EC3 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
085EC7 50                            push     ax
085EC8 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085ECB bb 6e 00                      mov      bx, 0x6e
085ECE 52                            push     dx
085ECF f7 eb                         imul     bx
085ED1 c4 1e 2a 92                   les      bx, ptr [0x922a]
085ED5 03 d8                         add      bx, ax
085ED7 58                            pop      ax
085ED8 26 0b 47 2c                   or       ax, word ptr es:[bx + 0x2c]
085EDC 5a                            pop      dx
085EDD 26 0b 57 2e                   or       dx, word ptr es:[bx + 0x2e]
085EE1 50                            push     ax
085EE2 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EE5 bb 6e 00                      mov      bx, 0x6e
085EE8 52                            push     dx
085EE9 f7 eb                         imul     bx
085EEB c4 1e 2a 92                   les      bx, ptr [0x922a]
085EEF 03 d8                         add      bx, ax
085EF1 58                            pop      ax
085EF2 5a                            pop      dx
085EF3 26 0b 57 3a                   or       dx, word ptr es:[bx + 0x3a]
085EF7 26 0b 47 3c                   or       ax, word ptr es:[bx + 0x3c]
085EFB 89 46 f0                      mov      word ptr [bp - 0x10], ax
085EFE 89 56 ee                      mov      word ptr [bp - 0x12], dx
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

### existing-effect and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 113 instructions; SHA256 `be126a925708719d12db6c4fe2ea7bb73ed8bea5e11b7bea76e3950b17b88f13`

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

### controller-zero target-kind continuation: `[0x0862F9,0x086337)` — 19 instructions; SHA256 `35baa459c24fdde0df1772fce2ecc97aa2121917b61f0bc567207945b1b2a992`

```text
0862F9 83 3e a6 c8 14                cmp      word ptr [0xc8a6], 0x14
0862FE 74 0e                         je       0x8630e
086300 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
086305 74 07                         je       0x8630e
086307 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
08630C 75 03                         jne      0x86311
08630E bf 01 00                      mov      di, 1
086311 83 3e a6 c8 15                cmp      word ptr [0xc8a6], 0x15
086316 75 18                         jne      0x86330
086318 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08631B ba 6e 00                      mov      dx, 0x6e
08631E f7 ea                         imul     dx
086320 c4 1e 2a 92                   les      bx, ptr [0x922a]
086324 03 d8                         add      bx, ax
086326 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
08632B 7d 03                         jge      0x86330
08632D bf 01 00                      mov      di, 1
086330 83 3e a6 c8 17                cmp      word ptr [0xc8a6], 0x17
086335 75 26                         jne      0x8635d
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

### resolver resistance-modifier preparation: `[0x081E4D,0x081E57)` — 4 instructions; SHA256 `e0438da00edc4d1fcd0dbcd708044db5800ed3cea7b5c516cf91dc57b538a207`

```text
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
```

## com1

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 67 `[0x0B90,0x0BB4)`; SHA256 `aeb0f22c8853efbf1e2779371df0ae045cba23bcb6c070315dede9d6377d580a`:
`4d 69 6e 64 20 53 74 6f 72 6d 00 00 00 00 00 00 00 00 00 18 21 0e 04 01 ff 00 23 00 94 11 f4 00 08 00 00 00`
Class-14 target-dispatch table word `[0x086971,0x086973)`: `9c 03`.

### spell-class dispatch through class-14 target-type body: `[0x085C29,0x085C70)` — 30 instructions; SHA256 `a1580d1d1f8e9b376d9b7bed353dc3135e2e9f26f48755b7f316bdc36beab276`

```text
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
085C52 81 fe ac 00                   cmp      si, 0xac
085C56 75 0e                         jne      0x85c66
085C58 b0 0b                         mov      al, 0xb
085C5A eb 0a                         jmp      0x85c66
085C5C b0 1e                         mov      al, 0x1e
085C5E eb 06                         jmp      0x85c66
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

### target record preparation and controller/type path: `[0x085E82,0x085F50)` — 87 instructions; SHA256 `290b1717c87f54e7c86a41dc16109d094c23c2bb0c343e66d355cd063ae2c7b5`

```text
085E82 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E85 8b 1f                         mov      bx, word ptr [bx]
085E87 d1 e3                         shl      bx, 1
085E89 8b 87 24 c5                   mov      ax, word ptr [bx - 0x3adc]
085E8D 8b 5e 08                      mov      bx, word ptr [bp + 8]
085E90 03 07                         add      ax, word ptr [bx]
085E92 8b d8                         mov      bx, ax
085E94 8a 07                         mov      al, byte ptr [bx]
085E96 98                            cbw
085E97 89 46 f4                      mov      word ptr [bp - 0xc], ax
085E9A 83 7e f4 00                   cmp      word ptr [bp - 0xc], 0
085E9E 7d 03                         jge      0x85ea3
085EA0 e9 bc 08                      jmp      0x8675f
085EA3 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EA6 ba 6e 00                      mov      dx, 0x6e
085EA9 f7 ea                         imul     dx
085EAB c4 1e 2a 92                   les      bx, ptr [0x922a]
085EAF 03 d8                         add      bx, ax
085EB1 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
085EB5 b1 05                         mov      cl, 5
085EB7 d3 e0                         shl      ax, cl
085EB9 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
085EBD 03 d8                         add      bx, ax
085EBF 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
085EC3 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
085EC7 50                            push     ax
085EC8 26 8b 47 05                   mov      ax, word ptr es:[bx + 5]
085ECC 89 46 d6                      mov      word ptr [bp - 0x2a], ax
085ECF 90                            nop
085ED0 90                            nop
085ED1 90                            nop
085ED2 90                            nop
085ED3 90                            nop
085ED4 90                            nop
085ED5 90                            nop
085ED6 90                            nop
085ED7 90                            nop
085ED8 90                            nop
085ED9 90                            nop
085EDA 90                            nop
085EDB 90                            nop
085EDC 90                            nop
085EDD 90                            nop
085EDE 90                            nop
085EDF 90                            nop
085EE0 90                            nop
085EE1 90                            nop
085EE2 90                            nop
085EE3 90                            nop
085EE4 90                            nop
085EE5 90                            nop
085EE6 90                            nop
085EE7 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085EEA bb 6e 00                      mov      bx, 0x6e
085EED 52                            push     dx
085EEE f7 eb                         imul     bx
085EF0 c4 1e 2a 92                   les      bx, ptr [0x922a]
085EF4 03 d8                         add      bx, ax
085EF6 58                            pop      ax
085EF7 26 0b 47 2c                   or       ax, word ptr es:[bx + 0x2c]
085EFB 5a                            pop      dx
085EFC 26 0b 57 2e                   or       dx, word ptr es:[bx + 0x2e]
085F00 92                            xchg     dx, ax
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

### existing-effect and sequential realm-immunity predicates: `[0x0861DE,0x0862F9)` — 114 instructions; SHA256 `75bf6d665eee138a72f261b602601f61644bee5dd292016d94f66a480aeeda0b`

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

### controller-zero target-kind continuation: `[0x0862F9,0x08634C)` — 31 instructions; SHA256 `1dba8c99289a80fb97c91f3a869446a6a6b2d6ccbc3d5825b584d48ccf20fb65`

```text
0862F9 83 3e a6 c8 14                cmp      word ptr [0xc8a6], 0x14
0862FE 74 0e                         je       0x8630e
086300 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
086305 74 07                         je       0x8630e
086307 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
08630C 75 03                         jne      0x86311
08630E bf 01 00                      mov      di, 1
086311 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086314 ba 6e 00                      mov      dx, 0x6e
086317 f7 ea                         imul     dx
086319 c4 1e 2a 92                   les      bx, ptr [0x922a]
08631D 03 d8                         add      bx, ax
08631F 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086323 b1 05                         mov      cl, 5
086325 d3 e0                         shl      ax, cl
086327 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
08632B 03 d8                         add      bx, ax
08632D 83 3e a6 c8 15                cmp      word ptr [0xc8a6], 0x15
086332 75 0a                         jne      0x8633e
086334 26 80 7f 05 97                cmp      byte ptr es:[bx + 5], 0x97
086339 73 03                         jae      0x8633e
08633B bf 01 00                      mov      di, 1
08633E 90                            nop
08633F 90                            nop
086340 90                            nop
086341 90                            nop
086342 90                            nop
086343 90                            nop
086344 90                            nop
086345 83 3e a6 c8 17                cmp      word ptr [0xc8a6], 0x17
08634A 75 0a                         jne      0x86356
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

### resolver resistance-modifier preparation: `[0x081E4D,0x081E57)` — 4 instructions; SHA256 `e0438da00edc4d1fcd0dbcd708044db5800ed3cea7b5c516cf91dc57b538a207`

```text
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
```

## Reviewed composition boundaries (reuse; do not rederive)

`F322.evidence.md` supplies the byte-reviewed common live loader `[0x395EF,0x3961C)`, selected-spell caller `[0x83C53,0x83CF2)`, resolver prologue/dispatch and player/alternate selector split. Its raw packet confirms all live spell-table accesses use index times stride `0x24`; the interactive selector is `0388:002A`, while the alternate/automatic selector is opaque `0378:0020`; both converge on resolver `0378:0048` with the selected spell index.

`F250.3.mind-truesight.evidence.md` supplies the reviewed class-14 resolver island `[0x82451,0x8262D)` for all builds: local Magic/realm/Illusion guards, the opaque `0418:0043` call, Combat_Effects store, common calls, old-build constructor/battlefield tail and CoM exit. Reuse its byte-reviewed address facts, but bind record 67 to them from this packet and identify which branches record 67 actually takes.

`F250.4.dos.evidence.md` owns the broader target-screen splice and identifies DI as the live local validity register. `P1.3.evidence.md` owns the target-record preparation/controller joins. Use their source vocabulary, but verify the requested class-14 route and target type against the raw bytes and table word above.

`R6.1d.evidence.md`/`unitcalc.c` own Mind Storm's stat consumer. Do not reconstruct the penalties.

The calculator comparison target is `continueDosCombatCast` and its invoked aggregation/constructor/battlefield sequence; inspect calculator source only for the final comparison, not as evidence of binary behavior.

## Required output

Return complete source-shaped C for the requested named composition, with mandatory `131 / 160 / com1` address annotations, per-build no-gap ledgers for every supplied raw extent, explicit call/branch/write inventories, instruction totals and uncertainties. Expand symbols to raw operands. Treat unnamed calls as opaque. State exactly how target-screen refusal is handled after calls and whether final return uses cached state or live DI. Separate the target-screen predicate, class-14 resolver guards, automatic/AI selection and resistance behavior; do not invent a resistance roll where the supplied or reviewed class-14 path does not establish one. State every version difference. Do not claim excluded code is absent.

Total supplied instructions across all builds: **1005** (initial-packet limit 1,200).
