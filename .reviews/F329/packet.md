# F329 Method B raw evidence packet

Question: independently reconstruct CoM 1 Blood Lust's named interactive player cast path and immediate mutation path. Bind its shipped spell record to the live selector/resolver; derive the selected-target admission/refusal predicate; identify the exact flag store and layer; follow the successful route into recalculation, the persistent UM_UNDEAD grant and immediate Undead package; and inventory every evidenced grant or clear. State explicitly whether any supplied instruction clears the Blood Lust backing flag itself rather than inventing such a clear.

All addresses are raw executable file offsets and code is x86-16. Inputs are frozen shipped files. Reproduce with `python .reviews/F329/extract_packet.py`. Derive from these bytes; reviewed joins below are composition boundaries, not a Blood Lust derivation.

## Frozen inputs and extraction

Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.
Commands: `Get-FileHash -Algorithm SHA256 <path>`; `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`. This instrument uses Capstone 16-bit mode with the project's 0x98/0x99 mnemonic correction.
SPELLDAT header `[0x220,0x224)`: `d7 00 24 00`.
Record 179 `[0x1B50,0x1B74)`; SHA256 `16c65c44ce5dc51e4de6a199ca7f680c63440142c263354969ab3735fcc821cc`:
`42 6c 6f 6f 64 20 4c 75 73 74 00 00 00 00 00 00 00 00 00 0a 0b 01 04 04 01 00 32 00 80 02 20 00 04 00 00 00`
Class byte `+0x15 = 0x01`; realm byte `+0x17 = 0x04`; effect bytes `+0x20..+0x23 = 04 00 00 00`.
Selector class-table word `[0x08695B,0x08695D)`: `b0 03`.
Resolver class-1 table word `[0x082F73,0x082F75)`: `fd 22`; reviewed resolver code base is file `0x080330`.
Conventional immediate-compare byte scans are reconnaissance, not an exhaustive absence proof: cmp di,0x00B3=0, cmp si,0x00B3=0, cmp ax,0x00B3=0.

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

## selector setup, opaque controls and validity initialization: `[0x085D0E,0x085D68)` — 38 instructions; SHA256 `d8acb88c982ef54d08184cdbf87dc720ef154e1255161cbc0a1c1e663f43c3cd`

```text
085D0E 9a 73 59 20 01                lcall    0x120, 0x5973
085D13 b8 ff ff                      mov      ax, 0xffff
085D16 50                            push     ax
085D17 8d 46 f8                      lea      ax, [bp - 8]
085D1A 50                            push     ax
085D1B 8d 46 fa                      lea      ax, [bp - 6]
085D1E 50                            push     ax
085D1F b8 a8 00                      mov      ax, 0xa8
085D22 50                            push     ax
085D23 b8 3f 01                      mov      ax, 0x13f
085D26 50                            push     ax
085D27 b8 01 00                      mov      ax, 1
085D2A 50                            push     ax
085D2B b8 01 00                      mov      ax, 1
085D2E 50                            push     ax
085D2F 33 c0                         xor      ax, ax
085D31 50                            push     ax
085D32 33 c0                         xor      ax, ax
085D34 50                            push     ax
085D35 9a 27 51 20 01                lcall    0x120, 0x5127
085D3A 83 c4 12                      add      sp, 0x12
085D3D 89 46 fe                      mov      word ptr [bp - 2], ax
085D40 b8 ff ff                      mov      ax, 0xffff
085D43 50                            push     ax
085D44 b8 1f 5b                      mov      ax, 0x5b1f
085D47 50                            push     ax
085D48 ff 36 22 c4                   push     word ptr [0xc422]
085D4C b8 1e 5b                      mov      ax, 0x5b1e
085D4F 50                            push     ax
085D50 b8 ba 00                      mov      ax, 0xba
085D53 50                            push     ax
085D54 b8 07 01                      mov      ax, 0x107
085D57 50                            push     ax
085D58 9a 19 4b 20 01                lcall    0x120, 0x4b19
085D5D 83 c4 0c                      add      sp, 0xc
085D60 89 46 fc                      mov      word ptr [bp - 4], ax
085D63 33 ff                         xor      di, di
085D65 e9 c6 0b                      jmp      0x8692e
```

## target acquisition, carrier union and raw-controller split: `[0x085D68,0x085F55)` — 197 instructions; SHA256 `123df58870401e79137e96c7614941329c0606125d1e0f15424ec9b89b74b19c`

