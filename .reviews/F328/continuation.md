# F328 shared evidence continuation

Both independent authors receive these exact bytes in response to their matching requests for the selector setup, target-acquisition join and ordinary validity route.

## selector class dispatch continuation and local setup: `[0x085D0E,0x085D63)` — 36 instructions; SHA256 `f32b0e60420fea86a73adda3c6bff7a74550ce5e094220dd33693450426938fd`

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
```

## target acquisition and selected-cell join: `[0x085D68,0x085E82)` — 108 instructions; SHA256 `d17366dd771901dc584c8cc4a95ff04f35d05092b0596dbe9d17893b05940e25`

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
```

## ordinary selector join through validity routing: `[0x08675C,0x08689A)` — 117 instructions; SHA256 `502fefa091d2d688d482898da3ada47c33ed43fa1e4848e7ee6fa2c00fd32419`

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
```

Additional instructions: **261**. Cumulative packet: **1180** (extended ceiling 1,800).

Return a complete replacement derivation integrating this evidence, not merely a delta. Preserve all prior packet-ledger entries and add these extents. Opaque callee bodies remain outside scope.
