# F328 Method B raw evidence packet

Question: independently reconstruct CoM 1 Mystic Surge's named interactive player cast path. Bind its shipped spell record to the live player selector and resolver; derive the complete selected-target admission/refusal predicate; identify every Mystic-specific and generic successful write, their exact addresses and record layers; and follow the immediate continuation through evidenced recalculation calls. Distinguish player, automatic/AI, generic overland, later consumer and post-combat paths.

All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F328/extract_packet.py`. Derive from these bytes; reviewed joins below are composition boundaries, not a Mystic Surge derivation.

## Frozen inputs and extraction

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.
Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`. This instrument uses Capstone 16-bit mode with the project's 0x98/0x99 mnemonic correction.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 94 `[0x0F5C,0x0F80)`; SHA256 `5de1422b443185e543003f4211e135eac141971340690457831d1be71f7e11d3`:
`4d 79 73 74 69 63 20 53 75 72 67 65 00 00 00 00 00 00 00 3f 12 01 04 02 ff 00 19 00 00 05 1e 00 00 00 20 00`
Class byte `+0x15 = 0x01`; realm byte `+0x17 = 0x02`; effect bytes `+0x20..+0x23 = 00 00 20 00`.
Selector class-table word `[0x08695B,0x08695D)`: `b0 03`.
Resolver class-1 table word `[0x082F73,0x082F75)`: `fd 22`; reviewed resolver code base is file `0x080330`.

## interactive selector entry and class-1 target producer: `[0x085BF7,0x085C70)` — 49 instructions; SHA256 `c77398ff256781ce58146983fdb400d6f09d69bdf1bd54e25e3b1074d7d7c0aa`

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

## selector validity initialization: `[0x085D63,0x085D68)` — 2 instructions; SHA256 `d19d9ebc307cc4f2cb49a0c1f0db176efd2cc7358fb1e80653b305b1876a595f`

```text
085D63 33 ff                         xor      di, di
085D65 e9 c6 0b                      jmp      0x8692e
```