```text
085D68 b8 21 5b                      mov      ax, 0x5b21
085D6B 50                            push     ax
085D6C b8 fc c7                      mov      ax, 0xc7fc
085D6F 50                            push     ax
085D70 9a 37 3c 00 00                lcall    0, 0x3c37
085D75 59                            pop      cx
085D76 59                            pop      cx
085D77 8b c6                         mov      ax, si
085D79 ba 24 00                      mov      dx, 0x24
085D7C f7 ea                         imul     dx
085D7E 8b 16 2c 91                   mov      dx, word ptr [0x912c]
085D82 03 d0                         add      dx, ax
085D84 ff 36 2e 91                   push     word ptr [0x912e]
085D88 52                            push     dx
085D89 33 c0                         xor      ax, ax
085D8B 50                            push     ax
085D8C 8d 46 d8                      lea      ax, [bp - 0x28]
085D8F 50                            push     ax
085D90 9a e1 00 48 00                lcall    0x48, 0xe1
085D95 83 c4 08                      add      sp, 8
085D98 8d 46 d8                      lea      ax, [bp - 0x28]
085D9B 50                            push     ax
085D9C b8 fc c7                      mov      ax, 0xc7fc
085D9F 50                            push     ax
085DA0 9a fe 3b 00 00                lcall    0, 0x3bfe
085DA5 59                            pop      cx
085DA6 59                            pop      cx
085DA7 b8 38 5b                      mov      ax, 0x5b38
085DAA 50                            push     ax
085DAB b8 fc c7                      mov      ax, 0xc7fc
085DAE 50                            push     ax
085DAF 9a fe 3b 00 00                lcall    0, 0x3bfe
085DB4 59                            pop      cx
085DB5 59                            pop      cx
085DB6 9a 06 00 10 00                lcall    0x10, 6
085DBB 9a d8 6b 20 01                lcall    0x120, 0x6bd8
085DC0 89 46 f6                      mov      word ptr [bp - 0xa], ax
085DC3 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
085DC6 3b 46 fc                      cmp      ax, word ptr [bp - 4]
085DC9 75 08                         jne      0x85dd3
085DCB bf 01 00                      mov      di, 1
085DCE c7 46 f4 e7 03                mov      word ptr [bp - 0xc], 0x3e7
085DD3 8b 46 f6                      mov      ax, word ptr [bp - 0xa]
085DD6 3b 46 fe                      cmp      ax, word ptr [bp - 2]
085DD9 74 03                         je       0x85dde
085DDB e9 eb 0a                      jmp      0x868c9
085DDE 8b 46 f8                      mov      ax, word ptr [bp - 8]
085DE1 05 04 00                      add      ax, 4
085DE4 50                            push     ax
085DE5 8b 46 fa                      mov      ax, word ptr [bp - 6]
085DE8 05 04 00                      add      ax, 4
085DEB 50                            push     ax
085DEC 9a 5c 00 d0 04                lcall    0x4d0, 0x5c
085DF1 59                            pop      cx
085DF2 59                            pop      cx
085DF3 8b 5e 08                      mov      bx, word ptr [bp + 8]
085DF6 89 07                         mov      word ptr [bx], ax
085DF8 8b 46 f8                      mov      ax, word ptr [bp - 8]
085DFB 05 04 00                      add      ax, 4
085DFE 50                            push     ax
085DFF 8b 46 fa                      mov      ax, word ptr [bp - 6]
085E02 05 04 00                      add      ax, 4
085E05 50                            push     ax
085E06 9a 61 00 d0 04                lcall    0x4d0, 0x61
085E0B 59                            pop      cx
085E0C 59                            pop      cx
085E0D 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E10 89 07                         mov      word ptr [bx], ax
085E12 83 3e a6 c8 03                cmp      word ptr [0xc8a6], 3
085E17 75 1b                         jne      0x85e34
085E19 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E1C ff 37                         push     word ptr [bx]
085E1E 8b 5e 08                      mov      bx, word ptr [bp + 8]
085E21 ff 37                         push     word ptr [bx]
085E23 9a 57 00 e0 03                lcall    0x3e0, 0x57
085E28 59                            pop      cx
085E29 59                            pop      cx
085E2A 0b c0                         or       ax, ax
085E2C 74 06                         je       0x85e34
085E2E bf 01 00                      mov      di, 1
085E31 e9 95 0a                      jmp      0x868c9
085E34 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
085E39 eb 47                         jmp      0x85e82
085E3B c7 46 f2 00 00                mov      word ptr [bp - 0xe], 0
085E40 eb 37                         jmp      0x85e79
085E42 8b 46 f2                      mov      ax, word ptr [bp - 0xe]
085E45 ba 0c 00                      mov      dx, 0xc
085E48 f7 ea                         imul     dx
085E4A c4 1e 4e d1                   les      bx, ptr [0xd14e]
085E4E 03 d8                         add      bx, ax
085E50 26 8b 07                      mov      ax, word ptr es:[bx]
085E53 8b 5e 08                      mov      bx, word ptr [bp + 8]
085E56 3b 07                         cmp      ax, word ptr [bx]
085E58 75 1c                         jne      0x85e76
085E5A 8b 46 f2                      mov      ax, word ptr [bp - 0xe]
085E5D ba 0c 00                      mov      dx, 0xc
085E60 f7 ea                         imul     dx
085E62 c4 1e 4e d1                   les      bx, ptr [0xd14e]
085E66 03 d8                         add      bx, ax
085E68 26 8b 47 02                   mov      ax, word ptr es:[bx + 2]
085E6C 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
085E6F 3b 07                         cmp      ax, word ptr [bx]
085E71 75 03                         jne      0x85e76
085E73 bf 01 00                      mov      di, 1
085E76 ff 46 f2                      inc      word ptr [bp - 0xe]
085E79 8b 46 f2                      mov      ax, word ptr [bp - 0xe]
085E7C 3b 06 52 d1                   cmp      ax, word ptr [0xd152]
085E80 7c c0                         jl       0x85e42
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

## nonzero-controller class filter exit: `[0x086128,0x086167)` — 28 instructions; SHA256 `29c1aaef9d0cee26a6db8b60fd2d671d6393e817f0c5c52644ea62841db58314`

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
```

