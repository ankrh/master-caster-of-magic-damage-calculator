# F324 shared additional binary evidence

Both initial derivations requested the live DI setup/controller-zero path needed to make player admission complete. This addendum supplies those bytes to both authors. It also supplies the already-reviewed Magic Immunity resistance adjustment so the revision can distinguish it from target-screen admission.

## mom131

### validity initialization and target-record preparation: `[0x085E82,0x085F01)` — 49 instructions; SHA256 `e82b86c3dd20a2e47e59609537d2dd1fcfc271df22a23223c8eb43233d494f68`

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

### Magic Immunity resistance adjustment: `[0x0990A9,0x0990B9)` — 5 instructions; SHA256 `42a49e3ce0a5c6d8218a8120e1d72d4f309a186ad9f16944c25500010ffa9383`

```text
0990A9 f7 46 1e 20 00                test     word ptr [bp + 0x1e], 0x20
0990AE 74 09                         je       0x990b9
0990B0 83 7e 74 00                   cmp      word ptr [bp + 0x74], 0
0990B4 7c 03                         jl       0x990b9
0990B6 83 c7 1e                      add      di, 0x1e
```

## mom160

### validity initialization and target-record preparation: `[0x085E82,0x085F01)` — 49 instructions; SHA256 `e82b86c3dd20a2e47e59609537d2dd1fcfc271df22a23223c8eb43233d494f68`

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

### Magic Immunity resistance adjustment: `[0x0990A9,0x0990B9)` — 5 instructions; SHA256 `42a49e3ce0a5c6d8218a8120e1d72d4f309a186ad9f16944c25500010ffa9383`

```text
0990A9 f7 46 1e 20 00                test     word ptr [bp + 0x1e], 0x20
0990AE 74 09                         je       0x990b9
0990B0 83 7e 74 00                   cmp      word ptr [bp + 0x74], 0
0990B4 7c 03                         jl       0x990b9
0990B6 83 c7 1e                      add      di, 0x1e
```

## com1

### validity initialization and target-record preparation: `[0x085E82,0x085F01)` — 63 instructions; SHA256 `656d92a2b41ca2ee27a31b45fce4885981e75a6ae917b2677346c093951d1d0e`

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

### Magic Immunity resistance adjustment: `[0x0990A9,0x0990B9)` — 5 instructions; SHA256 `42a49e3ce0a5c6d8218a8120e1d72d4f309a186ad9f16944c25500010ffa9383`

```text
0990A9 f7 46 1e 20 00                test     word ptr [bp + 0x1e], 0x20
0990AE 74 09                         je       0x990b9
0990B0 83 7e 74 00                   cmp      word ptr [bp + 0x74], 0
0990B4 7c 03                         jl       0x990b9
0990B6 83 c7 1e                      add      di, 0x1e
```

## Reviewed joins

`P1.3.evidence.md` owns the wider target-screen context and establishes that the selected map byte and battle record are live inputs. Re-derive the requested class-13 behavior from the supplied bytes rather than importing its Holy Weapon conclusion.

`combat.c`/A32 own `Combat_Resistance_Check` and the generic class-13 store. The new resistance fragment is supplied only to determine where Magic Immunity acts for a Sorcery spell; do not rederive the whole resistance algorithm.

Additional supplied instructions: **245**. Combined with the initial packet: **1176**.