## selected-unit preparation, carrier union and controller split: `[0x085E82,0x085F55)` — 89 instructions; SHA256 `b001f419993e1c267c24ac66a4b9edf373c9851b91ad717e69c73fd3ae481e5b`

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
085F50 83 fe 49                      cmp      si, 0x49
085F53 75 70                         jne      0x85fc5
```

## unrelated special-ID gate: `[0x085FC5,0x085FCA)` — 2 instructions; SHA256 `1f1ea5498b23bec7fede18b2ece8980f6e68351cd54329e6e20f4911eeb7ed19`

```text
085FC5 83 fe 40                      cmp      si, 0x40
085FC8 75 70                         jne      0x8603a
```

## CoM detour and unrelated special-ID gates: `[0x08603A,0x08604B)` — 8 instructions; SHA256 `897421de191aa76ed756f35f77130c7a9da73442f343f9e02ddb5c24e7dd0233`

```text
08603A e9 5d 08                      jmp      0x8689a
08603D 83 fe 7a                      cmp      si, 0x7a
086040 74 06                         je       0x86048
086042 81 fe 86 00                   cmp      si, 0x86
086046 75 4c                         jne      0x86094
086048 90                            nop
086049 90                            nop
08604A 90                            nop
```

## unrelated spell-5 gate: `[0x086094,0x086099)` — 2 instructions; SHA256 `7d0500a5099ac55338339359ff66badfd81c2d890f16e42ab3de7f6bc068a8a5`

```text
086094 83 fe 05                      cmp      si, 5
086097 75 41                         jne      0x860da
```

## last pre-class unrelated-ID gate: `[0x0860DA,0x0860DF)` — 2 instructions; SHA256 `5ff45e7b234c837865821cf46f7a5e178b75a150331108f861766524cd92466f`

```text
0860DA 83 fe 51                      cmp      si, 0x51
0860DD 75 49                         jne      0x86128
```

## class filters, friendly admission and collision refusal: `[0x086128,0x0864E9)` — 382 instructions; SHA256 `3e949302816223e3c31678558d8abf56df348bf1d41c16c4fc4b8d4f7ea9180a`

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
08634C 26 80 7f 06 ff                cmp      byte ptr es:[bx + 6], 0xff
086351 7e 03                         jle      0x86356
086353 bf 01 00                      mov      di, 1
086356 90                            nop
086357 81 fe cc 00                   cmp      si, 0xcc
08635B 74 0b                         je       0x86368
08635D 83 fe 7d                      cmp      si, 0x7d
086360 74 06                         je       0x86368
086362 81 fe 94 00                   cmp      si, 0x94
086366 75 5d                         jne      0x863c5
086368 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08636B ba 6e 00                      mov      dx, 0x6e
08636E f7 ea                         imul     dx
086370 c4 1e 2a 92                   les      bx, ptr [0x922a]
086374 03 d8                         add      bx, ax
086376 26 80 7f 0b 15                cmp      byte ptr es:[bx + 0xb], 0x15
08637B 74 23                         je       0x863a0
08637D 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086381 b1 05                         mov      cl, 5
086383 d3 e0                         shl      ax, cl
086385 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
086389 03 d8                         add      bx, ax
08638B 26 80 7f 05 ae                cmp      byte ptr es:[bx + 5], 0xae
086390 74 0e                         je       0x863a0
086392 26 80 7f 05 a5                cmp      byte ptr es:[bx + 5], 0xa5
086397 74 07                         je       0x863a0
086399 26 f6 47 17 20                test     byte ptr es:[bx + 0x17], 0x20
08639E 74 25                         je       0x863c5
0863A0 33 ff                         xor      di, di
0863A2 b8 96 00                      mov      ax, 0x96
0863A5 50                            push     ax
0863A6 6a 01                         push     1
0863A8 6a 4a                         push     0x4a
0863AA 68 fc c7                      push     0xc7fc
0863AD 6a 00                         push     0
0863AF b8 40 5b                      mov      ax, 0x5b40
0863B2 50                            push     ax
0863B3 9a ff 09 50 00                lcall    0x50, 0x9ff
0863B8 83 c4 0c                      add      sp, 0xc
0863BB b8 fc c7                      mov      ax, 0xc7fc
0863BE 50                            push     ax
0863BF 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0863C4 59                            pop      cx
0863C5 8b c6                         mov      ax, si
0863C7 ba 24 00                      mov      dx, 0x24
0863CA f7 ea                         imul     dx
0863CC c4 1e 2c 91                   les      bx, ptr [0x912c]
0863D0 03 d8                         add      bx, ax
0863D2 26 80 7f 15 01                cmp      byte ptr es:[bx + 0x15], 1
0863D7 74 17                         je       0x863f0
0863D9 8b c6                         mov      ax, si
0863DB ba 24 00                      mov      dx, 0x24
0863DE f7 ea                         imul     dx
0863E0 c4 1e 2c 91                   les      bx, ptr [0x912c]
0863E4 03 d8                         add      bx, ax
0863E6 26 80 7f 15 0f                cmp      byte ptr es:[bx + 0x15], 0xf
0863EB 74 03                         je       0x863f0
0863ED e9 6c 03                      jmp      0x8675c
0863F0 83 fe 4d                      cmp      si, 0x4d
0863F3 75 73                         jne      0x86468
0863F5 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0863F8 ba 6e 00                      mov      dx, 0x6e
0863FB f7 ea                         imul     dx
0863FD c4 1e 2a 92                   les      bx, ptr [0x922a]
086401 03 d8                         add      bx, ax
086403 26 f7 47 22 00 08             test     word ptr es:[bx + 0x22], 0x800
086409 74 5a                         je       0x86465
08640B 33 ff                         xor      di, di
08640D 8b c6                         mov      ax, si
08640F ba 24 00                      mov      dx, 0x24
086412 f7 ea                         imul     dx
086414 8b 16 2c 91                   mov      dx, word ptr [0x912c]
086418 03 d0                         add      dx, ax
08641A ff 36 2e 91                   push     word ptr [0x912e]
08641E 52                            push     dx
08641F 33 c0                         xor      ax, ax
086421 50                            push     ax
086422 8d 46 d8                      lea      ax, [bp - 0x28]
086425 50                            push     ax
086426 9a e1 00 48 00                lcall    0x48, 0xe1
08642B 83 c4 08                      add      sp, 8
08642E b8 48 5b                      mov      ax, 0x5b48
086431 50                            push     ax
086432 b8 fc c7                      mov      ax, 0xc7fc
086435 50                            push     ax
086436 9a 37 3c 00 00                lcall    0, 0x3c37
08643B 59                            pop      cx
08643C 59                            pop      cx
08643D 8d 46 d8                      lea      ax, [bp - 0x28]
086440 50                            push     ax
086441 b8 fc c7                      mov      ax, 0xc7fc
086444 50                            push     ax
086445 9a fe 3b 00 00                lcall    0, 0x3bfe
08644A 59                            pop      cx
08644B 59                            pop      cx
08644C b8 5f 5b                      mov      ax, 0x5b5f
08644F 50                            push     ax
086450 b8 fc c7                      mov      ax, 0xc7fc
086453 50                            push     ax
086454 9a fe 3b 00 00                lcall    0, 0x3bfe
086459 59                            pop      cx
08645A 59                            pop      cx
08645B b8 fc c7                      mov      ax, 0xc7fc
08645E 50                            push     ax
08645F 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086464 59                            pop      cx
086465 e9 f4 02                      jmp      0x8675c
086468 8b c6                         mov      ax, si
08646A ba 24 00                      mov      dx, 0x24
08646D f7 ea                         imul     dx
08646F c4 1e 2c 91                   les      bx, ptr [0x912c]
086473 03 d8                         add      bx, ax
086475 8b 46 f0                      mov      ax, word ptr [bp - 0x10]
086478 8b 56 ee                      mov      dx, word ptr [bp - 0x12]
08647B 26 23 57 20                   and      dx, word ptr es:[bx + 0x20]
08647F 26 23 47 22                   and      ax, word ptr es:[bx + 0x22]
086483 0b d0                         or       dx, ax
086485 74 5d                         je       0x864e4
086487 33 ff                         xor      di, di
086489 8b c6                         mov      ax, si
08648B ba 24 00                      mov      dx, 0x24
08648E f7 ea                         imul     dx
086490 8b 16 2c 91                   mov      dx, word ptr [0x912c]
086494 03 d0                         add      dx, ax
086496 ff 36 2e 91                   push     word ptr [0x912e]
08649A 52                            push     dx
08649B 33 c0                         xor      ax, ax
08649D 50                            push     ax
08649E 8d 46 d8                      lea      ax, [bp - 0x28]
0864A1 50                            push     ax
0864A2 9a e1 00 48 00                lcall    0x48, 0xe1
0864A7 83 c4 08                      add      sp, 8
0864AA b8 48 5b                      mov      ax, 0x5b48
0864AD 50                            push     ax
0864AE b8 fc c7                      mov      ax, 0xc7fc
0864B1 50                            push     ax
0864B2 9a 37 3c 00 00                lcall    0, 0x3c37
0864B7 59                            pop      cx
0864B8 59                            pop      cx
0864B9 8d 46 d8                      lea      ax, [bp - 0x28]
0864BC 50                            push     ax
0864BD b8 fc c7                      mov      ax, 0xc7fc
0864C0 50                            push     ax
0864C1 9a fe 3b 00 00                lcall    0, 0x3bfe
0864C6 59                            pop      cx
0864C7 59                            pop      cx
0864C8 b8 5f 5b                      mov      ax, 0x5b5f
0864CB 50                            push     ax
0864CC b8 fc c7                      mov      ax, 0xc7fc
0864CF 50                            push     ax
0864D0 9a fe 3b 00 00                lcall    0, 0x3bfe
0864D5 59                            pop      cx
0864D6 59                            pop      cx
0864D7 b8 fc c7                      mov      ax, 0xc7fc
0864DA 50                            push     ax
0864DB 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0864E0 59                            pop      cx
0864E1 e9 78 02                      jmp      0x8675c
0864E4 83 fe 63                      cmp      si, 0x63
0864E7 75 40                         jne      0x86529
```