## zero-controller target-type admission: `[0x0862F6,0x086356)` — 35 instructions; SHA256 `1838d1af693cccd45634f234e26ab02354562230829bb6cb2aeacda83a8db321`

```text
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
```

## class-1 gate: `[0x0863C5,0x0863F5)` — 17 instructions; SHA256 `e80ccd42f75dbff1fa4e57b9ddfcd387022ebefd7e5b6dc72217487695082829`

```text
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
```

## effect collision refusal and continuation: `[0x086468,0x0864E9)` — 53 instructions; SHA256 `5d4b497c326f445890534380095400e88b2cfecb45da24da6499e2d1a80cef40`

```text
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

## ordinary validity routing, retry and return: `[0x08675C,0x086959)` — 202 instructions; SHA256 `b891a45a39f219630a48c4f7ff85136a18d99400aa2587a9a7094e7ca704eeb8`

```text
08675C e9 6a 01                      jmp      0x868c9
08675F 83 3e a6 c8 01                cmp      word ptr [0xc8a6], 1
086764 74 07                         je       0x8676d
086766 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
08676B 75 08                         jne      0x86775
08676D bf 01 00                      mov      di, 1
086770 c7 46 f4 63 00                mov      word ptr [bp - 0xc], 0x63
086775 80 3e a6 c8 05                cmp      byte ptr [0xc8a6], 5
08677A 74 0a                         je       0x86786
08677C 80 3e a6 c8 04                cmp      byte ptr [0xc8a6], 4
086781 74 0e                         je       0x86791
086783 e9 12 01                      jmp      0x86898
086786 8b 5e 08                      mov      bx, word ptr [bp + 8]
086789 83 3f 0b                      cmp      word ptr [bx], 0xb
08678C 7c 0e                         jl       0x8679c
08678E e9 07 01                      jmp      0x86898
086791 8b 5e 08                      mov      bx, word ptr [bp + 8]
086794 83 3f 0b                      cmp      word ptr [bx], 0xb
086797 7d 03                         jge      0x8679c
086799 e9 fc 00                      jmp      0x86898
08679C bf 01 00                      mov      di, 1
08679F c7 46 f4 63 00                mov      word ptr [bp - 0xc], 0x63
0867A4 56                            push     si
0867A5 33 f6                         xor      si, si
0867A7 3b 36 88 c5                   cmp      si, word ptr [0xc588]
0867AB 7d 5a                         jge      0x86807
0867AD 0b ff                         or       di, di
0867AF 74 56                         je       0x86807
0867B1 b8 6e 00                      mov      ax, 0x6e
0867B4 f7 ee                         imul     si
0867B6 c4 1e 2a 92                   les      bx, ptr [0x922a]
0867BA 03 d8                         add      bx, ax
0867BC 26 80 7f 34 00                cmp      byte ptr es:[bx + 0x34], 0
0867C1 75 41                         jne      0x86804
0867C3 53                            push     bx
0867C4 26 8b 47 44                   mov      ax, word ptr es:[bx + 0x44]
0867C8 8b 5e 08                      mov      bx, word ptr [bp + 8]
0867CB 3b 07                         cmp      ax, word ptr [bx]
0867CD 5b                            pop      bx
0867CE 75 34                         jne      0x86804
0867D0 26 8b 47 46                   mov      ax, word ptr es:[bx + 0x46]
0867D4 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
0867D7 3b 07                         cmp      ax, word ptr [bx]
0867D9 75 29                         jne      0x86804
0867DB 33 ff                         xor      di, di
0867DD b8 96 00                      mov      ax, 0x96
0867E0 50                            push     ax
0867E1 6a 01                         push     1
0867E3 b8 58 00                      mov      ax, 0x58
0867E6 50                            push     ax
0867E7 b8 fc c7                      mov      ax, 0xc7fc
0867EA 50                            push     ax
0867EB 33 c0                         xor      ax, ax
0867ED 50                            push     ax
0867EE b8 40 5b                      mov      ax, 0x5b40
0867F1 50                            push     ax
0867F2 9a ff 09 50 00                lcall    0x50, 0x9ff
0867F7 83 c4 0c                      add      sp, 0xc
0867FA b8 fc c7                      mov      ax, 0xc7fc
0867FD 50                            push     ax
0867FE 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086803 59                            pop      cx
086804 46                            inc      si
086805 eb a0                         jmp      0x867a7
086807 5e                            pop      si
086808 8b 5e 08                      mov      bx, word ptr [bp + 8]
08680B 8b 07                         mov      ax, word ptr [bx]
08680D 8b c8                         mov      cx, ax
08680F 8b 5e 0a                      mov      bx, word ptr [bp + 0xa]
086812 2b 07                         sub      ax, word ptr [bx]
086814 8b 17                         mov      dx, word ptr [bx]
086816 3d 09 00                      cmp      ax, 9
086819 7f 7b                         jg       0x86896
08681B 3d f7 ff                      cmp      ax, 0xfff7
08681E 7c 76                         jl       0x86896
086820 03 c2                         add      ax, dx
086822 03 c2                         add      ax, dx
086824 3d 0b 00                      cmp      ax, 0xb
086827 7c 6d                         jl       0x86896
086829 3d 1d 00                      cmp      ax, 0x1d
08682C 7f 68                         jg       0x86896
08682E c4 1e 74 92                   les      bx, ptr [0x9274]
086832 26 83 bf f2 14 00             cmp      word ptr es:[bx + 0x14f2], 0
086838 74 0a                         je       0x86844
08683A 83 f9 06                      cmp      cx, 6
08683D 75 05                         jne      0x86844
08683F 83 fa 0b                      cmp      dx, 0xb
086842 74 52                         je       0x86896
086844 26 83 bf 56 15 01             cmp      word ptr es:[bx + 0x1556], 1
08684A 75 4c                         jne      0x86898
08684C 83 f9 05                      cmp      cx, 5
08684F 75 0d                         jne      0x8685e
086851 83 fa 0a                      cmp      dx, 0xa
086854 75 08                         jne      0x8685e
086856 26 83 bf 58 15 01             cmp      word ptr es:[bx + 0x1558], 1
08685C 74 38                         je       0x86896
08685E 83 f9 08                      cmp      cx, 8
086861 75 0d                         jne      0x86870
086863 83 fa 0a                      cmp      dx, 0xa
086866 75 08                         jne      0x86870
086868 26 83 bf 5e 15 01             cmp      word ptr es:[bx + 0x155e], 1
08686E 74 26                         je       0x86896
086870 83 f9 05                      cmp      cx, 5
086873 75 0d                         jne      0x86882
086875 83 fa 0d                      cmp      dx, 0xd
086878 75 08                         jne      0x86882
08687A 26 83 bf 70 15 01             cmp      word ptr es:[bx + 0x1570], 1
086880 74 14                         je       0x86896
086882 83 f9 08                      cmp      cx, 8
086885 75 0d                         jne      0x86894
086887 83 fa 0d                      cmp      dx, 0xd
08688A 75 08                         jne      0x86894
08688C 26 83 bf 76 15 01             cmp      word ptr es:[bx + 0x1576], 1
086892 74 02                         je       0x86896
086894 eb 02                         jmp      0x86898
086896 33 ff                         xor      di, di
086898 eb 21                         jmp      0x868bb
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