## special-ID gate A4: `[0x086529,0x08652F)` — 2 instructions; SHA256 `5c44d1f5d625ce38ef22c1c7321a8ddebdc85028183b42c20eebfd6c0c80cb23`

```text
086529 81 fe a4 00                   cmp      si, 0xa4
08652D 75 40                         jne      0x8656f
```

## special-ID gate 83: `[0x08656F,0x086575)` — 2 instructions; SHA256 `0f0886323af0f56b30fff546aaa57bfec2ab7dc729aa19623a8ec351b7960f32`

```text
08656F 81 fe 83 00                   cmp      si, 0x83
086573 75 41                         jne      0x865b6
```

## special-ID gate 45: `[0x0865B6,0x0865BB)` — 2 instructions; SHA256 `1ae9c84e170de7d78922f90a7b328b6c5780b0301fc4d86cbab953822b8d964a`

```text
0865B6 83 fe 45                      cmp      si, 0x45
0865B9 75 41                         jne      0x865fc
```

## special-ID gate 8A: `[0x0865FC,0x086602)` — 2 instructions; SHA256 `e3e626293e6013e616e6070f748c1a8ff55de5f8bb5999f7ae6303165d5a5702`

```text
0865FC 81 fe 8a 00                   cmp      si, 0x8a
086600 75 41                         jne      0x86643
```