## resolver prelude and class dispatch: `[0x081DCC,0x081F6F)` — 159 instructions; SHA256 `b6a3342da0dc3dce605b559b3f56fdefccda9b0af2a2d94de92322e00fd43701`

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

## class-1 prefix, ordinary writer and local continuation: `[0x08262D,0x0826CC)` — 65 instructions; SHA256 `4f7fa7e5ddd6664d06ee5760939602bf43d57b244d4aa5706fc242425681f5be`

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

## common cast-exit bridge: `[0x082F61,0x082F6E)` — 3 instructions; SHA256 `f611079e0088bcf0dad5ff5c8401a96bd4393c4f80871b90a585c2827de20781`

```text
082F61 9a 20 00 18 03                lcall    0x318, 0x20
082F66 9a 03 05 08 00                lcall    8, 0x503
082F6B e9 2e fb                      jmp      0x82a9c
```

## CoM battlefield-recalculation call and epilogue: `[0x082A9C,0x082AAC)` — 8 instructions; SHA256 `968fcc94991b6a7101fc0cb42d4013deb6cebb2614be4c0addf5f925f7873b40`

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

## reviewed battlefield aggregation tail into rebuild loop: `[0x09ACD9,0x09AD01)` — 17 instructions; SHA256 `f9876a70f7f97f5fe1f764ba5e687689cab7fd09f913907404632e80e8dac7c9`

```text
09ACD9 33 f6                         xor      si, si
09ACDB eb 1b                         jmp      0x9acf8
09ACDD 8b c6                         mov      ax, si
09ACDF d1 e0                         shl      ax, 1
09ACE1 c4 1e 9e c8                   les      bx, ptr [0xc89e]
09ACE5 03 d8                         add      bx, ax
09ACE7 26 8b 07                      mov      ax, word ptr es:[bx]
09ACEA 8b d6                         mov      dx, si
09ACEC d1 e2                         shl      dx, 1
09ACEE c4 1e 9a c8                   les      bx, ptr [0xc89a]
09ACF2 03 da                         add      bx, dx
09ACF4 26 01 07                      add      word ptr es:[bx], ax
09ACF7 46                            inc      si
09ACF8 83 fe 07                      cmp      si, 7
09ACFB 90                            nop
09ACFC 7c df                         jl       0x9acdd
09ACFE e9 73 eb                      jmp      0x99874
```

## all-slot constructor-before-battlefield-effects loop: `[0x099874,0x0998A6)` — 23 instructions; SHA256 `27c9422b95d496f088c947d65d1034be59ce0843e4ba2427143546180c59807d`

```text
099874 33 f6                         xor      si, si
099876 b8 6e 00                      mov      ax, 0x6e
099879 f7 ee                         imul     si
09987B 8b 16 2a 92                   mov      dx, word ptr [0x922a]
09987F 03 d0                         add      dx, ax
099881 ff 36 2c 92                   push     word ptr [0x922c]
099885 52                            push     dx
099886 ff 36 2c 92                   push     word ptr [0x922c]
09988A 52                            push     dx
09988B 9a 3e 00 a0 03                lcall    0x3a0, 0x3e
099890 59                            pop      cx
099891 59                            pop      cx
099892 9a 52 00 a0 03                lcall    0x3a0, 0x52
099897 59                            pop      cx
099898 59                            pop      cx
099899 46                            inc      si
09989A 3b 36 88 c5                   cmp      si, word ptr [0xc588]
09989E 7c d6                         jl       0x99876
0998A0 5f                            pop      di
0998A1 5e                            pop      si
0998A2 8b e5                         mov      sp, bp
0998A4 5d                            pop      bp
0998A5 cb                            retf
```