## special-ID gate 3E: `[0x086643,0x086648)` — 2 instructions; SHA256 `0c5cd6d28cb9ab4e07ef4e037cc97a1eff8d7a835577d04e78b477e5fcb00c05`

```text
086643 83 fe 3e                      cmp      si, 0x3e
086646 75 41                         jne      0x86689
```

## special-ID gate A8: `[0x086689,0x08668F)` — 2 instructions; SHA256 `db31aaf836365f5e0437b469f0a51bb487b721077bec5bfa8c8ee434cd3fcb68`

```text
086689 81 fe a8 00                   cmp      si, 0xa8
08668D 75 41                         jne      0x866d0
```

## special-ID gate 3F: `[0x0866D0,0x0866D5)` — 2 instructions; SHA256 `b06c617d10737fe9b3e5c565be9e538d9874aa35bace480686040aac6ba4be77`

```text
0866D0 83 fe 3f                      cmp      si, 0x3f
0866D3 75 41                         jne      0x86716
```

## special-ID gate 1F and ordinary join: `[0x086716,0x08671B)` — 2 instructions; SHA256 `fc9bccce1f6ebe8e408b07320ae2368a5ceb81f57140603239ff2b0669f93d40`

```text
086716 83 fe 1f                      cmp      si, 0x1f
086719 75 41                         jne      0x8675c
```

## CoM detour closure, live-validity retry and return: `[0x08689A,0x086959)` — 85 instructions; SHA256 `1adcd3210724c84e7442394294d4ed69265f5fa50e0fadce372ec6aee0daa6b6`

```text
08689A 81 fe ac 00                   cmp      si, 0xac
08689E 74 05                         je       0x868a5
0868A0 83 fe 49                      cmp      si, 0x49
0868A3 eb 13                         jmp      0x868b8
0868A5 80 7e d7 ff                   cmp      byte ptr [bp - 0x29], 0xff
0868A9 7e 0d                         jle      0x868b8
0868AB 33 ff                         xor      di, di
0868AD 68 96 00                      push     0x96
0868B0 90                            nop
0868B1 6a 01                         push     1
0868B3 6a 3d                         push     0x3d
0868B5 e9 53 f8                      jmp      0x8610b
0868B8 e9 82 f7                      jmp      0x8603d
0868BB 90                            nop
0868BC 90                            nop
0868BD 90                            nop
0868BE 90                            nop
0868BF 90                            nop
0868C0 90                            nop
0868C1 90                            nop
0868C2 90                            nop
0868C3 90                            nop
0868C4 90                            nop
0868C5 eb 02                         jmp      0x868c9
0868C7 00 00                         add      byte ptr [bx + si], al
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

## resolver entry and CoM target detour: `[0x081DBE,0x081DCC)` — 7 instructions; SHA256 `1513e1e649cc1928542e4d07833be064ae02d71c3bfe272cf76662c5c7ac1341`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 e9 6d 02                      jmp      0x82039
```

## target-index load and negative guard: `[0x082039,0x082046)` — 5 instructions; SHA256 `c37d1f67e49b1f31a08ee264c9bb8da764a2c7c621816a968c6bb60f2b667495`

```text
082039 8b 76 08                      mov      si, word ptr [bp + 8]
08203C 0b f6                         or       si, si
08203E 7d 03                         jge      0x82043
082040 e9 1e 0f                      jmp      0x82f61
082043 e9 86 fd                      jmp      0x81dcc
```

## resolver prelude to class dispatch: `[0x081DCC,0x081F4C)` — 146 instructions; SHA256 `0c507923f7add1d7735a6b11a9d1c8893ec91fe7b0df182896ef7f3bea70b7a2`

```text
081DCC 83 7e 0a 14                   cmp      word ptr [bp + 0xa], 0x14
081DD0 7c 08                         jl       0x81dda
081DD2 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DD5 05 ec ff                      add      ax, 0xffec
081DD8 eb 13                         jmp      0x81ded
081DDA 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DDD ba 6e 00                      mov      dx, 0x6e
081DE0 f7 ea                         imul     dx
081DE2 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DE6 03 d8                         add      bx, ax
081DE8 26 8a 47 35                   mov      al, byte ptr es:[bx + 0x35]
081DEC 98                            cbw
081DED 89 46 fa                      mov      word ptr [bp - 6], ax
081DF0 8b c6                         mov      ax, si
081DF2 ba 6e 00                      mov      dx, 0x6e
081DF5 f7 ea                         imul     dx
081DF7 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DFB 03 d8                         add      bx, ax
081DFD 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E01 b1 05                         mov      cl, 5
081E03 d3 e0                         shl      ax, cl
081E05 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E09 03 d8                         add      bx, ax
081E0B 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
081E0F 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
081E13 50                            push     ax
081E14 8b c6                         mov      ax, si
081E16 90                            nop
081E17 bb 6e 00                      mov      bx, 0x6e
081E1A 52                            push     dx
081E1B f7 eb                         imul     bx
081E1D c4 1e 2a 92                   les      bx, ptr [0x922a]
081E21 03 d8                         add      bx, ax
081E23 58                            pop      ax
081E24 26 0b 47 3a                   or       ax, word ptr es:[bx + 0x3a]
081E28 5a                            pop      dx
081E29 26 0b 57 3c                   or       dx, word ptr es:[bx + 0x3c]
081E2D 50                            push     ax
081E2E 8b c6                         mov      ax, si
081E30 90                            nop
081E31 bb 6e 00                      mov      bx, 0x6e
081E34 52                            push     dx
081E35 f7 eb                         imul     bx
081E37 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E3B 03 d8                         add      bx, ax
081E3D 58                            pop      ax
081E3E 5a                            pop      dx
081E3F 26 0b 57 2c                   or       dx, word ptr es:[bx + 0x2c]
081E43 26 0b 47 2e                   or       ax, word ptr es:[bx + 0x2e]
081E47 89 46 f4                      mov      word ptr [bp - 0xc], ax
081E4A 89 56 f2                      mov      word ptr [bp - 0xe], dx
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
081E57 83 7e 0a 14                   cmp      word ptr [bp + 0xa], 0x14
081E5B 7c 03                         jl       0x81e60
081E5D e9 ce 00                      jmp      0x81f2e
081E60 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081E63 ba 6e 00                      mov      dx, 0x6e
081E66 f7 ea                         imul     dx
081E68 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E6C 03 d8                         add      bx, ax
081E6E 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E72 b1 05                         mov      cl, 5
081E74 d3 e0                         shl      ax, cl
081E76 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E7A 03 d8                         add      bx, ax
081E7C 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081E80 08 c0                         or       al, al
081E82 0f 8c a8 00                   jl       0x81f2e
081E86 c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081E8B 98                            cbw
081E8C 6b c0 1c                      imul     ax, ax, 0x1c
081E8F 26 8a 57 03                   mov      dl, byte ptr es:[bx + 3]
081E93 30 f6                         xor      dh, dh
081E95 69 d2 c8 04                   imul     dx, dx, 0x4c8
081E99 01 c2                         add      dx, ax
081E9B 8b 5e fc                      mov      bx, word ptr [bp - 4]
081E9E d1 e3                         shl      bx, 1
081EA0 01 d3                         add      bx, dx
081EA2 8b 87 50 9f                   mov      ax, word ptr [bx - 0x60b0]
081EA6 0b c0                         or       ax, ax
081EA8 7c 78                         jl       0x81f22
081EAA 6b c0 32                      imul     ax, ax, 0x32
081EAD eb 65                         jmp      0x81f14
081EAF ba 1c 00                      mov      dx, 0x1c
081EB2 f7 ea                         imul     dx
081EB4 50                            push     ax
081EB5 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EB8 ba c8 04                      mov      dx, 0x4c8
081EBB f7 ea                         imul     dx
081EBD 5a                            pop      dx
081EBE 03 c2                         add      ax, dx
081EC0 8b 56 fc                      mov      dx, word ptr [bp - 4]
081EC3 d1 e2                         shl      dx, 1
081EC5 03 c2                         add      ax, dx
081EC7 8b d8                         mov      bx, ax
081EC9 83 bf 50 9f ff                cmp      word ptr [bx - 0x60b0], -1
081ECE 7e 52                         jle      0x81f22
081ED0 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081ED3 ba 6e 00                      mov      dx, 0x6e
081ED6 f7 ea                         imul     dx
081ED8 c4 1e 2a 92                   les      bx, ptr [0x922a]
081EDC 03 d8                         add      bx, ax
081EDE 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081EE2 b1 05                         mov      cl, 5
081EE4 d3 e0                         shl      ax, cl
081EE6 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081EEA 03 d8                         add      bx, ax
081EEC 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081EF0 98                            cbw
081EF1 ba 1c 00                      mov      dx, 0x1c
081EF4 f7 ea                         imul     dx
081EF6 50                            push     ax
081EF7 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EFA ba c8 04                      mov      dx, 0x4c8
081EFD f7 ea                         imul     dx
081EFF 5a                            pop      dx
081F00 03 c2                         add      ax, dx
081F02 8b 56 fc                      mov      dx, word ptr [bp - 4]
081F05 d1 e2                         shl      dx, 1
081F07 03 c2                         add      ax, dx
081F09 8b d8                         mov      bx, ax
081F0B 8b 87 50 9f                   mov      ax, word ptr [bx - 0x60b0]
081F0F ba 32 00                      mov      dx, 0x32
081F12 f7 ea                         imul     dx
081F14 c4 1e 36 91                   les      bx, ptr [0x9136]
081F18 03 d8                         add      bx, ax
081F1A 26 8a 47 2a                   mov      al, byte ptr es:[bx + 0x2a]
081F1E 98                            cbw
081F1F 29 46 f6                      sub      word ptr [bp - 0xa], ax
081F22 ff 46 fc                      inc      word ptr [bp - 4]
081F25 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F29 7d 03                         jge      0x81f2e
081F2B e9 6d ff                      jmp      0x81e9b
081F2E c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081F33 eb 11                         jmp      0x81f46
081F35 8b 5e fc                      mov      bx, word ptr [bp - 4]
081F38 d1 e3                         shl      bx, 1
081F3A 8d 46 ec                      lea      ax, [bp - 0x14]
081F3D 03 d8                         add      bx, ax
081F3F c7 07 00 00                   mov      word ptr [bx], 0
081F43 ff 46 fc                      inc      word ptr [bp - 4]
081F46 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F4A 7c e9                         jl       0x81f35
```