## constructor call into BU_Apply_Specials: `[0x08F0D6,0x08F0EE)` — 10 instructions; SHA256 `0e48ebd5ed168069c7b4f48018d1f1d0df9643ab488feef2b73707b49c3d6e21`

```text
08F0D6 8a 46 f9                      mov      al, byte ptr [bp - 7]
08F0D9 50                            push     ax
08F0DA ff 76 fc                      push     word ptr [bp - 4]
08F0DD ff 76 fa                      push     word ptr [bp - 6]
08F0E0 ff 76 08                      push     word ptr [bp + 8]
08F0E3 ff 76 06                      push     word ptr [bp + 6]
08F0E6 90                            nop
08F0E7 0e                            push     cs
08F0E8 e8 25 02                      call     0x8f310
08F0EB 83 c4 0a                      add      sp, 0xa
```

## Blood Lust consumer, persistent mutation and immediate Undead package: `[0x08F491,0x08F4D0)` — 17 instructions; SHA256 `49f42fe8ff840cc49528f125095adf87398b343dfa6485eb69a12352f7e61044`

```text
08F491 f7 c2 04 00                   test     dx, 4
08F495 74 1d                         je       0x8f4b4
08F497 c4 5e 06                      les      bx, ptr [bp + 6]
08F49A 26 c6 47 0b 14                mov      byte ptr es:[bx + 0xb], 0x14
08F49F b8 20 00                      mov      ax, 0x20
08F4A2 26 f7 6f 30                   imul     word ptr es:[bx + 0x30]
08F4A6 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
08F4AA 03 d8                         add      bx, ax
08F4AC 26 80 4f 17 20                or       byte ptr es:[bx + 0x17], 0x20
08F4B1 80 c9 20                      or       cl, 0x20
08F4B4 f6 c1 20                      test     cl, 0x20
08F4B7 74 17                         je       0x8f4d0
08F4B9 c4 5e 06                      les      bx, ptr [bp + 6]
08F4BC 26 c6 47 0b 14                mov      byte ptr es:[bx + 0xb], 0x14
08F4C1 26 80 4f 1c 01                or       byte ptr es:[bx + 0x1c], 1
08F4C6 26 80 4f 18 58                or       byte ptr es:[bx + 0x18], 0x58
08F4CB 26 80 67 1c df                and      byte ptr es:[bx + 0x1c], 0xdf
```

## Reviewed composition boundaries

The common loader at `[0x395EF,0x3961C)` installs all 215 records of stride `0x24` at `DS:912E:912C`. The selected-spell caller `[0x83C53,0x83CF2)` keeps the live record index in `SI`, calls interactive selector `0388:002A`, filters its result, and later calls resolver `0378:0048`; automatic selector `0378:0020` is distinct and opaque. These joins are reviewed in `F322.evidence.md`.

The class-1 prefix `0418:0043` saves and restores caller `SI`/`DI` on its supplied ordinary route; nested callees remain opaque. This boundary was reviewed for F327/F328 and is not Blood-Lust-specific.

The `03D0:004D` call is reviewed `Calc_Battlefield_Bonuses`. Its tail reaches the all-slot loop supplied here. Constructor `03A0:003E` reaches the supplied `BU_Apply_Specials` call at `0x8F0E8`; the existing `F277.1.execution-census.md` identifies the CoM constructor's enchantment and mutation arguments. Re-derive all Blood Lust consumer writes from the supplied `0x8F491..0x8F4D0` bytes.

Known later source projection `unitcalc.c:1012-1028` is outside the proof target and may be used only as a vocabulary cross-check. Generic overland writing, automatic/AI selection, dispels and post-combat teardown are separate paths unless supplied bytes join them.

## Required output

Return source-shaped C with mandatory `131 / 160 / com1` annotations and a no-gap ledger for every supplied extent. Decode every record field used and both dispatch words. Inventory every branch, call and direct non-stack write on Blood Lust's route; retain alternate supplied branches as excluded or conditional. State the exact ordinary selected-unit predicate and collision carriers, the battle-record store order, the immediate call order, and every persistent/battle/local mutation or ability write in the consumer. Distinguish a Blood Lust flag clear from the proved Create Outpost ability clear. If the packet does not prove a Blood Lust flag clear, say so and request an exact range only if one is essential to the named cast-to-mutation result. Keep opaque callees and automatic/AI behavior opaque.

Total supplied instructions: **933** (initial-packet limit 1,200).