## resolver class dispatch: `[0x081F4C,0x081F6F)` — 13 instructions; SHA256 `96e5ebee9b6d850456ba20be96165c3700d2d960dba9b3f931467dc006efabb5`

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

## class-1 prefix, Mystic special call, writer and local continuation: `[0x08262D,0x0826CC)` — 65 instructions; SHA256 `4f7fa7e5ddd6664d06ee5760939602bf43d57b244d4aa5706fc242425681f5be`

```text
08262D ff 76 0a                      push     word ptr [bp + 0xa]
082630 ff 76 12                      push     word ptr [bp + 0x12]
082633 ff 76 fa                      push     word ptr [bp - 6]
082636 57                            push     di
082637 ff 76 0e                      push     word ptr [bp + 0xe]
08263A ff 76 0c                      push     word ptr [bp + 0xc]
08263D 9a 43 00 18 04                lcall    0x418, 0x43
082642 83 c4 0c                      add      sp, 0xc
082645 83 ff 4d                      cmp      di, 0x4d
082648 75 21                         jne      0x8266b
08264A 8b c6                         mov      ax, si
08264C ba 6e 00                      mov      dx, 0x6e
08264F f7 ea                         imul     dx
082651 c4 1e 2a 92                   les      bx, ptr [0x922a]
082655 03 d8                         add      bx, ax
082657 26 81 4f 22 00 08             or       word ptr es:[bx + 0x22], 0x800
08265D 90                            nop
08265E 90                            nop
08265F 90                            nop
082660 90                            nop
082661 90                            nop
082662 90                            nop
082663 90                            nop
082664 90                            nop
082665 90                            nop
082666 90                            nop
082667 90                            nop
082668 90                            nop
082669 eb 4f                         jmp      0x826ba
08266B 8b c6                         mov      ax, si
08266D ba 6e 00                      mov      dx, 0x6e
082670 f7 ea                         imul     dx
082672 c4 1e 2a 92                   les      bx, ptr [0x922a]
082676 03 d8                         add      bx, ax
082678 83 ff 5e                      cmp      di, 0x5e
08267B 75 03                         jne      0x82680
08267D e8 6f e7                      call     0x80def
082680 26 8b 47 3c                   mov      ax, word ptr es:[bx + 0x3c]
082684 26 8b 57 3a                   mov      dx, word ptr es:[bx + 0x3a]
082688 50                            push     ax
082689 8b c7                         mov      ax, di
08268B bb 24 00                      mov      bx, 0x24
08268E 52                            push     dx
08268F f7 eb                         imul     bx
082691 c4 1e 2c 91                   les      bx, ptr [0x912c]
082695 03 d8                         add      bx, ax
082697 58                            pop      ax
082698 26 0b 47 20                   or       ax, word ptr es:[bx + 0x20]
08269C 5a                            pop      dx
08269D 26 0b 57 22                   or       dx, word ptr es:[bx + 0x22]
0826A1 50                            push     ax
0826A2 8b c6                         mov      ax, si
0826A4 bb 6e 00                      mov      bx, 0x6e
0826A7 52                            push     dx
0826A8 f7 eb                         imul     bx
0826AA c4 1e 2a 92                   les      bx, ptr [0x922a]
0826AE 03 d8                         add      bx, ax
0826B0 58                            pop      ax
0826B1 26 89 47 3c                   mov      word ptr es:[bx + 0x3c], ax
0826B5 58                            pop      ax
0826B6 26 89 47 3a                   mov      word ptr es:[bx + 0x3a], ax
0826BA 9a 1a 00 e0 00                lcall    0xe0, 0x1a
0826BF 9a 20 00 18 03                lcall    0x318, 0x20
0826C4 9a 03 05 08 00                lcall    8, 0x503
0826C9 e9 95 08                      jmp      0x82f61
```

## Mystic Surge near helper and random battle-enchantment grants: `[0x080DE3,0x080E32)` — 35 instructions; SHA256 `13e2e138b19ea5cd3c2c504e2b59b2d1c1f2ef6a0d4b69c7baa2af6a35b51509`

```text
080DE3 06                            push     es
080DE4 53                            push     bx
080DE5 50                            push     ax
080DE6 9a d8 00 b0 00                lcall    0xb0, 0xd8
080DEB 59                            pop      cx
080DEC 5b                            pop      bx
080DED 07                            pop      es
080DEE c3                            ret
080DEF b8 1f 00                      mov      ax, 0x1f
080DF2 e8 ee ff                      call     0x80de3
080DF5 fe c8                         dec      al
080DF7 3c 0f                         cmp      al, 0xf
080DF9 7f 0f                         jg       0x80e0a
080DFB 74 22                         je       0x80e1f
080DFD 8a c8                         mov      cl, al
080DFF b8 01 00                      mov      ax, 1
080E02 d3 e0                         shl      ax, cl
080E04 26 09 47 3a                   or       word ptr es:[bx + 0x3a], ax
080E08 eb 1c                         jmp      0x80e26
080E0A 2c 10                         sub      al, 0x10
080E0C 3c 0e                         cmp      al, 0xe
080E0E 75 02                         jne      0x80e12
080E10 fe c0                         inc      al
080E12 8a c8                         mov      cl, al
080E14 b8 01 00                      mov      ax, 1
080E17 d3 e0                         shl      ax, cl
080E19 26 09 47 3c                   or       word ptr es:[bx + 0x3c], ax
080E1D eb 07                         jmp      0x80e26
080E1F 26 80 4f 23 08                or       byte ptr es:[bx + 0x23], 8
080E24 eb 00                         jmp      0x80e26
080E26 b8 64 00                      mov      ax, 0x64
080E29 e8 b7 ff                      call     0x80de3
080E2C 3d 46 00                      cmp      ax, 0x46
080E2F 7e be                         jle      0x80def
080E31 c3                            ret
```

## common cast-exit bridge: `[0x082F61,0x082F6E)` — 3 instructions; SHA256 `f611079e0088bcf0dad5ff5c8401a96bd4393c4f80871b90a585c2827de20781`

```text
082F61 9a 20 00 18 03                lcall    0x318, 0x20
082F66 9a 03 05 08 00                lcall    8, 0x503
082F6B e9 2e fb                      jmp      0x82a9c
```

## CoM recalculation call and epilogue: `[0x082A9C,0x082AAC)` — 8 instructions; SHA256 `968fcc94991b6a7101fc0cb42d4013deb6cebb2614be4c0addf5f925f7873b40`

```text
082A9C ff 36 20 c5                   push     word ptr [0xc520]
082AA0 9a 4d 00 d0 03                lcall    0x3d0, 0x4d
082AA5 59                            pop      cx
082AA6 5f                            pop      di
082AA7 5e                            pop      si
082AA8 8b e5                         mov      sp, bp
082AAA 5d                            pop      bp
082AAB cb                            retf
```

## Reviewed composition boundaries

The common loader at `[0x395EF,0x3961C)` installs all 215 records of stride `0x24` at `DS:912E:912C`. The selected-spell caller `[0x83C53,0x83CF2)` keeps the live record index in `SI`, calls interactive selector `0388:002A`, filters its cancel result, and later calls resolver `0378:0048`; automatic selector `0378:0020` is distinct and opaque. These joins are reviewed in `F322.evidence.md`.

The class-1 prefix `0418:0043`, reconstructed and reviewed in `F327.evidence.md`, explicitly saves and restores caller `SI`/`DI` on its supplied ordinary route; nested callees and the earlier resolver call `0380:0020` remain opaque. Use this only as a register/route boundary, not as Mystic-specific behavior.

The CoM exit's `03D0:004D` call is reviewed `Calc_Battlefield_Bonuses` at `0x9A8AB`; its reviewed tail reaches the all-slot loop at `0x99874`, constructor call `0x9988B`, then battlefield-effects call `0x99892` (`P1.1.evidence.md`). State order and machine-state caveats, not full-pass equivalence.

Known `UE_MYSTIC_SURGE = 0x00200000` consumers are outside this target: `unitcalc.c:1067-1124` and `:1886`, and `combat.c:975`, `:1094`, `:1114-1118`. The generic permanent writer is also outside the target. They may cross-check the allocation but do not establish this named route.

## Required output

Return source-shaped C with mandatory CoM address annotations and a no-gap ledger for every supplied extent. Decode the record and every raw operand. Inventory every branch, call and direct non-stack write on Mystic Surge's path; retain unrelated supplied branches as excluded. State the exact selected-unit predicate and collision carriers. Reconstruct the `DI == 0x5E` near helper, including its repeated random grants and their battle-record destinations, then the generic effect-mask store. Explain termination only to the extent proved by bytes and keep RNG/callees opaque. Follow the common continuation. Separate byte proof, reviewed joins and inference; request exact additional evidence rather than guessing.

Total supplied instructions: **919** (initial-packet limit 1,200).
